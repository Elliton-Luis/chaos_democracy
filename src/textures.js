// Gerador procedural de texturas retrô (PS1 / Quake) em 128x128 com NearestFilter + mipmaps
// e sprites 2.5D em perspectiva para a arma em primeira pessoa.
// Zero dependências externas e carregamento instantâneo.

import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function configureRetroTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addGrain(ctx, w, h, seed, amount = 18) {
  const rand = mulberry32(seed);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const n = (rand() - 0.5) * amount * 2;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

// Textura 128x128: Concreto envelhecido com juntas e manchas de umidade
function createConcreteWallCanvas() {
  const s = 128;
  const c = createCanvas(s, s);
  const ctx = c.getContext('2d');
  const rand = mulberry32(101);

  ctx.fillStyle = '#6c6a63';
  ctx.fillRect(0, 0, s, s);

  // Blocos irregulares de concreto
  const rows = 4;
  const rowH = s / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const offset = (r % 2) * 32;
    for (let x = -32; x < s; x += 64) {
      const shade = 95 + Math.floor(rand() * 20);
      ctx.fillStyle = `rgb(${shade}, ${shade - 2}, ${shade - 7})`;
      ctx.fillRect(x + offset + 2, y + 2, 60, rowH - 3);
    }
    // Linha de junta escura
    ctx.fillStyle = '#3f3d38';
    ctx.fillRect(0, y, s, 2);
  }

  // Rodapé sujo / umidade na base (baked AO estilo PS1)
  const grad = ctx.createLinearGradient(0, s - 34, 0, s);
  grad.addColorStop(0, 'rgba(28,26,22,0)');
  grad.addColorStop(1, 'rgba(24,22,18,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, s - 34, s, 34);

  // Manchas escuras esparsas
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = `rgba(38, 36, 30, ${0.12 + rand() * 0.18})`;
    ctx.fillRect(Math.floor(rand() * s), Math.floor(rand() * s), 6 + rand() * 14, 4 + rand() * 12);
  }

  addGrain(ctx, s, s, 102, 16);
  return c;
}

