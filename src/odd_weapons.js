// Arsenal alternativo: os mesmos parâmetros das armas normais, com efeitos opcionais.
function sidearm(id, slot, name, shortName, summary, tracerColor, stats) {
  return {
    id, slot, name, shortName, summary, tracerColor, category: 'secondary',
    damage: 0, rpm: 110, pellets: 1, magSize: 3, reloadTime: 1.6,
    maxRange: 34, adsFov: 65, spread: 0.018, adsSpread: 0.005,
    automatic: false, moveSpeedMult: 1, recoilKick: 0.035, cameraKick: 0.012,
    soundProfile: 'wind', noBulletHole: true, ...stats,
  };
}

function orb(utilityImpact, projectileSpeed, projectileGravity, projectileLifetime, splashRadius) {
  return { explosive: true, utilityImpact, projectileSpeed, projectileGravity, projectileLifetime, splashRadius };
}

function melee(id, slot, name, shortName, summary, stats, skill) {
  return {
    id, slot, name, shortName, summary, category: 'melee', melee: true,
    rpm: 95, damage: 30, range: 2.4, automatic: false, moveSpeedMult: 1.06,
    magSize: 1, swingType: 'slash', meleeMark: 'dent', lethalMeleeHeadshot: false,
    ...stats,
    skill: { cooldown: 5, damage: 0, ...skill },
  };
}

