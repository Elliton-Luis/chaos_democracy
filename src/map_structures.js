// Estruturas arquitetônicas avançadas (túneis subterrâneos, torres altas com parkour puro,
// casas de vários andares com cômodos só com portas, pilares, caixas empilhadas e pirâmides)
// e mapas variados para ampliar a verticalidade e variedade das arenas.

export function makeUndergroundTunnel({
  x = 0,
  z = 0,
  axis = 'z',
  chamberLen = 18,
  rampLen = 7.5,
  width = 4.6,
  depth = 3.6,
  mat = 'concrete',
  floorMat = 'brick',
  coverMat = 'crate',
}) {
  const halfW = width / 2;
  const halfC = chamberLen / 2;
  const totalLen = chamberLen + rampLen * 2;
  const wallT = 0.6;
  const obstacles = [];
  const ramps = [];
  const groundHoles = [];

  if (axis === 'z') {
    obstacles.push({ x, y: -depth - 0.3, z, w: width + wallT * 2, h: 0.6, d: totalLen + 0.8, mat: floorMat });
    obstacles.push({ x, y: -0.18, z, w: width + wallT * 2, h: 0.36, d: chamberLen, mat });
    obstacles.push({ x: x - halfW - wallT / 2, y: -depth / 2, z, w: wallT, h: depth, d: totalLen + 0.4, mat });
    obstacles.push({ x: x + halfW + wallT / 2, y: -depth / 2, z, w: wallT, h: depth, d: totalLen + 0.4, mat });
    for (const sign of [-1, 1]) {
      const rz = z + sign * (halfC + rampLen / 2);
      obstacles.push({ x: x - halfW - 0.3, y: 0.32, z: rz, w: 0.55, h: 0.64, d: rampLen, mat: 'rust' });
      obstacles.push({ x: x + halfW + 0.3, y: 0.32, z: rz, w: 0.55, h: 0.64, d: rampLen, mat: 'rust' });
    }
    obstacles.push({ x: x - 0.7, y: -depth + 0.6, z: z - 2.6, w: 1.5, h: 1.2, d: 1.4, mat: coverMat });
    obstacles.push({ x: x + 0.7, y: -depth + 0.6, z: z + 2.6, w: 1.5, h: 1.2, d: 1.4, mat: coverMat });

    groundHoles.push(
      { minX: x - halfW, maxX: x + halfW, minZ: z - halfC - rampLen, maxZ: z - halfC },
      { minX: x - halfW, maxX: x + halfW, minZ: z + halfC, maxZ: z + halfC + rampLen },
    );
    ramps.push(
      { minX: x - halfW, maxX: x + halfW, minZ: z - halfC - rampLen, maxZ: z - halfC, yLow: -depth, yHigh: 0, dir: '-z', mat: floorMat },
      { minX: x - halfW, maxX: x + halfW, minZ: z + halfC, maxZ: z + halfC + rampLen, yLow: -depth, yHigh: 0, dir: '+z', mat: floorMat },
    );
  } else {
    obstacles.push({ x, y: -depth - 0.3, z, w: totalLen + 0.8, h: 0.6, d: width + wallT * 2, mat: floorMat });
    obstacles.push({ x, y: -0.18, z, w: chamberLen, h: 0.36, d: width + wallT * 2, mat });
    obstacles.push({ x, y: -depth / 2, z: z - halfW - wallT / 2, w: totalLen + 0.4, h: depth, d: wallT, mat });
    obstacles.push({ x, y: -depth / 2, z: z + halfW + wallT / 2, w: totalLen + 0.4, h: depth, d: wallT, mat });
    for (const sign of [-1, 1]) {
      const rx = x + sign * (halfC + rampLen / 2);
      obstacles.push({ x: rx, y: 0.32, z: z - halfW - 0.3, w: rampLen, h: 0.64, d: 0.55, mat: 'rust' });
      obstacles.push({ x: rx, y: 0.32, z: z + halfW + 0.3, w: rampLen, h: 0.64, d: 0.55, mat: 'rust' });
    }
    obstacles.push({ x: x - 2.6, y: -depth + 0.6, z: z - 0.7, w: 1.4, h: 1.2, d: 1.5, mat: coverMat });
    obstacles.push({ x: x + 2.6, y: -depth + 0.6, z: z + 0.7, w: 1.4, h: 1.2, d: 1.5, mat: coverMat });

    groundHoles.push(
      { minX: x - halfC - rampLen, maxX: x - halfC, minZ: z - halfW, maxZ: z + halfW },
      { minX: x + halfC, maxX: x + halfC + rampLen, minZ: z - halfW, maxZ: z + halfW },
    );
    ramps.push(
      { minX: x - halfC - rampLen, maxX: x - halfC, minZ: z - halfW, maxZ: z + halfW, yLow: -depth, yHigh: 0, dir: '-x', mat: floorMat },
      { minX: x + halfC, maxX: x + halfC + rampLen, minZ: z - halfW, maxZ: z + halfW, yLow: -depth, yHigh: 0, dir: '+x', mat: floorMat },
    );
  }

  return { obstacles, ramps, groundHoles };
}

// Parede com porta (sem janelas): dois pilares laterais + viga superior
function makeDoorWall({ x, yBase = 0, z, length, height = 3.5, thickness = 0.45, axis = 'x', doorWidth = 2.3, doorHeight = 2.55, doorOffset = 0, mat = 'brick' }) {
  const parts = [];
  const half = length / 2;
  const dStart = Math.max(-half + 0.4, doorOffset - doorWidth / 2);
  const dEnd = Math.min(half - 0.4, doorOffset + doorWidth / 2);
  const leftLen = dStart - (-half);
  const rightLen = half - dEnd;
  const lintelH = Math.max(0.35, height - doorHeight);
  const actualDoorW = dEnd - dStart;
  const doorMid = (dStart + dEnd) / 2;

  if (axis === 'x') {
    if (leftLen > 0.1) parts.push({ x: x - half + leftLen / 2, y: yBase + height / 2, z, w: leftLen, h: height, d: thickness, mat });
    if (rightLen > 0.1) parts.push({ x: x + half - rightLen / 2, y: yBase + height / 2, z, w: rightLen, h: height, d: thickness, mat });
    parts.push({ x: x + doorMid, y: yBase + doorHeight + lintelH / 2, z, w: actualDoorW, h: lintelH, d: thickness, mat });
  } else {
    if (leftLen > 0.1) parts.push({ x, y: yBase + height / 2, z: z - half + leftLen / 2, w: thickness, h: height, d: leftLen, mat });
    if (rightLen > 0.1) parts.push({ x, y: yBase + height / 2, z: z + half - rightLen / 2, w: thickness, h: height, d: rightLen, mat });
    parts.push({ x, y: yBase + doorHeight + lintelH / 2, z: z + doorMid, w: thickness, h: lintelH, d: actualDoorW, mat });
  }
  return parts;
}

