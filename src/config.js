// Centralização de todos os atributos modificáveis do jogo.
// Estruturado para facilitar balanceamento e futuras expansões (novas armas, skins, mapas, modos).

export const SIMULATION = {
  FIXED_DT: 1 / 60,
  MAX_FRAME_DT: 0.1,
};

export const NETWORK = {
  SYNC_RATE_HZ: 30,
  INTERPOLATION_DELAY_MS: 80,
  MAX_SNAPSHOT_BUFFER: 20,
  ROOM_PREFIX: 'fps-p2p-',
  CODE_LENGTH: 6,
  // Servidores STUN públicos para descoberta de IP.
  // Para redes com NAT restrito, adicione servidores TURN aqui.
  ICE_SERVERS: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export const PLAYER = {
  MAX_HEALTH: 100,
  MOVE_SPEED: 6, // m/s
  SPRINT_MULTIPLIER: 1.42, // correr (Shift)
  CROUCH_MULTIPLIER: 0.55, // agachar (Z toggle)
  JUMP_SPEED: 7.5, // m/s
  GRAVITY: 20, // m/s²
  HEIGHT: 1.8, // m
  DIAMETER: 0.6, // m
  RADIUS: 0.3, // m
  EYE_HEIGHT: 1.6, // m
  CROUCH_EYE_HEIGHT: 1.05, // m (abaixa atrás de coberturas baixas)
  RESPAWN_TIME: 3, // segundos
  RESPAWN_PROTECTION_TIME: 10.0, // 10s de invulnerabilidade ao nascer (cai para 2s ao andar)
  RESPAWN_MOVE_PROTECTION_TIME: 2.0, // 2s após começar a andar (quebra com 1 dano)
  LOADOUT_WINDOW_TIME: 10.0, // tempo para escolher armas no menu (M)
  MOUSE_SENSITIVITY: 0.0022,
  GROUND_ACCEL: 16,
  AIR_ACCEL: 4,
};

export const GRAPHICS_PRESETS = {
  low: { label: 'Baixa (PS1)', scale: 0.65 },
  medium: { label: 'Média', scale: 1.0 },
  high: { label: 'Alta', scale: 1.5 },
};

// Duas skins low-poly estilo PS2 com roupa comum
export const SKINS = {
  urbano: {
    id: 'urbano',
    name: 'Urbano (Jaqueta)',
    previewColor: '#2c5282',
    skinTone: 0xd9a982,
    hairColor: 0x2b2118,
    torsoColor: 0x2b4c7e,    // Jaqueta azul escuro
    shirtColor: 0xcbd5e1,    // Camiseta clara por baixo
    sleeveColor: 0x243f6b,
    pantsColor: 0x3b4d63,    // Calça jeans
    shoeColor: 0xd6d3d1,     // Tênis claro
    hasCap: false,
  },
  casual: {
    id: 'casual',
    name: 'Casual (Moletom)',
    previewColor: '#9b2c2c',
    skinTone: 0xc68b59,
    hairColor: 0x1c1917,
    torsoColor: 0x9b2c2c,    // Moletom vermelho escuro
    shirtColor: 0x7f1d1d,    // Gola/capuz
    sleeveColor: 0x8a2626,
    pantsColor: 0x5c5346,    // Calça cargo cáqui escuro
    shoeColor: 0x292524,     // Tênis escuro
    hasCap: true,
    capColor: 0x292524,
  },
};

export const WEAPONS = {
  smg: {
    id: 'smg',
    slot: 1,
    name: 'Metralhadora',
    shortName: 'SMG',
    summary: '600 RPM · 10 dano · 30',
    rpm: 600,
    damage: 10,
    headshotMultiplier: 1.5,
    pellets: 1,
    magSize: 30,
    reloadTime: 1.5,
    maxRange: 110,
    automatic: true,
    spread: 0.008,
    adsSpread: 0.002,
    adsFov: 58,
    tracerDuration: 0.07,
    tracerSpeed: 190,
    tracerColor: 0xfef08a,
    recoilKick: 0.022,
    cameraKick: 0.009,
    soundProfile: 'smg',
  },
  shotgun: {
    id: 'shotgun',
    slot: 2,
    name: 'Escopeta',
    shortName: 'DOZE',
    summary: '8x13 dano · 6',
    rpm: 75,
    damage: 13, // 8 x 13 = 104 HP (mata em 1 tiro se todos acertarem)
    headshotMultiplier: 1.25,
    pellets: 8,
    magSize: 6,
    reloadTime: 2.0,
    maxRange: 42,
    automatic: false,
    spread: 0.105,
    adsSpread: 0.072,
    adsFov: 60,
    tracerDuration: 0.09,
    tracerSpeed: 150,
    tracerColor: 0xfdba74,
    recoilKick: 0.085,
    cameraKick: 0.045,
    soundProfile: 'shotgun',
  },
  sniper: {
    id: 'sniper',
    slot: 3,
    name: 'Sniper',
    shortName: 'SNIPER',
    summary: 'Mira · Vara players · HS 1.7x',
    rpm: 55, // ~1.09s entre tiros
    damage: 55, // 2 tiros no corpo para matar
    armDamage: 20, // 20% de dano nos braços
    headshotDamage: 170, // 1.7x o dano necessário para matar (sobra 70 HP ao varar!)
    headshotFalloffStart: 32, // Acima de 32m (outra ponta do mapa), não dá 1-shot
    headshotFarDamage: 80,
    penetration: true, // Vara o primeiro jogador e continua até a parede/segundo jogador
    penetrationHeadDamage: 70, // Sobra 70 HP: mata o 2º na cabeça se tiver <= 70% de vida
    penetrationBodyDamage: 15, // Muito pouco dano no 2º ao varar pelo corpo
    penetrationArmDamage: 8,
    hasScope: true,
    scopeFov: 26,
    moveSpeedMult: 0.9, // Arma longa: levemente mais pesada
    pellets: 1,
    magSize: 5,
    reloadTime: 2.2,
    maxRange: 160,
    automatic: false,
    spread: 0.028,
    adsSpread: 0, // 100% de precisão quando mirando
    adsFov: 26,
    tracerDuration: 0.12,
    tracerSpeed: 280,
    tracerColor: 0x93c5fd,
    recoilKick: 0.075,
    cameraKick: 0.038,
    soundProfile: 'rifle',
  },
  ak47: {
    id: 'ak47',
    slot: 4,
    name: 'AK-47',
    shortName: 'AK-47',
    summary: '500 RPM · 22 dano · 30',
    rpm: 500,
    damage: 22,
    headshotMultiplier: 1.6,
    pellets: 1,
    magSize: 30,
    reloadTime: 1.9,
    maxRange: 130,
    automatic: true,
    spread: 0.014,
    adsSpread: 0.0035,
    adsFov: 52,
    tracerDuration: 0.08,
    tracerSpeed: 210,
    tracerColor: 0xfbbf24,
    recoilKick: 0.04,
    cameraKick: 0.018,
    soundProfile: 'ak47',
  },
  bazooka: {
    id: 'bazooka',
    slot: 5,
    name: 'Bazuca',
    shortName: 'BAZUCA',
    summary: 'Míssil · Hitkill direto · 4.5m',
    rpm: 30,
    damage: 120, // Hitkill se pegar em cheio
    splashRadius: 4.5,
    explosive: true,
    projectileSpeed: 24, // m/s (visível voando e interceptável por balas)
    pellets: 1,
    magSize: 1,
    reloadTime: 2.3,
    maxRange: 120,
    automatic: false,
    spread: 0.004,
    adsSpread: 0,
    adsFov: 58,
    transparentSight: true,
    moveSpeedMult: 0.84, // Arma pesada
    tracerDuration: 0.16,
    tracerSpeed: 95,
    tracerColor: 0xf97316,
    recoilKick: 0.16,
    cameraKick: 0.095,
    fireShake: 0.65,
    soundProfile: 'rocket',
  },
  rpg: {
    id: 'rpg',
    slot: 6,
    name: 'RPG-7',
    shortName: 'RPG',
    summary: 'Foguete · Hitkill direto · 5.5m',
    rpm: 28,
    damage: 130, // Hitkill se pegar em cheio
    splashRadius: 5.5,
    explosive: true,
    projectileSpeed: 28, // m/s
    pellets: 1,
    magSize: 1,
    reloadTime: 2.6,
    maxRange: 130,
    automatic: false,
    spread: 0.003,
    adsSpread: 0,
    adsFov: 56,
    transparentSight: true,
    moveSpeedMult: 0.84, // Arma pesada
    tracerDuration: 0.18,
    tracerSpeed: 90,
    tracerColor: 0xef4444,
    recoilKick: 0.18,
    cameraKick: 0.11,
    fireShake: 0.8,
    soundProfile: 'rocket',
  },
  minigun: {
    id: 'minigun',
    slot: 7,
    name: 'Minigun',
    shortName: 'MINIGUN',
    summary: '1400 RPM · 300 mun. · Recarga 4.5s',
    rpm: 1400, // Muito rápida (~23 tiros/s)
    damage: 7,
    headshotMultiplier: 1.6,
    pellets: 1,
    magSize: 300,
    reloadTime: 4.5, // Lenta ao recarregar
    maxRange: 115,
    automatic: true,
    spread: 0.032,
    adsSpread: 0.015,
    adsFov: 60,
    transparentSight: true,
    moveSpeedMult: 0.78, // Arma muito pesada
    tracerDuration: 0.055,
    tracerSpeed: 210,
    tracerColor: 0xfde047,
    recoilKick: 0.014,
    cameraKick: 0.005,
    soundProfile: 'smg',
  },

  // ---- Pistolas e Secundárias ----
  shorty: {
    id: 'shorty',
    slot: 8,
    name: 'Shorty (Doze Curta)',
    shortName: 'SHORTY',
    summary: '2 tiros · 8x13 perto · Curta',
    rpm: 110,
    damage: 13,
    headshotMultiplier: 1.25,
    pellets: 8,
    magSize: 2,
    reloadTime: 1.35,
    maxRange: 24,
    automatic: false,
    spread: 0.135,
    adsSpread: 0.095,
    adsFov: 62,
    tracerDuration: 0.07,
    tracerSpeed: 145,
    tracerColor: 0xfdba74,
    recoilKick: 0.08,
    cameraKick: 0.042,
    soundProfile: 'shotgun',
  },
  revolver: {
    id: 'revolver',
    slot: 9,
    name: 'Revólver .357',
    shortName: 'REVÓLVER',
    summary: '6 balas · HS Hitkill · 52 corpo',
    rpm: 165,
    damage: 52,
    headshotDamage: 110, // Hitkill na cabeça!
    pellets: 1,
    magSize: 6,
    reloadTime: 1.85,
    maxRange: 100,
    automatic: false,
    spread: 0.007,
    adsSpread: 0.001,
    adsFov: 56,
    tracerDuration: 0.08,
    tracerSpeed: 220,
    tracerColor: 0xfef08a,
    recoilKick: 0.06,
    cameraKick: 0.032,
    soundProfile: 'rifle',
  },
  deagle: {
    id: 'deagle',
    slot: 10,
    name: 'Desert Eagle',
    shortName: 'DEAGLE',
    summary: '7 balas · HS Hitkill · 46 corpo',
    rpm: 135, // Um pouco menos rápida que o revólver
    damage: 46, // Um pouco menos dano no corpo, mais balas
    headshotDamage: 105, // Hitkill na cabeça!
    pellets: 1,
    magSize: 7,
    reloadTime: 1.7,
    maxRange: 105,
    automatic: false,
    spread: 0.008,
    adsSpread: 0.0015,
    adsFov: 56,
    tracerDuration: 0.08,
    tracerSpeed: 220,
    tracerColor: 0xfde047,
    recoilKick: 0.065,
    cameraKick: 0.035,
    soundProfile: 'ak47',
  },
  pistol9mm: {
    id: 'pistol9mm',
    slot: 11,
    name: 'Pistola 9mm',
    shortName: '9MM',
    summary: '15 balas · 20 dano · Ágil',
    rpm: 400,
    damage: 20,
    headshotMultiplier: 1.7,
    pellets: 1,
    magSize: 15,
    reloadTime: 1.2,
    maxRange: 85,
    automatic: false,
    spread: 0.009,
    adsSpread: 0.0025,
    adsFov: 60,
    tracerDuration: 0.06,
    tracerSpeed: 200,
    tracerColor: 0xfef08a,
    recoilKick: 0.025,
    cameraKick: 0.011,
    soundProfile: 'smg',
  },
  uzi: {
    id: 'uzi',
    slot: 12,
    name: 'Uzi',
    shortName: 'UZI',
    summary: '850 RPM · 32 balas · Compacta',
    rpm: 850,
    damage: 9,
    headshotMultiplier: 1.6,
    pellets: 1,
    magSize: 32,
    reloadTime: 1.5,
    maxRange: 75,
    automatic: true,
    spread: 0.022,
    adsSpread: 0.009,
    adsFov: 60,
    tracerDuration: 0.055,
    tracerSpeed: 185,
    tracerColor: 0xfef08a,
    recoilKick: 0.018,
    cameraKick: 0.008,
    soundProfile: 'smg',
  },
  tec9: {
    id: 'tec9',
    slot: 13,
    name: 'TEC-9',
    shortName: 'TEC-9',
    summary: '680 RPM · 24 balas · 12 dano',
    rpm: 680,
    damage: 12,
    headshotMultiplier: 1.6,
    pellets: 1,
    magSize: 24,
    reloadTime: 1.6,
    maxRange: 80,
    automatic: true,
    spread: 0.018,
    adsSpread: 0.007,
    adsFov: 59,
    tracerDuration: 0.06,
    tracerSpeed: 190,
    tracerColor: 0xfbbf24,
    recoilKick: 0.022,
    cameraKick: 0.01,
    soundProfile: 'smg',
  },

  // ---- Armas Brancas (Botão Esq: Ataque | Botão Dir: Skill exclusiva | HS = Hitkill) ----
  knife: {
    id: 'knife',
    slot: 14,
    name: 'Faca',
    shortName: 'FACA',
    summary: '30 dano (100 costas) · Skill: Bote',
    melee: true,
    moveSpeedMult: 1.18, // Mais leve e ágil
    rpm: 158, // cooldown ~0.38s
    damage: 30,
    backstabDamage: 100, // Hitkill pelas costas!
    range: 2.1,
    swingType: 'thrust',
    magSize: 1,
    reloadTime: 0,
    automatic: true,
    recoilKick: 0.04,
    cameraKick: 0.012,
    skill: {
      name: 'Bote Rápido',
      type: 'dash_strike',
      cooldown: 4.0,
      damage: 45,
      backstabDamage: 100,
      range: 2.8,
      dashSpeed: 12.5,
      color: 0xe2e8f0,
    },
  },
  katana: {
    id: 'katana',
    slot: 8,
    name: 'Katana',
    shortName: 'KATANA',
    summary: '42 dano · 2.8m · Skill: Corte Relâmpago',
    melee: true,
    moveSpeedMult: 1.14,
    rpm: 120, // cooldown 0.50s
    damage: 42,
    range: 2.8,
    swingType: 'slash',
    magSize: 1,
    reloadTime: 0,
    automatic: true,
    recoilKick: 0.055,
    cameraKick: 0.018,
    skill: {
      name: 'Corte Relâmpago',
      type: 'iaijutsu_dash',
      cooldown: 5.5,
      damage: 68,
      range: 4.5,
      dashSpeed: 17.5,
      color: 0x38bdf8,
    },
  },
  axe: {
    id: 'axe',
    slot: 9,
    name: 'Machado',
    shortName: 'MACHADO',
    summary: '55 dano · 2.5m · Skill: Executor',
    melee: true,
    moveSpeedMult: 1.08,
    rpm: 77, // cooldown ~0.78s
    damage: 55,
    range: 2.5,
    swingType: 'heavy',
    magSize: 1,
    reloadTime: 0,
    automatic: false,
    recoilKick: 0.085,
    cameraKick: 0.032,
    skill: {
      name: 'Golpe Executor',
      type: 'execute_cleave',
      cooldown: 6.5,
      damage: 82,
      executeDamage: 115, // Se alvo <= 50 HP, executa instantaneamente
      executeThreshold: 50,
      range: 3.2,
      shake: 0.45,
      color: 0xf97316,
    },
  },
  sledgehammer: {
    id: 'sledgehammer',
    slot: 10,
    name: 'Marreta',
    shortName: 'MARRETA',
    summary: '62 dano · 2.6m · Skill: Terremoto',
    melee: true,
    moveSpeedMult: 1.06,
    rpm: 63, // cooldown ~0.95s
    damage: 62,
    range: 2.6,
    swingType: 'heavy',
    magSize: 1,
    reloadTime: 0,
    automatic: false,
    recoilKick: 0.11,
    cameraKick: 0.045,
    fireShake: 0.25,
    skill: {
      name: 'Terremoto',
      type: 'ground_slam',
      cooldown: 7.0,
      damage: 72,
      radius: 4.4,
      shake: 0.85,
      color: 0xfacc15,
    },
  },
  scythe: {
    id: 'scythe',
    slot: 11,
    name: 'Foice',
    shortName: 'FOICE',
    summary: '45 dano (+10 cura) · Skill: Ceifa',
    melee: true,
    moveSpeedMult: 1.12,
    rpm: 88, // cooldown ~0.68s
    damage: 45,
    lifesteal: 10, // Cura +10 HP ao acertar
    range: 3.3,
    swingType: 'slash',
    magSize: 1,
    reloadTime: 0,
    automatic: false,
    recoilKick: 0.065,
    cameraKick: 0.022,
    skill: {
      name: 'Ceifa Sombria',
      type: 'reap_spin',
      cooldown: 6.5,
      damage: 60,
      lifesteal: 25, // Cura +25 HP por inimigo atingido
      radius: 3.8,
      color: 0xc084fc,
    },
  },
  spear: {
    id: 'spear',
    slot: 12,
    name: 'Lança',
    shortName: 'LANÇA',
    summary: '48 dano · 3.8m · Skill: Investida',
    melee: true,
    moveSpeedMult: 1.12,
    rpm: 92, // cooldown ~0.65s
    damage: 48,
    headshotMultiplier: 1.5,
    range: 3.8, // Maior alcance corpo a corpo!
    swingType: 'thrust',
    magSize: 1,
    reloadTime: 0,
    automatic: false,
    recoilKick: 0.06,
    cameraKick: 0.02,
    skill: {
      name: 'Investida Perfurante',
      type: 'pierce_lunge',
      cooldown: 5.5,
      damage: 80,
      headshotDamage: 110,
      range: 5.0,
      dashSpeed: 14.5,
      color: 0x34d399,
    },
  },
};

export const WEAPON_LIST = [
  WEAPONS.smg,
  WEAPONS.shotgun,
  WEAPONS.sniper,
  WEAPONS.ak47,
  WEAPONS.bazooka,
  WEAPONS.rpg,
  WEAPONS.minigun,
  WEAPONS.shorty,
  WEAPONS.revolver,
  WEAPONS.deagle,
  WEAPONS.pistol9mm,
  WEAPONS.uzi,
  WEAPONS.tec9,
  WEAPONS.knife,
  WEAPONS.katana,
  WEAPONS.axe,
  WEAPONS.sledgehammer,
  WEAPONS.scythe,
  WEAPONS.spear,
];

export const EFFECTS = {
  BULLET_HOLE_LIFETIME: 10, // Marcas de tiro somem em 10 segundos
  BULLET_HOLE_POOL_SIZE: 96,
  TRACER_POOL_SIZE: 64,
  SPARK_POOL_SIZE: 96,
  SMOKE_POOL_SIZE: 130,
  FIRE_POOL_SIZE: 40,
};

// Utilitários arremessáveis:
// [G] Granada (30s) | [F] Flash (60s) | [Q] Bomba de Recursão (60s, explode em 3 camadas: grande -> média -> pequena)
export const GRENADES = {
  frag: {
    id: 'frag',
    key: 'G',
    name: 'Granada',
    cooldown: 30, // 30 segundos
    fuse: 2.0,
    throwSpeed: 17,
    radius: 5.5,
    damage: 95,
    color: 0x4d7c0f,
    explosionColor: 0xf97316,
  },
  flash: {
    id: 'flash',
    key: 'F',
    name: 'Flash',
    cooldown: 60, // 1 minuto
    fuse: 1.35,
    throwSpeed: 18,
    radius: 18,
    blindDuration: 3.0,
    color: 0xe2e8f0,
    explosionColor: 0xffffff,
  },
  recursion: {
    id: 'recursion',
    key: 'Q',
    name: 'Recursão',
    cooldown: 60, // 1 minuto
    fuse: 1.9,
    throwSpeed: 16,
    // Área maior; só mata em 100 HP se pegar exatamente no alvo (directRadius <= 1.2m)
    directRadius: 1.2,
    directDamage: 120,
    stages: [
      { name: 'large', delay: 0, radius: 7.5, splashDamage: 34, count: 1, spread: 0, color: 0xa855f7 },
      { name: 'medium', delay: 0.42, radius: 4.6, splashDamage: 22, count: 2, spread: 2.2, color: 0xf97316 },
      { name: 'small', delay: 0.84, radius: 2.8, splashDamage: 14, count: 3, spread: 3.4, color: 0xfacc15 },
    ],
    color: 0x9333ea,
    explosionColor: 0xa855f7,
  },
};

export const MAPS = {
  arena_01: {
    id: 'arena_01',
    name: 'Galpão Industrial',
    size: 40, // 40 x 40 m
    wallHeight: 4.4,
    wallThickness: 1,
    skyColor: 0x3b4248,
    fogColor: 0x3b4248,
    floorColor: 0xffffff,
    wallColor: 0xffffff,
    // Arena industrial modular: corredores laterais, pátio central, coberturas de várias alturas e proteção de spawn
    obstacles: [
      // Pilar industrial central (quebra linha de visão direta entre os spawns)
      { x: 0, y: 1.8, z: 0, w: 3.6, h: 3.6, d: 3.6, mat: 'rust' },

      // Corredor Oeste (paredes criando passagem lateral e emboscadas)
      { x: -13.5, y: 1.6, z: -6, w: 1.2, h: 3.2, d: 7.5, mat: 'concrete' },
      { x: -13.5, y: 1.6, z: 6, w: 1.2, h: 3.2, d: 7.5, mat: 'concrete' },

      // Corredor Leste (simétrico)
      { x: 13.5, y: 1.6, z: -6, w: 1.2, h: 3.2, d: 7.5, mat: 'concrete' },
      { x: 13.5, y: 1.6, z: 6, w: 1.2, h: 3.2, d: 7.5, mat: 'concrete' },

      // Caixas metálicas médias no pátio central (cobertura de trocação)
      { x: -6.5, y: 1.0, z: -5.5, w: 2.6, h: 2.0, d: 2.2, mat: 'crate' },
      { x: 6.5, y: 1.0, z: -5.5, w: 2.6, h: 2.0, d: 2.2, mat: 'crate' },
      { x: -6.5, y: 1.0, z: 5.5, w: 2.6, h: 2.0, d: 2.2, mat: 'crate' },
      { x: 6.5, y: 1.0, z: 5.5, w: 2.6, h: 2.0, d: 2.2, mat: 'crate' },

      // Coberturas baixas (altura 1.2 m — permite pular por cima ou usar como apoio)
      { x: -7.5, y: 0.6, z: 0, w: 2.2, h: 1.2, d: 3.2, mat: 'crate' },
      { x: 7.5, y: 0.6, z: 0, w: 2.2, h: 1.2, d: 3.2, mat: 'crate' },

      // Muretas de proteção perto dos pontos de nascimento (evita spawn kill imediato)
      { x: 0, y: 1.15, z: 12.5, w: 4.8, h: 2.3, d: 1.0, mat: 'concrete' },
      { x: 0, y: 1.15, z: -12.5, w: 4.8, h: 2.3, d: 1.0, mat: 'concrete' },
    ],
    // Pontos de nascimento separados e protegidos (pronto para >2 jogadores)
    spawns: [
      { x: 0, y: 0, z: 16.5, yaw: 0 },
      { x: 0, y: 0, z: -16.5, yaw: Math.PI },
      { x: -16.8, y: 0, z: 0, yaw: -Math.PI / 2 },
      { x: 16.8, y: 0, z: 0, yaw: Math.PI / 2 },
    ],
  },
  shooting_range: {
    id: 'shooting_range',
    name: 'Estande de Tiro (Teste)',
    size: 44, // 44 x 44 m (permite testar sniper acima de 32 m)
    wallHeight: 4.4,
    wallThickness: 1,
    skyColor: 0x3b4248,
    fogColor: 0x3b4248,
    floorColor: 0xffffff,
    wallColor: 0xffffff,
    obstacles: [
      // Paredes laterais de proteção do estande + caixas de teste de marcas de tiro
      { x: -12, y: 1.5, z: 6, w: 2.4, h: 3.0, d: 2.4, mat: 'crate' },
      { x: 12, y: 1.5, z: 6, w: 2.4, h: 3.0, d: 2.4, mat: 'crate' },
      { x: -12, y: 1.2, z: -6, w: 3.0, h: 2.4, d: 2.0, mat: 'rust' },
      { x: 12, y: 1.2, z: -6, w: 3.0, h: 2.4, d: 2.0, mat: 'rust' },
      // Parede alvo dedicada ao lado para testar marcas de tiro (10s) e explosões
      { x: -14, y: 1.8, z: 14, w: 1.2, h: 3.6, d: 6.0, mat: 'concrete' },
    ],
    spawns: [
      { x: 0, y: 0, z: 18, yaw: 0 },
    ],
    // 3 Dummies em distâncias diferentes (12m, 24m e 36m na outra ponta do mapa)
    dummies: [
      { id: 'dummy-12m', name: 'Dummy 12m', skinId: 'casual', weaponId: 'smg', x: -3.5, y: 0, z: 6, yaw: Math.PI },
      { id: 'dummy-24m', name: 'Dummy 24m', skinId: 'urbano', weaponId: 'ak47', x: 0, y: 0, z: -6, yaw: Math.PI },
      { id: 'dummy-36m', name: 'Dummy 36m (Longe)', skinId: 'casual', weaponId: 'sniper', x: 3.5, y: 0, z: -18, yaw: Math.PI },
    ],
  },
};

export const MATCH = {
  DEFAULT_MAP: 'arena_01',
  DEFAULT_WEAPON: 'ak47',
  DEFAULT_LOADOUT: {
    primary: 'ak47',
    secondary: 'pistol9mm',
    melee: 'knife',
  },
  DEFAULT_SKIN: 'urbano',
};

export const WEAPON_CATEGORIES = {
  primary: ['smg', 'shotgun', 'sniper', 'ak47', 'bazooka', 'rpg', 'minigun'],
  secondary: ['shorty', 'revolver', 'deagle', 'pistol9mm', 'uzi', 'tec9'],
  melee: ['knife', 'katana', 'axe', 'sledgehammer', 'scythe', 'spear'],
};
