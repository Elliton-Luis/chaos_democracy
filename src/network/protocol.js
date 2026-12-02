// Protocolo de mensagens P2P (independente de Three.js).

export const CHANNELS = {
  STATE: 'state',   // Não confiável / sem retransmissão (posição, rotação, velocidade)
  EVENTS: 'events', // Confiável (disparos, dano, morte, respawn, placar)
};

export const MSG = {
  STATE: 'state',
  HELLO: 'hello',
  WELCOME: 'welcome',
  PLAYER_JOINED: 'player_joined',
  PLAYER_LEFT: 'player_left',
  SHOT: 'shot',
  DAMAGE: 'damage',
  DEATH: 'death',
  RESPAWN: 'respawn',
  PING: 'ping',
  PONG: 'pong',
};

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(length = 6) {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function round3(n) {
  return Math.round(n * 1000) / 1000;
}

export function createStateMessage(playerId, snap) {
  return {
    type: MSG.STATE,
    id: playerId,
    x: round3(snap.x),
    y: round3(snap.y),
    z: round3(snap.z),
    vx: round3(snap.vx),
    vy: round3(snap.vy),
    vz: round3(snap.vz),
    yaw: round3(snap.yaw),
    pitch: round3(snap.pitch),
  };
}

export function createShotMessage(shooterId, origin, hitPoint, hitPlayerId) {
  return {
    type: MSG.SHOT,
    shooterId,
    origin: { x: round3(origin.x), y: round3(origin.y), z: round3(origin.z) },
    hitPoint: { x: round3(hitPoint.x), y: round3(hitPoint.y), z: round3(hitPoint.z) },
    hitPlayerId: hitPlayerId || null,
  };
}
