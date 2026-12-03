import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { PLAYER, WEAPONS, WEAPON_CATEGORIES, WEAPON_LIST } from '../src/config.js';
import { ODD_WEAPONS } from '../src/odd_weapons.js';
import { ODD_WEAPON_ART } from '../src/odd_weapon_art.js';
import { Weapon } from '../src/weapon.js';
import { ACCUMULATE_RULE, CHOOSE_RULE, MYSTERY_RULE, RuleVoteRound, TEST_RULE_IDS, getChaosEffects } from '../src/rule_vote.js';
import { stepPlayerPhysics } from '../src/physics.js';
import { World } from '../src/world.js';
import { applyHurricaneWind } from '../src/hurricane.js';
import { createStateMessage, generateRoomCode, parseRoomCode } from '../src/network/protocol.js';
import { ImmortalHunter, HUNTER_ID } from '../src/hunter.js';
import { CompanyEncounter, CRYSTAL_BOSS_HEALTH, CRYSTAL_BOSS_ID, GHOST_ID } from '../src/company.js';
import { StateInterpolator } from '../src/network/sync.js';

test('os 20 itens entram no arsenal com silhuetas próprias e podem ser usados', () => {
  assert.equal(new Set(ODD_WEAPONS.map(({ id }) => id)).size, 20);
  assert.equal(ODD_WEAPONS.filter(({ category }) => category === 'melee').length, 10);
  const silhouettes = new Set();
  for (const cfg of ODD_WEAPONS) {
    assert.ok(WEAPON_CATEGORIES[cfg.category].includes(cfg.id));
    assert.ok(WEAPON_LIST.includes(WEAPONS[cfg.id]));
    const shape = [];
    ODD_WEAPON_ART[cfg.id]((...rect) => shape.push(rect));
    assert.ok(shape.length > 0);
    silhouettes.add(JSON.stringify(shape));
    const weapon = new Weapon(cfg);
    weapon.update(0.2);
    assert.equal(weapon.tryFire(true).fired, true);
    if (cfg.melee) assert.ok(cfg.skill.cooldown > 0);
  }
  assert.equal(silhouettes.size, 20);
});

function closeVote(round, choice) {
  round.openStage('rules', [choice ?? 'moon', 'ice'], 100);
  if (choice) assert.equal(round.cast(round.id, 'player', choice, 1, new Set(['player'])), true);
  round.finish(2);
}

test('o furacão termina quando uma votação em branco sorteia outra regra acumulada', () => {
  const round = new RuleVoteRound(() => 0);
  round.accumulating = true;
  round.activeRules = ['turbo'];
  closeVote(round, 'hurricane');
  assert.equal(getChaosEffects(round.activeRules).hurricane, true);
  closeVote(round, null);
  assert.deepEqual(round.activeRules, ['turbo', 'moon']);
});

test('Acumular Regras e a troca normal encerram o furacão', () => {
  for (const next of [ACCUMULATE_RULE, 'moon']) {
    const round = new RuleVoteRound();
    closeVote(round, 'hurricane');
    closeVote(round, next);
    assert.equal(getChaosEffects(round.activeRules).hurricane, undefined);
  }
});

