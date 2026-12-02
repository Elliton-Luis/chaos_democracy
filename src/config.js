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
  RESPAWN_PROTECTION_TIME: 2.0, // proteção breve de respawn (encerra ao disparar)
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
};

export const MATCH = {
  DEFAULT_MAP: 'arena_01',
  DEFAULT_WEAPON: 'smg',
  DEFAULT_SKIN: 'urbano',
};