// Casa de múltiplos andares (2 ou 3 andares) com vários cômodos internos conectados SÓ por portas (sem janelas!)
export function makeMultiStoryHouse({
  x,
  z,
  w = 13.0,
  d = 12.0,
  floors = 2,
  floorHeight = 3.5,
  wallMat = 'brick',
  interiorMat = 'concrete',
  floorMat = 'wood',
  roofMat = 'rust',
}) {
  const obstacles = [];
  const ramps = [];
  const halfW = w / 2;
  const halfD = d / 2;
  const t = 0.45;
  const slabH = 0.35;

  for (let f = 0; f < floors; f++) {
    const yBase = f * floorHeight;

    // Paredes externas: SEM janelas — apenas portas no térreo (4 entradas) e paredes fechadas com portas de sacada/acesso nos andares superiores
    if (f === 0) {
      obstacles.push(
        ...makeDoorWall({ x, yBase, z: z - halfD + t / 2, length: w, height: floorHeight, thickness: t, axis: 'x', doorWidth: 2.4, doorOffset: -2.6, mat: wallMat }),
        ...makeDoorWall({ x, yBase, z: z + halfD - t / 2, length: w, height: floorHeight, thickness: t, axis: 'x', doorWidth: 2.4, doorOffset: 2.6, mat: wallMat }),
        ...makeDoorWall({ x: x - halfW + t / 2, yBase, z, length: d, height: floorHeight, thickness: t, axis: 'z', doorWidth: 2.4, doorOffset: 2.4, mat: wallMat }),
        ...makeDoorWall({ x: x + halfW - t / 2, yBase, z, length: d, height: floorHeight, thickness: t, axis: 'z', doorWidth: 2.4, doorOffset: -2.4, mat: wallMat }),
      );
    } else {
      // Andares superiores: 2 portas para pequenas varandas externas + paredes fechadas (sem janelas)
      obstacles.push(
        ...makeDoorWall({ x, yBase, z: z - halfD + t / 2, length: w, height: floorHeight, thickness: t, axis: 'x', doorWidth: 2.4, doorOffset: 2.8, mat: wallMat }),
        ...makeDoorWall({ x, yBase, z: z + halfD - t / 2, length: w, height: floorHeight, thickness: t, axis: 'x', doorWidth: 2.4, doorOffset: -2.8, mat: wallMat }),
        { x: x - halfW + t / 2, y: yBase + floorHeight / 2, z, w: t, h: floorHeight, d, mat: wallMat },
        { x: x + halfW - t / 2, y: yBase + floorHeight / 2, z, w: t, h: floorHeight, d, mat: wallMat },
      );
      // Varandas externas nas portas do andar superior
      obstacles.push(
        { x: x + 2.8, y: yBase - slabH / 2, z: z - halfD - 1.1, w: 4.2, h: slabH, d: 2.2, mat: floorMat },
        { x: x - 2.8, y: yBase - slabH / 2, z: z + halfD + 1.1, w: 4.2, h: slabH, d: 2.2, mat: floorMat },
      );
    }

    // Divisórias internas formando 4 cômodos separados conectados APENAS por portas!
    const innerW = w - t * 2;
    const innerD = d - t * 2;
    // Parede divisória eixo X (divide Norte e Sul, com 2 portas — uma para cada par de cômodos)
    obstacles.push(
      ...makeDoorWall({ x: x - innerW / 4, yBase, z, length: innerW / 2, height: floorHeight, thickness: 0.36, axis: 'x', doorWidth: 2.1, doorOffset: 0, mat: interiorMat }),
      ...makeDoorWall({ x: x + innerW / 4, yBase, z, length: innerW / 2, height: floorHeight, thickness: 0.36, axis: 'x', doorWidth: 2.1, doorOffset: 0, mat: interiorMat }),
    );
    // Parede divisória eixo Z (divide Oeste e Leste, com porta no cômodo Sul e no cômodo Norte)
    obstacles.push(
      ...makeDoorWall({ x, yBase, z: z - innerD / 4, length: innerD / 2, height: floorHeight, thickness: 0.36, axis: 'z', doorWidth: 2.1, doorOffset: 0, mat: interiorMat }),
      ...makeDoorWall({ x, yBase, z: z + innerD / 4, length: innerD / 2, height: floorHeight, thickness: 0.36, axis: 'z', doorWidth: 2.1, doorOffset: 0, mat: interiorMat }),
    );

    // Laje do próximo andar com vão de escada no cômodo Sudoeste
    const nextY = (f + 1) * floorHeight;
    if (f < floors - 1) {
      // Metade Leste da laje (completa)
      obstacles.push({ x: x + halfW / 2, y: nextY - slabH / 2, z, w: halfW, h: slabH, d: innerD, mat: floorMat });
      // Metade Oeste-Norte da laje (deixa o quadrante SW aberto para a escada subir!)
      obstacles.push({ x: x - halfW / 2, y: nextY - slabH / 2, z: z - halfD / 2, w: halfW, h: slabH, d: innerD / 2, mat: floorMat });
      // Rampa/escada interna subindo pelo cômodo SW do andar f para o andar f+1
      ramps.push({
        minX: x - halfW + 0.7,
        maxX: x - 0.6,
        minZ: z + 0.4,
        maxZ: z + halfD - 0.7,
        yLow: yBase,
        yHigh: nextY,
        dir: '-z',
        mat: floorMat,
      });
    } else {
      // Telhado com cobertura total + parapeito baixo para combates no telhado
      obstacles.push(
        { x, y: nextY + 0.18, z, w: w + 0.5, h: 0.36, d: d + 0.5, mat: roofMat },
        { x, y: nextY + 0.75, z: z - halfD + 0.2, w: w * 0.6, h: 0.9, d: 0.35, mat: wallMat },
        { x, y: nextY + 0.75, z: z + halfD - 0.2, w: w * 0.6, h: 0.9, d: 0.35, mat: wallMat },
      );
    }
  }

  return { obstacles, ramps };
}

