// Controle de Menu, HUD, placar, avisos de eliminação e overlays.

export class UI {
  constructor() {
    this.el = {
      menuScreen: document.getElementById('menu-screen'),
      playerName: document.getElementById('player-name'),
      roomCodeInput: document.getElementById('room-code-input'),
      btnCreate: document.getElementById('btn-create'),
      btnJoin: document.getElementById('btn-join'),
      menuStatus: document.getElementById('menu-status'),

      hud: document.getElementById('hud'),
      damageFlash: document.getElementById('damage-flash'),
      hudRoomCode: document.getElementById('hud-room-code'),
      btnCopyCode: document.getElementById('btn-copy-code'),
      hudNetStatus: document.getElementById('hud-net-status'),
      killFeed: document.getElementById('kill-feed'),
      hitmarker: document.getElementById('hitmarker'),

      healthVal: document.getElementById('hud-health-val'),
      healthBar: document.getElementById('hud-health-bar'),
      weaponName: document.getElementById('hud-weapon-name'),
      weaponSlots: document.getElementById('hud-weapon-slots'),
      ammo: document.getElementById('hud-ammo'),
      reloadWrap: document.getElementById('hud-reload-wrap'),
      reloadBar: document.getElementById('hud-reload-bar'),

      skinSelector: document.getElementById('skin-selector'),
      weaponSelector: document.getElementById('weapon-selector'),

      deathOverlay: document.getElementById('death-overlay'),
      deathBy: document.getElementById('death-by'),
      respawnCountdown: document.getElementById('respawn-countdown'),

      pauseOverlay: document.getElementById('pause-overlay'),
      pauseRoomCode: document.getElementById('pause-room-code'),
      btnResume: document.getElementById('btn-resume'),
      btnToggleMusic: document.getElementById('btn-toggle-music'),
      btnCopyLink: document.getElementById('btn-copy-link'),
      btnLeave: document.getElementById('btn-leave'),
      pauseFeedback: document.getElementById('pause-feedback'),

      scoreboard: document.getElementById('scoreboard'),
      scoreboardBody: document.getElementById('scoreboard-body'),
    };

    this._hitmarkerTimeout = null;
    this._damageFlashTimeout = null;
    this._currentRoomCode = '';
    this.selectedSkin = 'urbano';
    this.selectedWeapon = 'smg';

    this._bindSelectors();

    // Preenche código automaticamente se veio na URL (?sala=XXXXXX)
    const params = new URLSearchParams(window.location.search);
    const codeFromUrl = params.get('sala');
    if (codeFromUrl) {
      this.el.roomCodeInput.value = codeFromUrl.toUpperCase();
    }
  }

  _bindSelectors() {
    this.el.skinSelector?.addEventListener('click', (e) => {
      const card = e.target.closest('[data-skin]');
      if (!card) return;
      this.selectedSkin = card.dataset.skin;
      for (const btn of this.el.skinSelector.querySelectorAll('.option-card')) {
        btn.classList.toggle('selected', btn === card);
      }
    });

    this.el.weaponSelector?.addEventListener('click', (e) => {
      const card = e.target.closest('[data-weapon]');
      if (!card) return;
      this.selectedWeapon = card.dataset.weapon;
      for (const btn of this.el.weaponSelector.querySelectorAll('.option-card')) {
        btn.classList.toggle('selected', btn === card);
      }
    });
  }

