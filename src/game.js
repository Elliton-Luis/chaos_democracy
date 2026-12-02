// Coordenador principal do jogo:
// conecta renderização Three.js, simulação a 60 Hz, rede P2P a 30 Hz, arma, física, áudio e UI.

import * as THREE from 'three';
import { MAPS, MATCH, PLAYER, SIMULATION, WEAPONS } from './config.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Weapon } from './weapon.js';
import { stepPlayerPhysics } from './physics.js';
import { InputManager } from './input.js';
import { AudioEngine } from './audio.js';
import { UI } from './ui.js';
import { PeerNetwork } from './network/peer.js';
import { MSG, createShotMessage, createStateMessage } from './network/protocol.js';
import { StateInterpolator, SyncScheduler } from './network/sync.js';

export class Game {
  constructor(container) {
    this.container = container;
    this.running = false;
    this.inMatch = false;
    this.isHost = false;

    this.players = new Map();
    this.localPlayer = null;
    this.weapon = new Weapon(WEAPONS[MATCH.DEFAULT_WEAPON]);

    // Three.js
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 150);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // Módulos
    this.mapData = MAPS[MATCH.DEFAULT_MAP];
    this.world = new World(this.scene, this.mapData);
    this.input = new InputManager(this.renderer.domElement);
    this.audio = new AudioEngine();
    this.ui = new UI();
    this.net = new PeerNetwork();
    this.interpolator = new StateInterpolator();
    this.syncScheduler = new SyncScheduler();

    // Timers de simulação e ping
    this._lastTime = performance.now();
    this._accumulator = 0;
    this._pingTimer = 0;
    this._lastPingMs = null;
    this._nextSpawnSlot = 0;
    this._hostLastShotTime = new Map();