export const ODD_WEAPONS = [
  sidearm('slingshot', 25, 'Estilingue de Gude', 'ESTILINGUE', 'Bola em arco: 38 de dano no impacto direto, sem explosão', 0x79e9fe,
    { ...orb('pellet', 32, 13, 1.5, 0.45), rpm: 95, damage: 38, magSize: 4, soundProfile: 'crossbow' }),
  sidearm('bubble_pistol', 26, 'Pistola de Bolha', 'BOLHA', 'Bolha lenta que estoura e empurra; atire no chão para saltar · Sem dano', 0x4df4ed,
    { ...orb('push', 16, 2, 1.1, 3.7), rpm: 64, windImpulse: 13, magSize: 2 }),
  sidearm('mustard_pistol', 27, 'Pistola de Mostarda', 'MOSTARDA', 'Mostarda gruda nos rivais: lentidão por 1,3s · Sem dano', 0xfacc15,
    { ...orb('glue', 23, 6, 1.15, 2.4), glueDuration: 1.3, glueSpeedMult: 0.52, magSize: 4 }),
  sidearm('espresso_pistol', 28, 'Pistola de Café Expresso', 'EXPRESSO', 'Atire aos pés para recuperar até 22 de vida · Sem dano', 0xfb923c,
    { ...orb('heal', 16, 10, 0.85, 2.5), magSize: 1, rpm: 18, reloadTime: 3.4, healAmount: 22 }),
  sidearm('smoke_pistol', 29, 'Pistola de Fumaça', 'FUMAÇA', 'Cria uma cortina de fumaça por 4s · Sem dano', 0xcbd5e1,
    { ...orb('smoke', 21, 7, 1.4, 4), magSize: 1, rpm: 15, reloadTime: 4, smokeDuration: 4 }),
  sidearm('magnet_pistol', 30, 'Ímã de Geladeira', 'ÍMÃ', 'Puxa quem estiver perto do impacto por 0,9s · Sem dano', 0xfa7fa4,
    { ...orb('pull', 25, 3, 1.0, 3.3), magSize: 1, rpm: 32, reloadTime: 1.9, pullDuration: 0.9, pullAcceleration: 100 }),
  sidearm('remote_pistol', 31, 'Controle de Atalho', 'CONTROLE', 'Teleporte curto até uma superfície livre · Sem dano', 0x6ee7b7,
    { ...orb('blink', 25, 4.5, 1.65, 1.8), magSize: 1, rpm: 36, reloadTime: 1.9 }),
  sidearm('confetti_pistol', 32, 'Pistola de Confete', 'CONFETE', 'Leque de 7 papelotes: 8 de dano cada, ideal de perto', 0xf9a8d4,
    { rpm: 80, damage: 8, pellets: 7, spread: 0.15, adsSpread: 0.11, maxRange: 12, magSize: 2, soundProfile: 'shotgun' }),
  sidearm('prism_pistol', 33, 'Pistola Prisma', 'PRISMA', 'Feixe preciso de longo alcance · 26 de dano', 0x67e8f9,
    { damage: 26, headshotMultiplier: 1.8, spread: 0.02, adsSpread: 0, maxRange: 85, adsFov: 46, magSize: 5, tracerDuration: 0.24, soundProfile: 'railgun' }),
  sidearm('disco_pistol', 34, 'Pistola Discoteca', 'DISCO', 'Rajada automática de luz · 9 de dano por pulso', 0xe879f9,
    { damage: 9, rpm: 620, automatic: true, magSize: 16, maxRange: 23, spread: 0.055, adsSpread: 0.034, tracerDuration: 0.12, soundProfile: 'smg' }),

  melee('stop_sign', 35, 'Placa de Trânsito PARE', 'PARE', 'Pancada pesada · Escudo reduz dano de rivais em 60% por 1,5s',
    { damage: 34, rpm: 70, range: 2.7, swingType: 'heavy', moveSpeedMult: 0.96 },
    { name: 'PARE!', type: 'guard', guardDuration: 1.5, guardDamageMult: 0.4, cooldown: 7, color: 0xf87171 }),
  melee('spring_umbrella', 36, 'Guarda-Chuva de Mola', 'MOLA', 'Abre para saltar e planar até pousar · O furacão puxa mais forte',
    { damage: 25, range: 3.1, swingType: 'thrust' },
    { name: 'Abrir Guarda-Chuva', type: 'umbrella', liftSpeed: 10.5, cooldown: 5, color: 0x60a5fa }),
  melee('rubber_chicken', 37, 'Frango de Borracha', 'FRANGO', 'Golpe rápido · Rodopio curto acerta ao redor',
    { damage: 19, rpm: 160, range: 2.05, moveSpeedMult: 1.13 },
    { name: 'Cocoricó Giratório', type: 'reap_spin', radius: 2.5, damage: 32, cooldown: 3.8, color: 0xfacc15 }),
  melee('cast_iron_pan', 38, 'Frigideira de Ferro', 'PANELA', 'Pancada lenta · Bata no chão para acertar ao redor',
    { damage: 44, rpm: 59, range: 2.35, swingType: 'heavy', moveSpeedMult: 0.95 },
    { name: 'Panela de Pressão', type: 'ground_slam', radius: 3.25, damage: 55, cooldown: 6, shake: 0.35, color: 0xfbbf24 }),
  melee('plunger', 39, 'Desentupidor Voador', 'VENTOSA', 'Golpe curto · Investida com impulso para a frente e para cima',
    { damage: 27, rpm: 115, range: 2.25, swingType: 'thrust' },
    { name: 'Ventosa Voadora', type: 'pierce_lunge', range: 3.35, dashSpeed: 13, liftSpeed: 5, damage: 42, color: 0xfb7185 }),
  melee('pizza_cutter', 40, 'Cortador de Pizza', 'PIZZA', 'Cortes curtos e rápidos · A habilidade recupera até 16 de vida ao acertar',
    { damage: 22, rpm: 145, range: 2.05, meleeMark: 'slash', moveSpeedMult: 1.1 },
    { name: 'Fatia Caprichada', type: 'reap_spin', radius: 2.2, damage: 28, lifesteal: 16, cooldown: 6, color: 0xfdba74 }),
  melee('pool_noodle', 41, 'Macarrão de Piscina', 'ESPAGUETE', 'Arma leve de alcance longo · Disparada sem dano para fugir',
    { damage: 16, rpm: 130, range: 3.4, swingType: 'thrust', moveSpeedMult: 1.17 },
    { name: 'Deslize de Espuma', type: 'mobility', dashSpeed: 17, liftSpeed: 3.6, cooldown: 4, color: 0xa3e635 }),
  melee('broken_keytar', 42, 'Teclado de Palco', 'TECLADO', 'Pancada forte · Acorde amplo atinge alvos próximos',
    { damage: 37, rpm: 82, range: 2.75, swingType: 'heavy' },
    { name: 'Acorde Dissonante', type: 'reap_spin', radius: 4.1, damage: 33, cooldown: 7, color: 0xe879f9 }),
  melee('pizza_peel', 43, 'Pá de Forno', 'PÁ', 'Estocada longa e lenta · Investida com golpe de até 5m',
    { damage: 35, rpm: 72, range: 3.55, swingType: 'thrust' },
    { name: 'Entrega Expressa', type: 'pierce_lunge', range: 5, dashSpeed: 10, damage: 52, cooldown: 5.6, color: 0xfcd34d }),
  melee('icicle_spoon', 44, 'Colher de Sorvete', 'COLHER', 'Golpe curto · A habilidade recupera 20 de vida sem precisar acertar',
    { damage: 26, rpm: 110, range: 2.3, swingType: 'thrust' },
    { name: 'Pausa para Sobremesa', type: 'recover', healAmount: 20, cooldown: 9, color: 0x67e8f9 }),
];
