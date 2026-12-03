const rule = (icon, accent, tag, name, description, effects) => ({ icon, accent, tag, name, description, effects });

export const EXTRA_CHAOS_RULES = {
  key_carousel: rule('🎠', '#fb7185', 'CAOS', 'Carrossel do WASD', 'Seu teclado gira 90° a cada 5s: frente, direita, trás, esquerda.', { rotateControls: true }),
  reverse_gear: rule('⏪', '#fde047', 'FÍSICA', 'Ré de Foguete', 'Andar de costas ou na diagonal para trás dá 2,2× de velocidade.', { reverseBoost: 2.2 }),
  anchor_crouch: rule('⚓', '#67e8f9', 'FÍSICA', 'Freio de Mão', 'Agachar no chão corta quase todo o embalo, até em cima do gelo.', { anchorCrouch: true }),
  double_jump: rule('👟', '#a3e635', 'FÍSICA', 'Chute no Ar', 'Solte e aperte pulo no ar para dar mais um salto antes de pousar.', { doubleJump: true }),
  dive: rule('🪨', '#94a3b8', 'FÍSICA', 'Modo Bigorna', 'Agachar no ar faz você despencar com 3,5× de gravidade.', { diveGravity: 3.5 }),
  cannonball_jump: rule('🏃', '#fb923c', 'FÍSICA', 'Salto de Canhão', 'Pular correndo dispara você na direção do movimento com o dobro da velocidade de corrida.', { sprintJumpLaunch: true }),
  no_air_steering: rule('🧱', '#c4b5fd', 'FÍSICA', 'Tijolo Voador', 'No ar, seu teclado não muda a direção. Escolha onde vai cair antes de pular.', { noAirSteering: true }),

  pan_helmet: rule('🪖', '#cbd5e1', 'COMBATE', 'Capacete de Panela', 'Acertar a cabeça faz, no máximo, o dano de um tiro no corpo.', { panHelmet: true }),
  fragile_crouch: rule('🦵', '#f87171', 'COMBATE', 'Joelho de Vidro', 'Agachou? Você recebe 85% a mais de dano dos rivais.', { crouchVulnerability: 1.85 }),
  personal_space: rule('🫂', '#f472b6', 'COMBATE', 'Abraço Mortal', 'A menos de 4m do rival, seus golpes e tiros causam 70% a mais de dano.', { closeDamage: 1.7 }),
  top_floor_vip: rule('🏢', '#93c5fd', 'COMBATE', 'VIP do Andar de Cima', 'Cause 55% a mais de dano se estiver pelo menos 2m acima do rival.', { highGroundDamage: 1.55 }),
  blood_debt: rule('🧾', '#fb7185', 'PERIGO', 'Boleto de Sangue', '25% do dano que você realmente causar a rivais volta para você.', { bloodDebt: true }),
  last_stand: rule('🫀', '#f43f5e', 'COMBATE', 'Raiva de Quase Morrer', 'Com 25 de vida ou menos, seus ataques contra rivais causam 2× de dano.', { lastStandDamage: 2 }),
  health_jackpot: rule('💰', '#fde047', 'COMBATE', 'Prêmio de Caçada', 'Eliminar um rival recupera toda a sua vida na hora.', { fullHealOnKill: true }),
  second_chance: rule('🃏', '#86efac', 'COMBATE', 'Não Era Minha Hora', 'Uma vez por vida, dano que zeraria sua barra deixa você com 1 HP.', { secondChance: true }),

  slow_reload: rule('🐌', '#fcd34d', 'ARMAS', 'Recarga em Câmera Lenta', 'Recarregar leva 2,7× mais tempo.', { reloadMult: 2.7 }),
  loose_barrel: rule('🫨', '#fdba74', 'ARMAS', 'Cano de Gelatina', 'Tiros instantâneos se espalham muito mais, até com a mira levantada.', { wildSpread: true }),
  confiscated: rule('🚧', '#fca5a5', 'ARMAS', 'Confisco no Vestiário', 'Granadas, flash, recursão e Molotov ficam bloqueadas no bolso.', { confiscate: true }),
  broken_sights: rule('🔍', '#a5b4fc', 'ARMAS', 'Quebraram a Luneta', 'Mira e zoom ficam bloqueados. Habilidades corpo a corpo continuam disponíveis.', { noAds: true }),
  loudmouth: rule('📍', '#f9a8d4', 'ARMAS', 'Seu Tiro Te Dedura', 'Ao disparar ou arremessar uma granada, você fica marcado por 3s até através de paredes.', { traceShooter: true }),
};

export function adjustChaosMovement(input, effects, gameTimeMs) {
  if (effects.rotateControls) {
    const turn = Math.floor(gameTimeMs / 5000) % 4;
    const { moveX: x, moveZ: z } = input;
    if (turn === 1) { input.moveX = z; input.moveZ = -x; }
    else if (turn === 2) { input.moveX = -x; input.moveZ = -z; }
    else if (turn === 3) { input.moveX = -z; input.moveZ = x; }
  }
  if (effects.reverseBoost && input.moveZ < 0) input.speedMult *= effects.reverseBoost;
}

export function modifyChaosDamage(damage, effects, attacker, victim, isHead, weapon) {
  if (attacker && attacker !== victim) {
    if (effects.panHelmet && isHead && weapon?.damage > 0) damage = Math.min(damage, weapon.damage);
    if (effects.crouchVulnerability && victim.crouching) damage *= effects.crouchVulnerability;
    if (effects.closeDamage && Math.hypot(attacker.x - victim.x, attacker.y - victim.y, attacker.z - victim.z) < 4) damage *= effects.closeDamage;
    if (effects.highGroundDamage && attacker.y - victim.y >= 2) damage *= effects.highGroundDamage;
    if (effects.lastStandDamage && attacker.health <= 25) damage *= effects.lastStandDamage;
  }
  return damage * (effects.damage ?? 1);
}
