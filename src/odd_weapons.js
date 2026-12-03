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
  sidearm('bubble_pistol', 26, 'Pistola de Bolha', 'BOLHA', 'Um acerto direto levanta o alvo e reduz sua gravidade por 1,1s · Sem dano', 0x4df4ed,
    { ...orb('float', 16, 2, 1.1, 1.2), rpm: 64, magSize: 2 }),
  sidearm('mustard_pistol', 27, 'Pistola de Mostarda', 'MOSTARDA', 'O respingo bloqueia corrida e pulo por 2s · Sem dano', 0xfacc15,
    { ...orb('mustard', 23, 6, 1.15, 2.8), magSize: 4 }),
  sidearm('espresso_pistol', 28, 'Pistola de Café Expresso', 'EXPRESSO', 'Atire aos pés para recuperar até 22 de vida · Sem dano', 0xfb923c,
    { ...orb('heal', 16, 10, 0.85, 2.5), magSize: 1, rpm: 18, reloadTime: 3.4, healAmount: 22 }),
  sidearm('smoke_pistol', 29, 'Pistola de Fumaça', 'FUMAÇA', 'Cria uma cortina de fumaça por 4s · Sem dano', 0xcbd5e1,
    { ...orb('smoke', 21, 7, 1.4, 4), magSize: 1, rpm: 15, reloadTime: 4, smokeDuration: 4 }),
  sidearm('magnet_pistol', 30, 'Ímã de Geladeira', 'ÍMÃ', 'O impacto atrai granadas e projéteis próximos · Sem dano direto', 0xfa7fa4,
    { ...orb('magnet', 25, 3, 1.0, 6.5), magSize: 2, rpm: 54, reloadTime: 1.9 }),
  sidearm('remote_pistol', 31, 'Controle de Atalho', 'CONTROLE', 'Acertou um rival? Troque de lugar com ele. Acerte uma superfície livre para se teleportar', 0x6ee7b7,
    { ...orb('swap', 25, 4.5, 1.65, 1.8), magSize: 1, rpm: 36, reloadTime: 1.9 }),
  sidearm('confetti_pistol', 32, 'Pistola de Confete', 'CONFETE', 'Marca alvos acertados por 4s; só você vê a marca através das paredes', 0xf9a8d4,
    { hitEffect: 'reveal', rpm: 80, damage: 5, pellets: 7, spread: 0.15, adsSpread: 0.11, maxRange: 16, magSize: 3, soundProfile: 'shotgun' }),
  sidearm('prism_pistol', 33, 'Pistola Prisma', 'PRISMA', 'O feixe rebate até 5 vezes · 20 tiros por carregador', 0x67e8f9,
    { ricochetBounces: 5, damage: 26, headshotMultiplier: 1.8, spread: 0.012, adsSpread: 0, maxRange: 85, adsFov: 46, magSize: 20, tracerDuration: 0.24, soundProfile: 'railgun' }),
  sidearm('disco_pistol', 34, 'Pistola Discoteca', 'DISCO', 'Três acertos rápidos no mesmo alvo o arremessam para cima', 0xe879f9,
    { hitEffect: 'rhythm', damage: 7, rpm: 620, automatic: true, magSize: 16, maxRange: 23, spread: 0.055, adsSpread: 0.034, tracerDuration: 0.12, soundProfile: 'smg' }),
  sidearm('overdrive_pistol', 45, 'Pistola Pé de Chumbo', 'TURBO', 'Um acerto direto triplica a velocidade do rival por 1 a 5s aleatórios · Sem dano', 0xfb923c,
    { ...orb('overdrive', 29, 2, 1.3, 1.2), magSize: 1, rpm: 18, reloadTime: 2.4, speedBoost: 3 }),

  melee('stop_sign', 35, 'Placa de Trânsito PARE', 'PARE', 'Pancada pesada · Escudo reduz dano de rivais em 60% por 1,5s',
    { damage: 34, rpm: 70, range: 2.7, swingType: 'heavy', moveSpeedMult: 0.96 },
    { name: 'PARE!', type: 'guard', guardDuration: 1.5, guardDamageMult: 0.4, cooldown: 7, color: 0xf87171 }),
  melee('spring_umbrella', 36, 'Guarda-Chuva de Mola', 'MOLA', 'Abre para saltar e planar até pousar · O furacão puxa mais forte',
    { damage: 25, range: 3.1, swingType: 'thrust' },
    { name: 'Abrir Guarda-Chuva', type: 'umbrella', liftSpeed: 10.5, cooldown: 5, color: 0x60a5fa }),
  melee('rubber_chicken', 37, 'Frango de Borracha', 'FRANGO', 'O cocoricó impede os rivais próximos de atacar por 1s',
    { damage: 19, rpm: 160, range: 2.05, moveSpeedMult: 1.13 },
    { name: 'Cocoricó de Susto', type: 'reap_spin', radius: 3.4, hitEffect: 'startle', cooldown: 5.5, color: 0xfacc15 }),
  melee('cast_iron_pan', 38, 'Frigideira de Ferro', 'PANELA', 'Erga a frigideira para anular o próximo tiro recebido em até 0,8s',
    { damage: 44, rpm: 59, range: 2.35, swingType: 'heavy', moveSpeedMult: 0.95 },
    { name: 'Defesa de Ferro', type: 'parry', cooldown: 5, color: 0xfbbf24 }),
  melee('plunger', 39, 'Desentupidor Voador', 'VENTOSA', 'Aponte para uma superfície e use a ventosa para se puxar até ela',
    { damage: 27, rpm: 115, range: 2.25, swingType: 'thrust' },
    { name: 'Ventosa Voadora', type: 'grapple', range: 14, cooldown: 5, color: 0xfb7185 }),
  melee('pizza_cutter', 40, 'Cortador de Pizza', 'PIZZA', 'O corte da habilidade deixa um ferimento que causa dano em três pulsos',
    { damage: 22, rpm: 145, range: 2.05, meleeMark: 'slash', moveSpeedMult: 1.1 },
    { name: 'Fatia Caprichada', type: 'reap_spin', radius: 2.2, damage: 18, hitEffect: 'slice', cooldown: 6, color: 0xfdba74 }),
  melee('pool_noodle', 41, 'Macarrão de Piscina', 'ESPAGUETE', 'Arme a espuma no ar para quicar automaticamente no próximo pouso',
    { damage: 16, rpm: 130, range: 3.4, swingType: 'thrust', moveSpeedMult: 1.17 },
    { name: 'Quique de Espuma', type: 'foam', cooldown: 4, color: 0xa3e635 }),
  melee('broken_keytar', 42, 'Teclado de Palco', 'TECLADO', 'O acorde desmancha mísseis, granadas e outros projéteis próximos',
    { damage: 37, rpm: 82, range: 2.75, swingType: 'heavy' },
    { name: 'Acorde Dissonante', type: 'sonic', radius: 6.5, cooldown: 7, color: 0xe879f9 }),
  melee('pizza_peel', 43, 'Pá de Forno', 'PÁ', 'A habilidade rebate os rivais de lado para tirá-los da sua frente',
    { damage: 35, rpm: 72, range: 3.55, swingType: 'thrust' },
    { name: 'Entrega Expressa', type: 'reap_spin', radius: 3.1, damage: 21, hitEffect: 'peel', cooldown: 5.6, color: 0xfcd34d }),
  melee('icicle_spoon', 44, 'Colher de Sorvete', 'COLHER', 'A habilidade congela as solas do rival: ele derrapa por 2,5s',
    { damage: 26, rpm: 110, range: 2.3, swingType: 'thrust' },
    { name: 'Solas Congeladas', type: 'frost', range: 3.1, damage: 14, hitEffect: 'slip', cooldown: 6, color: 0x67e8f9 }),
];
