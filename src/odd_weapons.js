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
  sidearm('slingshot', 25, 'Estilingue de Gude', 'ESTILINGUE', 'A bolinha quica até duas vezes · 38 de dano no impacto direto', 0x79e9fe,
    { ...orb('pellet', 32, 13, 2.3, 0.45), projectileBounces: 2, rpm: 95, damage: 38, magSize: 4, soundProfile: 'crossbow' }),
  sidearm('espresso_pistol', 28, 'Pistola de Café Expresso', 'EXPRESSO', 'Rápida! Atire aos pés para recuperar até 24 de vida · 2 cargas', 0xfb923c,
    { ...orb('heal', 28, 8, 0.9, 2.8), magSize: 2, rpm: 150, reloadTime: 1.45, healAmount: 24 }),
  sidearm('magnet_pistol', 30, 'Ímã de Geladeira', 'ÍMÃ', 'O impacto atrai granadas e projéteis próximos · Sem dano direto', 0xfa7fa4,
    { ...orb('magnet', 25, 3, 1.0, 6.5), magSize: 2, rpm: 54, reloadTime: 1.9 }),
  sidearm('remote_pistol', 31, 'Controle de Atalho', 'CONTROLE', 'Acertou um rival? Troque de lugar com ele. Acerte uma superfície livre para se teleportar', 0x6ee7b7,
    { ...orb('swap', 25, 4.5, 1.65, 1.8), magSize: 1, rpm: 36, reloadTime: 1.9 }),
  sidearm('prism_pistol', 33, 'Pistola Prisma', 'PRISMA', 'O feixe rebate até 5 vezes · 20 tiros por carregador', 0x67e8f9,
    { ricochetBounces: 5, ricochetAimAssist: 0.18, damage: 26, headshotMultiplier: 1.8, spread: 0.024, adsSpread: 0, maxRange: 85, adsFov: 46, magSize: 20, tracerDuration: 0.24, soundProfile: 'railgun' }),
  sidearm('overdrive_pistol', 45, 'Pistola Pé de Chumbo', 'TURBO', 'Um acerto direto triplica a velocidade do rival por 1 a 5s aleatórios · Sem dano', 0xfb923c,
    { ...orb('overdrive', 29, 2, 1.3, 1.2), magSize: 1, rpm: 18, reloadTime: 2.4, speedBoost: 3 }),

  melee('stop_sign', 35, 'Placa de Trânsito PARE', 'PARE', 'Pancada pesada · Escudo reduz dano de rivais em 60% por 1,5s',
    { damage: 34, rpm: 70, range: 2.7, swingType: 'heavy', moveSpeedMult: 0.96 },
    { name: 'PARE!', type: 'guard', guardDuration: 1.5, guardDamageMult: 0.4, cooldown: 7, color: 0xf87171 }),
  melee('spring_umbrella', 36, 'Guarda-Chuva de Mola', 'MOLA', 'Abre para saltar e planar até pousar · O furacão puxa mais forte',
    { damage: 25, range: 3.1, swingType: 'thrust' },
    { name: 'Abrir Guarda-Chuva', type: 'umbrella', liftSpeed: 10.5, cooldown: 5, color: 0x60a5fa }),
  melee('cast_iron_pan', 38, 'Frigideira de Ferro', 'PANELA', 'Erga a frigideira para anular o próximo tiro recebido em até 0,8s',
    { damage: 44, rpm: 59, range: 2.35, swingType: 'heavy', moveSpeedMult: 0.95 },
    { name: 'Defesa de Ferro', type: 'parry', cooldown: 5, color: 0xfbbf24 }),
  melee('plunger', 39, 'Desentupidor Voador', 'VENTOSA', 'Aponte para uma superfície e puxe-se com força · Solta ao bater',
    { damage: 27, rpm: 115, range: 2.25, swingType: 'thrust' },
    { name: 'Ventosa Voadora', type: 'grapple', range: 39, pullSpeed: 27, cooldown: 5, color: 0xfb7185 }),
  melee('pizza_cutter', 40, 'Cortador de Pizza', 'PIZZA', 'O corte da habilidade deixa um ferimento que causa dano em três pulsos',
    { damage: 22, rpm: 145, range: 2.05, meleeMark: 'slash', moveSpeedMult: 1.1 },
    { name: 'Fatia Caprichada', type: 'reap_spin', radius: 2.2, damage: 18, hitEffect: 'slice', cooldown: 6, color: 0xfdba74 }),
  melee('broken_keytar', 42, 'Teclado de Palco', 'TECLADO', 'O acorde desmancha mísseis, granadas e outros projéteis próximos',
    { damage: 37, rpm: 82, range: 2.75, swingType: 'heavy' },
    { name: 'Acorde Dissonante', type: 'sonic', radius: 6.5, cooldown: 7, color: 0xe879f9 }),
];