// Pilha tática de várias caixas empilhadas (2 a 3 níveis, escaláveis para cobertura ou parkour)
export function makeStackedCrates({ x, z, mat = 'crate', altMat = 'wood', variant = 0 }) {
  const s = variant % 2 === 0 ? 1 : -1;
  return [
    // Base (3 caixas largas)
    { x: x - 1.2 * s, y: 0.75, z: z - 0.6, w: 2.2, h: 1.5, d: 2.2, mat },
    { x: x + 1.1 * s, y: 0.75, z: z - 0.5, w: 2.2, h: 1.5, d: 2.0, mat: altMat },
    { x: x - 0.2 * s, y: 0.75, z: z + 1.5, w: 2.4, h: 1.5, d: 2.0, mat },
    // Segundo nível (2 caixas empilhadas)
    { x: x - 0.9 * s, y: 2.2, z: z - 0.3, w: 1.9, h: 1.4, d: 1.9, mat: altMat },
    { x: x + 0.9 * s, y: 2.1, z: z + 0.4, w: 1.7, h: 1.2, d: 1.7, mat },
    // Terceiro nível (topo)
    { x: x - 0.6 * s, y: 3.45, z: z - 0.1, w: 1.4, h: 1.1, d: 1.4, mat },
  ];
}

// Colunata / fileira de pilares arquitetônicos (cobertura vertical e estética monumental)
export function makePillarColonnade({ x, z, count = 5, spacing = 4.6, axis = 'x', height = 6.8, width = 1.15, mat = 'concrete', withBeam = true }) {
  const parts = [];
  const totalSpan = (count - 1) * spacing;
  const start = -totalSpan / 2;

  for (let i = 0; i < count; i++) {
    const off = start + i * spacing;
    const px = axis === 'x' ? x + off : x;
    const pz = axis === 'z' ? z + off : z;
    // Base do pilar
    parts.push({ x: px, y: 0.28, z: pz, w: width + 0.4, h: 0.56, d: width + 0.4, mat });
    // Corpo do pilar
    parts.push({ x: px, y: height / 2, z: pz, w: width, h: height, d: width, mat });
    // Capitel no topo
    parts.push({ x: px, y: height - 0.25, z: pz, w: width + 0.45, h: 0.5, d: width + 0.45, mat });
  }

  if (withBeam && count > 1) {
    if (axis === 'x') {
      parts.push({ x, y: height + 0.38, z, w: totalSpan + width + 0.5, h: 0.76, d: width + 0.3, mat });
    } else {
      parts.push({ x, y: height + 0.38, z, w: width + 0.3, h: 0.76, d: totalSpan + width + 0.5, mat });
    }
  }

  return parts;
}

// Torre MUITO ALTA (18m a 24m) que SÓ se chega por PARKOUR (sem escada nem rampa!)
export function makePureParkourTower({
  x,
  z,
  height = 22,
  size = 5.8,
  mat = 'concrete',
  trimMat = 'rust',
  padMat = 'wood',
}) {
  const half = size / 2;
  const obstacles = [
    // 4 colunas estruturais até o topo
    { x: x - half + 0.45, y: height / 2, z: z - half + 0.45, w: 0.9, h: height, d: 0.9, mat: trimMat },
    { x: x + half - 0.45, y: height / 2, z: z - half + 0.45, w: 0.9, h: height, d: 0.9, mat: trimMat },
    { x: x - half + 0.45, y: height / 2, z: z + half - 0.45, w: 0.9, h: height, d: 0.9, mat: trimMat },
    { x: x + half - 0.45, y: height / 2, z: z + half - 0.45, w: 0.9, h: height, d: 0.9, mat: trimMat },
    // Plataforma do topo (mirante sniper)
    { x, y: height - 0.25, z, w: size + 0.8, h: 0.5, d: size + 0.8, mat },
    // Parapeitos táticos no topo
    { x, y: height + 0.55, z: z - half - 0.15, w: size * 0.62, h: 1.1, d: 0.4, mat: trimMat },
    { x, y: height + 0.55, z: z + half + 0.15, w: size * 0.62, h: 1.1, d: 0.4, mat: trimMat },
    { x: x - half - 0.15, y: height + 0.55, z, w: 0.4, h: 1.1, d: size * 0.62, mat: trimMat },
    // Caixote de cobertura no topo
    { x: x - 0.8, y: height + 0.6, z: z - 0.8, w: 1.4, h: 1.2, d: 1.4, mat: 'crate' },
  ];

  // Patamares de descanso a cada ~8m dentro da torre
  for (let restY = 8; restY < height - 3; restY += 8) {
    obstacles.push({ x, y: restY - 0.2, z, w: size - 1.2, h: 0.4, d: size - 1.2, mat });
  }

  // Espiral de plataformas de PARKOUR PURO do chão (y = 1.25m) até o topo (height)!
  const steps = Math.ceil(height / 1.25);
  const dy = height / steps;
  const ringOffsets = [
    [half + 1.5, 0],
    [half + 1.35, -half - 0.85],
    [0, -half - 1.5],
    [-half - 1.35, -half - 0.85],
    [-half - 1.5, 0],
    [-half - 1.35, half + 0.85],
    [0, half + 1.5],
    [half + 1.35, half + 0.85],
  ];
  const parkourPads = [];
  for (let i = 0; i < steps; i++) {
    const [ox, oz] = ringOffsets[i % ringOffsets.length];
    const top = (i + 1) * dy;
    const padSize = i === steps - 1 ? 2.8 : 2.35;
    obstacles.push({
      x: x + ox,
      y: top - 0.2,
      z: z + oz,
      w: padSize,
      h: 0.4,
      d: padSize,
      mat: i % 2 === 0 ? padMat : trimMat,
    });
    parkourPads.push({ x: x + ox, top, z: z + oz, size: padSize });
  }

  return { obstacles, ramps: [], parkourPads };
}