test('o vento puxa jogadores, desvia granadas e projéteis e remove a malha ao terminar', () => {
  const world = Object.assign(Object.create(World.prototype), {
    scene: new THREE.Scene(), mapData: { size: 40 }, colliders: [], ramps: [], solidMeshes: [],
    _rocketRay: new THREE.Raycaster(), grenades: new Map(), rockets: new Map(), fireSlots: [],
    addSmokePuff() {},
  });
  world.setHurricane(true);
  assert.equal(world.scene.children.length, 1);
  assert.equal(world.hurricane.mesh.geometry.getAttribute('position').count / 3, 144);
  const dt = 1 / 60;
  const player = { x: 2, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, grounded: true };
  stepPlayerPhysics(player, { moveX: 0, moveZ: 0 }, [], dt, PLAYER, [], { applyWind: (body, step) => world.applyPlayerWind(body, step) });
  assert.ok(player.x < 2 && player.y > 0 && !player.grounded);

  const origin = { x: 5, y: 2, z: 0 };
  const velocity = { x: 0, y: 0, z: 16 };
  const grenade = world.spawnGrenade({ id: 'grenade', grenadeType: 'frag', origin, velocity, fuse: 1, color: 0 });
  const rocket = world.spawnRocket({ id: 'rocket', weaponId: 'bazooka', origin,
    direction: { x: 0, y: 0, z: 1 }, speed: 20, splashRadius: 2, damage: 10 });
  world.stepGrenades(dt);
  world.stepRockets(dt, new Map());
  assert.ok(grenade.vx < 0 && grenade.x < origin.x);
  assert.ok(rocket.dx < 0 && rocket.x < origin.x);

  const { x, z, radius } = world.hurricane;
  const outside = { x: x + radius + 0.1, y: 1, z, vx: 0, vy: 0, vz: 0 };
  world.applyPlayerWind(outside, dt);
  assert.deepEqual([outside.vx, outside.vy, outside.vz], [0, 0, 0]);
  for (let frame = 0; frame < 60; frame++) world.stepHurricane(dt);
  assert.ok(Math.hypot(world.hurricane.x - x, world.hurricane.z - z) > 1);
  assert.equal(world.hurricane.mesh.position.x, world.hurricane.x);
  world.applyPlayerWind(outside, dt);
  assert.ok(outside.vx < 0, 'um jogador fora do alcance passa a sentir o vento quando o furacão se aproxima');

  const { mesh } = world.hurricane;
  world.setHurricane(false);
  assert.ok(!world.scene.children.includes(mesh));
  assert.equal(world.hurricane, null);
});

test('guarda-chuva aberto preserva a subida, freia a descida e fecha ao pousar', () => {
  const dt = 1 / 60;
  const input = { moveX: 0, moveZ: 0 };
  const body = { x: 0, y: 0, z: 0, vx: 0, vy: WEAPONS.spring_umbrella.skill.liftSpeed,
    vz: 0, yaw: 0, grounded: false, umbrellaOpen: true };
  const withoutUmbrella = { ...body, umbrellaOpen: false };
  let normalLanded = false;
  for (let tick = 0; tick < 90; tick++) {
    stepPlayerPhysics(body, input, [], dt, PLAYER);
    stepPlayerPhysics(withoutUmbrella, input, [], dt, PLAYER);
    normalLanded ||= withoutUmbrella.grounded || withoutUmbrella.landImpact > 0;
    if (tick === 20) assert.equal(body.y, withoutUmbrella.y);
  }
  assert.ok(normalLanded);
  assert.ok(body.y > 1 && body.umbrellaOpen);
  for (let tick = 0; tick < 120; tick++) stepPlayerPhysics(body, input, [], dt, PLAYER);
  assert.ok(body.grounded && !body.umbrellaOpen);
});