  bindCallbacks({ onCreateRoom, onJoinRoom, onResume, onLeave, onToggleMusic }) {
    this.el.btnCreate.addEventListener('click', () => {
      onCreateRoom({
        name: this.getPlayerName(),
        skinId: this.selectedSkin,
        weaponId: this.selectedWeapon,
      });
    });

    this.el.btnJoin.addEventListener('click', () => {
      const code = this.el.roomCodeInput.value.trim().toUpperCase();
      onJoinRoom({
        name: this.getPlayerName(),
        skinId: this.selectedSkin,
        weaponId: this.selectedWeapon,
        code,
      });
    });

    this.el.roomCodeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const code = this.el.roomCodeInput.value.trim().toUpperCase();
        onJoinRoom({
          name: this.getPlayerName(),
          skinId: this.selectedSkin,
          weaponId: this.selectedWeapon,
          code,
        });
      }
    });

    this.el.btnResume.addEventListener('click', () => onResume());
    this.el.btnLeave.addEventListener('click', () => onLeave());
    this.el.btnToggleMusic?.addEventListener('click', () => onToggleMusic && onToggleMusic());

    this.el.btnCopyCode.addEventListener('click', () => {
      this._copyText(this._currentRoomCode, this.el.btnCopyCode, 'Copiado!');
    });

    this.el.btnCopyLink.addEventListener('click', () => {
      const url = `${window.location.origin}${window.location.pathname}?sala=${this._currentRoomCode}`;
      this._copyText(url, this.el.pauseFeedback, 'Link copiado!');
    });
  }

  getPlayerName() {
    const raw = this.el.playerName.value.trim();
    return raw || 'Jogador';
  }

  setMenuBusy(busy, message = '', isError = false) {
    this.el.btnCreate.disabled = busy;
    this.el.btnJoin.disabled = busy;
    this.el.menuStatus.textContent = message;
    this.el.menuStatus.classList.toggle('error', isError);
  }

  showMenu() {
    this.el.menuScreen.classList.remove('hidden');
    this.el.hud.classList.add('hidden');
    this.el.pauseOverlay.classList.add('hidden');
    this.el.deathOverlay.classList.add('hidden');
    this.el.scoreboard.classList.add('hidden');
  }

  showGame(roomCode, weaponConfig) {
    this._currentRoomCode = roomCode;
    this.el.hudRoomCode.textContent = roomCode;
    this.el.pauseRoomCode.textContent = roomCode;
    this.setActiveWeapon(weaponConfig);
    this.el.menuScreen.classList.add('hidden');
    this.el.hud.classList.remove('hidden');
    this.el.deathOverlay.classList.add('hidden');
  }

  setActiveWeapon(weaponConfig) {
    this.el.weaponName.textContent = weaponConfig.name;
    if (this.el.weaponSlots) {
      for (const el of this.el.weaponSlots.querySelectorAll('.w-slot')) {
        el.classList.toggle('active', Number(el.dataset.slot) === weaponConfig.slot);
      }
    }
  }

  setMusicEnabled(enabled) {
    if (this.el.btnToggleMusic) {
      this.el.btnToggleMusic.textContent = enabled ? 'Música: Ligada (M)' : 'Música: Desligada (M)';
    }
  }

  setPaused(paused) {
    this.el.pauseOverlay.classList.toggle('hidden', !paused);
    if (!paused) {
      this.el.pauseFeedback.textContent = '';
    }
  }

  setNetworkStatus(text) {
    this.el.hudNetStatus.textContent = text;
  }

  updateHealth(health, maxHealth = 100) {
    const clamped = Math.max(0, Math.round(health));
    const pct = (clamped / maxHealth) * 100;
    this.el.healthVal.textContent = clamped;
    this.el.healthBar.style.width = `${pct}%`;

    if (pct > 50) {
      this.el.healthBar.style.background = '#22c55e';
    } else if (pct > 25) {
      this.el.healthBar.style.background = '#f59e0b';
    } else {
      this.el.healthBar.style.background = '#ef4444';
    }
  }

  updateWeapon(ammo, reloading, reloadProgress = 0) {
    this.el.ammo.textContent = ammo;
    this.el.reloadWrap.classList.toggle('hidden', !reloading);
    if (reloading) {
      this.el.reloadBar.style.width = `${Math.min(100, reloadProgress * 100)}%`;
    }
  }

  showHitmarker() {
    this.el.hitmarker.classList.remove('hidden');
    clearTimeout(this._hitmarkerTimeout);
    this._hitmarkerTimeout = setTimeout(() => {
      this.el.hitmarker.classList.add('hidden');
    }, 90);
  }

  showDamageFlash() {
    this.el.damageFlash.classList.add('active');
    clearTimeout(this._damageFlashTimeout);
    this._damageFlashTimeout = setTimeout(() => {
      this.el.damageFlash.classList.remove('active');
    }, 150);
  }

  setDeathState(dead, killerName = '', countdown = 0) {
    this.el.deathOverlay.classList.toggle('hidden', !dead);
    if (dead) {
      this.el.deathBy.textContent = killerName ? `Eliminado por ${killerName}` : '';
      this.el.respawnCountdown.textContent = Math.max(0, countdown).toFixed(1);
    }
  }

  updateRespawnCountdown(countdown) {
    this.el.respawnCountdown.textContent = Math.max(0, countdown).toFixed(1);
  }

  addKillFeed(killerName, victimName) {
    const item = document.createElement('div');
    item.className = 'kill-item';
    item.textContent = `${killerName} eliminou ${victimName}`;
    this.el.killFeed.prepend(item);

    setTimeout(() => {
      item.remove();
    }, 4500);
  }

  setScoreboardVisible(visible) {
    this.el.scoreboard.classList.toggle('hidden', !visible);
  }

  updateScoreboard(players, localId) {
    const sorted = [...players].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
    this.el.scoreboardBody.innerHTML = '';

    for (const p of sorted) {
      const tr = document.createElement('tr');
      if (p.id === localId) tr.className = 'local-row';

      const tdName = document.createElement('td');
      tdName.textContent = p.id === localId ? `${p.name} (você)` : p.name;

      const tdKills = document.createElement('td');
      tdKills.textContent = p.kills;

      const tdDeaths = document.createElement('td');
      tdDeaths.textContent = p.deaths;

      tr.append(tdName, tdKills, tdDeaths);
      this.el.scoreboardBody.appendChild(tr);
    }
  }

  _copyText(text, targetEl, feedback) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(() => {
      const prev = targetEl.textContent;
      targetEl.textContent = feedback;
      setTimeout(() => {
        targetEl.textContent = prev === feedback ? '' : prev;
      }, 1500);
    }).catch(() => {});
  }
}