export function makeTallParkourTower({
  x,
  z,
  height = 16,
  size = 6.2,
  mat = 'concrete',
  trimMat = 'rust',
  stairDir = '+z',
}) {
  const half = size / 2;
  const midH = Math.round(height * 0.45 * 2) / 2;
  const obstacles = [
    { x: x - half + 0.45, y: height / 2, z: z - half + 0.45, w: 0.9, h: height, d: 0.9, mat: trimMat },
    { x: x + half - 0.45, y: height / 2, z: z - half + 0.45, w: 0.9, h: height, d: 0.9, mat: trimMat },
    { x: x - half + 0.45, y: height / 2, z: z + half - 0.45, w: 0.9, h: height, d: 0.9, mat: trimMat },
    { x: x + half - 0.45, y: height / 2, z: z + half - 0.45, w: 0.9, h: height, d: 0.9, mat: trimMat },
    { x, y: midH - 0.25, z, w: size, h: 0.5, d: size, mat },
    { x, y: height - 0.25, z, w: size + 0.6, h: 0.5, d: size + 0.6, mat },
    { x, y: height + 0.55, z: z - half - 0.1, w: size * 0.62, h: 1.1, d: 0.4, mat: trimMat },
    { x, y: height + 0.55, z: z + half + 0.1, w: size * 0.62, h: 1.1, d: 0.4, mat: trimMat },
    { x: x - half - 0.1, y: height + 0.55, z, w: 0.4, h: 1.1, d: size * 0.62, mat: trimMat },
    { x: x - 0.9, y: height + 0.65, z: z - 0.9, w: 1.5, h: 1.3, d: 1.5, mat: 'crate' },
  ];

  const ramps = [];
  const rampLen = Math.max(8, midH * 1.55);
  if (stairDir === '+z') {
    ramps.push({ minX: x - 1.35, maxX: x + 1.35, minZ: z + half, maxZ: z + half + rampLen, yLow: 0, yHigh: midH, dir: '-z', mat: trimMat });
  } else if (stairDir === '-z') {
    ramps.push({ minX: x - 1.35, maxX: x + 1.35, minZ: z - half - rampLen, maxZ: z - half, yLow: 0, yHigh: midH, dir: '+z', mat: trimMat });
  } else if (stairDir === '+x') {
    ramps.push({ minX: x + half, maxX: x + half + rampLen, minZ: z - 1.35, maxZ: z + 1.35, yLow: 0, yHigh: midH, dir: '-x', mat: trimMat });
  } else {
    ramps.push({ minX: x - half - rampLen, maxX: x - half, minZ: z - 1.35, maxZ: z + 1.35, yLow: 0, yHigh: midH, dir: '+x', mat: trimMat });
  }

  const steps = Math.max(5, Math.ceil((height - midH) / 1.25));
  const dy = (height - midH) / steps;
  const ringOffsets = [
    [half + 1.5, 0],
    [half + 1.4, -half - 0.9],
    [0, -half - 1.5],
    [-half - 1.4, -half - 0.9],
    [-half - 1.5, 0],
    [-half - 1.4, half + 0.9],
    [0, half + 1.5],
    [half + 1.4, half + 0.9],
  ];
  const parkourPads = [];
  for (let i = 0; i < steps; i++) {
    const [ox, oz] = ringOffsets[i % ringOffsets.length];
    const top = midH + (i + 1) * dy;
    const padSize = i === steps - 1 ? 2.8 : 2.3;
    obstacles.push({ x: x + ox, y: top - 0.2, z: z + oz, w: padSize, h: 0.4, d: padSize, mat: i % 2 === 0 ? 'wood' : trimMat });
    parkourPads.push({ x: x + ox, top, z: z + oz, size: padSize });
  }

  return { obstacles, ramps, parkourPads };
}

export function makeSteppedPyramid({
  x = 0,
  z = 0,
  baseSize = 26,
  tiers = 7,
  tierHeight = 2.0,
  mat = 'brick',
  stairMat = 'wood',
  hollowCenter = true,
  withStairs = true,
}) {
  const obstacles = [];
  const ramps = [];
  const totalHeight = tiers * tierHeight;
  const shrinkPerTier = (baseSize - 5.2) / Math.max(1, tiers - 1);

  for (let i = 0; i < tiers; i++) {
    const s = baseSize - i * shrinkPerTier;
    const yBase = i * tierHeight;
    const cy = yBase + tierHeight / 2;

    if (hollowCenter && i < 2) {
      const corridorW = 4.6;
      const wingD = (s - corridorW) / 2;
      obstacles.push(
        { x, y: cy, z: z - (corridorW / 2 + wingD / 2), w: s, h: tierHeight, d: wingD, mat },
        { x, y: cy, z: z + (corridorW / 2 + wingD / 2), w: s, h: tierHeight, d: wingD, mat },
      );
    } else {
      obstacles.push({ x, y: cy, z, w: s, h: tierHeight, d: s, mat });
    }
  }

  if (withStairs) {
    ramps.push(
      { minX: x - 2.1, maxX: x + 2.1, minZ: z - baseSize / 2 - 2.2, maxZ: z - 2.0, yLow: 0, yHigh: totalHeight, dir: '+z', mat: stairMat },
      { minX: x - 2.1, maxX: x + 2.1, minZ: z + 2.0, maxZ: z + baseSize / 2 + 2.2, yLow: 0, yHigh: totalHeight, dir: '-z', mat: stairMat },
    );
  }

  obstacles.push(
    { x: x - 2.1, y: totalHeight + 0.65, z: z - 2.1, w: 0.8, h: 1.3, d: 0.8, mat: 'concrete' },
    { x: x + 2.1, y: totalHeight + 0.65, z: z - 2.1, w: 0.8, h: 1.3, d: 0.8, mat: 'concrete' },
    { x: x - 2.1, y: totalHeight + 0.65, z: z + 2.1, w: 0.8, h: 1.3, d: 0.8, mat: 'concrete' },
    { x: x + 2.1, y: totalHeight + 0.65, z: z + 2.1, w: 0.8, h: 1.3, d: 0.8, mat: 'concrete' },
  );

  return { obstacles, ramps, totalHeight };
}

