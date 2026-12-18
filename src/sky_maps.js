// Arenas verticais monumentais com construção de mundo lógica:
// Fundição Celeste (complexo industrial com fornalhas, galpões, passarelas, túnel e torres de 24 m)
// e Cidadela Suspensa (fortaleza de pedra com colunatas, muralha sul, catacumbas e torres de 24 m).

import {
  makePillarColonnade,
  makePureParkourTower,
  makeStackedCrates,
  makeUndergroundTunnel,
} from './map_structures.js';

function createSkyMap(id, name, skyColor, material, mirror = 1) {
  const isCitadel = id === 'sky_citadel';
  const trimMat = 'concrete';
  const accentMat = isCitadel ? 'brick' : 'rust';
  const deckMat = isCitadel ? 'concrete' : 'rust';

  // Rota aérea de saltos até o platô central (preservada para jogabilidade e testes)
  const pads = Array.from({ length: 16 }, (_, i) => ({
    x: mirror * (-34 + i * 2),
    z: 28 - i * 2,
    top: 0.75 + i * 0.7,
    size: Math.max(2.3, 3.5 - i * 0.06),
  }));
  const base = { x: 0, z: -12, top: 12.4, size: 16 };

  const obstacles = [
    ...pads.map(({ x, z, top, size }) => ({ x, z, y: top - 0.2, w: size, d: size, h: 0.4, mat: material })),
    // Platô elevado central sustentado por 4 pilares estruturais (pátio aberto embaixo!)
    { x: base.x, y: base.top - 0.3, z: base.z, w: base.size, d: base.size, h: 0.6, mat: material },
    { x: -6.8, y: 5.9, z: -18.8, w: 1.4, h: 11.8, d: 1.4, mat: 'concrete' },
    { x: 6.8, y: 5.9, z: -18.8, w: 1.4, h: 11.8, d: 1.4, mat: 'concrete' },
    { x: -6.8, y: 5.9, z: -5.2, w: 1.4, h: 11.8, d: 1.4, mat: 'concrete' },
    { x: 6.8, y: 5.9, z: -5.2, w: 1.4, h: 11.8, d: 1.4, mat: 'concrete' },
    // Coberturas táticas no topo do platô central
    { x: -5, y: 13.1, z: -17.5, w: 3, h: 1.4, d: 0.6, mat: 'concrete' },
    { x: 5, y: 13.1, z: -17.5, w: 3, h: 1.4, d: 0.6, mat: 'concrete' },
    { x: 0, y: 13.1, z: -14, w: 2.5, h: 1.4, d: 2.5, mat: 'crate' },
    // Monumento / fornalha central no pátio sob o platô
    { x: 0, y: 1.1, z: -12, w: 3.4, h: 2.2, d: 3.4, mat: accentMat },
    { x: 0, y: 2.6, z: -12, w: 2.0, h: 0.8, d: 2.0, mat: 'concrete' },
  ];

  const ramps = [];
  const groundHoles = [];

  // Duas Torres Principais de 24m (Norte-Oeste e Norte-Leste) com rampas externas em zigue-zague
  for (const x of [-43, 43]) {
    for (const [yBot, yTop] of [[0, 7.5], [8, 15.5], [16, 23.5]]) {
      const segH = yTop - yBot;
      for (const dx of [-4, 4]) for (const dz of [-4, 4]) {
        obstacles.push({ x: x + dx, y: yBot + segH / 2, z: -31 + dz, w: 1, h: segH, d: 1, mat: 'concrete' });
      }
    }
    for (const top of [8, 16, 24]) {
      obstacles.push({ x, y: top - 0.25, z: -31, w: 10, h: 0.5, d: 10, mat: material });
    }
    for (let floor = 0; floor < 3; floor++) {
      const lane = x + (floor % 2 ? 2.3 : -2.3);
      const north = floor % 2 === 0;
      ramps.push({
        minX: lane - 1.7,
        maxX: lane + 1.7,
        minZ: -23,
        maxZ: -11,
        yLow: floor * 8,
        yHigh: (floor + 1) * 8,
        dir: north ? '-z' : '+z',
        mat: material,
      });
      // Patamares de retorno colados exatamente na borda da torre (z = -24.5, d = 3 -> borda em -26, zero sobreposição!)
      obstacles.push({
        x,
        y: (floor + 1) * 8 - 0.2,
        z: north ? -24.5 : -9.5,
        w: 9,
        h: 0.4,
        d: 3,
        mat: material,
      });
    }
  }

  // Ponte elevada entre as torres (Cidadela: 24m; Fundição: passarela industrial no 1º andar em 8m!)
  if (isCitadel) {
    obstacles.push({ x: 0, y: 23.75, z: -31, w: 76, h: 0.5, d: 4, mat: material });
    for (const bx of [-27, 0, 27]) {
      obstacles.push({ x: bx, y: 24.6, z: -32.6, w: 4, h: 1.2, d: 0.4, mat: 'concrete' });
    }
  } else {
    obstacles.push(
      { x: 0, y: 7.75, z: -31, w: 76, h: 0.5, d: 3.6, mat: 'rust' },
      { x: -18, y: 8.6, z: -29.4, w: 4.5, h: 1.2, d: 0.4, mat: 'concrete' },
      { x: 18, y: 8.6, z: -29.4, w: 4.5, h: 1.2, d: 0.4, mat: 'concrete' },
      { x: 0, y: 8.6, z: -32.6, w: 5.0, h: 1.2, d: 0.4, mat: 'concrete' },
      { x: -20, y: 3.75, z: -31, w: 1.4, h: 7.5, d: 1.4, mat: 'concrete' },
      { x: 20, y: 3.75, z: -31, w: 1.4, h: 7.5, d: 1.4, mat: 'concrete' },
    );
  }

  // ---- Construção de Mundo Lógica no Pátio Central e Eixo Sul ----

  // 1. Muralha Sul com Passarela Elevada (y = 4.2m) e grande pórtico central aberto (liga ala SW à ala SE)
  for (const sign of [-1, 1]) {
    const wx = sign * 23;
    obstacles.push(
      { x: wx, y: 2.1, z: 42, w: 22, h: 4.2, d: 4.2, mat: trimMat },
      { x: sign * 16.5, y: 4.8, z: 40.1, w: 4.6, h: 1.2, d: 0.4, mat: accentMat },
      { x: sign * 29.5, y: 4.8, z: 40.1, w: 4.6, h: 1.2, d: 0.4, mat: accentMat },
      // Pilares monumentais do pórtico central Sul
      { x: sign * 10.8, y: 3.4, z: 42, w: 2.0, h: 6.8, d: 4.8, mat: accentMat },
    );
    ramps.push({
      minX: wx - 2.0,
      maxX: wx + 2.0,
      minZ: 31.2,
      maxZ: 39.9,
      yLow: 0,
      yHigh: 4.2,
      dir: '+z',
      mat: deckMat,
    });
  }
  // Viga monumental sobre o grande pórtico central Sul
  obstacles.push({ x: 0, y: 7.4, z: 42, w: 23.6, h: 1.2, d: 4.8, mat: accentMat });

  // 2. Baluartes / Fornalhas Laterais Elevadas no Oeste e Leste (x = ±58, z = 14)
  for (const sign of [-1, 1]) {
    const bx = sign * 58;
    obstacles.push(
      { x: bx, y: 2.1, z: 14, w: 11, h: 4.2, d: 16, mat: trimMat },
      { x: bx - sign * 5.2, y: 4.85, z: 9.0, w: 0.6, h: 1.3, d: 4.5, mat: accentMat },
      { x: bx - sign * 5.2, y: 4.85, z: 19.0, w: 0.6, h: 1.3, d: 4.5, mat: accentMat },
      { x: bx + sign * 3.0, y: 8.2, z: 14, w: 3.2, h: 8.0, d: 3.2, mat: accentMat },
      { x: bx + sign * 3.0, y: 12.6, z: 14, w: 3.8, h: 0.8, d: 3.8, mat: 'concrete' },
    );
    ramps.push(
      { minX: bx - 2.0, maxX: bx + 2.0, minZ: 22.1, maxZ: 30.8, yLow: 0, yHigh: 4.2, dir: '-z', mat: deckMat },
      { minX: bx - 2.0, maxX: bx + 2.0, minZ: -2.8, maxZ: 5.9, yLow: 0, yHigh: 4.2, dir: '+z', mat: deckMat },
    );
  }

  // 3. Túnel Subterrâneo Central (flanco protegido Norte-Sul no pátio, fora da rota aérea)
  const tunnel = makeUndergroundTunnel({
    x: mirror * 16,
    z: 22,
    axis: 'z',
    chamberLen: 12,
    rampLen: 7.2,
    width: 4.6,
    depth: 3.6,
    mat: trimMat,
    floorMat: accentMat,
  });
  obstacles.push(...tunnel.obstacles);
  ramps.push(...tunnel.ramps);
  groundHoles.push(...tunnel.groundHoles);

  // 4. Terceira Torre Monumental (20m) SÓ POR PARKOUR no flanco livre oposto à skyRoute
  const parkourTower = makePureParkourTower({
    x: mirror * 30,
    z: 6,
    height: 20,
    size: 5.4,
    mat: trimMat,
    trimMat: accentMat,
    padMat: 'wood',
  });
  obstacles.push(...parkourTower.obstacles);

  // 5. Colunatas / Galerias Arquitetônicas enquadrando o Pátio Norte e o Pátio Central
  obstacles.push(
    ...makePillarColonnade({ x: 0, z: -46, count: 5, spacing: 5.2, axis: 'x', height: 7.2, width: 1.2, mat: accentMat, withBeam: true }),
    ...makePillarColonnade({ x: mirror * 8, z: 22, count: 4, spacing: 4.6, axis: 'z', height: 6.4, width: 1.1, mat: trimMat, withBeam: true }),
  );

  // 6. Estações de Suprimentos Organizadas junto às estruturas
  obstacles.push(
    ...makeStackedCrates({ x: mirror * -40, z: 12, mat: 'crate', altMat: 'wood', variant: 1 }),
    ...makeStackedCrates({ x: 0, z: 58, mat: 'crate', altMat: accentMat, variant: 0 }),
  );

  return {
    id,
    name,
    summary: isCitadel
      ? '144×144 · Fortaleza, muralha sul, colunatas, catacumbas e torres 24 m'
      : '144×144 · Complexo de fundição, galpões, fornalhas, túnel e torres 24 m',
    size: 144,
    wallHeight: 9,
    wallThickness: 1.2,
    skyColor,
    fogColor: skyColor,
    floorMat: isCitadel ? 'brick' : 'floor',
    perimeterMat: 'concrete',
    obstacles,
    ramps,
    groundHoles,
    spawns: [
      { x: 0, y: 0, z: 52, yaw: 0 },
      { x: 0, y: 0, z: -56, yaw: Math.PI },
      { x: -56, y: 0, z: -8, yaw: -Math.PI / 2 },
      { x: 56, y: 0, z: -8, yaw: Math.PI / 2 },
    ],
    skyRoute: { pads, base },
  };
}

export const SKY_MAPS = {
  sky_foundry: createSkyMap('sky_foundry', 'Fundição Celeste', 0x94b8d7, 'rust'),
  sky_citadel: createSkyMap('sky_citadel', 'Cidadela Suspensa', 0xc5a7d4, 'brick', -1),
};