    this._setupBindings();
    this._positionMenuCamera();
    this._startLoop();
  }

  _setupBindings() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    this.ui.bindCallbacks({
      onCreateRoom: (name) => this._createRoom(name),
      onJoinRoom: (name, code) => this._joinRoom(name, code),
      onResume: () => {
        this.ui.setPaused(false);
        this.input.requestPointerLock();
      },
      onLeave: () => this._leaveMatch(),
    });

    this.input.onLockChange = (locked) => {
      if (!this.inMatch) return;
      this.ui.setPaused(!locked);
    };

    this.input.onReloadPressed = () => {
      if (!this.localPlayer?.alive) return;
      if (this.weapon.startReload()) {
        this.audio.playReload();
      }
    };

    this.input.onScoreboardToggle = (visible) => {
      if (!this.inMatch) return;
      this.ui.setScoreboardVisible(visible);
    };

    // Callbacks de rede
    this.net.onPeerConnected = (peerId) => this._onPeerConnected(peerId);
    this.net.onPeerDisconnected = (peerId) => this._onPeerDisconnected(peerId);
    this.net.onStateMessage = (peerId, msg) => this._onStateMessage(peerId, msg);
    this.net.onEventMessage = (peerId, msg) => this._onEventMessage(peerId, msg);
    this.net.onError = (err) => {
      console.error('[PeerNetwork]', err);
      if (!this.inMatch) {
        this.ui.setMenuBusy(false, `Erro de conexão: ${err.message || err.type}`, true);
      }
    };
  }

  _positionMenuCamera() {
    this.camera.position.set(0, 12, 22);
    this.camera.lookAt(0, 1, 0);
  }

  async _createRoom(playerName) {
    this.ui.setMenuBusy(true, 'Criando sala P2P...');
    try {
      const { roomCode, peerId } = await this.net.createRoom();
      this.isHost = true;
      this._enterMatch({ localId: peerId, playerName, roomCode, spawnIndex: 0 });
      this.ui.setNetworkStatus('Aguardando adversário...');
    } catch (err) {
      this.ui.setMenuBusy(false, `Não foi possível criar sala: ${err.message || err.type}`, true);
    }
  }

  async _joinRoom(playerName, code) {
    if (!code) {
      this.ui.setMenuBusy(false, 'Digite o código da sala.', true);
      return;
    }
    this.ui.setMenuBusy(true, `Conectando à sala ${code}...`);
    try {
      const { roomCode, peerId } = await this.net.joinRoom(code);
      this.isHost = false;
      this._localPendingName = playerName;
      this._enterMatch({ localId: peerId, playerName, roomCode, spawnIndex: 1 });
      this.ui.setNetworkStatus('Conectado ao host');
      // Envia HELLO confiável com nome do jogador
      this.net.broadcastEvent({ type: MSG.HELLO, id: peerId, name: playerName });
    } catch (err) {
      this.net.disconnect();
      this.ui.setMenuBusy(false, `Falha ao entrar: ${err.message || err.type}`, true);
    }
  }

  _enterMatch({ localId, playerName, roomCode, spawnIndex }) {
    this._clearPlayers();
    this.inMatch = true;
    this._nextSpawnSlot = 1;
    this.weapon.reset();
    this.syncScheduler.reset();
    this.interpolator.clearAll();

    const local = new Player({
      id: localId,
      name: playerName,
      isLocal: true,
      color: PLAYER.COLORS[spawnIndex % PLAYER.COLORS.length],
      spawnIndex,
    });
    local.spawnAt(this.world.getSpawnPoint(spawnIndex));
    this.camera.add(local.createViewmodel());

    this.localPlayer = local;
    this.players.set(localId, local);

    this.ui.setMenuBusy(false, '');
    this.ui.showGame(roomCode, this.weapon.config.name);
    this.ui.updateHealth(local.health, PLAYER.MAX_HEALTH);
    this.ui.updateWeapon(this.weapon.ammo, false, 0);
    this._refreshScoreboard();

    this.input.setActive(true);
    this.input.requestPointerLock();
  }

  _leaveMatch() {
    this.inMatch = false;
    this.input.setActive(false);
    this.net.disconnect();
    this._clearPlayers();
    this.interpolator.clearAll();
    this.ui.showMenu();
    this._positionMenuCamera();
  }

  _clearPlayers() {
    for (const p of this.players.values()) {
      if (p.meshGroup) this.scene.remove(p.meshGroup);
      if (p.viewmodel) this.camera.remove(p.viewmodel);
    }
    this.players.clear();
    this.localPlayer = null;
  }

  _addRemotePlayer({ id, name, spawnIndex, kills = 0, deaths = 0, health = PLAYER.MAX_HEALTH, alive = true }) {
    if (this.players.has(id)) return this.players.get(id);

    const remote = new Player({
      id,
      name,
      isLocal: false,
      color: PLAYER.COLORS[spawnIndex % PLAYER.COLORS.length],
      spawnIndex,
    });
    remote.spawnAt(this.world.getSpawnPoint(spawnIndex));
    remote.health = health;
    remote.kills = kills;
    remote.deaths = deaths;
    remote.setAlive(alive);

    this.scene.add(remote.meshGroup);
    this.players.set(id, remote);
    this._refreshScoreboard();
    return remote;
  }

  // ---- Eventos de Rede ----

  _onPeerConnected(peerId) {
    if (this.isHost) {
      this.ui.setNetworkStatus('Adversário conectado');
    } else {
      this.ui.setNetworkStatus('Conectado ao host');
    }
  }

  _onPeerDisconnected(peerId) {
    const p = this.players.get(peerId);
    if (p) {
      if (p.meshGroup) this.scene.remove(p.meshGroup);
      this.players.delete(peerId);
      this.interpolator.clearPlayer(peerId);
      this._refreshScoreboard();
    }

    if (this.isHost) {
      this.net.broadcastEvent({ type: MSG.PLAYER_LEFT, id: peerId });
      this.ui.setNetworkStatus(
        this.net.hasConnectedPeers() ? 'Adversário conectado' : 'Adversário saiu. Aguardando...'
      );
    } else if (this.inMatch) {
      this.ui.setNetworkStatus('Host desconectou');
    }
  }

  _onStateMessage(peerId, msg) {
    if (!this.inMatch || !msg || msg.type !== MSG.STATE) return;

    const targetId = this.isHost ? peerId : msg.id;
    if (targetId === this.localPlayer?.id) return;

    this.interpolator.pushSnapshot(targetId, msg, performance.now());

    // Host retransmite estados para outros peers (preparado para >2 jogadores)
    if (this.isHost) {
      this.net.broadcastState({ ...msg, id: peerId }, peerId);
    }
  }

  _onEventMessage(peerId, msg) {
    if (!this.inMatch || !msg) return;

    switch (msg.type) {
      case MSG.HELLO: {
        if (!this.isHost) return;
        const spawnIndex = this._nextSpawnSlot++;
        const remote = this._addRemotePlayer({
          id: peerId,
          name: msg.name || 'Jogador',
          spawnIndex,
        });

        // Envia estado oficial da partida para o novo cliente
        const playersPayload = [...this.players.values()].map((p) => ({
          id: p.id,
          name: p.name,
          spawnIndex: p.spawnIndex,
          kills: p.kills,
          deaths: p.deaths,
          health: p.health,
          alive: p.alive,
          ...p.getStateSnapshot(),
        }));

        this.net.sendEvent(peerId, {
          type: MSG.WELCOME,
          yourSpawnIndex: spawnIndex,
          players: playersPayload,
        });

        // Notifica demais clientes (suporte futuro para >2 jogadores)
        this.net.broadcastEvent(
          {
            type: MSG.PLAYER_JOINED,
            player: {
              id: remote.id,
              name: remote.name,
              spawnIndex: remote.spawnIndex,
              kills: 0,
              deaths: 0,
              health: remote.health,
              alive: true,
            },
          },
          peerId
        );
        break;
      }

      case MSG.WELCOME: {
        if (this.isHost) return;
        const spawn = this.world.getSpawnPoint(msg.yourSpawnIndex);
        this.localPlayer.spawnIndex = msg.yourSpawnIndex;
        this.localPlayer.spawnAt(spawn);

        for (const pData of msg.players) {
          if (pData.id === this.localPlayer.id) continue;
          const remote = this._addRemotePlayer(pData);
          this.interpolator.pushSnapshot(remote.id, pData, performance.now());
        }
        this._refreshScoreboard();
        break;
      }

      case MSG.PLAYER_JOINED: {
        if (msg.player.id !== this.localPlayer?.id) {
          this._addRemotePlayer(msg.player);
        }
        break;
      }

      case MSG.PLAYER_LEFT: {
        const p = this.players.get(msg.id);
        if (p) {
          if (p.meshGroup) this.scene.remove(p.meshGroup);
          this.players.delete(msg.id);
          this.interpolator.clearPlayer(msg.id);
          this._refreshScoreboard();
        }
        break;
      }

      case MSG.SHOT: {
        this._handleIncomingShot(peerId, msg);
        break;
      }

      case MSG.DAMAGE: {
        this._applyDamageEvent(msg);
        break;
      }

      case MSG.DEATH: {
        this._applyDeathEvent(msg);
        break;
      }

      case MSG.RESPAWN: {
        this._applyRespawnEvent(msg);
        break;
      }

      case MSG.PING: {
        this.net.sendEvent(peerId, { type: MSG.PONG, t: msg.t });
        break;
      }

      case MSG.PONG: {
        this._lastPingMs = Math.round(performance.now() - msg.t);
        const label = this.isHost ? 'Adversário conectado' : 'Conectado ao host';
        this.ui.setNetworkStatus(`${label} · ${this._lastPingMs} ms`);
        break;
      }
    }
  }

  _handleIncomingShot(peerId, msg) {
    const shooterId = this.isHost ? peerId : msg.shooterId;
    const shooter = this.players.get(shooterId);
    if (!shooter || !shooter.alive) return;

    // Host valida cadência básica para evitar spam
    if (this.isHost) {
      const now = performance.now();
      const last = this._hostLastShotTime.get(shooterId) || 0;
      const minIntervalMs = (60 / this.weapon.config.rpm) * 750; // pequena tolerância de jitter
      if (now - last < minIntervalMs) return;
      this._hostLastShotTime.set(shooterId, now);
    }

    // Efeito visual e sonoro do disparo remoto
    this.world.addTracer(msg.origin, msg.hitPoint, 0xf97316, this.weapon.config.tracerDuration);
    this.audio.playShoot(false);

    // Host é autoritativo: retransmite tiro e processa dano oficial
    if (this.isHost) {
      this.net.broadcastEvent({ ...msg, shooterId }, peerId);
      if (msg.hitPlayerId) {
        this._hostProcessHit(shooterId, msg.hitPlayerId, this.weapon.config.damage);
      }
    }
  }

  _hostProcessHit(attackerId, victimId, damage) {
    if (!this.isHost || attackerId === victimId) return;
    const victim = this.players.get(victimId);
    const attacker = this.players.get(attackerId);
    if (!victim || !attacker || !victim.alive) return;

    victim.health = Math.max(0, victim.health - damage);

    const damageEvent = {
      type: MSG.DAMAGE,
      attackerId,
      victimId,
      damage,
      health: victim.health,
    };
    this._applyDamageEvent(damageEvent);
    this.net.broadcastEvent(damageEvent);

    if (victim.health <= 0) {
      attacker.kills += 1;
      victim.deaths += 1;
      victim.setAlive(false);
      victim.respawnTimer = PLAYER.RESPAWN_TIME;

      const deathEvent = {
        type: MSG.DEATH,
        attackerId,
        victimId,
        attackerKills: attacker.kills,
        victimDeaths: victim.deaths,
        respawnTime: PLAYER.RESPAWN_TIME,
      };
      this._applyDeathEvent(deathEvent);
      this.net.broadcastEvent(deathEvent);
    }
  }

  _applyDamageEvent(msg) {
    const victim = this.players.get(msg.victimId);
    if (!victim) return;
    victim.health = msg.health;

    if (msg.attackerId === this.localPlayer?.id) {
      this.ui.showHitmarker();
      this.audio.playHitmarker();
    }

    if (msg.victimId === this.localPlayer?.id) {
      this.ui.updateHealth(victim.health, PLAYER.MAX_HEALTH);
      this.ui.showDamageFlash();
      this.audio.playDamage();
    } else {
      victim.triggerHitFlash();
    }
  }

  _applyDeathEvent(msg) {
    const attacker = this.players.get(msg.attackerId);
    const victim = this.players.get(msg.victimId);
    if (!victim) return;

    if (attacker && msg.attackerKills !== undefined) {
      attacker.kills = msg.attackerKills;
    }
    if (msg.victimDeaths !== undefined) {
      victim.deaths = msg.victimDeaths;
    }

    victim.health = 0;
    victim.setAlive(false);
    victim.respawnTimer = msg.respawnTime ?? PLAYER.RESPAWN_TIME;

    this.ui.addKillFeed(attacker?.name || 'Jogador', victim.name);
    this._refreshScoreboard();

    if (victim.id === this.localPlayer?.id) {
      this.ui.updateHealth(0, PLAYER.MAX_HEALTH);
      this.ui.setDeathState(true, attacker?.name || '', victim.respawnTimer);
      this.audio.playDeath();
    }
  }

  _applyRespawnEvent(msg) {
    const player = this.players.get(msg.playerId);
    if (!player) return;

    player.spawnAt(msg.spawn);
    player.setAlive(true);
    this.interpolator.clearPlayer(player.id);

    if (player.id === this.localPlayer?.id) {
      this.weapon.reset();
      this.ui.updateHealth(player.health, PLAYER.MAX_HEALTH);
      this.ui.updateWeapon(this.weapon.ammo, false, 0);
      this.ui.setDeathState(false);
      this.audio.playRespawn();
    }
  }

  _refreshScoreboard() {
    this.ui.updateScoreboard(this.players.values(), this.localPlayer?.id);
  }

  // ---- Loop Principal (Render na taxa do monitor, Simulação a 60 Hz, Rede a 30 Hz) ----

  _startLoop() {
    this.running = true;
    const tick = (now) => {
      if (!this.running) return;
      requestAnimationFrame(tick);

      const frameDt = Math.min(SIMULATION.MAX_FRAME_DT, (now - this._lastTime) / 1000);
      this._lastTime = now;

      if (this.inMatch) {
        this._updateLook();

        // Simulação física e combate em passo fixo de 60 Hz
        this._accumulator += frameDt;
        while (this._accumulator >= SIMULATION.FIXED_DT) {
          this._fixedUpdate(SIMULATION.FIXED_DT);
          this._accumulator -= SIMULATION.FIXED_DT;
        }

        // Interpolação de jogadores remotos na frequência do monitor
        this._updateRemotePlayers(now, frameDt);

        // Atualiza câmera e efeitos visuais
        this._syncCamera();
        this.localPlayer.updateVisuals(frameDt, this.weapon.reloading);
        this.world.updateEffects(frameDt);
      } else {
        // Rotação suave da câmera no menu
        const angle = now * 0.00018;
        this.camera.position.set(Math.sin(angle) * 24, 12, Math.cos(angle) * 24);
        this.camera.lookAt(0, 1, 0);
      }

      this.renderer.render(this.scene, this.camera);
    };

    requestAnimationFrame(tick);
  }

  _updateLook() {
    if (!this.localPlayer?.alive) {
      this.input.consumeLookDelta();
      return;
    }

    const { dx, dy } = this.input.consumeLookDelta();
    if (dx === 0 && dy === 0) return;

    this.localPlayer.yaw -= dx * PLAYER.MOUSE_SENSITIVITY;
    this.localPlayer.pitch -= dy * PLAYER.MOUSE_SENSITIVITY;
    const maxPitch = Math.PI / 2 - 0.02;
    this.localPlayer.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.localPlayer.pitch));
  }

  _fixedUpdate(dt) {
    const local = this.localPlayer;
    if (!local) return;

    // Movimentação local imediata (client-side)
    if (local.alive) {
      const moveInput = this.input.getMoveInput();
      stepPlayerPhysics(local, moveInput, this.world.getColliders(), dt, PLAYER);

      // Arma e disparos
      const { reloadFinished } = this.weapon.update(dt);
      if (reloadFinished) {
        this.audio.playReload();
      }

      const fireResult = this.weapon.tryFire(moveInput.fire);
      if (fireResult.fired) {
        this._performLocalShot();
        if (fireResult.autoReload) {
          this.audio.playReload();
        }
      } else if (fireResult.empty && fireResult.startedReload) {
        this.audio.playEmptyClick();
      }

      const reloadProgress = this.weapon.reloading
        ? 1 - this.weapon.reloadTimer / this.weapon.config.reloadTime
        : 0;
      this.ui.updateWeapon(this.weapon.ammo, this.weapon.reloading, reloadProgress);
    } else if (!this.isHost && local.respawnTimer > 0) {
      // Contagem visual local no cliente (respawn real é autorizado pelo host)
      local.respawnTimer = Math.max(0, local.respawnTimer - dt);
      this.ui.updateRespawnCountdown(local.respawnTimer);
    }

    // Host gerencia timers oficiais de respawn
    if (this.isHost) {
      for (const player of this.players.values()) {
        if (!player.alive && player.respawnTimer > 0) {
          player.respawnTimer -= dt;
          if (player.id === local.id) {
            this.ui.updateRespawnCountdown(player.respawnTimer);
          }
          if (player.respawnTimer <= 0) {
            const spawn = this.world.getSpawnPoint(player.spawnIndex);
            const respawnEvent = {
              type: MSG.RESPAWN,
              playerId: player.id,
              spawn,
            };
            this._applyRespawnEvent(respawnEvent);
            this.net.broadcastEvent(respawnEvent);
          }
        }
      }
    }

    // Sincronização de posição/rotação/velocidade a 30 Hz (canal sem retransmissão)
    if (this.syncScheduler.shouldSend(dt) && this.net.hasConnectedPeers()) {
      const stateMsg = createStateMessage(local.id, local.getStateSnapshot());
      this.net.broadcastState(stateMsg);
    }

    // Medição leve de ping a cada 2 segundos
    this._pingTimer += dt;
    if (this._pingTimer >= 2) {
      this._pingTimer = 0;
      if (this.net.hasConnectedPeers()) {
        this.net.broadcastEvent({ type: MSG.PING, t: performance.now() });
      }
    }
  }

  _performLocalShot() {
    const local = this.localPlayer;
    this.audio.playShoot(true);
    local.triggerRecoil(this.weapon.config.recoilKick);

    // Origem no olho + direção da câmera
    this._syncCamera();
    const origin = local.getEyePosition();
    const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);

    // Alvos vivos (cilindros dos adversários)
    const targetMeshes = [];
    for (const p of this.players.values()) {
      if (!p.isLocal && p.alive && p.hitMesh) {
        targetMeshes.push(p.hitMesh);
      }
    }

    const hit = this.weapon.performHitscan(
      origin,
      direction,
      this.world.getSolidMeshes(),
      targetMeshes
    );

    // Origem visual do tracer ligeiramente à direita/abaixo (boca da arma)
    const muzzleOffset = new THREE.Vector3(0.16, -0.12, -0.45).applyQuaternion(this.camera.quaternion);
    const tracerStart = origin.clone().add(muzzleOffset);
    this.world.addTracer(tracerStart, hit.hitPoint, 0xfef08a, this.weapon.config.tracerDuration);

    const shotMsg = createShotMessage(local.id, tracerStart, hit.hitPoint, hit.hitPlayerId);
    this.net.broadcastEvent(shotMsg);

    // Se somos o host, aplicamos dano autoritativamente agora
    if (this.isHost && hit.hitPlayerId) {
      this._hostProcessHit(local.id, hit.hitPlayerId, this.weapon.config.damage);
    }
  }

  _updateRemotePlayers(nowMs, dt) {
    for (const p of this.players.values()) {
      if (p.isLocal) continue;
      const sampled = this.interpolator.sample(p.id, nowMs);
      if (sampled) {
        p.x = sampled.x;
        p.y = sampled.y;
        p.z = sampled.z;
        p.yaw = sampled.yaw;
        p.pitch = sampled.pitch;
      }
      p.updateVisuals(dt, false);
    }
  }

  _syncCamera() {
    const local = this.localPlayer;
    if (!local) return;
    this.camera.position.set(local.x, local.y + PLAYER.EYE_HEIGHT, local.z);
    this.camera.rotation.y = local.yaw;
    this.camera.rotation.x = local.pitch;
    this.camera.rotation.z = 0;
  }
}