function createPyramidRuinsMap() {
  const obstacles = [];
  const ramps = [];
  const groundHoles = [];

  // Grande Pirâmide Central (14m de altura, corredor interno oco + escadarias N/S)
  const mainPyr = makeSteppedPyramid({ x: 0, z: 0, baseSize: 28, tiers: 7, tierHeight: 2.0, mat: 'brick', stairMat: 'concrete', hollowCenter: true });
  obstacles.push(...mainPyr.obstacles);
  ramps.push(...mainPyr.ramps);

  // Duas Pirâmides Menores nos flancos NW e SE (10m de altura)
  const nwPyr = makeSteppedPyramid({ x: -32, z: -28, baseSize: 16, tiers: 5, tierHeight: 2.0, mat: 'brick', stairMat: 'wood', hollowCenter: false });
  const sePyr = makeSteppedPyramid({ x: 32, z: 28, baseSize: 16, tiers: 5, tierHeight: 2.0, mat: 'brick', stairMat: 'wood', hollowCenter: false });
  obstacles.push(...nwPyr.obstacles, ...sePyr.obstacles);
  ramps.push(...nwPyr.ramps, ...sePyr.ramps);

  // Catacumbas Subterrâneas (túneis fundos de 4m no Sul e Norte)
  const southTunnel = makeUndergroundTunnel({ x: 0, z: 32, axis: 'x', chamberLen: 22, rampLen: 8, width: 4.8, depth: 4.0, mat: 'brick', floorMat: 'concrete' });
  const northTunnel = makeUndergroundTunnel({ x: 0, z: -32, axis: 'x', chamberLen: 22, rampLen: 8, width: 4.8, depth: 4.0, mat: 'brick', floorMat: 'concrete' });
  obstacles.push(...southTunnel.obstacles, ...northTunnel.obstacles);
  ramps.push(...southTunnel.ramps, ...northTunnel.ramps);
  groundHoles.push(...southTunnel.groundHoles, ...northTunnel.groundHoles);

  // Duas Torres Obelisco MUITO ALTAS (22m e 20m) que SÓ se chegam por PARKOUR!
  const neTower = makePureParkourTower({ x: 34, z: -30, height: 22, size: 6.0, mat: 'brick', trimMat: 'concrete', padMat: 'wood' });
  const swTower = makePureParkourTower({ x: -34, z: 30, height: 20, size: 6.0, mat: 'brick', trimMat: 'concrete', padMat: 'wood' });
  obstacles.push(...neTower.obstacles, ...swTower.obstacles);

  // Casa-Templo de 2 andares com 4 cômodos internos só com portas
  const templeHouse = makeMultiStoryHouse({ x: -34, z: 2, w: 12.5, d: 11.5, floors: 2, wallMat: 'brick', interiorMat: 'concrete', floorMat: 'wood', roofMat: 'concrete' });
  obstacles.push(...templeHouse.obstacles);
  ramps.push(...templeHouse.ramps);

  // Colunatas de Pilares antigos flanqueando a Grande Pirâmide
  obstacles.push(
    ...makePillarColonnade({ x: 22, z: -2, count: 5, spacing: 4.8, axis: 'z', height: 7.5, width: 1.25, mat: 'brick', withBeam: true }),
    ...makePillarColonnade({ x: -20, z: -18, count: 4, spacing: 4.5, axis: 'x', height: 6.5, width: 1.2, mat: 'concrete', withBeam: true }),
  );

  // Pilhas de caixas de expedição arqueológica
  obstacles.push(
    ...makeStackedCrates({ x: 22, z: 16, mat: 'crate', altMat: 'wood', variant: 0 }),
    ...makeStackedCrates({ x: -18, z: 18, mat: 'wood', altMat: 'crate', variant: 1 }),
    ...makeStackedCrates({ x: 18, z: -18, mat: 'crate', altMat: 'wood', variant: 0 }),
  );

  // Colunas de Parkour ligando o topo da Pirâmide Central (14m) à Torre Obelisco NE (22m)
  const parkourBridge = [
    { x: 10, y: 14.5, z: -10, w: 2.8, h: 0.6, d: 2.8, mat: 'concrete' },
    { x: 14.5, y: 15.8, z: -14.5, w: 2.6, h: 0.6, d: 2.6, mat: 'concrete' },
    { x: 19, y: 17.1, z: -19, w: 2.6, h: 0.6, d: 2.6, mat: 'concrete' },
    { x: 23.5, y: 18.4, z: -23, w: 2.6, h: 0.6, d: 2.6, mat: 'concrete' },
    { x: 27.5, y: 19.7, z: -26.5, w: 2.6, h: 0.6, d: 2.6, mat: 'concrete' },
  ];
  obstacles.push(...parkourBridge);

  return {
    id: 'pyramid_ruins',
    name: 'Pirâmides de Gizé',
    summary: '104×104 · Pirâmides, catacumbas, pilares e torres 22m só parkour',
    size: 104,
    noAutoExpand: true,
    wallHeight: 8.0,
    wallThickness: 1.4,
    skyColor: 0xd9a86c,
    fogColor: 0xe6c494,
    floorMat: 'sand',
    perimeterMat: 'sandstoneWall',
    obstacles,
    ramps,
    groundHoles,
    trees: [
      { x: -45, z: -42, scale: 1.1 },
      { x: 45, z: 42, scale: 1.15 },
      { x: -44, z: 18, scale: 0.95 },
      { x: 44, z: -14, scale: 1.0 },
    ],
    spawns: [
      { x: 0, y: 0, z: 46, yaw: 0 },
      { x: 0, y: 0, z: -46, yaw: Math.PI },
      { x: -46, y: 0, z: -14, yaw: -Math.PI / 2 },
      { x: 46, y: 0, z: 0, yaw: Math.PI / 2 },
    ],
  };
}

