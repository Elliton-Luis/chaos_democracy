// Arenas verticais: uma rota de lajes leva à base, rampas externas sobem as torres.
function createSkyMap(id, name, skyColor, material, mirror = 1) {
  const pads = Array.from({ length: 16 }, (_, i) => ({
    x: mirror * (-34 + i * 2), z: 28 - i * 2, top: 0.75 + i * 0.7, size: Math.max(2.3, 3.5 - i * 0.06),
  }));
  const base = { x: 0, z: -12, top: 12.4, size: 16 };
  const obstacles = [
    ...pads.map(({ x, z, top, size }) => ({ x, z, y: top - 0.2, w: size, d: size, h: 0.4, mat: material })),
    { x: base.x, y: base.top - 0.3, z: base.z, w: base.size, d: base.size, h: 0.6, mat: material },
    { x: -5, y: 13.1, z: -17.5, w: 3, h: 1.4, d: 0.6, mat: 'concrete' },
    { x: 5, y: 13.1, z: -17.5, w: 3, h: 1.4, d: 0.6, mat: 'concrete' },
    { x: 0, y: 13.1, z: -14, w: 2.5, h: 1.4, d: 2.5, mat: 'crate' },
  ];
  const ramps = [];
  for (const x of [-43, 43]) {
    // Quatro colunas segmentadas entre andares (zero sobreposição / Z-fighting com as lajes!)
    for (const [yBot, yTop] of [[0, 7.5], [8, 15.5], [16, 23.5]]) {
      const segH = yTop - yBot;
      for (const dx of [-4, 4]) for (const dz of [-4, 4]) {
        obstacles.push({ x: x + dx, y: yBot + segH / 2, z: -31 + dz, w: 1, h: segH, d: 1, mat: 'concrete' });
      }
    }
    for (const top of [8, 16, 24]) {
      obstacles.push({ x, y: top - 0.25, z: -31, w: 10, h: 0.5, d: 10, mat: material });
    }
    // Rampas em zigue-zague entre patamares, sem bloquear os andares.
    for (let floor = 0; floor < 3; floor++) {
      const lane = x + (floor % 2 ? 2.3 : -2.3);
      const north = floor % 2 === 0;
      ramps.push({ minX: lane - 1.7, maxX: lane + 1.7, minZ: -23, maxZ: -11,
        yLow: floor * 8, yHigh: (floor + 1) * 8, dir: north ? '-z' : '+z', mat: material });
      // Patamares de retorno fora da torre.
      obstacles.push({ x, y: (floor + 1) * 8 - 0.2, z: north ? -25 : -9,
        w: 9, h: 0.4, d: 4, mat: material });
    }
  }
  for (const x of [-29, -15, 15, 29]) for (const z of [-42, 5, 39]) {
    obstacles.push({ x, y: 1, z, w: 3.5, h: 2, d: 2, mat: 'crate' });
  }
  if (id === 'sky_citadel') {
    obstacles.push({ x: 0, y: 23.75, z: -31, w: 78, h: 0.5, d: 4, mat: material });
    for (const x of [-27, 0, 27]) obstacles.push({ x, y: 24.6, z: -32.6, w: 4, h: 1.2, d: 0.4, mat: 'concrete' });
  } else {
    for (const x of [-30, 30]) obstacles.push({ x, y: 1.5, z: -30, w: 8, h: 3, d: 3, mat: 'rust' });
  }
  return {
    id, name, summary: '144×144 · Torres de 24 m e base flutuante', size: 144,
    wallHeight: 9, wallThickness: 1.2, skyColor, fogColor: skyColor,
    floorMat: material, perimeterMat: 'concrete', obstacles, ramps,
    spawns: [{ x: 0, y: 0, z: 52, yaw: 0 }, { x: 0, y: 0, z: -52, yaw: Math.PI },
      { x: -54, y: 0, z: 10, yaw: -Math.PI / 2 }, { x: 54, y: 0, z: 10, yaw: Math.PI / 2 }],
    skyRoute: { pads, base },
  };
}

export const SKY_MAPS = {
  sky_foundry: createSkyMap('sky_foundry', 'Fundição Celeste', 0x94b8d7, 'rust'),
  sky_citadel: createSkyMap('sky_citadel', 'Cidadela Suspensa', 0xc5a7d4, 'brick', -1),
};
