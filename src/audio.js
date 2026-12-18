// Motor de áudio híbrido ultraleve:
// - SFX reais CC0 (< 90 KB no total) decodificados 1x em AudioBuffer com fallback sintetizado
// - Música CC0 via HTMLAudioElement em streaming (preload="none", zero impacto no FPS)

const SFX_FILES = {
  smg: './audio/smg.mp3',
  shotgun: './audio/shotgun.mp3',
  shotgun_body: './audio/shotgun_body.mp3',
  rifle: './audio/rifle.mp3',
  ak47: './audio/ak47.wav',
  pistol: './audio/pistol.mp3',
  sniper: './audio/sniper.mp3',
  silenced: './audio/silenced.wav',
  reload: './audio/reload.mp3',
  switch: './audio/switch.mp3',
  explosion: './audio/explosion.mp3',
  melee_hit: './audio/melee_hit.wav',
  melee_swing: './audio/melee_swing.mp3',
  hitmarker: './audio/hitmarker.mp3',
  chainsaw: './audio/chainsaw.mp3',
  bounce: './audio/bounce.wav',
  flame: './audio/flame.wav',
  rocket_launch: './audio/rocket_launch.wav',
  grenade_launcher: './audio/grenade_launcher.mp3',
  crossbow: './audio/crossbow.mp3',
  railgun: './audio/railgun.mp3',
  wind: './audio/wind.mp3',
  flashbang: './audio/flashbang.mp3',
  throw: './audio/throw.mp3',
  empty: './audio/empty.mp3',
  damage: './audio/damage.mp3',
  death: './audio/death.mp3',
  respawn: './audio/respawn.mp3',
  melee_skill: './audio/melee_skill.mp3',
  teleport: './audio/teleport.wav',
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.buffers = new Map();
    this._loadingStarted = false;

    // Música de fundo sob demanda (streaming leve) e controle separado de SFX/Música
    this.masterVolume = 0.8;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this._inMatchMusic = false;
    this.listenerPos = { x: 0, y: 0, z: 0 };
    this.listenerYaw = 0;
    this._spatialGain = 1;
    this._spatialPan = 0;
    this.musicEl = new Audio('./audio/music.mp3');
    this.musicEl.loop = true;
    this.musicEl.preload = 'none';
    this.musicEl.volume = 0.22 * this.masterVolume;
  }

  setListener(pos, yaw = 0) {
    if (!pos) return;
    this.listenerPos.x = pos.x || 0;
    this.listenerPos.y = pos.y || 0;
    this.listenerPos.z = pos.z || 0;
    if (Number.isFinite(yaw)) this.listenerYaw = yaw;
  }

  // Atenuação de áudio por distância: quanto mais perto da fonte maior, mais longe menor (até 0 em maxDist)
  computeDistanceGain(sourcePos, refDist = 5, maxDist = 80) {
    if (!sourcePos || !Number.isFinite(sourcePos.x) || !Number.isFinite(sourcePos.z)) return 1;
    const dx = sourcePos.x - this.listenerPos.x;
    const dy = (sourcePos.y ?? this.listenerPos.y) - this.listenerPos.y;
    const dz = sourcePos.z - this.listenerPos.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist <= refDist) return 1;
    if (dist >= maxDist) return 0;
    const t = (dist - refDist) / Math.max(1, maxDist - refDist);
    return Math.max(0, Math.pow(1 - t, 1.75));
  }

  computeStereoPan(sourcePos) {
    if (!sourcePos || !Number.isFinite(sourcePos.x) || !Number.isFinite(sourcePos.z)) return 0;
    const dx = sourcePos.x - this.listenerPos.x;
    const dz = sourcePos.z - this.listenerPos.z;
    const horiz = Math.hypot(dx, dz);
    if (horiz < 0.25) return 0;
    const rightX = Math.cos(this.listenerYaw);
    const rightZ = -Math.sin(this.listenerYaw);
    const pan = (dx * rightX + dz * rightZ) / horiz;
    return Math.max(-0.85, Math.min(0.85, pan));
  }

  _withSpatial(sourcePos, refDist, maxDist, fn) {
    if (!sourcePos) {
      fn();
      return;
    }
    const gain = this.computeDistanceGain(sourcePos, refDist, maxDist);
    if (gain <= 0.005) return;
    const prevGain = this._spatialGain;
    const prevPan = this._spatialPan;
    this._spatialGain = gain;
    this._spatialPan = this.computeStereoPan(sourcePos);
    try {
      fn();
    } finally {
      this._spatialGain = prevGain;
      this._spatialPan = prevPan;
    }
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = Boolean(enabled);
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    if (this.musicEnabled) {
      if (this._inMatchMusic) this.musicEl.play().catch(() => {});
    } else {
      this.musicEl.pause();
    }
    return this.musicEnabled;
  }

  setMasterVolume(vol) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    const baseMusic = this._inMatchMusic ? 0.18 : 0.26;
    this.musicEl.volume = baseMusic * this.masterVolume;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this._createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this._loadingStarted) {
      this._loadingStarted = true;
      this._preloadSamples();
    }
    return this.ctx;
  }

  async _preloadSamples() {
    const ctx = this.ctx;
    if (!ctx) return;

    await Promise.all(
      Object.entries(SFX_FILES).map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          const decoded = await ctx.decodeAudioData(arr);
          this.buffers.set(key, decoded);
        } catch (_) {
          // Fallback sintetizado assume automaticamente se não carregar
        }
      })
    );
  }

  _playSample(key, volume = 0.5, playbackRate = 1) {
    if (!this.sfxEnabled) return true;
    const effectiveVol = volume * 0.9 * this.masterVolume * this._spatialGain;
    if (effectiveVol <= 0.002) return true;
    const ctx = this._ensureContext();
    if (!ctx) return false;
    const buffer = this.buffers.get(key);
    if (!buffer) return false;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = playbackRate;

    const gain = ctx.createGain();
    gain.gain.value = effectiveVol;

    src.connect(gain);
    if (Math.abs(this._spatialPan) > 0.02 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = this._spatialPan;
      gain.connect(panner);
      panner.connect(ctx.destination);
    } else {
      gain.connect(ctx.destination);
    }
    src.start(0);
    return true;
  }

  startMusic(inMatch = false) {
    this._ensureContext();
    this._inMatchMusic = inMatch;
    this.musicEl.volume = (inMatch ? 0.18 : 0.26) * this.masterVolume;
    if (this.musicEnabled) {
      this.musicEl.play().catch(() => {});
    }
  }

  stopMusic() {
    this.musicEl.pause();
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this.musicEl.play().catch(() => {});
    } else {
      this.musicEl.pause();
    }
    return this.musicEnabled;
  }

  _createNoiseBuffer(ctx) {
    const length = ctx.sampleRate * 0.35;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  playShoot(isLocal = true, profile = 'smg', sourcePos = null) {
    if (!this.sfxEnabled) return;
    if (!isLocal && sourcePos) {
      const refDist = profile === 'silenced' ? 3 : (profile === 'sniper' || profile === 'rocket' || profile === 'railgun') ? 10 : 6;
      const maxDist = profile === 'silenced' ? 38 : (profile === 'sniper' || profile === 'rocket' || profile === 'railgun') ? 115 : 85;
      this._withSpatial(sourcePos, refDist, maxDist, () => this.playShoot(true, profile, null));
      return;
    }
    const jitter = 0.96 + Math.random() * 0.08;
    const vol = isLocal ? 0.62 : 0.28;

    if (profile === 'rocket') {
      this._playRocketLaunch(isLocal);
      return;
    }
    if (profile === 'wind') {
      this.playWindBurst(isLocal);
      return;
    }
    if (profile === 'flamethrower') {
      this._playFlameBurst(isLocal);
      return;
    }
    if (profile === 'grenade_launcher') {
      this._playGrenadeLauncher(isLocal);
      return;
    }
    if (profile === 'crossbow') {
      this._playCrossbow(isLocal);
      return;
    }
    if (profile === 'railgun') {
      this._playRailgun(isLocal);
      return;
    }
    if (profile === 'silenced') {
      this._playSample('silenced', vol * 0.52, jitter * 1.65);
      this._playSilencedShot(isLocal);
      return;
    }
    if (profile === 'ak47') {
      this._playAk47(isLocal, vol, jitter);
      return;
    }
    if (profile === 'throwing_knives') {
      this.playMeleeSwing(false);
      return;
    }
    if (profile === 'shotgun') {
      const crack = this._playSample('shotgun', vol, jitter);
      const body = this._playSample('shotgun_body', vol * 0.78, jitter * 0.86);
      if (crack || body) return;
    }
    if (this._playSample(profile, vol, jitter)) {
      return;
    }

    // Fallback sintetizado caso o sample ainda esteja carregando
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseVol = (isLocal ? 0.22 : 0.1) * this._spatialGain;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = profile === 'shotgun' ? 'lowpass' : 'bandpass';
    filter.frequency.setValueAtTime(profile === 'rifle' ? 1500 : 1100, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(baseVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (profile === 'shotgun' ? 0.22 : 0.09));

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.24);
  }

  playReload() {
    if (!this.sfxEnabled) return;
    if (this._playSample('reload', 0.45, 1)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._click(ctx, now, 600, 0.08);
    this._click(ctx, now + 0.18, 900, 0.08);
  }

  playWeaponSwitch() {
    if (!this.sfxEnabled) return;
    if (this._playSample('switch', 0.35, 1.05)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    this._click(ctx, ctx.currentTime, 480, 0.07);
  }

  playMeleeSwing(heavy = false, sourcePos = null) {
    if (!this.sfxEnabled) return;
    if (sourcePos) {
      this._withSpatial(sourcePos, 4, 30, () => this.playMeleeSwing(heavy, null));
      return;
    }
    if (this._playSample('melee_swing', heavy ? 0.55 : 0.4, heavy ? 0.82 : 1.05)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = (heavy ? 0.36 : 0.24) * this.masterVolume * this._spatialGain;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(heavy ? 450 : 950, now);
    filter.frequency.exponentialRampToValueAtTime(heavy ? 180 : 340, now + (heavy ? 0.22 : 0.12));

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.24 : 0.14));

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.25);
  }

  playMeleeHit(heavy = false) {
    if (!this.sfxEnabled) return;
    const nowMs = performance.now();
    if (nowMs - (this._lastMeleeHitAt || 0) < 800) return;
    this._lastMeleeHitAt = nowMs;
    if (this._playSample('melee_hit', heavy ? 0.5 : 0.36, heavy ? 0.85 : 1.0)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = (heavy ? 0.48 : 0.32) * this.masterVolume;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 150 : 260, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.14);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playMeleeSkill(sourcePos = null) {
    if (!this.sfxEnabled) return;
    if (sourcePos) {
      this._withSpatial(sourcePos, 5, 42, () => this.playMeleeSkill(null));
      return;
    }
    if (this._playSample('melee_skill', 0.55, 1.05)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = 0.3 * this.masterVolume * this._spatialGain;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playThrow(sourcePos = null) {
    if (!this.sfxEnabled) return;
    if (sourcePos) {
      this._withSpatial(sourcePos, 4, 36, () => this.playThrow(null));
      return;
    }
    if (this._playSample('throw', 0.45, 1.1)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = 0.22 * this.masterVolume * this._spatialGain;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.11);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.14);
  }

  playBounce(sourcePos = null) {
    if (!this.sfxEnabled) return;
    if (sourcePos) {
      this._withSpatial(sourcePos, 4, 32, () => this.playBounce(null));
      return;
    }
    if (this._playSample('bounce', 0.45, 0.96 + Math.random() * 0.08)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    this._click(ctx, ctx.currentTime, 380, 0.08 * this.masterVolume * this._spatialGain);
  }

  playFlashbang(intensity = 1, sourcePos = null) {
    if (!this.sfxEnabled) return;
    if (sourcePos) {
      this._withSpatial(sourcePos, 8, 70, () => this.playFlashbang(intensity, null));
      return;
    }
    if (this._playSample('flashbang', 0.65 * Math.max(0.25, intensity), 1.0)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = 0.4 * Math.max(0.2, intensity) * this.masterVolume * this._spatialGain;

    // Estalo seco inicial
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1800, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(vol, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.18);

    // Zumbido agudo característico da flashbang
    if (intensity > 0.35) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(3600, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11 * intensity * this.masterVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 2.0 * intensity);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.1 * intensity);
    }
  }

  _playFlameBurst(isLocal) {
    if (this._playSample('flame', isLocal ? 0.48 : 0.22, 0.94 + Math.random() * 0.12)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = (isLocal ? 0.24 : 0.11) * this.masterVolume;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340 + Math.random() * 140, now);
    filter.Q.setValueAtTime(1.1, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.14);
  }

  _playGrenadeLauncher(isLocal) {
    if (this._playSample('grenade_launcher', isLocal ? 0.6 : 0.28, 0.96 + Math.random() * 0.08)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = (isLocal ? 0.52 : 0.24) * this.masterVolume;

    // Clássico "THOOMP" grave de lança-granadas
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  _playCrossbow(isLocal) {
    if (this._playSample('crossbow', isLocal ? 0.55 : 0.24, 0.96 + Math.random() * 0.08)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = (isLocal ? 0.34 : 0.14) * this.masterVolume;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.11);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  _playRailgun(isLocal) {
    if (this._playSample('railgun', isLocal ? 0.6 : 0.28, 0.98 + Math.random() * 0.04)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = (isLocal ? 0.48 : 0.22) * this.masterVolume;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.26);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.29);
  }

  _playAk47(isLocal, vol, jitter) {
    this._playSample('ak47', vol * 1.15, jitter * 0.94);
    this._playSample('rifle', vol * 0.52, jitter * 0.84);
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const punchVol = (isLocal ? 0.34 : 0.14) * this.masterVolume;

    // Impacto grave de 7.62mm + estalo metálico imponente
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.11);
    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(punchVol, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1350, now);
    filter.Q.setValueAtTime(0.9, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(punchVol * 0.85, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.1);
  }

  _playSilencedShot(isLocal) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = (isLocal ? 0.36 : 0.14) * this.masterVolume;

    // Sopro agudo característico de silenciador + clique metálico seco
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3200, now);
    filter.frequency.exponentialRampToValueAtTime(2100, now + 0.055);
    filter.Q.setValueAtTime(1.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.075);

    const ping = ctx.createOscillator();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(2400, now);
    ping.frequency.exponentialRampToValueAtTime(950, now + 0.032);
    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(vol * 0.45, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    ping.connect(pGain);
    pGain.connect(ctx.destination);
    ping.start(now);
    ping.stop(now + 0.04);
  }

  _playRocketLaunch(isLocal) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = (isLocal ? 0.58 : 0.26) * this.masterVolume;

    // 1. Ignição / saída do tubo (thump grave)
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(vol * 0.95, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);

    // 2. Propulsão do foguete ("whoosh" longo com subida de pressão e cauda)
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(1650, now + 0.12);
    bp.frequency.exponentialRampToValueAtTime(280, now + 0.56);
    bp.Q.setValueAtTime(0.75, now);
    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.02, now);
    wGain.gain.linearRampToValueAtTime(vol * 1.1, now + 0.05);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    whoosh.connect(bp);
    bp.connect(wGain);
    wGain.connect(ctx.destination);
    whoosh.start(now);
    whoosh.stop(now + 0.6);

    // 3. Sub-ronco grave da turbina/propulsor do foguete
    const rumble = ctx.createBufferSource();
    rumble.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, now);
    lp.frequency.exponentialRampToValueAtTime(110, now + 0.5);
    const rGain = ctx.createGain();
    rGain.gain.setValueAtTime(vol * 0.85, now);
    rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    rumble.connect(lp);
    lp.connect(rGain);
    rGain.connect(ctx.destination);
    rumble.start(now);
    rumble.stop(now + 0.54);
  }

  playWindBurst(isNear = true, impact = false, sourcePos = null) {
    if (!this.sfxEnabled) return;
    if (sourcePos) {
      this._withSpatial(sourcePos, 6, 70, () => this.playWindBurst(true, impact, null));
      return;
    }
    if (this._playSample('wind', isNear ? 0.55 : 0.24, impact ? 0.85 : 1.05)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = impact ? 0.32 : 0.19;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(impact ? 1200 : 1800, now);
    filter.frequency.exponentialRampToValueAtTime(impact ? 250 : 680, now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime((isNear ? 0.55 : 0.19) * this.masterVolume * this._spatialGain, now);
    gain.gain.linearRampToValueAtTime(0, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration);
  }

  updateHurricane(vortex, listener, dt) {
    let wind = this._hurricaneAudio;
    if (!vortex || !listener || !this.sfxEnabled || this.masterVolume === 0) {
      if (!wind) return;
      const now = this.ctx.currentTime;
      wind.gain.gain.setTargetAtTime(0, now, 0.06);
      wind.noise.stop(now + 0.25);
      this._hurricaneAudio = null;
      return;
    }
    if (!wind) {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 0.65;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.onended = () => { noise.disconnect(); filter.disconnect(); gain.disconnect(); };
      noise.start();
      this._hurricaneAudio = wind = { noise, filter, gain, untilUpdate: 0 };
    }
    wind.untilUpdate -= dt;
    if (wind.untilUpdate > 0) return;
    wind.untilUpdate = 0.12;
    const now = this.ctx.currentTime;
    const distance = Math.hypot(listener.x - vortex.x, listener.z - vortex.z);
    const near = Math.max(0, 1 - distance / (vortex.radius * 1.7));
    const gust = 0.84 + Math.sin(now * 2.6) * 0.12 + Math.sin(now * 4.3) * 0.04;
    wind.gain.gain.setTargetAtTime(this.masterVolume * (0.08 + near * 0.95) * gust, now, 0.09);
    wind.filter.frequency.setTargetAtTime(270 + near * 260 + gust * 130, now, 0.13);
  }

  playExplosion(isNear = true, sourcePos = null) {
    if (!this.sfxEnabled) return;
    if (sourcePos) {
      this._withSpatial(sourcePos, 10, 120, () => this.playExplosion(true, null));
      return;
    }
    if (this._playSample('explosion', isNear ? 0.78 : 0.36, 0.92 + Math.random() * 0.12)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = (isNear ? 0.95 : 0.45) * this.masterVolume * this._spatialGain;

    // 1. Estalo inicial explosivo (punch agudo/médio)
    const crack = ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1400, now);
    hp.Q.value = 0.6;
    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(vol * 1.15, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    crack.connect(hp);
    hp.connect(crackGain);
    crackGain.connect(ctx.destination);
    crack.start(now);
    crack.stop(now + 0.15);

    // 2. Estrondo grave encorpado (rumble longo)
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(950, now);
    lp.frequency.exponentialRampToValueAtTime(65, now + 0.55);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol * 1.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    noise.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.6);

    // 3. Sub-bass pesado de impacto (120 Hz -> 20 Hz)
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(20, now + 0.45);
    const oscLp = ctx.createBiquadFilter();
    oscLp.type = 'lowpass';
    oscLp.frequency.value = 180;
    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(vol * 1.4, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(oscLp);
    oscLp.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  playHitmarker(isHead = false) {
    if (!this.sfxEnabled) return;
    const nowMs = performance.now();
    if (nowMs - (this._lastHitmarkerAt || 0) < 800) return;
    this._lastHitmarkerAt = nowMs;
    if (this._playSample('hitmarker', isHead ? 0.55 : 0.38, isHead ? 1.35 : 1.0)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Tick/Dink agudo de confirmação de acerto (metálico forte em headshot!)
    const osc = ctx.createOscillator();
    osc.type = isHead ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isHead ? 2800 : 1900, now);
    osc.frequency.exponentialRampToValueAtTime(isHead ? 1300 : 950, now + (isHead ? 0.1 : 0.055));

    const gain = ctx.createGain();
    gain.gain.setValueAtTime((isHead ? 0.32 : 0.22) * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isHead ? 0.11 : 0.06));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (isHead ? 0.12 : 0.065));

    // 2. Impacto seco corporal ("thwack") confirmando que o adversário tomou dano
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'sawtooth';
    bodyOsc.frequency.setValueAtTime(isHead ? 420 : 210, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(75, now + 0.075);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime((isHead ? 0.24 : 0.18) * this.masterVolume, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.09);
  }

  playDamage() {
    if (!this.sfxEnabled) return;
    if (this._playSample('damage', 0.48, 0.95 + Math.random() * 0.1)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playEmptyClick() {
    if (!this.sfxEnabled) return;
    if (this._playSample('empty', 0.42, 1.0)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    this._click(ctx, ctx.currentTime, 1200, 0.06);
  }

  playDeath() {
    if (!this.sfxEnabled) return;
    if (this._playSample('death', 0.55, 0.95)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.4);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  playRespawn() {
    if (!this.sfxEnabled) return;
    if (this._playSample('respawn', 0.4, 1.0)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.18);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playTeleport(isLocal = true, sourcePos = null) {
    if (!this.sfxEnabled) return;
    if (!isLocal && sourcePos) {
      this._withSpatial(sourcePos, 6, 55, () => this.playTeleport(true, null));
      return;
    }
    if (this._playSample('teleport', isLocal ? 0.48 : 0.24, 0.98 + Math.random() * 0.05)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.28);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime((isLocal ? 0.16 : 0.08) * this.masterVolume * this._spatialGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  playChainsaw(isSkill = false, sourcePos = null) {
    if (!this.sfxEnabled) return;
    if (sourcePos) {
      this._withSpatial(sourcePos, 5, 45, () => this.playChainsaw(isSkill, null));
      return;
    }
    if (this._playSample('chainsaw', isSkill ? 0.62 : 0.45, isSkill ? 1.2 : 0.96 + Math.random() * 0.08)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = isSkill ? 0.24 : 0.12;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isSkill ? 145 : 108, now);
    osc.frequency.linearRampToValueAtTime(isSkill ? 215 : 132, now + dur * 0.6);
    osc.frequency.linearRampToValueAtTime(92, now + dur);

    const osc2 = ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(isSkill ? 290 : 216, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isSkill ? 900 : 620, now);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14 * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  }

  _click(ctx, time, freq, vol) {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.035);
  }
}