function createPyramidOasisMap() {
  const obstacles = [];
  const ramps = [];
  const groundHoles = [];

  // Pirâmide Monumental do Norte (16m de altura, 8 degraus, corredor interno)
  const grandPyr = makeSteppedPyramid({ x: 0, z: -16, baseSize: 30, tiers: 8, tierHeight: 2.0, mat: 'brick', stairMat: 'concrete', hollowCenter: true });
  obstacles.push(...grandPyr.obstacles);
  ramps.push(...grandPyr.ramps);

  // Pirâmides Gêmeas do Sul (10m cada)
  const swPyr = makeSteppedPyramid({ x: -28, z: 26, baseSize: 16, tiers: 5, tierHeight: 2.0, mat: 'brick', stairMat: 'wood', hollowCenter: false });
  const sePyr = makeSteppedPyramid({ x: 28, z: 26, baseSize: 16, tiers: 5, tierHeight: 2.0, mat: 'brick', stairMat: 'wood', hollowCenter: false });
  obstacles.push(...swPyr.obstacles, ...sePyr.obstacles);
  ramps.push(...swPyr.ramps, ...sePyr.ramps);

  // Duas Torres Gigantes de 24m que SÓ chegam por PARKOUR PURO!
  const westSpire = makePureParkourTower({ x: -38, z: -20, height: 24, size: 5.8, mat: 'concrete', trimMat: 'brick', padMat: 'wood' });
  const eastSpire = makePureParkourTower({ x: 38, z: -20, height: 24, size: 5.8, mat: 'concrete', trimMat: 'brick', padMat: 'wood' });
  obstacles.push(...westSpire.obstacles, ...eastSpire.obstacles);

  // Casa de 2 andares com vários cômodos só com portas no centro-sul
  const oasisHouse = makeMultiStoryHouse({ x: 0, z: 26, w: 13.0, d: 12.0, floors: 2, wallMat: 'brick', interiorMat: 'concrete', floorMat: 'wood', roofMat: 'concrete' });
  obstacles.push(...oasisHouse.obstacles);
  ramps.push(...oasisHouse.ramps);

  // Túnel subterrâneo da tumba cruzando o centro
  const tombTunnel = makeUndergroundTunnel({ x: 0, z: 6, axis: 'x', chamberLen: 22, rampLen: 7.5, width: 4.8, depth: 3.8, mat: 'brick', floorMat: 'concrete' });
  obstacles.push(...tombTunnel.obstacles);
  ramps.push(...tombTunnel.ramps);
  groundHoles.push(...tombTunnel.groundHoles);

  // Salão de Pilares (colunatas paralelas + pilares soltos)
  obstacles.push(
    ...makePillarColonnade({ x: -22, z: 0, count: 5, spacing: 4.6, axis: 'z', height: 7.2, width: 1.2, mat: 'brick', withBeam: true }),
    ...makePillarColonnade({ x: 22, z: 0, count: 5, spacing: 4.6, axis: 'z', height: 7.2, width: 1.2, mat: 'brick', withBeam: true }),
  );

  // Caixas empilhadas espalhadas pelo vale
  obstacles.push(
    ...makeStackedCrates({ x: -12, z: 12, mat: 'crate', altMat: 'wood', variant: 0 }),
    ...makeStackedCrates({ x: 12, z: 12, mat: 'wood', altMat: 'crate', variant: 1 }),
    ...makeStackedCrates({ x: -32, z: 4, mat: 'crate', altMat: 'wood', variant: 1 }),
    ...makeStackedCrates({ x: 32, z: 4, mat: 'crate', altMat: 'wood', variant: 0 }),
  );

  return {
    id: 'pyramid_oasis',
    name: 'Templo das Pirâmides',
    summary: '108×108 · 3 pirâmides, torres 24m só parkour, casa 2 andares e pilares',
    size: 108,
    noAutoExpand: true,
    wallHeight: 8.5,
    wallThickness: 1.4,
    skyColor: 0x89bce0,
    fogColor: 0xe3cca6,
    floorMat: 'sand',
    perimeterMat: 'sandstoneWall',
    obstacles,
    ramps,
    groundHoles,
    trees: [
      { x: -46, z: -42, scale: 1.2 },
      { x: 46, z: -42, scale: 1.2 },
      { x: -46, z: 42, scale: 1.15 },
      { x: 46, z: 42, scale: 1.15 },
      { x: -45, z: 0, scale: 1.1 },
      { x: 45, z: 0, scale: 1.1 },
      { x: -16, z: -42, scale: 1.05 },
      { x: 16, z: -42, scale: 1.05 },
      { x: -14, z: 42, scale: 1.0 },
      { x: 14, z: 42, scale: 1.0 },
    ],
    spawns: [
      { x: 0, y: 0, z: 48, yaw: 0 },
      { x: 0, y: 0, z: -48, yaw: Math.PI },
      { x: -48, y: 0, z: 14, yaw: -Math.PI / 2 },
      { x: 48, y: 0, z: 14, yaw: Math.PI / 2 },
    ],
  };
}

