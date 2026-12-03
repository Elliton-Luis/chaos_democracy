import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { PLAYER, WEAPONS, WEAPON_CATEGORIES, WEAPON_LIST } from '../src/config.js';
import { ODD_WEAPONS } from '../src/odd_weapons.js';
import { ODD_WEAPON_ART } from '../src/odd_weapon_art.js';
import { Weapon } from '../src/weapon.js';
import { ACCUMULATE_RULE, RuleVoteRound, getChaosEffects } from '../src/rule_vote.js';
import { stepPlayerPhysics } from '../src/physics.js';
import { World } from '../src/world.js';
import { applyHurricaneWind } from '../src/hurricane.js';
import { createStateMessage } from '../src/network/protocol.js';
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

test('o furacão sobrevive a votação em branco, mas termina na próxima regra acumulada', () => {
  const round = new RuleVoteRound();
  round.accumulating = true;
  round.activeRules = ['turbo'];
  closeVote(round, 'hurricane');
  closeVote(round, null);
  assert.equal(getChaosEffects(round.activeRules).hurricane, true);
  closeVote(round, 'moon');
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
