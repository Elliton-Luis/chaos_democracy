import * as THREE from 'three';
import { Player } from './player.js';
import { hasLineOfSight } from './physics.js';

export const CRYSTAL_BOSS_ID = '#crystal-warden';
export const GHOST_ID = '#company-ghost';
export const CRYSTAL_BOSS_NAME = 'Guardião de Cristal';
export const CRYSTAL_BOSS_HEALTH = 650;

const ATTACKS = {
  pulse: { radius: 5.8, charge: 1.1, damage: 38, color: 0xf472b6, height: 2.3 },
  lance: { radius: 2.2, charge: 0.82, damage: 48, color: 0xc084fc, height: 3 },
  crystal: { radius: 3.0, charge: 1.55, damage: 90, color: 0x67e8f9, height: 4.6 },
};
const ATTACK_CYCLE = ['lance', 'pulse', 'crystal'];
const TOWER_DURATION = 4.8;
const TOWER_PULSE_INTERVAL = 0.85;
const clamp = THREE.MathUtils.clamp;

function mesh(geometry, color, lit = false) {
  const material = lit ? new THREE.MeshLambertMaterial({ color, flatShading: true, emissive: color, emissiveIntensity: 0.22 })
    : new THREE.MeshBasicMaterial({ color });
  return new THREE.Mesh(geometry, material);
}