function createCanyonFortressMap() {
  const obstacles = [];
  const ramps = [];
  const groundHoles = [];

  // Torres Gêmeas de 18m conectadas por ponte aérea
  const westTower = makeTallParkourTower({ x: -24, z: 0, height: 18, size: 7.0, mat: 'concrete', trimMat: 'rust', stairDir: '+z' });
  const eastTower = makeTallParkourTower({ x: 24, z: 0, height: 18, size: 7.0, mat: 'concrete', trimMat: 'rust', stairDir: '-z' });
  obstacles.push(...westTower.obstacles, ...eastTower.obstacles);
  ramps.push(...westTower.ramps, ...eastTower.ramps);

  // Torre de Parkour Puro de 24m no canto NE!
  const skySpire = makePureParkourTower({ x: 38, z: -36, height: 24, size: 5.8, mat: 'concrete', trimMat: 'rust', padMat: 'wood' });
  obstacles.push(...skySpire.obstacles);

  // Casa-Quartel de 2 andares com 4 cômodos só com portas no canto SW
  const barracks = makeMultiStoryHouse({ x: -34, z: 34, w: 13.0, d: 12.0, floors: 2, wallMat: 'concrete', interiorMat: 'brick', floorMat: 'wood', roofMat: 'rust' });
  obstacles.push(...barracks.obstacles);
  ramps.push(...barracks.ramps);

  // Ponte aérea ligando as duas torres a 18m de altura
  obstacles.push(
    { x: 0, y: 17.7, z: 0, w: 41.5, h: 0.6, d: 3.6, mat: 'rust' },
    { x: -9, y: 18.6, z: -1.55, w: 4.0, h: 1.2, d: 0.45, mat: 'concrete' },
    { x: 9, y: 18.6, z: 1.55, w: 4.0, h: 1.2, d: 0.45, mat: 'concrete' },
    { x: 0, y: 18.6, z: 0, w: 2.2, h: 1.2, d: 2.0, mat: 'crate' },
  );

  // Dois Túneis Subterrâneos de mina (profundidade 3.8m)
  const tunnelN = makeUndergroundTunnel({ x: 0, z: -24, axis: 'x', chamberLen: 24, rampLen: 8, width: 4.8, depth: 3.8, mat: 'concrete', floorMat: 'rust' });
  const tunnelS = makeUndergroundTunnel({ x: 0, z: 24, axis: 'x', chamberLen: 24, rampLen: 8, width: 4.8, depth: 3.8, mat: 'concrete', floorMat: 'rust' });
  obstacles.push(...tunnelN.obstacles, ...tunnelS.obstacles);
  ramps.push(...tunnelN.ramps, ...tunnelS.ramps);
  groundHoles.push(...tunnelN.groundHoles, ...tunnelS.groundHoles);

  // Pilares de sustentação e caixas empilhadas no pátio
  obstacles.push(
    ...makePillarColonnade({ x: 0, z: -12, count: 5, spacing: 4.5, axis: 'x', height: 7.0, mat: 'brick', withBeam: true }),
    ...makePillarColonnade({ x: 0, z: 12, count: 5, spacing: 4.5, axis: 'x', height: 7.0, mat: 'brick', withBeam: true }),
    ...makeStackedCrates({ x: -11, z: -5, mat: 'crate', altMat: 'wood', variant: 0 }),
    ...makeStackedCrates({ x: 11, z: 5, mat: 'wood', altMat: 'crate', variant: 1 }),
  );

  // Espiral de Parkour Central (sobe do chão até a ponte aérea em 18m!)
  const spireSteps = 14;
  for (let i = 0; i < spireSteps; i++) {
    const angle = i * 0.72;
    const radius = 6.2;
    const top = 1.25 + i * 1.25;
    obstacles.push({
      x: Math.cos(angle) * radius,
      y: top - 0.2,
      z: Math.sin(angle) * radius,
      w: 2.5,
      h: 0.4,
      d: 2.5,
      mat: i % 2 === 0 ? 'wood' : 'concrete',
    });
  }

  return {
    id: 'canyon_fortress',
    name: 'Fortaleza do Abismo',
    summary: '104×104 · Torres 18–24 m, casa 2 andares, pilares, túneis e parkour',
    size: 104,
    noAutoExpand: true,
    wallHeight: 8.5,
    wallThickness: 1.4,
    skyColor: 0x7b98b8,
    fogColor: 0xc29b82,
    floorMat: 'sand',
    perimeterMat: 'brick',
    obstacles,
    ramps,
    groundHoles,
    trees: [
      { x: -45, z: -40, scale: 1.15 },
      { x: -45, z: -22, scale: 1.05 },
      { x: 45, z: 38, scale: 1.2 },
      { x: 45, z: 18, scale: 1.1 },
      { x: -18, z: -44, scale: 1.0 },
      { x: 18, z: 44, scale: 1.05 },
    ],
    spawns: [
      { x: 0, y: 0, z: 45, yaw: 0 },
      { x: 0, y: 0, z: -45, yaw: Math.PI },
      { x: -46, y: 0, z: 0, yaw: -Math.PI / 2 },
      { x: 46, y: 0, z: 0, yaw: Math.PI / 2 },
    ],
  };
}

export const EXTRA_MAPS = {
  pyramid_ruins: createPyramidRuinsMap(),
  pyramid_oasis: createPyramidOasisMap(),
  canyon_fortress: createCanyonFortressMap(),
};

