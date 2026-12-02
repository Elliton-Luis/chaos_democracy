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
  SPRINT_MULTIPLIER: 1.5, // 9 m/s correndo
  JUMP_SPEED: 7.5, // m/s
  GRAVITY: 20, // m/s²
  HEIGHT: 1.8, // m
  DIAMETER: 0.6, // m
  RADIUS: 0.3, // m
  EYE_HEIGHT: 1.6, // m
  RESPAWN_TIME: 3, // segundos
  MOUSE_SENSITIVITY: 0.0022,
  GROUND_ACCEL: 16,
  AIR_ACCEL: 4,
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
    rpm: 600, // 10 disparos por segundo
    damage: 10,
    pellets: 1,
    magSize: 30,
    reloadTime: 1.5, // segundos
    maxRange: 110,
    automatic: true,
    spread: 0.008,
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
    rpm: 75, // ~0.8s entre disparos
    damage: 13, // 8 projéteis x 13 = 104 HP (mata em 1 tiro se todos acertarem)
    pellets: 8,
    magSize: 6,
    reloadTime: 2.0,
    maxRange: 42,
    automatic: false,
    spread: 0.105, // Cone amplo de espalhamento
    tracerDuration: 0.09,
    tracerSpeed: 150,
    tracerColor: 0xfdba74,
    recoilKick: 0.085,
    cameraKick: 0.045,
    soundProfile: 'shotgun',
  },
  rifle: {
    id: 'rifle',
    slot: 3,
    name: 'Carabina',
    rpm: 180, // ~0.33s entre disparos
    damage: 34, // 3 tiros para eliminar
    pellets: 1,
    magSize: 12,
    reloadTime: 1.8,
    maxRange: 150,
    automatic: false,
    spread: 0.0015,
    tracerDuration: 0.1,
    tracerSpeed: 240,
    tracerColor: 0x93c5fd,
    recoilKick: 0.055,
    cameraKick: 0.026,
    soundProfile: 'rifle',
  },
};

export const EFFECTS = {
  BULLET_HOLE_LIFETIME: 10, // Marcas de tiro somem em 10 segundos
  BULLET_HOLE_POOL_SIZE: 96,
  TRACER_POOL_SIZE: 64,
  SPARK_POOL_SIZE: 72,
};

export const WEAPON_LIST = [WEAPONS.smg, WEAPONS.shotgun, WEAPONS.rifle];

export const MAPS = {
  arena_01: {
    id: 'arena_01',
    name: 'Arena PS2',
    size: 40, // 40 x 40 m
    wallHeight: 4.2,
    wallThickness: 1,
    skyColor: 0x6b7f94,      // Céu acinzentado clássico era PS2
    fogColor: 0x6b7f94,
    floorColor: 0x4b5259,    // Concreto urbano
    gridColor: 0x3b4248,
    wallColor: 0x7a766e,     // Muro de concreto quente
    trimColor: 0x56534d,
    // 5 obstáculos simétricos (caixotes/blocos de concreto)
    obstacles: [
      { x: 0, y: 1.25, z: 0, w: 4, h: 2.5, d: 4, color: 0x8b7e6d },
      { x: -10, y: 1.1, z: -8, w: 4, h: 2.2, d: 2, color: 0x7c6f5b },
      { x: 10, y: 1.1, z: -8, w: 4, h: 2.2, d: 2, color: 0x7c6f5b },
      { x: -10, y: 1.1, z: 8, w: 4, h: 2.2, d: 2, color: 0x7c6f5b },
      { x: 10, y: 1.1, z: 8, w: 4, h: 2.2, d: 2, color: 0x7c6f5b },
    ],
    // 2 pontos de nascimento simétricos olhando para o centro
    spawns: [
      { x: 0, y: 0, z: 16, yaw: 0 },
      { x: 0, y: 0, z: -16, yaw: Math.PI },
    ],
  },
};

export const MATCH = {
  DEFAULT_MAP: 'arena_01',
  DEFAULT_WEAPON: 'smg',
  DEFAULT_SKIN: 'urbano',
};
