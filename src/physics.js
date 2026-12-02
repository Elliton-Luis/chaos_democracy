// Física e colisões leves (cilindro vs AABB), sem dependência de Three.js.

export function buildCollidersFromMap(mapData) {
  const half = mapData.size / 2;
  const wallH = mapData.wallHeight;
  const wallT = mapData.wallThickness;

  const colliders = [
    // Paredes externas da arena
    { minX: -half - wallT, maxX: half + wallT, minY: 0, maxY: wallH, minZ: -half - wallT, maxZ: -half },
    { minX: -half - wallT, maxX: half + wallT, minY: 0, maxY: wallH, minZ: half, maxZ: half + wallT },
    { minX: -half - wallT, maxX: -half, minY: 0, maxY: wallH, minZ: -half, maxZ: half },
    { minX: half, maxX: half + wallT, minY: 0, maxY: wallH, minZ: -half, maxZ: half },
  ];

  for (const obs of mapData.obstacles) {
    colliders.push({
      minX: obs.x - obs.w / 2,
      maxX: obs.x + obs.w / 2,
      minY: obs.y - obs.h / 2,
      maxY: obs.y + obs.h / 2,
      minZ: obs.z - obs.d / 2,
      maxZ: obs.z + obs.d / 2,
    });
  }

  return colliders;
}

export function stepPlayerPhysics(state, input, colliders, dt, cfg) {
  const radius = cfg.RADIUS;
  const height = cfg.HEIGHT;

  // Direção desejada no plano XZ a partir do yaw do jogador
  const forwardX = -Math.sin(state.yaw);
  const forwardZ = -Math.cos(state.yaw);
  const rightX = Math.cos(state.yaw);
  const rightZ = -Math.sin(state.yaw);

  let wishX = forwardX * input.moveZ + rightX * input.moveX;
  let wishZ = forwardZ * input.moveZ + rightZ * input.moveX;
  const wishLen = Math.hypot(wishX, wishZ);
  if (wishLen > 0) {
    wishX /= wishLen;
    wishZ /= wishLen;
  }

  const weaponMult = input.speedMult ?? 1;
  const stanceMult = input.crouch
    ? (cfg.CROUCH_MULTIPLIER ?? 0.55)
    : input.sprint
    ? (cfg.SPRINT_MULTIPLIER ?? 1.42)
    : 1;
  const maxSpeed = cfg.MOVE_SPEED * weaponMult * stanceMult;
  const targetVx = wishX * maxSpeed;
  const targetVz = wishZ * maxSpeed;

  const accel = state.grounded ? cfg.GROUND_ACCEL : cfg.AIR_ACCEL;
  const blend = Math.min(1, accel * dt);
  state.vx += (targetVx - state.vx) * blend;
  state.vz += (targetVz - state.vz) * blend;

  // Pulo
  if (input.jump && state.grounded) {
    state.vy = cfg.JUMP_SPEED;
    state.grounded = false;
  }

  // Gravidade
  state.vy -= cfg.GRAVITY * dt;

  // Integração horizontal + colisão cilindro vs AABB
  state.x += state.vx * dt;
  state.z += state.vz * dt;
  resolveHorizontalCollisions(state, radius, height, colliders);

  // Integração vertical + colisão chão/topo de blocos
  const prevY = state.y;
  state.y += state.vy * dt;
  resolveVerticalCollisions(state, prevY, radius, height, colliders);
}

function resolveHorizontalCollisions(state, radius, height, colliders) {
  const playerBottom = state.y;
  const playerTop = state.y + height;

  for (const box of colliders) {
    // Ignora se não há sobreposição vertical (com pequena margem para subir no topo)
    if (playerTop <= box.minY + 0.01 || playerBottom >= box.maxY - 0.05) {
      continue;
    }

    const closestX = clamp(state.x, box.minX, box.maxX);
    const closestZ = clamp(state.z, box.minZ, box.maxZ);
    const dx = state.x - closestX;
    const dz = state.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const overlap = radius - dist;
        const nx = dx / dist;
        const nz = dz / dist;
        state.x += nx * overlap;
        state.z += nz * overlap;

        // Zera componente da velocidade na direção da parede
        const vn = state.vx * nx + state.vz * nz;
        if (vn < 0) {
          state.vx -= vn * nx;
          state.vz -= vn * nz;
        }
      } else {
        // Centro dentro da AABB: empurra pelo eixo de menor penetração
        const penLeft = Math.abs(state.x - box.minX);
        const penRight = Math.abs(box.maxX - state.x);
        const penBack = Math.abs(state.z - box.minZ);
        const penFront = Math.abs(box.maxZ - state.z);
        const minPen = Math.min(penLeft, penRight, penBack, penFront);

        if (minPen === penLeft) {
          state.x = box.minX - radius;
          state.vx = Math.min(0, state.vx);
        } else if (minPen === penRight) {
          state.x = box.maxX + radius;
          state.vx = Math.max(0, state.vx);
        } else if (minPen === penBack) {
          state.z = box.minZ - radius;
          state.vz = Math.min(0, state.vz);
        } else {
          state.z = box.maxZ + radius;
          state.vz = Math.max(0, state.vz);
        }
      }
    }
  }
}

function resolveVerticalCollisions(state, prevY, radius, height, colliders) {
  state.grounded = false;

  // Chão da arena (y = 0)
  if (state.y <= 0) {
    state.y = 0;
    if (state.vy < 0) state.vy = 0;
    state.grounded = true;
  }

  for (const box of colliders) {
    // Verifica sobreposição horizontal (círculo vs retângulo)
    const closestX = clamp(state.x, box.minX, box.maxX);
    const closestZ = clamp(state.z, box.minZ, box.maxZ);
    const dx = state.x - closestX;
    const dz = state.z - closestZ;
    if (dx * dx + dz * dz >= radius * radius) {
      continue;
    }

    // Aterrissando em cima de um obstáculo
    if (state.vy <= 0 && prevY >= box.maxY - 0.08 && state.y <= box.maxY) {
      state.y = box.maxY;
      state.vy = 0;
      state.grounded = true;
    }
    // Batendo a cabeça embaixo de um obstáculo
    else if (state.vy > 0 && prevY + height <= box.minY + 0.08 && state.y + height >= box.minY) {
      state.y = box.minY - height;
      state.vy = 0;
    }
  }
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