// Textura 128x128: Piso industrial de concreto com placas e rachaduras leves
function createFloorCanvas() {
  const s = 128;
  const c = createCanvas(s, s);
  const ctx = c.getContext('2d');
  const rand = mulberry32(202);

  ctx.fillStyle = '#4c4f4d';
  ctx.fillRect(0, 0, s, s);

  // 2x2 placas de concreto
  const half = s / 2;
  for (let gx = 0; gx < 2; gx++) {
    for (let gy = 0; gy < 2; gy++) {
      const v = 70 + Math.floor(rand() * 14);
      ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v})`;
      ctx.fillRect(gx * half + 2, gy * half + 2, half - 4, half - 4);
    }
  }

  // Juntas
  ctx.fillStyle = '#2d302e';
  ctx.fillRect(0, 0, s, 2);
  ctx.fillRect(0, half, s, 2);
  ctx.fillRect(0, 0, 2, s);
  ctx.fillRect(half, 0, 2, s);

  // Manchas de óleo / desgaste
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = `rgba(25, 27, 25, ${0.15 + rand() * 0.2})`;
    ctx.fillRect(Math.floor(rand() * s), Math.floor(rand() * s), 8 + rand() * 16, 6 + rand() * 14);
  }

  addGrain(ctx, s, s, 203, 15);
  return c;
}

// Textura 128x128: Caixa metálica industrial com rebites e ferrugem
function createMetalCrateCanvas() {
  const s = 128;
  const c = createCanvas(s, s);
  const ctx = c.getContext('2d');
  const rand = mulberry32(303);

  // Base aço cinza-azulado gasto
  ctx.fillStyle = '#5a6266';
  ctx.fillRect(0, 0, s, s);

  // Moldura externa reforçada
  ctx.fillStyle = '#3c4245';
  ctx.fillRect(0, 0, s, 10);
  ctx.fillRect(0, s - 10, s, 10);
  ctx.fillRect(0, 0, 10, s);
  ctx.fillRect(s - 10, 0, 10, s);

  // Painel interno afundado
  ctx.fillStyle = '#4d5457';
  ctx.fillRect(14, 14, s - 28, s - 28);

  // Barras diagonais/horizontais industriais
  ctx.fillStyle = '#3f4548';
  ctx.fillRect(14, 58, s - 28, 12);

  // Manchas de ferrugem
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = `rgba(${115 + Math.floor(rand() * 35)}, ${62 + Math.floor(rand() * 20)}, 34, ${0.22 + rand() * 0.35})`;
    ctx.fillRect(Math.floor(rand() * s), Math.floor(rand() * s), 4 + rand() * 14, 4 + rand() * 12);
  }

  // Rebites nos cantos
  ctx.fillStyle = '#8b9499';
  const rivets = [16, 36, 92, 112];
  for (const rx of rivets) {
    for (const ry of [5, s - 7]) {
      ctx.fillRect(rx, ry, 3, 3);
    }
  }

  // Borda de destaque superior esquerda (luz embutida)
  ctx.fillStyle = 'rgba(210, 220, 225, 0.22)';
  ctx.fillRect(10, 10, s - 20, 2);
  ctx.fillRect(10, 10, 2, s - 20);

  addGrain(ctx, s, s, 304, 18);
  return c;
}

// Textura 128x128: Metal enferrujado para pilares e divisórias industriais
function createRustMetalCanvas() {
  const s = 128;
  const c = createCanvas(s, s);
  const ctx = c.getContext('2d');
  const rand = mulberry32(404);

  ctx.fillStyle = '#5c4b41';
  ctx.fillRect(0, 0, s, s);

  // Chapas verticais
  for (let x = 0; x < s; x += 32) {
    ctx.fillStyle = x % 64 === 0 ? 'rgba(90, 74, 62, 0.5)' : 'rgba(72, 58, 49, 0.5)';
    ctx.fillRect(x + 2, 0, 28, s);
    ctx.fillStyle = '#2d241f';
    ctx.fillRect(x, 0, 2, s);
  }

  // Ferrugem pesada
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = `rgba(${128 + Math.floor(rand() * 30)}, ${60 + Math.floor(rand() * 25)}, 28, ${0.25 + rand() * 0.35})`;
    ctx.fillRect(Math.floor(rand() * s), Math.floor(rand() * s), 5 + rand() * 16, 6 + rand() * 18);
  }

  // Faixa de alerta industrial desgastada na parte inferior
  ctx.fillStyle = '#9c7c28';
  ctx.fillRect(0, s - 18, s, 10);
  ctx.fillStyle = '#252320';
  for (let x = -16; x < s + 16; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, s - 8);
    ctx.lineTo(x + 8, s - 8);
    ctx.lineTo(x + 14, s - 18);
    ctx.lineTo(x + 6, s - 18);
    ctx.closePath();
    ctx.fill();
  }

  addGrain(ctx, s, s, 405, 19);
  return c;
}

export function createArenaTextureSet() {
  // Em ambiente Node (testes unitários sem DOM), retorna fallback nulo sem quebrar
  if (typeof document === 'undefined') {
    return {
      concreteWall: null,
      floor: null,
      metalCrate: null,
      rustMetal: null,
    };
  }

  return {
    concreteWall: configureRetroTexture(createConcreteWallCanvas(), 1, 1),
    floor: configureRetroTexture(createFloorCanvas(), 14, 14),
    metalCrate: configureRetroTexture(createMetalCrateCanvas(), 1, 1),
    rustMetal: configureRetroTexture(createRustMetalCanvas(), 1, 1),
  };
}

// ---- Sprites 2.5D em perspectiva retrô (PS1 / Quake) para a arma em 1ª pessoa ----
// Desenhados em perspectiva 3/4 mostrando topo, lateral esquerda/direita, cano, mira e volume real.

export function createWeaponSpriteDataURL(weaponId, isFiring = false) {
  if (typeof document === 'undefined') return '';

  const w = 160;
  const h = 120;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Muzzle flash pixelado atrás da boca do cano quando disparando
  if (isFiring) {
    const fx = weaponId === 'shotgun' ? 68 : weaponId === 'sniper' ? 62 : weaponId === 'bazooka' || weaponId === 'rpg' ? 60 : 70;
    const fy = weaponId === 'sniper' || weaponId === 'bazooka' || weaponId === 'rpg' ? 32 : 38;
    ctx.fillStyle = weaponId === 'bazooka' || weaponId === 'rpg' ? '#ef4444' : '#ff922b';
    ctx.beginPath();
    ctx.moveTo(fx, fy - 24);
    ctx.lineTo(fx + 8, fy - 7);
    ctx.lineTo(fx + 26, fy - 12);
    ctx.lineTo(fx + 12, fy + 2);
    ctx.lineTo(fx + 22, fy + 16);
    ctx.lineTo(fx + 4, fy + 8);
    ctx.lineTo(fx - 8, fy + 20);
    ctx.lineTo(fx - 10, fy + 4);
    ctx.lineTo(fx - 26, fy - 6);
    ctx.lineTo(fx - 9, fy - 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff3bf';
    ctx.fillRect(fx - 8, fy - 8, 16, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx - 4, fy - 4, 8, 6);
  }

  if (weaponId === 'shotgun') {
    // Escopeta em perspectiva 3/4: cano duplo/largo + telha de madeira + topo metálico
    // Sombra/base inferior
    ctx.fillStyle = '#1b1d20';
    ctx.beginPath();
    ctx.moveTo(64, 46);
    ctx.lineTo(108, 118);
    ctx.lineTo(148, 118);
    ctx.lineTo(82, 46);
    ctx.closePath();
    ctx.fill();

    // Lateral esquerda do receptor (volume)
    ctx.fillStyle = '#343a40';
    ctx.beginPath();
    ctx.moveTo(74, 58);
    ctx.lineTo(106, 118);
    ctx.lineTo(126, 118);
    ctx.lineTo(90, 56);
    ctx.closePath();
    ctx.fill();

    // Superfície superior do cano e receptor
    ctx.fillStyle = '#6c757d';
    ctx.beginPath();
    ctx.moveTo(65, 42);
    ctx.lineTo(80, 42);
    ctx.lineTo(136, 118);
    ctx.lineTo(114, 118);
    ctx.closePath();
    ctx.fill();

    // Telha de madeira (pump) envolvendo a parte inferior
    ctx.fillStyle = '#7c4a26';
    ctx.beginPath();
    ctx.moveTo(74, 62);
    ctx.lineTo(96, 62);
    ctx.lineTo(112, 92);
    ctx.lineTo(88, 94);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#5c3418';
    ctx.fillRect(82, 74, 22, 4);
    ctx.fillRect(86, 82, 22, 4);

    // Boca do cano
    ctx.fillStyle = '#111315';
    ctx.fillRect(67, 42, 10, 6);
    // Massa de mira
    ctx.fillStyle = '#d97706';
    ctx.fillRect(71, 39, 3, 4);
  } else if (weaponId === 'sniper' || weaponId === 'rifle') {
    // Sniper em perspectiva 3/4: cano longo, trilho superior, luneta telescópica
    ctx.fillStyle = '#25292e';
    ctx.beginPath();
    ctx.moveTo(64, 46);
    ctx.lineTo(104, 118);
    ctx.lineTo(146, 118);
    ctx.lineTo(80, 44);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#5c6670';
    ctx.beginPath();
    ctx.moveTo(62, 34);
    ctx.lineTo(72, 34);
    ctx.lineTo(132, 118);
    ctx.lineTo(112, 118);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#383f45';
    ctx.beginPath();
    ctx.moveTo(72, 54);
    ctx.lineTo(88, 52);
    ctx.lineTo(112, 88);
    ctx.lineTo(92, 92);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1f2328';
    ctx.beginPath();
    ctx.moveTo(88, 58);
    ctx.lineTo(104, 56);
    ctx.lineTo(124, 92);
    ctx.lineTo(106, 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#495057';
    ctx.beginPath();
    ctx.moveTo(91, 56);
    ctx.lineTo(102, 55);
    ctx.lineTo(118, 86);
    ctx.lineTo(108, 88);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(108, 88, 12, 6);
  } else if (weaponId === 'ak47') {
    // AK-47 em perspectiva 3/4: guarda-mão de madeira, cano + tubo de gás, carregador banana curvo
    // Carregador curvo na lateral inferior
    ctx.fillStyle = '#2b2d30';
    ctx.beginPath();
    ctx.moveTo(66, 76);
    ctx.lineTo(84, 72);
    ctx.lineTo(76, 112);
    ctx.lineTo(58, 108);
    ctx.closePath();
    ctx.fill();

    // Cano e tubo de gás
    ctx.fillStyle = '#232629';
    ctx.fillRect(66, 36, 9, 20);
    ctx.fillStyle = '#525860';
    ctx.fillRect(68, 36, 5, 16);

    // Lateral esquerda do receptor metálico
    ctx.fillStyle = '#2d3136';
    ctx.beginPath();
    ctx.moveTo(72, 56);
    ctx.lineTo(106, 118);
    ctx.lineTo(128, 118);
    ctx.lineTo(90, 56);
    ctx.closePath();
    ctx.fill();

    // Superfície superior metálica
    ctx.fillStyle = '#60676e';
    ctx.beginPath();
    ctx.moveTo(74, 54);
    ctx.lineTo(88, 54);
    ctx.lineTo(144, 118);
    ctx.lineTo(118, 118);
    ctx.closePath();
    ctx.fill();

    // Guarda-mão de madeira icônico da AK-47
    ctx.fillStyle = '#8b4e24';
    ctx.beginPath();
    ctx.moveTo(68, 54);
    ctx.lineTo(86, 52);
    ctx.lineTo(102, 82);
    ctx.lineTo(82, 86);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a86432';
    ctx.beginPath();
    ctx.moveTo(72, 53);
    ctx.lineTo(84, 52);
    ctx.lineTo(96, 76);
    ctx.lineTo(85, 78);
    ctx.closePath();
    ctx.fill();

    // Massa de mira frontal
    ctx.fillStyle = '#1f2326';
    ctx.fillRect(68, 33, 5, 6);
  } else if (weaponId === 'bazooka') {
    // Bazuca: tubo verde-oliva largo em perspectiva 3/4 apoiado no ombro direito
    // Lateral escura do tubo
    ctx.fillStyle = '#2f3d29';
    ctx.beginPath();
    ctx.moveTo(56, 34);
    ctx.lineTo(102, 118);
    ctx.lineTo(132, 118);
    ctx.lineTo(80, 32);
    ctx.closePath();
    ctx.fill();

    // Topo iluminado do tubo
    ctx.fillStyle = '#4f6444';
    ctx.beginPath();
    ctx.moveTo(58, 28);
    ctx.lineTo(86, 26);
    ctx.lineTo(156, 118);
    ctx.lineTo(118, 118);
    ctx.closePath();
    ctx.fill();

    // Anel metálico frontal (boca do tubo)
    ctx.fillStyle = '#1f241d';
    ctx.fillRect(56, 26, 30, 10);
    ctx.fillStyle = '#738c64';
    ctx.fillRect(58, 28, 26, 3);

    // Faixa amarela militar + mira lateral
    ctx.fillStyle = '#ca8a04';
    ctx.beginPath();
    ctx.moveTo(78, 52);
    ctx.lineTo(104, 48);
    ctx.lineTo(112, 60);
    ctx.lineTo(84, 64);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#26292c';
    ctx.fillRect(62, 46, 12, 16);
  } else if (weaponId === 'rpg') {
    // RPG-7: tubo metálico + proteção de madeira + ogiva verde-oliva na ponta
    // Ogiva explosiva na ponta
    ctx.fillStyle = '#3f5233';
    ctx.beginPath();
    ctx.moveTo(52, 22);
    ctx.lineTo(68, 20);
    ctx.lineTo(76, 38);
    ctx.lineTo(54, 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#657d54';
    ctx.beginPath();
    ctx.moveTo(56, 20);
    ctx.lineTo(66, 20);
    ctx.lineTo(72, 34);
    ctx.lineTo(60, 36);
    ctx.closePath();
    ctx.fill();
    // Ponta detonadora metálica
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(57, 16, 6, 6);

    // Tubo lançador escuro
    ctx.fillStyle = '#2a2e33';
    ctx.beginPath();
    ctx.moveTo(64, 40);
    ctx.lineTo(110, 118);
    ctx.lineTo(154, 118);
    ctx.lineTo(86, 38);
    ctx.closePath();
    ctx.fill();

    // Topo metálico do tubo
    ctx.fillStyle = '#525860';
    ctx.beginPath();
    ctx.moveTo(68, 38);
    ctx.lineTo(84, 38);
    ctx.lineTo(148, 118);
    ctx.lineTo(124, 118);
    ctx.closePath();
    ctx.fill();

    // Proteção térmica de madeira marrom no meio do tubo
    ctx.fillStyle = '#7c4a26';
    ctx.beginPath();
    ctx.moveTo(84, 60);
    ctx.lineTo(108, 56);
    ctx.lineTo(132, 94);
    ctx.lineTo(104, 98);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9e6236';
    ctx.beginPath();
    ctx.moveTo(88, 60);
    ctx.lineTo(104, 58);
    ctx.lineTo(124, 90);
    ctx.lineTo(108, 92);
    ctx.closePath();
    ctx.fill();
  } else {
    // Metralhadora (SMG) em perspectiva 3/4 retrô (Quake / PS1)
    // Cano frontal com profundidade
    ctx.fillStyle = '#212529';
    ctx.fillRect(67, 40, 11, 14);
    ctx.fillStyle = '#495057';
    ctx.fillRect(69, 40, 7, 10);

    // Carregador inclinado visível na lateral esquerda
    ctx.fillStyle = '#2b3036';
    ctx.beginPath();
    ctx.moveTo(64, 72);
    ctx.lineTo(80, 68);
    ctx.lineTo(84, 104);
    ctx.lineTo(66, 108);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#495057';
    ctx.fillRect(68, 74, 4, 28);

    // Lateral esquerda do corpo (face mais escura para volume 3D)
    ctx.fillStyle = '#2e3338';
    ctx.beginPath();
    ctx.moveTo(66, 52);
    ctx.lineTo(98, 118);
    ctx.lineTo(122, 118);
    ctx.lineTo(84, 52);
    ctx.closePath();
    ctx.fill();

    // Superfície superior (mais clara, transmite largura e profundidade)
    ctx.fillStyle = '#6c757d';
    ctx.beginPath();
    ctx.moveTo(68, 48);
    ctx.lineTo(86, 48);
    ctx.lineTo(142, 118);
    ctx.lineTo(114, 118);
    ctx.closePath();
    ctx.fill();

    // Lateral direita sutil (iluminada)
    ctx.fillStyle = '#495057';
    ctx.beginPath();
    ctx.moveTo(86, 48);
    ctx.lineTo(92, 54);
    ctx.lineTo(152, 118);
    ctx.lineTo(142, 118);
    ctx.closePath();
    ctx.fill();

    // Trilho e fendas de ventilação no topo
    ctx.fillStyle = '#343a40';
    ctx.fillRect(76, 56, 10, 4);
    ctx.fillRect(82, 66, 12, 4);
    ctx.fillRect(88, 76, 14, 4);

    // Alça de mira traseira (três pontos retrô)
    ctx.fillStyle = '#212529';
    ctx.fillRect(102, 86, 22, 9);
    ctx.fillStyle = '#868e96';
    ctx.fillRect(104, 86, 5, 6);
    ctx.fillRect(117, 86, 5, 6);
    // Massa de mira frontal
    ctx.fillStyle = '#212529';
    ctx.fillRect(74, 43, 4, 7);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(75, 43, 2, 3);

    // Mão / luva retrô segurando o punho no canto inferior direito
    ctx.fillStyle = '#4a3a2c';
    ctx.fillRect(118, 102, 34, 18);
    ctx.fillStyle = '#6b5340';
    ctx.fillRect(122, 104, 24, 8);
  }

  addGrain(ctx, w, h, weaponId === 'shotgun' ? 711 : weaponId === 'rifle' ? 722 : 700, 12);
  return c.toDataURL('image/png');
}
