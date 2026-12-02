// Entidade de jogador (local e remoto).
// Geometria primitiva (cilindro + arma) isolada em métodos dedicados para facilitar troca por modelos 3D no futuro.

import * as THREE from 'three';
import { PLAYER } from './config.js';

export class Player {
  constructor({ id, name, isLocal = false, color = 0x3b82f6, spawnIndex = 0 }) {
    this.id = id;
    this.name = name;
    this.isLocal = isLocal;
    this.color = color;
    this.spawnIndex = spawnIndex;

    // Estado físico
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.grounded = true;

    // Estado de combate
    this.health = PLAYER.MAX_HEALTH;
    this.alive = true;
    this.respawnTimer = 0;
    this.kills = 0;
    this.deaths = 0;

    // Feedback visual de recuo/dano
    this.recoilOffset = 0;
    this.hitFlashTimer = 0;

    // Representação 3D (somente jogadores remotos têm corpo na cena; local tem viewmodel na câmera)
    this.meshGroup = null;
    this.hitMesh = null;
    this.bodyMaterial = null;
    this.remoteWeaponPivot = null;
    this.viewmodel = null;

    if (!this.isLocal) {
      this._createBodyMesh();
    }
  }

  _createBodyMesh() {
    this.meshGroup = new THREE.Group();

    const bodyGeo = new THREE.CylinderGeometry(PLAYER.RADIUS, PLAYER.RADIUS, PLAYER.HEIGHT, 20);
    this.bodyMaterial = new THREE.MeshLambertMaterial({ color: this.color });
    const bodyMesh = new THREE.Mesh(bodyGeo, this.bodyMaterial);
    bodyMesh.position.y = PLAYER.HEIGHT / 2;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    bodyMesh.userData.playerId = this.id;

    // Visor frontal para indicar direção da mira
    const visorGeo = new THREE.BoxGeometry(0.36, 0.14, 0.12);
    const visorMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, PLAYER.EYE_HEIGHT - 0.04, -PLAYER.RADIUS + 0.02);
    visor.userData.playerId = this.id;

    // Arma primitiva em terceira pessoa
    this.remoteWeaponPivot = new THREE.Group();
    this.remoteWeaponPivot.position.set(0.28, PLAYER.EYE_HEIGHT - 0.25, -0.15);

    const gunMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.55), gunMat);
    gunBody.position.set(0, 0, -0.22);
    gunBody.castShadow = true;
    this.remoteWeaponPivot.add(gunBody);

    this.meshGroup.add(bodyMesh, visor, this.remoteWeaponPivot);
    this.hitMesh = bodyMesh;
  }

  createViewmodel() {
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const accentMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    const barrelMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.45), bodyMat);
    receiver.position.set(0, 0, 0);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 10), barrelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.34);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.07), accentMat);
    mag.position.set(0, -0.11, -0.06);
    mag.rotation.x = 0.15;

    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.03), accentMat);
    sight.position.set(0, 0.07, -0.15);

    group.add(receiver, barrel, mag, sight);
    group.position.set(0.24, -0.22, -0.42);
    this.viewmodel = group;
    return group;
  }

  spawnAt(spawnPoint) {
    this.x = spawnPoint.x;
    this.y = spawnPoint.y;
    this.z = spawnPoint.z;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.yaw = spawnPoint.yaw ?? 0;
    this.pitch = 0;
    this.grounded = true;
    this.health = PLAYER.MAX_HEALTH;
    this.alive = true;
    this.respawnTimer = 0;
    this.syncVisuals();
  }

  setAlive(alive) {
    this.alive = alive;
    if (this.meshGroup) {
      this.meshGroup.visible = alive;
    }
    if (this.viewmodel) {
      this.viewmodel.visible = alive;
    }
  }

  triggerHitFlash() {
    this.hitFlashTimer = 0.12;
  }

  triggerRecoil(amount) {
    this.recoilOffset = Math.min(0.08, this.recoilOffset + amount);
  }

  updateVisuals(dt, isReloading = false) {
    if (this.viewmodel) {
      this.recoilOffset = Math.max(0, this.recoilOffset - dt * 0.25);
      const reloadDrop = isReloading ? -0.12 : 0;
      const reloadTilt = isReloading ? -0.45 : 0;
      this.viewmodel.position.z = -0.42 + this.recoilOffset;
      this.viewmodel.position.y += (-0.22 + reloadDrop - this.viewmodel.position.y) * Math.min(1, dt * 12);
      this.viewmodel.rotation.x += (reloadTilt - this.viewmodel.rotation.x) * Math.min(1, dt * 12);
    }

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= dt;
      if (this.bodyMaterial) {
        this.bodyMaterial.color.setHex(this.hitFlashTimer > 0 ? 0xffffff : this.color);
      }
    }

    this.syncVisuals();
  }

  syncVisuals() {
    if (!this.meshGroup) return;
    this.meshGroup.visible = this.alive;
    this.meshGroup.position.set(this.x, this.y, this.z);
    this.meshGroup.rotation.y = this.yaw;
    if (this.remoteWeaponPivot) {
      this.remoteWeaponPivot.rotation.x = this.pitch;
    }
  }

  getEyePosition() {
    return new THREE.Vector3(this.x, this.y + PLAYER.EYE_HEIGHT, this.z);
  }

  getStateSnapshot() {
    return {
      x: this.x,
      y: this.y,
      z: this.z,
      vx: this.vx,
      vy: this.vy,
      vz: this.vz,
      yaw: this.yaw,
      pitch: this.pitch,
    };
  }
}
