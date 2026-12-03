import { getRampHeightAt, hasLineOfSight } from './physics.js';

export const HUNTER_RADIUS = 0.44;
export const HUNTER_HEIGHT = 2.15;
const CLEARANCE = HUNTER_RADIUS + 0.04;
const JUMP_LIMIT = 1.18;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export class HunterNavigation {
  constructor(colliders, ramps, half) {
    this.colliders = colliders;
    this.ramps = ramps;
    this.half = half;
    this.expanded = colliders.map((box) => ({
      minX: box.minX - CLEARANCE, maxX: box.maxX + CLEARANCE,
      minZ: box.minZ - CLEARANCE, maxZ: box.maxZ + CLEARANCE,
      minY: box.minY - HUNTER_HEIGHT + 0.04, maxY: box.maxY - 0.05,
    }));
    this.blockers = this.expanded.map((box) => [box]);
    this.nodes = [];
    this.staticEdges = new Map();
    for (const box of this.expanded) {
      if (box.maxY <= 0.39 || box.minY > 0.02) continue;
      for (const x of [box.minX - 0.09, box.maxX + 0.09]) {
        for (const z of [box.minZ - 0.09, box.maxZ + 0.09]) {
          if (Math.abs(x) < half && Math.abs(z) < half && this.clear({ x, y: 0, z }, { x, y: 0, z })) {
            this.nodes.push({ x, y: 0, z });
          }
        }
      }
    }
    for (const ramp of ramps) {
      const onX = ramp.dir.endsWith('x');
      const positive = ramp.dir.startsWith('+');
      const a = (onX ? ramp.minX : ramp.minZ) + 0.03;
      const b = (onX ? ramp.maxX : ramp.maxZ) - 0.03;
      const mid = onX ? (ramp.minZ + ramp.maxZ) / 2 : (ramp.minX + ramp.maxX) / 2;
      const at = (along, y) => onX ? { x: along, y, z: mid } : { x: mid, y, z: along };
      const low = at(positive ? a : b, ramp.yLow);
      const high = at(positive ? b : a, ramp.yHigh);
      low.rampMate = high;
      high.rampMate = low;
      this.nodes.push(low, high);
    }
  }

  clear(a, b, jumpHeight = 0.4, rampTop = null) {
    // Degraus baixos são tratados pela física; plataformas contam como piso na altura dos pés.
    const floor = Math.min(a.y, b.y);
    for (let i = 0; i < this.blockers.length; i++) {
      const entry = this.blockers[i];
      const box = entry[0];
      if (box.maxY <= floor + jumpHeight - 0.04) continue;
      if (rampTop && Math.abs(rampTop.y - this.colliders[i].maxY) < 0.12 &&
          rampTop.x >= box.minX && rampTop.x <= box.maxX && rampTop.z >= box.minZ && rampTop.z <= box.maxZ) continue;
      if (!hasLineOfSight(a.x, a.y + 0.035, a.z, b.x, b.y + 0.035, b.z, entry)) return false;
    }
    return true;
  }

  supported(a, b) {
    if (Math.max(a.y, b.y) < 0.38) return true;
    const steps = Math.max(2, Math.ceil(distance(a, b) / 0.85));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const y = a.y + (b.y - a.y) * t;
      if (y <= 0.38) continue;
      if (this.colliders.some((p) => Math.abs(p.maxY - y) < 0.38 && x >= p.minX - 0.2 && x <= p.maxX + 0.2 &&
          z >= p.minZ - 0.2 && z <= p.maxZ + 0.2)) continue;
      if (this.ramps.some((r) => x >= r.minX - 0.2 && x <= r.maxX + 0.2 && z >= r.minZ - 0.2 && z <= r.maxZ + 0.2 &&
          Math.abs(getRampHeightAt(r, x, z) - y) < 0.43)) continue;
      return false;
    }
    return true;
  }

  link(a, b) {
    if (a.rampMate === b) return this.clear(a, b, 0.4, a.y > b.y ? a : b);
    const onRamp = (p, r) => p.x >= r.minX - 0.15 && p.x <= r.maxX + 0.15 && p.z >= r.minZ - 0.15 && p.z <= r.maxZ + 0.15 &&
      Math.abs(getRampHeightAt(r, p.x, p.z) - p.y) < 0.5;
    return (Math.abs(a.y - b.y) < 0.42 || this.ramps.some((r) => onRamp(a, r) && onRamp(b, r))) &&
      this.clear(a, b) && this.supported(a, b);
  }

  route(start, goal) {
    if (!this.clear(goal, goal)) {
      const alternatives = [];
      for (const box of this.expanded) {
        if (goal.y < box.minY || goal.y > box.maxY || goal.x < box.minX || goal.x > box.maxX ||
            goal.z < box.minZ || goal.z > box.maxZ) continue;
        alternatives.push({ ...goal, x: box.minX - 0.07 }, { ...goal, x: box.maxX + 0.07 },
          { ...goal, z: box.minZ - 0.07 }, { ...goal, z: box.maxZ + 0.07 });
      }
      const point = alternatives.filter((p) => Math.abs(p.x) < this.half && Math.abs(p.z) < this.half &&
        distance(p, goal) < 0.95 && this.clear(p, p)).sort((a, b) => distance(a, goal) - distance(b, goal))[0];
      if (point) goal = point;
    }
    if (this.link(start, goal)) return [goal];
    if (goal.y >= start.y - 0.4 && goal.y - start.y <= JUMP_LIMIT && this.clear(start, goal, JUMP_LIMIT) &&
        (goal.y <= 0.4 || distance(start, goal) <= 3.5)) return [goal];

    const nodes = [start, goal, ...this.nodes];
    const costs = new Float64Array(nodes.length).fill(Infinity);
    const parent = new Int32Array(nodes.length).fill(-1);
    const closed = new Uint8Array(nodes.length);
    costs[0] = 0;
    let closest = 0;
    for (;;) {
      let best = -1;
      let score = Infinity;
      for (let i = 0; i < nodes.length; i++) {
        if (closed[i]) continue;
        const candidate = costs[i] + distance(nodes[i], goal);
        if (candidate < score) { best = i; score = candidate; }
      }
      if (best < 0 || best === 1) { if (best === 1) closest = 1; break; }
      if (distance(nodes[best], goal) < distance(nodes[closest], goal)) closest = best;
      closed[best] = 1;
      for (let i = 1; i < nodes.length; i++) {
        if (closed[i]) continue;
        const cost = costs[best] + distance(nodes[best], nodes[i]);
        if (cost >= costs[i]) continue;
        let linked;
        if (best > 1 && i > 1) {
          const key = Math.min(best, i) * nodes.length + Math.max(best, i);
          linked = this.staticEdges.get(key);
          if (linked === undefined) {
            linked = this.link(nodes[best], nodes[i]);
            this.staticEdges.set(key, linked);
          }
        } else linked = this.link(nodes[best], nodes[i]);
        if (!linked) continue;
        costs[i] = cost;
        parent[i] = best;
      }
    }
    const path = [];
    for (let i = closest; i > 0; i = parent[i]) path.unshift(nodes[i]);
    return path;
  }

  shouldJump(from, dx, dz) {
    const length = Math.hypot(dx, dz);
    if (length < 0.12) return false;
    const scale = Math.min(1, 1.1 / length);
    const ahead = { x: from.x + dx * scale, y: from.y, z: from.z + dz * scale };
    return !this.clear(from, ahead) && this.clear(from, ahead, JUMP_LIMIT);
  }
}
