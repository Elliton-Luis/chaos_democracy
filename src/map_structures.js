// Estruturas arquitetônicas avançadas (túneis subterrâneos, torres altas com parkour puro,
// casas de vários andares com cômodos só com portas, pilares, caixas empilhadas e pirâmides)
// construídas sem sobreposição de geometria (zero Z-fighting).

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
  const topGap = 0.05; // Evita Z-fighting com o plano do chão em y = 0
  const wallH = depth - topGap;
  const wallCy = -depth + wallH / 2;
  const ceilH = 0.32;
  const ceilCy = -topGap - ceilH / 2;
  const obstacles = [];
  const ramps = [];
  const groundHoles = [];

  if (axis === 'z') {
    // Piso subterrâneo (estritamente abaixo de y = -depth)
    obstacles.push({ x, y: -depth - 0.3, z, w: width + wallT * 2, h: 0.6, d: totalLen + 0.8, mat: floorMat });
    // Teto da câmara central (estritamente entre as paredes laterais e abaixo de y = 0)
    obstacles.push({ x, y: ceilCy, z, w: width, h: ceilH, d: chamberLen, mat });
    // Paredes laterais do túnel (estritamente acima do piso e abaixo de y = 0)
    obstacles.push({ x: x - halfW - wallT / 2, y: wallCy, z, w: wallT, h: wallH, d: totalLen, mat });
    obstacles.push({ x: x + halfW + wallT / 2, y: wallCy, z, w: wallT, h: wallH, d: totalLen, mat });
    // Muretas baixas na superfície sinalizando as entradas
    for (const sign of [-1, 1]) {
      const rz = z + sign * (halfC + rampLen / 2);
      obstacles.push({ x: x - halfW - 0.32, y: 0.32, z: rz, w: 0.52, h: 0.64, d: rampLen, mat: 'rust' });
      obstacles.push({ x: x + halfW + 0.32, y: 0.32, z: rz, w: 0.52, h: 0.64, d: rampLen, mat: 'rust' });
    }
    // Cobertura tática dentro do túnel
    obstacles.push({ x: x - 0.8, y: -depth + 0.6, z: z - 2.8, w: 1.4, h: 1.2, d: 1.4, mat: coverMat });
    obstacles.push({ x: x + 0.8, y: -depth + 0.6, z: z + 2.8, w: 1.4, h: 1.2, d: 1.4, mat: coverMat });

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
    obstacles.push({ x, y: ceilCy, z, w: chamberLen, h: ceilH, d: width, mat });
    obstacles.push({ x, y: wallCy, z: z - halfW - wallT / 2, w: totalLen, h: wallH, d: wallT, mat });
    obstacles.push({ x, y: wallCy, z: z + halfW + wallT / 2, w: totalLen, h: wallH, d: wallT, mat });
    for (const sign of [-1, 1]) {
      const rx = x + sign * (halfC + rampLen / 2);
      obstacles.push({ x: rx, y: 0.32, z: z - halfW - 0.32, w: rampLen, h: 0.64, d: 0.52, mat: 'rust' });
      obstacles.push({ x: rx, y: 0.32, z: z + halfW + 0.32, w: rampLen, h: 0.64, d: 0.52, mat: 'rust' });
    }
    obstacles.push({ x: x - 2.8, y: -depth + 0.6, z: z - 0.8, w: 1.4, h: 1.2, d: 1.4, mat: coverMat });
    obstacles.push({ x: x + 2.8, y: -depth + 0.6, z: z + 0.8, w: 1.4, h: 1.2, d: 1.4, mat: coverMat });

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

// Parede com porta (sem janelas): pilares laterais + viga superior, sem sobreposição
function makeDoorWall({ x, yBase = 0, z, length, height = 3.2, thickness = 0.45, axis = 'x', doorWidth = 2.3, doorHeight = 2.55, doorOffset = 0, mat = 'brick' }) {
  const parts = [];
  const half = length / 2;
  const dStart = Math.max(-half + 0.4, doorOffset - doorWidth / 2);
  const dEnd = Math.min(half - 0.4, doorOffset + doorWidth / 2);
  const leftLen = dStart - (-half);
  const rightLen = half - dEnd;
  const actualDoorH = Math.min(doorHeight, height - 0.35);
  const lintelH = Math.max(0.35, height - actualDoorH);
  const actualDoorW = dEnd - dStart;
  const doorMid = (dStart + dEnd) / 2;

  if (axis === 'x') {
    if (leftLen > 0.1) parts.push({ x: x - half + leftLen / 2, y: yBase + height / 2, z, w: leftLen, h: height, d: thickness, mat });
    if (rightLen > 0.1) parts.push({ x: x + half - rightLen / 2, y: yBase + height / 2, z, w: rightLen, h: height, d: thickness, mat });
    parts.push({ x: x + doorMid, y: yBase + actualDoorH + lintelH / 2, z, w: actualDoorW, h: lintelH, d: thickness, mat });
  } else {
    if (leftLen > 0.1) parts.push({ x, y: yBase + height / 2, z: z - half + leftLen / 2, w: thickness, h: height, d: leftLen, mat });
    if (rightLen > 0.1) parts.push({ x, y: yBase + height / 2, z: z + half - rightLen / 2, w: thickness, h: height, d: rightLen, mat });
    parts.push({ x, y: yBase + actualDoorH + lintelH / 2, z: z + doorMid, w: thickness, h: lintelH, d: actualDoorW, mat });
  }
  return parts;
}

// Casa de múltiplos andares com vários cômodos internos conectados SÓ por portas (zero sobreposição!)
export function makeMultiStoryHouse({
  x,
  z,
  w = 13.0,
  d = 12.0,
  floors = 2,
  floorHeight = 3.6,
  wallMat = 'brick',
  interiorMat = 'concrete',
  floorMat = 'wood',
  roofMat = 'rust',
}) {
  const obstacles = [];
  const ramps = [];
  const halfW = w / 2;
  const halfD = d / 2;
  const t = 0.46;
  const slabH = 0.36;
  const innerW = w - t * 2;
  const innerD = d - t * 2;
  const divT = 0.36;

  for (let f = 0; f < floors; f++) {
    const yBase = f * floorHeight;
    const isTopFloor = f === floors - 1;
    const wallH = isTopFloor ? floorHeight : floorHeight - slabH;

    // Paredes externas: N/S com largura w; L/O com profundidade innerD (zero sobreposição nos cantos!)
    if (f === 0) {
      obstacles.push(
        ...makeDoorWall({ x, yBase, z: z - halfD + t / 2, length: w, height: wallH, thickness: t, axis: 'x', doorWidth: 2.4, doorOffset: -2.6, mat: wallMat }),
        ...makeDoorWall({ x, yBase, z: z + halfD - t / 2, length: w, height: wallH, thickness: t, axis: 'x', doorWidth: 2.4, doorOffset: 2.6, mat: wallMat }),
        ...makeDoorWall({ x: x - halfW + t / 2, yBase, z, length: innerD, height: wallH, thickness: t, axis: 'z', doorWidth: 2.4, doorOffset: 2.2, mat: wallMat }),
        ...makeDoorWall({ x: x + halfW - t / 2, yBase, z, length: innerD, height: wallH, thickness: t, axis: 'z', doorWidth: 2.4, doorOffset: -2.2, mat: wallMat }),
      );
    } else {
      obstacles.push(
        ...makeDoorWall({ x, yBase, z: z - halfD + t / 2, length: w, height: wallH, thickness: t, axis: 'x', doorWidth: 2.4, doorOffset: 2.8, mat: wallMat }),
        ...makeDoorWall({ x, yBase, z: z + halfD - t / 2, length: w, height: wallH, thickness: t, axis: 'x', doorWidth: 2.4, doorOffset: -2.8, mat: wallMat }),
        { x: x - halfW + t / 2, y: yBase + wallH / 2, z, w: t, h: wallH, d: innerD, mat: wallMat },
        { x: x + halfW - t / 2, y: yBase + wallH / 2, z, w: t, h: wallH, d: innerD, mat: wallMat },
      );
      // Varandas externas coladas por fora (sem invadir a parede)
      obstacles.push(
        { x: x + 2.8, y: yBase - slabH / 2, z: z - halfD - 1.1, w: 4.2, h: slabH, d: 2.2, mat: floorMat },
        { x: x - 2.8, y: yBase - slabH / 2, z: z + halfD + 1.1, w: 4.2, h: slabH, d: 2.2, mat: floorMat },
      );
    }

    // Divisórias internas (4 cômodos separados só com portas, sem cruzar no centro!)
    const segZLen = innerD / 2 - divT / 2;
    obstacles.push(
      ...makeDoorWall({ x: x - innerW / 4, yBase, z, length: innerW / 2, height: wallH, thickness: divT, axis: 'x', doorWidth: 2.1, doorOffset: 0, mat: interiorMat }),
      ...makeDoorWall({ x: x + innerW / 4, yBase, z, length: innerW / 2, height: wallH, thickness: divT, axis: 'x', doorWidth: 2.1, doorOffset: 0, mat: interiorMat }),
      ...makeDoorWall({ x, yBase, z: z - divT / 2 - segZLen / 2, length: segZLen, height: wallH, thickness: divT, axis: 'z', doorWidth: 2.0, doorOffset: 0, mat: interiorMat }),
      ...makeDoorWall({ x, yBase, z: z + divT / 2 + segZLen / 2, length: segZLen, height: wallH, thickness: divT, axis: 'z', doorWidth: 2.0, doorOffset: 0, mat: interiorMat }),
    );

    const nextY = (f + 1) * floorHeight;
    if (!isTopFloor) {
      // Laje entre andares: 2 blocos justapostos cobrindo Leste e NW (deixando o cômodo SW aberto p/ escada!)
      obstacles.push(
        { x: x + halfW / 2, y: nextY - slabH / 2, z, w: halfW, h: slabH, d, mat: floorMat },
        { x: x - halfW / 2, y: nextY - slabH / 2, z: z - halfD / 2, w: halfW, h: slabH, d: halfD, mat: floorMat },
      );
      // Rampa interna estritamente dentro do cômodo SW (sem encostar nas paredes)
      ramps.push({
        minX: x - innerW / 2 + 0.15,
        maxX: x - divT / 2 - 0.15,
        minZ: z + divT / 2 + 0.15,
        maxZ: z + innerD / 2 - 0.15,
        yLow: yBase,
        yHigh: nextY,
        dir: '-z',
        mat: floorMat,
      });
    } else {
      // Telhado estritamente acima das paredes do último andar + parapeitos separados
      obstacles.push(
        { x, y: nextY + 0.18, z, w: w + 0.5, h: 0.36, d: d + 0.5, mat: roofMat },
        { x, y: nextY + 0.36 + 0.45, z: z - halfD + 0.2, w: w * 0.6, h: 0.9, d: 0.36, mat: wallMat },
        { x, y: nextY + 0.36 + 0.45, z: z + halfD - 0.2, w: w * 0.6, h: 0.9, d: 0.36, mat: wallMat },
      );
    }
  }

  return { obstacles, ramps };
}

// Pilha tática de caixas empilhadas (3 níveis, zero sobreposição!)
export function makeStackedCrates({ x, z, mat = 'crate', altMat = 'wood', variant = 0 }) {
  const s = variant % 2 === 0 ? 1 : -1;
  return [
    // Nível 1 (base y = 0..1.5, separados sem interseção)
    { x: x - 1.15 * s, y: 0.75, z: z - 0.6, w: 2.2, h: 1.5, d: 2.0, mat },
    { x: x + 1.15 * s, y: 0.75, z: z - 0.6, w: 2.2, h: 1.5, d: 2.0, mat: altMat },
    { x: x - 0.2 * s, y: 0.75, z: z + 1.5, w: 2.4, h: 1.5, d: 2.0, mat },
    // Nível 2 (estritamente apoiado em y = 1.5..2.8)
    { x: x - 1.0 * s, y: 2.15, z: z - 0.5, w: 1.8, h: 1.3, d: 1.8, mat: altMat },
    { x: x + 1.05 * s, y: 2.1, z: z - 0.5, w: 1.7, h: 1.2, d: 1.7, mat },
    // Nível 3 (topo apoiado em y = 2.8..3.9)
    { x: x - 0.95 * s, y: 3.35, z: z - 0.5, w: 1.4, h: 1.1, d: 1.4, mat },
  ];
}

// Colunata / fileira de pilares (base, fuste, capitel e viga estritamente empilhados, zero sobreposição!)
export function makePillarColonnade({ x, z, count = 5, spacing = 4.6, axis = 'x', height = 6.8, width = 1.15, mat = 'concrete', withBeam = true }) {
  const parts = [];
  const totalSpan = (count - 1) * spacing;
  const start = -totalSpan / 2;
  const baseH = 0.56;
  const capH = 0.5;
  const shaftH = Math.max(0.5, height - baseH - capH);

  for (let i = 0; i < count; i++) {
    const off = start + i * spacing;
    const px = axis === 'x' ? x + off : x;
    const pz = axis === 'z' ? z + off : z;
    parts.push({ x: px, y: baseH / 2, z: pz, w: width + 0.4, h: baseH, d: width + 0.4, mat });
    parts.push({ x: px, y: baseH + shaftH / 2, z: pz, w: width, h: shaftH, d: width, mat });
    parts.push({ x: px, y: baseH + shaftH + capH / 2, z: pz, w: width + 0.45, h: capH, d: width + 0.45, mat });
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

// Helper interno: pilares segmentados para torres (param exatamente nas lajes, zero Z-fighting!)
function addSegmentedTowerPillars(obstacles, x, z, half, slabTops, slabH, mat) {
  let prevTop = 0;
  for (const top of slabTops) {
    const segH = top - slabH - prevTop;
    if (segH > 0.1) {
      const cy = prevTop + segH / 2;
      obstacles.push(
        { x: x - half + 0.45, y: cy, z: z - half + 0.45, w: 0.9, h: segH, d: 0.9, mat },
        { x: x + half - 0.45, y: cy, z: z - half + 0.45, w: 0.9, h: segH, d: 0.9, mat },
        { x: x - half + 0.45, y: cy, z: z + half - 0.45, w: 0.9, h: segH, d: 0.9, mat },
        { x: x + half - 0.45, y: cy, z: z + half - 0.45, w: 0.9, h: segH, d: 0.9, mat },
      );
    }
    prevTop = top;
  }
}

// Torre MUITO ALTA (18m a 24m) que SÓ se chega por PARKOUR (sem escada nem rampa, zero sobreposição!)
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
  const slabH = 0.5;
  const restLevels = [];
  for (let restY = 8; restY < height - 3; restY += 8) restLevels.push(restY);
  const allLevels = [...restLevels, height];

  const obstacles = [];
  addSegmentedTowerPillars(obstacles, x, z, half, allLevels, slabH, trimMat);

  // Patamares de descanso + plataforma do topo
  for (const restY of restLevels) {
    obstacles.push({ x, y: restY - slabH / 2, z, w: size, h: slabH, d: size, mat });
  }
  obstacles.push(
    { x, y: height - slabH / 2, z, w: size + 0.6, h: slabH, d: size + 0.6, mat },
    // Parapeitos táticos no topo (separados nos cantos, zero sobreposição)
    { x, y: height + 0.55, z: z - half - 0.1, w: size * 0.62, h: 1.1, d: 0.4, mat: trimMat },
    { x, y: height + 0.55, z: z + half + 0.1, w: size * 0.62, h: 1.1, d: 0.4, mat: trimMat },
    { x: x - half - 0.1, y: height + 0.55, z, w: 0.4, h: 1.1, d: size * 0.62, mat: trimMat },
    { x: x - 0.8, y: height + 0.6, z: z - 0.8, w: 1.4, h: 1.2, d: 1.4, mat: 'crate' },
  );

  // Espiral de plataformas de PARKOUR PURO do chão até o topo (fora da torre, zero sobreposição!)
  const steps = Math.ceil(height / 1.25);
  const dy = height / steps;
  const padDist = half + 1.85;
  const ringOffsets = [
    [padDist, 0],
    [padDist - 0.05, -half - 1.35],
    [0, -padDist],
    [-padDist + 0.05, -half - 1.35],
    [-padDist, 0],
    [-padDist + 0.05, half + 1.35],
    [0, padDist],
    [padDist - 0.05, half + 1.35],
  ];
  const parkourPads = [];
  for (let i = 0; i < steps; i++) {
    const [ox, oz] = ringOffsets[i % ringOffsets.length];
    const top = (i + 1) * dy;
    const padSize = 2.2;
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
  const slabH = 0.5;
  const midH = Math.round(height * 0.45 * 2) / 2;
  const obstacles = [];

  addSegmentedTowerPillars(obstacles, x, z, half, [midH, height], slabH, trimMat);

  obstacles.push(
    { x, y: midH - slabH / 2, z, w: size, h: slabH, d: size, mat },
    { x, y: height - slabH / 2, z, w: size + 0.6, h: slabH, d: size + 0.6, mat },
    { x, y: height + 0.55, z: z - half - 0.1, w: size * 0.62, h: 1.1, d: 0.4, mat: trimMat },
    { x, y: height + 0.55, z: z + half + 0.1, w: size * 0.62, h: 1.1, d: 0.4, mat: trimMat },
    { x: x - half - 0.1, y: height + 0.55, z, w: 0.4, h: 1.1, d: size * 0.62, mat: trimMat },
    { x: x - 0.9, y: height + 0.65, z: z - 0.9, w: 1.5, h: 1.3, d: 1.5, mat: 'crate' },
  );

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
  const padDist = half + 1.85;
  const ringOffsets = [
    [padDist, 0],
    [padDist - 0.05, -half - 1.35],
    [0, -padDist],
    [-padDist + 0.05, -half - 1.35],
    [-padDist, 0],
    [-padDist + 0.05, half + 1.35],
    [0, padDist],
    [padDist - 0.05, half + 1.35],
  ];
  const parkourPads = [];
  for (let i = 0; i < steps; i++) {
    const [ox, oz] = ringOffsets[i % ringOffsets.length];
    const top = midH + (i + 1) * dy;
    const padSize = 2.2;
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
  const topSize = 5.2;
  const shrinkPerTier = (baseSize - topSize) / Math.max(1, tiers - 1);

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

  // Rampas alinhadas exatamente pela hipotenusa externa dos degraus (zero Z-fighting com os blocos!)
  if (withStairs) {
    const stepOut = shrinkPerTier / 2;
    const outerZ = baseSize / 2 + stepOut + 0.08;
    const innerZ = topSize / 2 + 0.08;
    ramps.push(
      { minX: x - 2.1, maxX: x + 2.1, minZ: z - outerZ, maxZ: z - innerZ, yLow: 0, yHigh: totalHeight, dir: '+z', mat: stairMat },
      { minX: x - 2.1, maxX: x + 2.1, minZ: z + innerZ, maxZ: z + outerZ, yLow: 0, yHigh: totalHeight, dir: '-z', mat: stairMat },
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

  // Grande Pirâmide Central (14m, base 28x28: x=-14..14, z=-14..14)
  const mainPyr = makeSteppedPyramid({ x: 0, z: 0, baseSize: 28, tiers: 7, tierHeight: 2.0, mat: 'brick', stairMat: 'concrete', hollowCenter: true });
  obstacles.push(...mainPyr.obstacles);
  ramps.push(...mainPyr.ramps);

  // Pirâmides Menores nos flancos NW (-34, -30) e SE (34, 30)
  const nwPyr = makeSteppedPyramid({ x: -34, z: -30, baseSize: 16, tiers: 5, tierHeight: 2.0, mat: 'brick', stairMat: 'wood', hollowCenter: false });
  const sePyr = makeSteppedPyramid({ x: 34, z: 30, baseSize: 16, tiers: 5, tierHeight: 2.0, mat: 'brick', stairMat: 'wood', hollowCenter: false });
  obstacles.push(...nwPyr.obstacles, ...sePyr.obstacles);
  ramps.push(...nwPyr.ramps, ...sePyr.ramps);

  // Catacumbas Subterrâneas (túneis em z=±34, x=-19..19)
  const southTunnel = makeUndergroundTunnel({ x: 0, z: 34, axis: 'x', chamberLen: 20, rampLen: 7.5, width: 4.8, depth: 4.0, mat: 'brick', floorMat: 'concrete' });
  const northTunnel = makeUndergroundTunnel({ x: 0, z: -34, axis: 'x', chamberLen: 20, rampLen: 7.5, width: 4.8, depth: 4.0, mat: 'brick', floorMat: 'concrete' });
  obstacles.push(...southTunnel.obstacles, ...northTunnel.obstacles);
  ramps.push(...southTunnel.ramps, ...northTunnel.ramps);
  groundHoles.push(...southTunnel.groundHoles, ...northTunnel.groundHoles);

  // Duas Torres Obelisco MUITO ALTAS (22m e 20m) SÓ POR PARKOUR!
  const neTower = makePureParkourTower({ x: 36, z: -32, height: 22, size: 5.8, mat: 'brick', trimMat: 'concrete', padMat: 'wood' });
  const swTower = makePureParkourTower({ x: -36, z: 32, height: 20, size: 5.8, mat: 'brick', trimMat: 'concrete', padMat: 'wood' });
  obstacles.push(...neTower.obstacles, ...swTower.obstacles);

  // Casa-Templo de 2 andares com 4 cômodos só com portas no Oeste (x=-36, z=2)
  const templeHouse = makeMultiStoryHouse({ x: -36, z: 2, w: 12.5, d: 11.5, floors: 2, wallMat: 'brick', interiorMat: 'concrete', floorMat: 'wood', roofMat: 'concrete' });
  obstacles.push(...templeHouse.obstacles);
  ramps.push(...templeHouse.ramps);

  // Colunatas de Pilares antigos bem espaçadas (zero sobreposição!)
  obstacles.push(
    ...makePillarColonnade({ x: 24, z: -2, count: 5, spacing: 4.8, axis: 'z', height: 7.5, width: 1.2, mat: 'brick', withBeam: true }),
    ...makePillarColonnade({ x: -16, z: -20, count: 4, spacing: 4.4, axis: 'x', height: 6.5, width: 1.15, mat: 'concrete', withBeam: true }),
  );

  // Caixas empilhadas
  obstacles.push(
    ...makeStackedCrates({ x: 20, z: 18, mat: 'crate', altMat: 'wood', variant: 0 }),
    ...makeStackedCrates({ x: -18, z: 18, mat: 'wood', altMat: 'crate', variant: 1 }),
    ...makeStackedCrates({ x: 18, z: -18, mat: 'crate', altMat: 'wood', variant: 0 }),
  );

  // Ponte de Parkour aérea ligando o topo da Pirâmide Central (14m) à Torre NE (22m)
  const parkourBridge = [
    { x: 11, y: 14.5, z: -11, w: 2.6, h: 0.5, d: 2.6, mat: 'concrete' },
    { x: 15.5, y: 15.8, z: -15.5, w: 2.5, h: 0.5, d: 2.5, mat: 'concrete' },
    { x: 20, y: 17.1, z: -20, w: 2.5, h: 0.5, d: 2.5, mat: 'concrete' },
    { x: 24.5, y: 18.4, z: -24, w: 2.5, h: 0.5, d: 2.5, mat: 'concrete' },
    { x: 28.5, y: 19.7, z: -27.5, w: 2.5, h: 0.5, d: 2.5, mat: 'concrete' },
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
      { x: -46, z: -44, scale: 1.1 },
      { x: 46, z: 44, scale: 1.15 },
      { x: -46, z: 18, scale: 0.95 },
      { x: 46, z: -14, scale: 1.0 },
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

  // Pirâmide Monumental do Norte (16m, z=-18, base 28x28: z=-32..-4)
  const grandPyr = makeSteppedPyramid({ x: 0, z: -18, baseSize: 28, tiers: 8, tierHeight: 2.0, mat: 'brick', stairMat: 'concrete', hollowCenter: true });
  obstacles.push(...grandPyr.obstacles);
  ramps.push(...grandPyr.ramps);

  // Pirâmides Gêmeas do Sul (10m cada, x=±30, z=28)
  const swPyr = makeSteppedPyramid({ x: -30, z: 28, baseSize: 16, tiers: 5, tierHeight: 2.0, mat: 'brick', stairMat: 'wood', hollowCenter: false });
  const sePyr = makeSteppedPyramid({ x: 30, z: 28, baseSize: 16, tiers: 5, tierHeight: 2.0, mat: 'brick', stairMat: 'wood', hollowCenter: false });
  obstacles.push(...swPyr.obstacles, ...sePyr.obstacles);
  ramps.push(...swPyr.ramps, ...sePyr.ramps);

  // Duas Torres Gigantes de 24m SÓ POR PARKOUR PURO!
  const westSpire = makePureParkourTower({ x: -38, z: -22, height: 24, size: 5.8, mat: 'concrete', trimMat: 'brick', padMat: 'wood' });
  const eastSpire = makePureParkourTower({ x: 38, z: -22, height: 24, size: 5.8, mat: 'concrete', trimMat: 'brick', padMat: 'wood' });
  obstacles.push(...westSpire.obstacles, ...eastSpire.obstacles);

  // Casa de 2 andares só com portas no centro-sul (x=0, z=28)
  const oasisHouse = makeMultiStoryHouse({ x: 0, z: 28, w: 13.0, d: 12.0, floors: 2, wallMat: 'brick', interiorMat: 'concrete', floorMat: 'wood', roofMat: 'concrete' });
  obstacles.push(...oasisHouse.obstacles);
  ramps.push(...oasisHouse.ramps);

  // Túnel subterrâneo da tumba cruzando o centro (z=8, x=-18..18)
  const tombTunnel = makeUndergroundTunnel({ x: 0, z: 8, axis: 'x', chamberLen: 20, rampLen: 7.5, width: 4.8, depth: 3.8, mat: 'brick', floorMat: 'concrete' });
  obstacles.push(...tombTunnel.obstacles);
  ramps.push(...tombTunnel.ramps);
  groundHoles.push(...tombTunnel.groundHoles);

  // Salão de Pilares (x=±24, z=-6..10)
  obstacles.push(
    ...makePillarColonnade({ x: -24, z: -2, count: 4, spacing: 4.6, axis: 'z', height: 7.2, width: 1.2, mat: 'brick', withBeam: true }),
    ...makePillarColonnade({ x: 24, z: -2, count: 4, spacing: 4.6, axis: 'z', height: 7.2, width: 1.2, mat: 'brick', withBeam: true }),
  );

  // Caixas empilhadas
  obstacles.push(
    ...makeStackedCrates({ x: -13, z: 16, mat: 'crate', altMat: 'wood', variant: 0 }),
    ...makeStackedCrates({ x: 13, z: 16, mat: 'wood', altMat: 'crate', variant: 1 }),
    ...makeStackedCrates({ x: -35, z: 6, mat: 'crate', altMat: 'wood', variant: 1 }),
    ...makeStackedCrates({ x: 35, z: 6, mat: 'crate', altMat: 'wood', variant: 0 }),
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
      { x: -48, z: -44, scale: 1.2 },
      { x: 48, z: -44, scale: 1.2 },
      { x: -48, z: 44, scale: 1.15 },
      { x: 48, z: 44, scale: 1.15 },
      { x: -47, z: 0, scale: 1.1 },
      { x: 47, z: 0, scale: 1.1 },
      { x: -18, z: -44, scale: 1.05 },
      { x: 18, z: -44, scale: 1.05 },
      { x: -16, z: 44, scale: 1.0 },
      { x: 16, z: 44, scale: 1.0 },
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

  // Torres Gêmeas de 18m (x=±26, z=0) conectadas por ponte aérea!
  const westTower = makeTallParkourTower({ x: -26, z: 0, height: 18, size: 6.4, mat: 'concrete', trimMat: 'rust', stairDir: '+z' });
  const eastTower = makeTallParkourTower({ x: 26, z: 0, height: 18, size: 6.4, mat: 'concrete', trimMat: 'rust', stairDir: '-z' });
  obstacles.push(...westTower.obstacles, ...eastTower.obstacles);
  ramps.push(...westTower.ramps, ...eastTower.ramps);

  // Torre de Parkour Puro de 24m no canto NE!
  const skySpire = makePureParkourTower({ x: 38, z: -36, height: 24, size: 5.8, mat: 'concrete', trimMat: 'rust', padMat: 'wood' });
  obstacles.push(...skySpire.obstacles);

  // Casa-Quartel de 2 andares só com portas no canto SW
  const barracks = makeMultiStoryHouse({ x: -34, z: 34, w: 13.0, d: 12.0, floors: 2, wallMat: 'concrete', interiorMat: 'brick', floorMat: 'wood', roofMat: 'rust' });
  obstacles.push(...barracks.obstacles);
  ramps.push(...barracks.ramps);

  // Ponte aérea estritamente ENTRE as plataformas das duas torres (x = -22.5 .. +22.5, zero sobreposição!)
  obstacles.push(
    { x: 0, y: 17.75, z: 0, w: 45.0, h: 0.5, d: 3.4, mat: 'rust' },
    { x: -9, y: 18.6, z: -1.45, w: 4.0, h: 1.2, d: 0.4, mat: 'concrete' },
    { x: 9, y: 18.6, z: 1.45, w: 4.0, h: 1.2, d: 0.4, mat: 'concrete' },
    { x: 0, y: 18.6, z: 0, w: 2.0, h: 1.2, d: 1.8, mat: 'crate' },
  );

  // Dois Túneis Subterrâneos de mina (z = ±26)
  const tunnelN = makeUndergroundTunnel({ x: 0, z: -26, axis: 'x', chamberLen: 22, rampLen: 7.5, width: 4.8, depth: 3.8, mat: 'concrete', floorMat: 'rust' });
  const tunnelS = makeUndergroundTunnel({ x: 0, z: 26, axis: 'x', chamberLen: 22, rampLen: 7.5, width: 4.8, depth: 3.8, mat: 'concrete', floorMat: 'rust' });
  obstacles.push(...tunnelN.obstacles, ...tunnelS.obstacles);
  ramps.push(...tunnelN.ramps, ...tunnelS.ramps);
  groundHoles.push(...tunnelN.groundHoles, ...tunnelS.groundHoles);

  // Pilares de sustentação e caixas empilhadas no pátio (sem encostar nos túneis ou torres)
  obstacles.push(
    ...makePillarColonnade({ x: 0, z: -13, count: 5, spacing: 4.5, axis: 'x', height: 7.0, mat: 'brick', withBeam: true }),
    ...makePillarColonnade({ x: 0, z: 13, count: 5, spacing: 4.5, axis: 'x', height: 7.0, mat: 'brick', withBeam: true }),
    ...makeStackedCrates({ x: -13, z: -5, mat: 'crate', altMat: 'wood', variant: 0 }),
    ...makeStackedCrates({ x: 13, z: 5, mat: 'wood', altMat: 'crate', variant: 1 }),
  );

  // Espiral de Parkour Central (sobe do chão até a ponte aérea em 18m!)
  const spireSteps = 14;
  for (let i = 0; i < spireSteps; i++) {
    const angle = i * 0.72;
    const radius = 6.4;
    const top = 1.25 + i * 1.25;
    obstacles.push({
      x: Math.cos(angle) * radius,
      y: top - 0.2,
      z: Math.sin(angle) * radius,
      w: 2.4,
      h: 0.4,
      d: 2.4,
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
      { x: -46, z: -40, scale: 1.15 },
      { x: -46, z: -22, scale: 1.05 },
      { x: 46, z: 38, scale: 1.2 },
      { x: 46, z: 18, scale: 1.1 },
      { x: -18, z: -45, scale: 1.0 },
      { x: 18, z: 45, scale: 1.05 },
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

// Aplica melhorias nos mapas clássicos em zonas livres das bordas expandidas (zero sobreposição!)
export function enhanceClassicMaps(maps) {
  const boxesOverlap = (a, b) =>
    Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2) > 0.05 &&
    Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2) > 0.05 &&
    Math.min(a.z + a.d / 2, b.z + b.d / 2) - Math.max(a.z - a.d / 2, b.z - b.d / 2) > 0.05;

  const applyStructure = (map, struct) => {
    if (!map) return;
    const incoming = struct.obstacles || [];
    // Remove caixas genéricas de borda que ficariam sobrepostas à nova estrutura
    const edge = map.size / 2 - 6;
    map.obstacles = map.obstacles.filter((o) => {
      const isEdgeCrate = o.mat === 'crate' && o.h === 2 && (Math.abs(Math.abs(o.x) - edge) < 0.5 || Math.abs(Math.abs(o.z) - edge) < 0.5);
      return !isEdgeCrate || !incoming.some((n) => boxesOverlap(o, n));
    });
    map.obstacles.push(...incoming);
    map.ramps = [...(map.ramps || []), ...(struct.ramps || [])];
    if (struct.groundHoles?.length) {
      map.groundHoles = [...(map.groundHoles || []), ...struct.groundHoles];
    }
  };
  const addTrees = (map, trees) => {
    if (!map) return;
    map.trees = [...(map.trees || []), ...trees];
  };

  // arena_01: size 108 (half = 54), obstáculos originais até ~40 -> faixa 42..51 totalmente livre!
  if (maps.arena_01) {
    applyStructure(maps.arena_01, makeUndergroundTunnel({ x: 0, z: 45, axis: 'x', chamberLen: 18, rampLen: 7.2, width: 4.4, depth: 3.6, mat: 'concrete', floorMat: 'rust' }));
    applyStructure(maps.arena_01, makePureParkourTower({ x: 46, z: -20, height: 22, size: 5.4, mat: 'concrete', trimMat: 'rust', padMat: 'wood' }));
    applyStructure(maps.arena_01, makeMultiStoryHouse({ x: -45, z: 22, w: 11.5, d: 11.0, floors: 2, wallMat: 'brick', interiorMat: 'concrete', floorMat: 'wood', roofMat: 'rust' }));
    maps.arena_01.obstacles.push(
      ...makePillarColonnade({ x: 46, z: 6, count: 4, spacing: 4.5, axis: 'z', height: 6.5, mat: 'concrete', withBeam: true }),
      ...makeStackedCrates({ x: -13, z: -20, mat: 'crate', altMat: 'wood', variant: 0 }),
      ...makeStackedCrates({ x: 16, z: 16, mat: 'wood', altMat: 'crate', variant: 1 }),
    );
    addTrees(maps.arena_01, [
      { x: -50, z: -48, scale: 1.15 }, { x: 50, z: -48, scale: 1.1 },
      { x: -50, z: 48, scale: 1.2 }, { x: 50, z: 48, scale: 1.15 },
      { x: 50, z: -36, scale: 1.05 }, { x: -50, z: -6, scale: 1.05 },
    ]);
    maps.arena_01.summary = `${maps.arena_01.size}×${maps.arena_01.size} · Túnel, casa 2 andares, pilares e torre 22m parkour`;
  }

  // forest_camp: size 96 (half = 48), obstáculos originais até ~33 -> faixa 36..46 livre!
  if (maps.forest_camp) {
    applyStructure(maps.forest_camp, makeUndergroundTunnel({ x: 0, z: 39, axis: 'x', chamberLen: 18, rampLen: 7.2, width: 4.4, depth: 3.5, mat: 'wood', floorMat: 'brick' }));
    applyStructure(maps.forest_camp, makePureParkourTower({ x: 39, z: 18, height: 20, size: 5.4, mat: 'wood', trimMat: 'rust', padMat: 'wood' }));
    applyStructure(maps.forest_camp, makeMultiStoryHouse({ x: -39, z: -18, w: 11.5, d: 11.0, floors: 2, wallMat: 'wood', interiorMat: 'wood', floorMat: 'wood', roofMat: 'rust' }));
    maps.forest_camp.obstacles.push(
      ...makePillarColonnade({ x: 0, z: -39, count: 5, spacing: 4.4, axis: 'x', height: 6.0, mat: 'wood', withBeam: true }),
      ...makeStackedCrates({ x: 13, z: 26, mat: 'crate', altMat: 'wood', variant: 0 }),
      ...makeStackedCrates({ x: -13, z: -31, mat: 'wood', altMat: 'crate', variant: 1 }),
    );
    addTrees(maps.forest_camp, [
      { x: -44, z: -40, scale: 1.25 }, { x: -44, z: -30, scale: 1.1 },
      { x: -44, z: 14, scale: 1.2 }, { x: -44, z: 38, scale: 1.25 },
      { x: 44, z: -40, scale: 1.2 }, { x: 44, z: -24, scale: 1.15 },
      { x: 44, z: -4, scale: 1.1 }, { x: 44, z: 38, scale: 1.25 },
      { x: -24, z: 42, scale: 1.15 }, { x: 24, z: 42, scale: 1.15 },
      { x: -22, z: -42, scale: 1.1 }, { x: 22, z: -42, scale: 1.1 },
    ]);
    maps.forest_camp.summary = `${maps.forest_camp.size}×${maps.forest_camp.size} · Floresta densa, casa 2 andares, túnel e torre 20m`;
  }

  // desert_town: size 100 (half = 50), obstáculos originais até ~31 -> faixa 36..47 livre!
  if (maps.desert_town) {
    applyStructure(maps.desert_town, makeMultiStoryHouse({ x: -41, z: 0, w: 11.5, d: 11.0, floors: 2, wallMat: 'brick', interiorMat: 'concrete', floorMat: 'wood', roofMat: 'concrete' }));
    applyStructure(maps.desert_town, makePureParkourTower({ x: 41, z: -18, height: 20, size: 5.4, mat: 'brick', trimMat: 'concrete', padMat: 'wood' }));
    maps.desert_town.obstacles.push(
      ...makePillarColonnade({ x: 0, z: 40, count: 5, spacing: 4.6, axis: 'x', height: 6.5, mat: 'brick', withBeam: true }),
      ...makeStackedCrates({ x: 38, z: 14, mat: 'crate', altMat: 'wood', variant: 0 }),
    );
    addTrees(maps.desert_town, [
      { x: -46, z: -42, scale: 1.05 }, { x: 46, z: 42, scale: 1.1 },
      { x: -46, z: 42, scale: 1.0 }, { x: 46, z: -42, scale: 1.05 },
    ]);
    maps.desert_town.summary = `${maps.desert_town.size}×${maps.desert_town.size} · Casas 2 andares, pilares, caixas e torre 20m`;
  }

  // cargo_dock: size 102 (half = 51), obstáculos originais até ~36 -> faixa 40..48 livre!
  if (maps.cargo_dock) {
    applyStructure(maps.cargo_dock, makeUndergroundTunnel({ x: 0, z: -41, axis: 'x', chamberLen: 18, rampLen: 7.2, width: 4.6, depth: 3.6, mat: 'concrete', floorMat: 'rust' }));
    applyStructure(maps.cargo_dock, makePureParkourTower({ x: -43, z: 14, height: 22, size: 5.4, mat: 'rust', trimMat: 'concrete', padMat: 'crate' }));
    maps.cargo_dock.obstacles.push(
      ...makePillarColonnade({ x: 42, z: -6, count: 5, spacing: 4.6, axis: 'z', height: 7.0, mat: 'rust', withBeam: true }),
      ...makeStackedCrates({ x: 16, z: 38, mat: 'crate', altMat: 'rust', variant: 0 }),
      ...makeStackedCrates({ x: -16, z: 38, mat: 'wood', altMat: 'crate', variant: 1 }),
    );
    maps.cargo_dock.summary = `${maps.cargo_dock.size}×${maps.cargo_dock.size} · Contêineres, caixas empilhadas, túnel e torre 22m`;
  }

  // snow_fort: size 98 (half = 49), obstáculos originais até ~34 -> faixa 38..46 livre!
  if (maps.snow_fort) {
    applyStructure(maps.snow_fort, makeUndergroundTunnel({ x: 0, z: 40, axis: 'x', chamberLen: 18, rampLen: 7.2, width: 4.4, depth: 3.5, mat: 'concrete', floorMat: 'brick' }));
    applyStructure(maps.snow_fort, makeMultiStoryHouse({ x: 41, z: 0, w: 11.5, d: 11.0, floors: 2, wallMat: 'concrete', interiorMat: 'wood', floorMat: 'wood', roofMat: 'rust' }));
    applyStructure(maps.snow_fort, makePureParkourTower({ x: -41, z: 0, height: 20, size: 5.4, mat: 'concrete', trimMat: 'rust', padMat: 'wood' }));
    maps.snow_fort.obstacles.push(
      ...makeStackedCrates({ x: 0, z: -38, mat: 'crate', altMat: 'wood', variant: 0 }),
    );
    addTrees(maps.snow_fort, [
      { x: -44, z: -26, scale: 1.2 }, { x: 44, z: -26, scale: 1.2 },
      { x: -44, z: 26, scale: 1.15 }, { x: 44, z: 26, scale: 1.15 },
      { x: -24, z: -44, scale: 1.1 }, { x: 24, z: -44, scale: 1.1 },
    ]);
    maps.snow_fort.summary = `${maps.snow_fort.size}×${maps.snow_fort.size} · Forte, casa 2 andares, túnel ártico e torre 20m`;
  }
}