export class CompanyEncounter {
  constructor(scene, spawn, random = Math.random) {
    this.scene = scene;
    this.random = random;
    this.hp = CRYSTAL_BOSS_HEALTH;
    this.bossEnabled = true;
    this.ghostEnabled = true;
    this.boss = { ...spawn };
    this.attackIndex = 0;
    this.attackCooldown = 2.8;
    this.ghostCooldown = 0.6;
    this.ghostSeq = 0;
    this.shotSeq = 0;
    this.lastVisualShot = 0;
    this.hitTime = 0;
    this.mark = null;
    this.tower = null;
    this.towerSeq = 0;
    this.ghost = null;
    this.time = 0;

    this.root = new THREE.Group();
    this.body = new THREE.Group();
    this.core = mesh(new THREE.OctahedronGeometry(1, 0), 0x8b5cf6, true);
    this.core.scale.set(0.85, 1.28, 0.75);
    this.body.add(this.core);
    this.mask = new THREE.Group();
    const mask = mesh(new THREE.OctahedronGeometry(0.83, 0), 0x242039, true);
    mask.position.z = -0.64;
    mask.scale.set(1, 0.95, 0.45);
    this.mask.add(mask);
    for (const side of [-1, 1]) {
      const eye = mesh(new THREE.OctahedronGeometry(0.21, 0), 0xff557d);
      eye.position.set(side * 0.35, 0.16, -0.82);
      eye.scale.set(1.45, 0.37, 0.7);
      eye.rotation.z = side * 0.35;
      this.mask.add(eye);
    }
    this.body.add(this.mask);
    this.orbit = new THREE.Group();
    const shardGeo = new THREE.OctahedronGeometry(1, 0);
    const shardMat = new THREE.MeshLambertMaterial({ color: 0x8e79ce, emissive: 0x502a86, flatShading: true });
    const shards = new THREE.InstancedMesh(shardGeo, shardMat, 8);
    const pose = new THREE.Object3D();
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      pose.position.set(Math.cos(angle) * 1.13, Math.sin(angle * 3) * 0.34, Math.sin(angle) * 1.13);
      pose.rotation.set(Math.sin(angle) * 0.55, angle, Math.cos(angle) * 0.6);
      pose.scale.set(0.24, i % 2 ? 0.77 : 0.53, 0.27);
      pose.updateMatrix();
      shards.setMatrixAt(i, pose.matrix);
    }
    this.orbit.add(shards);
    this.body.add(this.orbit);
    this.root.add(this.body);
    this.bossHit = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 3.6, 10), new THREE.MeshBasicMaterial({ visible: false }));
    this.bossHit.position.y = 1.8;
    this.bossHit.userData.playerId = CRYSTAL_BOSS_ID;
    this.root.add(this.bossHit);
    this.scene.add(this.root);

    this.warning = new THREE.Group();
    const ring = new THREE.RingGeometry(0.86, 1, 32).rotateX(-Math.PI / 2);
    const disk = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
    this.ring = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    this.disk = new THREE.Mesh(disk, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide }));
    this.disk.position.y = -0.012;
    this.warning.add(this.disk, this.ring);
    this.warning.visible = false;
    this.scene.add(this.warning);
    this.towerRoot = new THREE.Group();
    this.towerRoot.visible = false;
    const base = mesh(new THREE.CylinderGeometry(0.68, 2.1, 1.0, 6), 0x291f49, true);
    base.position.y = 0.5;
    const spire = mesh(new THREE.CylinderGeometry(0.74, 1.12, 4.5, 5), 0x27a4d1, true);
    spire.position.y = 2.6;
    const crown = mesh(new THREE.ConeGeometry(0.76, 2.0, 5), 0x86f3ff, true);
    crown.position.y = 5.85;
    this.towerPillar = new THREE.Group();
    this.towerPillar.add(base, spire, crown);
    const shard = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0x72ecff }), 5);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      pose.position.set(Math.cos(a) * 1.2, 0.9, Math.sin(a) * 1.2);
      pose.rotation.set(Math.sin(a) * 0.45, -a, Math.cos(a) * 0.45);
      pose.scale.set(0.32, 1.55 + i * 0.11, 0.42);
      pose.updateMatrix();
      shard.setMatrixAt(i, pose.matrix);
    }
    this.towerPillar.add(shard);
    this.towerRing = mesh(new THREE.RingGeometry(0.91, 1, 32).rotateX(-Math.PI / 2), 0x67e8f9);
    this.towerRing.material.transparent = true;
    this.towerRing.material.depthWrite = false;
    this.towerRing.material.side = THREE.DoubleSide;
    this.towerRing.scale.setScalar(ATTACKS.crystal.radius);
    this.towerRoot.add(this.towerPillar, this.towerRing);
    this.scene.add(this.towerRoot);
    this.update(0);
  }

  step(dt, world, players, onDamage) {
    const alive = [...players.values()].filter((p) => p.alive && !p.isDummy && p.y >= -2 && !(p.spawnProtectionTimer > 0));
    if (this.bossEnabled && this.hp > 0) {
      this.stepTower(dt, alive, onDamage);
      this.stepBoss(dt, world, alive, onDamage);
    }
    if (this.ghostEnabled) this.stepGhost(dt, world, alive);
    this.root.position.set(this.boss.x, this.boss.y, this.boss.z);
    this.root.updateMatrixWorld(true);
  }

  setMonsters(boss, ghost) {
    this.bossEnabled = boss;
    this.ghostEnabled = ghost;
    if (!boss) {
      this.mark = null;
      this.tower = null;
      this.root.visible = this.warning.visible = false;
      this.towerRoot.visible = false;
    }
    if (!ghost) {
      this.ghost = null;
      this.shot = null;
      if (this.copy) this.copy.meshGroup.visible = false;
    }
  }

  stepTower(dt, alive, onDamage) {
    const tower = this.tower;
    if (!tower) return;
    tower.remaining -= dt;
    if (tower.remaining <= 0) { this.tower = null; return; }
    tower.untilPulse -= dt;
    if (tower.untilPulse > 0) return;
    tower.untilPulse += TOWER_PULSE_INTERVAL;
    for (const p of alive) {
      if (Math.hypot(p.x - tower.x, p.z - tower.z) <= ATTACKS.crystal.radius && p.y >= tower.y - 0.7 && p.y <= tower.y + 5.5) {
        onDamage(p, 22);
      }
    }
  }

  stepBoss(dt, world, alive, onDamage) {
    if (this.mark) {
      this.mark.time -= dt;
      if (this.mark.time > 1e-9) return;
      if (this.mark.impact) {
        this.mark = null;
        this.attackCooldown = this.hp <= CRYSTAL_BOSS_HEALTH / 2 ? 0.5 : 1.4;
        return;
      }
      const { x, y, z, kind } = this.mark;
      const { damage, radius, height } = ATTACKS[kind];
      this.mark.impact = true;
      this.mark.time = 0.55;
      if (kind === 'crystal') this.tower = { id: ++this.towerSeq, x, y, z, remaining: TOWER_DURATION, untilPulse: TOWER_PULSE_INTERVAL };
      for (const p of alive) {
        if (Math.hypot(p.x - x, p.z - z) <= radius && p.y >= y - 0.7 && p.y <= y + height) onDamage(p, damage);
      }
      return;
    }
    const target = nearest(this.boss, alive);
    if (!target) return;
    const angry = this.hp <= CRYSTAL_BOSS_HEALTH / 2;
    const dx = target.x - this.boss.x;
    const dz = target.z - this.boss.z;
    const distance = Math.hypot(dx, dz);
    const walk = Math.min(Math.max(0, distance - 3.2), dt * (angry ? 6.0 : 3.8)) / Math.max(distance, 0.01);
    this.facing = Math.atan2(-dx, -dz);
    this.boss.x += dx * walk;
    this.boss.z += dz * walk;
    this.boss.y += clamp(Math.max(0, target.y) - this.boss.y, -3.2 * dt, 3.2 * dt);
    this.attackCooldown -= dt;
    if (this.attackCooldown > 0) return;
    let kind = ATTACK_CYCLE[this.attackIndex++ % ATTACK_CYCLE.length];
    if (kind === 'pulse' && distance > 9) kind = 'lance';
    const point = kind === 'pulse' ? this.boss : kind === 'crystal' ? alive[Math.floor(this.random() * alive.length)] : target;
    const ground = world.getGroundBelow({ x: point.x, y: point.y + 0.2, z: point.z });
    this.mark = { ...ground, kind, time: ATTACKS[kind].charge * (angry && kind !== 'crystal' ? 0.8 : 1), impact: false };
  }

  stepGhost(dt, world, alive) {
    if (this.shot) {
      this.shotTime -= dt;
      if (this.shotTime <= 0) this.shot = null;
    }
    if (!this.ghost) {
      this.ghostCooldown -= dt;
      if (this.ghostCooldown > 0 || !alive.length) return;
      const player = alive[Math.floor(this.random() * alive.length)];
      const half = world.mapData.size / 2 - 1;
      const side = this.random() < 0.5 ? 1 : -1;
      const x = clamp(player.x + Math.cos(player.yaw) * 6 * side, -half, half);
      const z = clamp(player.z - Math.sin(player.yaw) * 6 * side, -half, half);
      const point = world.getGroundBelow({ x, y: player.y + 0.7, z });
      this.ghost = { ...point, yaw: player.yaw, pitch: 0, key: ++this.ghostSeq,
        name: player.name, skinId: player.skinId, appearance: player.appearance, weaponId: player.weaponId };
      this.ghostFire = 0.65;
      return;
    }
    const g = this.ghost;
    const target = nearest(g, alive);
    if (!target) return;
    const dx = target.x - g.x;
    const dz = target.z - g.z;
    const dist = Math.hypot(dx, dz);
    const height = (target.y + 1.25) - (g.y + 1.34);
    g.yaw = Math.atan2(-dx, -dz);
    g.pitch = Math.atan2(height, Math.max(0.1, dist));
    const walk = Math.min(Math.max(0, dist - 4.8), dt * 3.2) / Math.max(dist, 0.01);
    g.x += dx * walk;
    g.z += dz * walk;
    g.y += clamp(Math.max(0, target.y) - g.y, -2.5 * dt, 2.5 * dt);
    this.ghostFire -= dt;
    if (this.ghostFire <= 0 && dist < 32 && hasLineOfSight(g.x, g.y + 1.34, g.z, target.x, target.y + 1.25, target.z, world.getColliders())) {
      this.ghostFire = 1.28;
      this.shotTime = 0.4;
      this.shot = { id: ++this.shotSeq, from: { x: g.x, y: g.y + 1.34, z: g.z }, to: { x: target.x, y: target.y + 1.25, z: target.z } };
    }
  }

  hit(id, damage) {
    if (id === GHOST_ID && this.ghostEnabled && this.ghost) {
      this.ghost = null;
      this.ghostCooldown = 12;
      this.shot = null;
      return true;
    }
    if (id !== CRYSTAL_BOSS_ID || !this.bossEnabled || this.hp <= 0 || damage <= 0) return false;
    this.hp = Math.max(0, this.hp - damage);
    this.hitTime = 0.1;
    if (this.hp === 0) this.mark = this.tower = null;
    return true;
  }

  getTarget(id) {
    return id === CRYSTAL_BOSS_ID && this.bossEnabled && this.hp > 0 ? this.boss : id === GHOST_ID && this.ghostEnabled ? this.ghost : null;
  }

  getHitMeshes(out) {
    if (this.bossEnabled && this.hp > 0) out.push(this.bossHit);
    if (this.ghostEnabled && this.ghost && this.copy) this.copy.getHitMeshes(out);
  }

  snapshot() {
    return { hp: this.hp, boss: { ...this.boss }, facing: this.facing, mark: this.mark && { ...this.mark },
      tower: this.tower && { ...this.tower }, ghost: this.ghost && { ...this.ghost }, shot: this.shot };
  }

  receive(state) {
    if (!state) return;
    if (state.hp < this.hp) this.hitTime = 0.1;
    this.hp = state.hp;
    this.boss = state.boss;
    this.facing = state.facing;
    this.mark = this.bossEnabled ? state.mark : null;
    this.tower = this.bossEnabled ? state.tower : null;
    this.ghost = this.ghostEnabled ? state.ghost : null;
    this.shot = this.ghostEnabled ? state.shot : null;
  }

  update(dt, onGhostShot) {
    this.time += dt;
    this.hitTime -= dt;
    this.root.visible = this.bossEnabled && this.hp > 0;
    this.root.position.set(this.boss.x, this.boss.y, this.boss.z);
    this.body.position.y = 1.85 + Math.sin(this.time * 4) * 0.16;
    this.core.rotation.set(this.time * 0.72, this.time * 1.13, 0.22);
    this.mask.rotation.y = this.facing ?? 0;
    this.orbit.rotation.y = this.time * (this.hp < CRYSTAL_BOSS_HEALTH / 2 ? 2.2 : 1.25);
    this.core.material.emissiveIntensity = this.hitTime > 0 ? 1.35 : 0.28;
    this.root.updateMatrixWorld(true);

    this.warning.visible = Boolean(this.mark);
    if (this.mark) {
      const { x, y, z, kind, impact } = this.mark;
      const attack = ATTACKS[kind];
      this.warning.position.set(x, y + 0.04, z);
      this.ring.scale.setScalar(attack.radius);
      this.disk.scale.setScalar(attack.radius);
      this.ring.material.color.setHex(attack.color);
      this.disk.material.color.setHex(attack.color);
      this.disk.material.opacity = impact ? 0.52 : 0.13 + (Math.sin(this.time * 17) + 1) * 0.075;
    }
    this.towerRoot.visible = Boolean(this.tower);
    if (this.tower) {
      const { x, y, z, remaining, untilPulse } = this.tower;
      this.towerRoot.position.set(x, y + 0.05, z);
      this.towerPillar.scale.y = Math.min(1, 0.22 + (TOWER_DURATION - remaining) * 8, remaining * 3);
      this.towerRing.material.opacity = 0.38 + 0.57 * (1 - untilPulse / TOWER_PULSE_INTERVAL);
    }
    if (this.ghost && this.ghost.key !== this.copyKey) {
      this.copy?.disposeDecoy();
      this.copy = new Player({ ...this.ghost, id: GHOST_ID });
      if (this.copy.nameTag) this.copy.nameTag.visible = false;
      this.scene.add(this.copy.meshGroup);
      this.copyKey = this.ghost.key;
    }
    if (this.copy) {
      if (!this.ghost) this.copy.meshGroup.visible = false;
      else {
        Object.assign(this.copy, { x: this.ghost.x, y: this.ghost.y, z: this.ghost.z, yaw: this.ghost.yaw, pitch: this.ghost.pitch });
        this.copy.updateVisuals(dt);
        this.copy.meshGroup.updateMatrixWorld(true);
      }
    }
    if (this.shot && this.shot.id !== this.lastVisualShot && this.ghost) {
      this.lastVisualShot = this.shot.id;
      this.copy?.triggerMuzzleFlash();
      onGhostShot?.(this.shot, this.ghost.weaponId);
    }
  }

  dispose() {
    this.copy?.disposeDecoy();
    for (const root of [this.root, this.warning, this.towerRoot]) {
      this.scene.remove(root);
      root.traverse((obj) => { obj.geometry?.dispose(); obj.material?.dispose(); if (obj.isInstancedMesh) obj.dispose(); });
    }
  }
}

function nearest(point, players) {
  let best = Infinity;
  let target = null;
  for (const p of players) {
    const d = (p.x - point.x) ** 2 + (p.y - point.y) ** 2 + (p.z - point.z) ** 2;
    if (d < best) { best = d; target = p; }
  }
  return target;
}
