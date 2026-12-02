// Centralização de todos os atributos modificáveis do jogo.
// Estruturado para facilitar balanceamento e futuras expansões (novas armas, mapas, modos).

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
  COLORS: [0x3b82f6, 0xef4444, 0x10b981, 0xf59e0b],
};

export const WEAPONS = {
  smg: {
    id: 'smg',
    name: 'Metralhadora',
    rpm: 600, // 10 disparos por segundo
    damage: 10,
    magSize: 30,
    reloadTime: 1.5, // segundos
    maxRange: 120, // metros
    automatic: true,
    spread: 0.005, // dispersão leve em radianos
    tracerDuration: 0.055,
    recoilKick: 0.018,
  },
};

export const MAPS = {
  arena_01: {
    id: 'arena_01',
    name: 'Arena Simétrica',
    size: 40, // 40 x 40 m
    wallHeight: 4,
    wallThickness: 1,
    floorColor: 0x334155,
    gridColor: 0x475569,
    wallColor: 0x64748b,
    // 5 obstáculos simétricos para cobertura e combate
    obstacles: [
      // Bloco central
      { x: 0, y: 1.25, z: 0, w: 4, h: 2.5, d: 4, color: 0x94a3b8 },
      // 4 blocos laterais simétricos
      { x: -10, y: 1.1, z: -8, w: 4, h: 2.2, d: 2, color: 0x78716c },
      { x: 10, y: 1.1, z: -8, w: 4, h: 2.2, d: 2, color: 0x78716c },
      { x: -10, y: 1.1, z: 8, w: 4, h: 2.2, d: 2, color: 0x78716c },
      { x: 10, y: 1.1, z: 8, w: 4, h: 2.2, d: 2, color: 0x78716c },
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
};