// Aplica melhorias de relevo (túneis, torres altas só parkour, casas de vários andares só com porta,
// pilares, caixas empilhadas e mais árvores) nos mapas clássicos!
export function enhanceClassicMaps(maps) {
  const applyStructure = (map, struct) => {
    if (!map) return;
    map.obstacles.push(...(struct.obstacles || []));
    map.ramps = [...(map.ramps || []), ...(struct.ramps || [])];
    if (struct.groundHoles?.length) {
      map.groundHoles = [...(map.groundHoles || []), ...struct.groundHoles];
    }
  };
  const addTrees = (map, trees) => {
    if (!map) return;
    map.trees = [...(map.trees || []), ...trees];
  };

  if (maps.arena_01) {
    applyStructure(maps.arena_01, makeUndergroundTunnel({ x: 0, z: 38, axis: 'x', chamberLen: 20, rampLen: 7.5, width: 4.4, depth: 3.6, mat: 'concrete', floorMat: 'rust' }));
    applyStructure(maps.arena_01, makePureParkourTower({ x: 42, z: -18, height: 22, size: 5.8, mat: 'concrete', trimMat: 'rust', padMat: 'wood' }));
    applyStructure(maps.arena_01, makeMultiStoryHouse({ x: -42, z: 22, w: 12.5, d: 11.5, floors: 2, wallMat: 'brick', interiorMat: 'concrete', floorMat: 'wood', roofMat: 'rust' }));
    maps.arena_01.obstacles.push(
      ...makePillarColonnade({ x: 14, z: 0, count: 4, spacing: 4.5, axis: 'z', height: 6.5, mat: 'concrete', withBeam: true }),
      ...makeStackedCrates({ x: -13, z: -18, mat: 'crate', altMat: 'wood', variant: 0 }),
      ...makeStackedCrates({ x: 15, z: 16, mat: 'wood', altMat: 'crate', variant: 1 }),
    );
    addTrees(maps.arena_01, [
      { x: -48, z: -44, scale: 1.15 }, { x: 48, z: -44, scale: 1.1 },
      { x: -48, z: 44, scale: 1.2 }, { x: 48, z: 44, scale: 1.15 },
      { x: 48, z: 0, scale: 1.05 }, { x: -48, z: -4, scale: 1.05 },
    ]);
    maps.arena_01.summary = `${maps.arena_01.size}×${maps.arena_01.size} · Túnel, casa 2 andares, pilares e torre 22m parkour`;
  }

  if (maps.forest_camp) {
    applyStructure(maps.forest_camp, makeUndergroundTunnel({ x: 0, z: 34, axis: 'x', chamberLen: 18, rampLen: 7.2, width: 4.4, depth: 3.5, mat: 'wood', floorMat: 'brick' }));
    applyStructure(maps.forest_camp, makePureParkourTower({ x: 36, z: 18, height: 20, size: 5.6, mat: 'wood', trimMat: 'rust', padMat: 'wood' }));
    applyStructure(maps.forest_camp, makeMultiStoryHouse({ x: -36, z: -16, w: 12.0, d: 11.5, floors: 2, wallMat: 'wood', interiorMat: 'wood', floorMat: 'wood', roofMat: 'rust' }));
    maps.forest_camp.obstacles.push(
      ...makePillarColonnade({ x: 0, z: -36, count: 5, spacing: 4.4, axis: 'x', height: 6.0, mat: 'wood', withBeam: true }),
      ...makeStackedCrates({ x: 12, z: 24, mat: 'crate', altMat: 'wood', variant: 0 }),
      ...makeStackedCrates({ x: -12, z: -24, mat: 'wood', altMat: 'crate', variant: 1 }),
    );
    addTrees(maps.forest_camp, [
      { x: -42, z: -38, scale: 1.25 }, { x: -42, z: -28, scale: 1.1 },
      { x: -42, z: 12, scale: 1.2 }, { x: -42, z: 36, scale: 1.25 },
      { x: 42, z: -38, scale: 1.2 }, { x: 42, z: -22, scale: 1.15 },
      { x: 42, z: -4, scale: 1.1 }, { x: 42, z: 36, scale: 1.25 },
      { x: -22, z: 40, scale: 1.15 }, { x: 22, z: 40, scale: 1.15 },
      { x: -20, z: -40, scale: 1.1 }, { x: 20, z: -40, scale: 1.1 },
    ]);
    maps.forest_camp.summary = `${maps.forest_camp.size}×${maps.forest_camp.size} · Floresta densa, casa 2 andares, túnel e torre 20m`;
  }

  if (maps.desert_town) {
    applyStructure(maps.desert_town, makeMultiStoryHouse({ x: -38, z: 0, w: 12.0, d: 11.5, floors: 2, wallMat: 'brick', interiorMat: 'concrete', floorMat: 'wood', roofMat: 'concrete' }));
    applyStructure(maps.desert_town, makePureParkourTower({ x: 38, z: -18, height: 20, size: 5.6, mat: 'brick', trimMat: 'concrete', padMat: 'wood' }));
    maps.desert_town.obstacles.push(
      ...makePillarColonnade({ x: 0, z: 36, count: 5, spacing: 4.6, axis: 'x', height: 6.5, mat: 'brick', withBeam: true }),
      ...makeStackedCrates({ x: 34, z: 16, mat: 'crate', altMat: 'wood', variant: 0 }),
    );
    addTrees(maps.desert_town, [
      { x: -44, z: -38, scale: 1.05 }, { x: 44, z: 38, scale: 1.1 },
      { x: -44, z: 38, scale: 1.0 }, { x: 44, z: -38, scale: 1.05 },
    ]);
    maps.desert_town.summary = `${maps.desert_town.size}×${maps.desert_town.size} · Casas 2 andares, pilares, caixas e torre 20m`;
  }

  if (maps.cargo_dock) {
    applyStructure(maps.cargo_dock, makeUndergroundTunnel({ x: 0, z: -36, axis: 'x', chamberLen: 20, rampLen: 7.5, width: 4.6, depth: 3.6, mat: 'concrete', floorMat: 'rust' }));
    applyStructure(maps.cargo_dock, makePureParkourTower({ x: -40, z: 14, height: 22, size: 5.8, mat: 'rust', trimMat: 'concrete', padMat: 'crate' }));
    maps.cargo_dock.obstacles.push(
      ...makePillarColonnade({ x: 38, z: -6, count: 5, spacing: 4.6, axis: 'z', height: 7.0, mat: 'rust', withBeam: true }),
      ...makeStackedCrates({ x: 16, z: 34, mat: 'crate', altMat: 'rust', variant: 0 }),
      ...makeStackedCrates({ x: -16, z: 34, mat: 'wood', altMat: 'crate', variant: 1 }),
    );
    maps.cargo_dock.summary = `${maps.cargo_dock.size}×${maps.cargo_dock.size} · Contêineres, caixas empilhadas, túnel e torre 22m`;
  }

  if (maps.snow_fort) {
    applyStructure(maps.snow_fort, makeUndergroundTunnel({ x: 0, z: 35, axis: 'x', chamberLen: 18, rampLen: 7.2, width: 4.4, depth: 3.5, mat: 'concrete', floorMat: 'brick' }));
    applyStructure(maps.snow_fort, makeMultiStoryHouse({ x: 38, z: 0, w: 12.0, d: 11.5, floors: 2, wallMat: 'concrete', interiorMat: 'wood', floorMat: 'wood', roofMat: 'rust' }));
    applyStructure(maps.snow_fort, makePureParkourTower({ x: -38, z: 0, height: 20, size: 5.6, mat: 'concrete', trimMat: 'rust', padMat: 'wood' }));
    maps.snow_fort.obstacles.push(
      ...makeStackedCrates({ x: 0, z: -34, mat: 'crate', altMat: 'wood', variant: 0 }),
    );
    addTrees(maps.snow_fort, [
      { x: -42, z: -24, scale: 1.2 }, { x: 42, z: -24, scale: 1.2 },
      { x: -42, z: 24, scale: 1.15 }, { x: 42, z: 24, scale: 1.15 },
      { x: -24, z: -42, scale: 1.1 }, { x: 24, z: -42, scale: 1.1 },
    ]);
    maps.snow_fort.summary = `${maps.snow_fort.size}×${maps.snow_fort.size} · Forte, casa 2 andares, túnel ártico e torre 20m`;
  }
}