test('o vento puxa mais em altitude e com o guarda-chuva aberto', () => {
  const vortex = { x: 0, y: 0.05, z: 0, radius: 13 };
  const low = { x: 4, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  const high = { ...low, y: 7 };
  const open = { ...high, umbrellaOpen: true };
  for (const body of [low, high, open]) applyHurricaneWind(vortex, body, 1 / 60, true);
  assert.ok(open.vx < high.vx && high.vx < low.vx && low.vx < 0);
});

test('outros clientes recebem a abertura e o fechamento do guarda-chuva', () => {
  const states = new StateInterpolator(0);
  const pose = { x: 0, y: 2, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0 };
  states.pushSnapshot('p', createStateMessage('p', { ...pose, umbrellaOpen: true }), 100);
  states.pushSnapshot('p', createStateMessage('p', { ...pose, umbrellaOpen: false }), 150);
  assert.equal(states.sample('p', 130).umbrellaOpen, true);
  assert.equal(states.sample('p', 170).umbrellaOpen, false);
});

test('modo Caos troca a regra após cada minuto sem abrir votação', () => {
  assert.equal(parseRoomCode(generateRoomCode('chaos')).mode, 'chaos');
  const round = new RuleVoteRound(() => 0);
  assert.equal(round.stepAutomatic(100), false);
  assert.equal(round.stepAutomatic(60_099), false);
  assert.equal(round.stepAutomatic(60_100), true);
  const first = round.snapshot(60_100, 2);
  assert.equal(first.stage, 'automatic');
  assert.deepEqual(first.options, []);
  assert.deepEqual(first.activeRules, ['company']);
  assert.equal(round.stepAutomatic(120_100), true);
  assert.equal(round.activeRules.length, 1);
  assert.notEqual(round.activeRules[0], first.activeRules[0]);
});

test('o intervalo configurado de Caos vale para a primeira regra e as seguintes', () => {
  const round = new RuleVoteRound(() => 0);
  assert.equal(round.stepAutomatic(500, 15), false);
  assert.equal(round.snapshot(500, 2).remainingMs, 15_000);
  assert.equal(round.stepAutomatic(15_499, 15), false);
  assert.equal(round.stepAutomatic(15_500, 15), true);
  assert.equal(round.stepAutomatic(30_499, 15), false);
  assert.equal(round.stepAutomatic(30_500, 15), true);
});

test('o estande aceita todos os efeitos e mantém o arsenal livre', () => {
  assert.ok(!TEST_RULE_IDS.includes(CHOOSE_RULE));
  const full = getChaosEffects(TEST_RULE_IDS, { unrestrictedWeapons: true });
  assert.ok(full.hunter && full.hurricane && full.infiniteAmmo);
  assert.equal(full.forcedWeapon, undefined);
  assert.deepEqual(getChaosEffects([], { unrestrictedWeapons: true }), {});
  assert.equal(getChaosEffects(['knives_only']).forcedWeapon, 'knife');
});

test('??? revela uma regra aplicável sem sortear Companhia ou uma arma banida', () => {
  const round = new RuleVoteRound(() => 0);
  round.bannedWeapons = ['knife', 'pistol9mm'];
  closeVote(round, MYSTERY_RULE);
  assert.equal(round.result.mystery, true);
  assert.deepEqual(round.activeRules, ['hurricane']);
});

test('Escolher Qualquer Regra abre o catálogo e aplica o voto da segunda etapa', () => {
  const round = new RuleVoteRound(() => 0);
  const eligible = new Set(['player']);
  round.bannedWeapons = ['knife'];
  round.start(100);
  assert.ok(round.options.includes(CHOOSE_RULE));
  const firstBallot = round.id;
  assert.equal(round.cast(firstBallot, 'player', CHOOSE_RULE, 101, eligible), true);
  round.finish(102);
  assert.equal(round.stage, CHOOSE_RULE);
  assert.ok(round.options.length > 4);
  assert.ok(round.options.includes('company'));
  assert.ok(!round.options.includes('knives_only') && !round.options.includes(CHOOSE_RULE));
  assert.equal(round.cast(firstBallot, 'player', 'company', 103, eligible), false);
  assert.equal(round.cast(round.id, 'player', 'company', 103, eligible), true);
  round.finish(104);
  assert.deepEqual(round.activeRules, ['company']);
  assert.equal(getChaosEffects(round.activeRules).hunter, true);
  assert.equal(round.open, false);
});

test('Caçador ignora mortos, sofre recuo e cola e encosta só quando atravessa a parede', () => {
  const scene = new THREE.Scene();
  const hunter = new ImmortalHunter(scene, { x: 0, y: 0, z: 0 });
  const close = { x: 0, y: 0, z: 3, alive: true };
  const players = new Map([
    ['dead', { x: -0.1, y: 0, z: 0, alive: false }],
    ['far', { x: -8, y: 0, z: 0, alive: true }], ['close', close],
  ]);
  const wall = { minX: -4, maxX: 4, minY: 0, maxY: 4, minZ: 2.3, maxZ: 2.55 };
  hunter.wakeTime = 0;
  hunter.repel(close, 12);
  hunter.step(0.05, players, 15, [wall]);
  assert.ok(hunter.z < 0);
  hunter.vz = 0;
  hunter.slowTime = 1;
  const before = hunter.z;
  hunter.step(0.1, players, 15, [wall]);
  assert.ok(hunter.z > before && hunter.z - before < 0.25);
  hunter.z = 2.08;
  assert.equal(hunter.step(0.01, players, 15, [wall]), null);
  let victim = null;
  for (let i = 0; i < 120 && !victim; i++) victim = hunter.step(1 / 60, players, 15, [wall]);
  assert.equal(victim, close);
  assert.equal(hunter.hitMesh.userData.playerId, HUNTER_ID);
  hunter.dispose();
  assert.equal(scene.children.length, 0);
});

test('Guardião mira no mais próximo e seu cristal marca outro jogador antes do impacto', () => {
  const scene = new THREE.Scene();
  const encounter = new CompanyEncounter(scene, { x: 0, y: 0, z: 0 }, () => 0.99);
  const arena = { mapData: { size: 50 }, getGroundBelow: ({ x, z }) => ({ x, y: 0, z }), getColliders: () => [] };
  const near = { id: 'near', alive: true, x: 4, y: 0, z: 0, yaw: 0 };
  const far = { id: 'far', alive: true, x: 14, y: 0, z: 4, yaw: 0 };
  const bystander = { id: 'bystander', alive: true, x: 13, y: 0, z: 4, yaw: 0 };
  const players = new Map([[near.id, near], [bystander.id, bystander], [far.id, far]]);
  const hits = [];
  const step = (dt) => encounter.step(dt, arena, players, (p, damage) => hits.push([p.id, damage]));
  step(2.8);
  assert.equal(encounter.mark.kind, 'lance');
  assert.equal(encounter.mark.x, near.x);
  assert.deepEqual(hits, []);
  step(0.83);
  assert.deepEqual(hits.splice(0), [['near', 48]]);
  step(0.56);
  step(1.4);
  assert.equal(encounter.mark.kind, 'pulse');
  step(1.11);
  assert.deepEqual(hits.splice(0), [['near', 38]]);
  step(0.56);
  step(1.4);
  assert.equal(encounter.mark.kind, 'crystal');
  assert.equal(encounter.mark.x, far.x);
  far.x += 6;
  step(1.54);
  assert.deepEqual(hits, []);
  step(0.02);
  assert.deepEqual(hits, [['bystander', 90]]);
  encounter.hit(CRYSTAL_BOSS_ID, CRYSTAL_BOSS_HEALTH);
  assert.equal(encounter.hp, 0);
  assert.equal(encounter.mark, null);
  assert.equal(encounter.getTarget(CRYSTAL_BOSS_ID), null);
  encounter.dispose();
});

test('fantasma copia um jogador, dispara só o efeito visual e some com um tiro', () => {
  const scene = new THREE.Scene();
  const encounter = new CompanyEncounter(scene, { x: 0, y: 0, z: 0 }, () => 0);
  const arena = { mapData: { size: 50 }, getGroundBelow: ({ x, z }) => ({ x, y: 0, z }), getColliders: () => [] };
  const copied = { id: 'player', name: 'Eco', alive: true, x: 3, y: 0, z: 0, yaw: 0, weaponId: 'ak47' };
  const players = new Map([[copied.id, copied]]);
  const noDamage = () => assert.fail('o disparo do fantasma nunca chama a função de dano');
  encounter.step(0.65, arena, players, noDamage);
  encounter.update(0);
  assert.equal(encounter.copy.name, copied.name);
  assert.equal(encounter.copy.weaponId, copied.weaponId);
  encounter.step(0.7, arena, players, noDamage);
  let shotCount = 0;
  encounter.update(0, ({ to }) => { assert.equal(to.x, copied.x); shotCount++; });
  encounter.update(0, () => shotCount++);
  assert.equal(shotCount, 1);
  assert.ok(encounter.hit(GHOST_ID, 1));
  encounter.update(0);
  assert.equal(encounter.getTarget(GHOST_ID), null);
  assert.equal(encounter.copy.meshGroup.visible, false);
  encounter.dispose();
  assert.equal(scene.children.length, 0);
});
