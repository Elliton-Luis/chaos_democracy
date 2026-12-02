// Construção da arena 3D low-poly estilo PS2 com otimizações de performance:
// - Objetos estáticos com matrixAutoUpdate = false
// - Object Pooling via THREE.InstancedMesh (1 draw call para traçadores, 1 para marcas de tiro 10s, 1 para faíscas)
// - Zero alocações de memória durante o loop de jogo.

import * as THREE from 'three';
import { EFFECTS } from './config.js';
import { buildCollidersFromMap } from './physics.js';
import { createArenaTextureSet } from './textures.js';

// Objetos temporários reutilizáveis (evita spikes de Garbage Collection)
const _pos = new THREE.Vector3();
const _from = new THREE.Vector3();
const _to = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _normal = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _mat = new THREE.Matrix4();
const _color = new THREE.Color();
const _zAxis = new THREE.Vector3(0, 0, 1);
const _hiddenMat = new THREE.Matrix4().makeScale(0, 0, 0);

export class World {
  constructor(scene, mapData) {
    this.scene = scene;
    this.mapData = mapData;
    this.group = new THREE.Group();
    this.solidMeshes = [];
    this.colliders = buildCollidersFromMap(mapData);

    this._setupLighting();
    this._buildGeometry();
    this._initEffectPools();
    this.scene.add(this.group);
  }

  _setupLighting() {
    const skyColor = this.mapData.skyColor ?? 0x3b4248;
    const fogColor = this.mapData.fogColor ?? skyColor;

    this.scene.background = new THREE.Color(skyColor);
    // Névoa discreta para profundidade atmosférica retrô (PS1 / Quake)
    this.scene.fog = new THREE.Fog(fogColor, 22, 62);

    // Iluminação simples sem sombras dinâmicas (alto FPS + contraste claro de faces)
    const hemiLight = new THREE.HemisphereLight(0xd8e0e8, 0x262420, 0.85);
    hemiLight.position.set(0, 25, 0);
    hemiLight.matrixAutoUpdate = false;
    hemiLight.updateMatrix();
    this.group.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffe8c8, 0.95);
    dirLight.position.set(16, 26, 12);
    dirLight.matrixAutoUpdate = false;
    dirLight.updateMatrix();
    this.group.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0x7d98b3, 0.3);
    fillLight.position.set(-18, 12, -14);
    fillLight.matrixAutoUpdate = false;
    fillLight.updateMatrix();
    this.group.add(fillLight);
  }

  _freezeStatic(mesh) {
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.updateMatrixWorld(true);
    return mesh;
  }

  _buildGeometry() {
    const { size, wallHeight, wallThickness, obstacles } = this.mapData;
    const half = size / 2;

    // Texturas procedurais retrô 128x128 reutilizadas em toda a arena
    this.textures = createArenaTextureSet();

    const makeMat = (tex, fallbackColor) =>
      new THREE.MeshLambertMaterial({
        color: tex ? 0xffffff : fallbackColor,
        map: tex || null,
        flatShading: true,
      });

    // Materiais compartilhados (poucos materiais = melhor batching e menor uso de VRAM)
    const wallTexLong = this.textures.concreteWall ? this.textures.concreteWall.clone() : null;
    if (wallTexLong) {
      wallTexLong.needsUpdate = true;
      wallTexLong.repeat.set(12, 1.4);
    }
    this._extraTextures = wallTexLong ? [wallTexLong] : [];

    this.materials = {
      floor: makeMat(this.textures.floor, 0x4c4f4d),
      perimeter: makeMat(wallTexLong, 0x6c6a63),
      concrete: makeMat(this.textures.concreteWall, 0x6c6a63),
      crate: makeMat(this.textures.metalCrate, 0x5a6266),
      rust: makeMat(this.textures.rustMetal, 0x5c4b41),
    };

    const floorGeo = new THREE.PlaneGeometry(size, size);
    const floor = new THREE.Mesh(floorGeo, this.materials.floor);
    floor.rotation.x = -Math.PI / 2;
    this._freezeStatic(floor);
    this.group.add(floor);
    this.solidMeshes.push(floor);

    const wallSpecs = [
      { x: 0, y: wallHeight / 2, z: -half - wallThickness / 2, w: size + wallThickness * 2, h: wallHeight, d: wallThickness },
      { x: 0, y: wallHeight / 2, z: half + wallThickness / 2, w: size + wallThickness * 2, h: wallHeight, d: wallThickness },
      { x: -half - wallThickness / 2, y: wallHeight / 2, z: 0, w: wallThickness, h: wallHeight, d: size },
      { x: half + wallThickness / 2, y: wallHeight / 2, z: 0, w: wallThickness, h: wallHeight, d: size },
    ];

    for (const w of wallSpecs) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w.w, w.h, w.d), this.materials.perimeter);
      mesh.position.set(w.x, w.y, w.z);
      this._freezeStatic(mesh);
      this.group.add(mesh);
      this.solidMeshes.push(mesh);
    }

    for (const obs of obstacles) {
      const mat = this.materials[obs.mat] || this.materials.crate;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(obs.w, obs.h, obs.d), mat);
      mesh.position.set(obs.x, obs.y, obs.z);
      this._freezeStatic(mesh);
      this.group.add(mesh);
      this.solidMeshes.push(mesh);
    }
  }

  _initEffectPools() {
    // 1. Pool de Traçadores Animados (InstancedMesh — 1 draw call)
    const tracerCount = EFFECTS.TRACER_POOL_SIZE;
    const tracerGeo = new THREE.BoxGeometry(0.028, 0.028, 1);
    const tracerMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.tracerMesh = new THREE.InstancedMesh(tracerGeo, tracerMat, tracerCount);
    this.tracerMesh.frustumCulled = false;
    this.tracerMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.tracerSlots = [];
    for (let i = 0; i < tracerCount; i++) {
      this.tracerMesh.setMatrixAt(i, _hiddenMat);
      this.tracerMesh.setColorAt(i, _color.setHex(0xfef08a));
      this.tracerSlots.push({
        active: false,
        age: 0,
        duration: 0.08,
        speed: 180,
        distance: 1,
        fx: 0, fy: 0, fz: 0,
        dx: 0, dy: 0, dz: -1,
        quat: new THREE.Quaternion(),
      });
    }
    this.tracerCursor = 0;
    this.tracerMesh.instanceMatrix.needsUpdate = true;
    this.tracerMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.tracerMesh);

    // 2. Pool de Marcas de Tiro nas Paredes (InstancedMesh — 1 draw call, somem em 10s)
    const holeCount = EFFECTS.BULLET_HOLE_POOL_SIZE;
    const holeGeo = new THREE.CircleGeometry(0.068, 6);
    const holeMat = new THREE.MeshBasicMaterial({
      color: 0x111317,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.holeMesh = new THREE.InstancedMesh(holeGeo, holeMat, holeCount);
    this.holeMesh.frustumCulled = false;
    this.holeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.holeSlots = [];
    for (let i = 0; i < holeCount; i++) {
      this.holeMesh.setMatrixAt(i, _hiddenMat);
      this.holeSlots.push({
        active: false,
        age: 0,
        lifetime: EFFECTS.BULLET_HOLE_LIFETIME,
        px: 0, py: 0, pz: 0,
        quat: new THREE.Quaternion(),
        baseScale: 1,
      });
    }
    this.holeCursor = 0;
    this.holeMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.holeMesh);

    // 3. Pool de Faíscas de Impacto (InstancedMesh — 1 draw call)
    const sparkCount = EFFECTS.SPARK_POOL_SIZE;
    const sparkGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
    this.sparkMesh.frustumCulled = false;
    this.sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparkSlots = [];
    for (let i = 0; i < sparkCount; i++) {
      this.sparkMesh.setMatrixAt(i, _hiddenMat);
      this.sparkMesh.setColorAt(i, _color.setHex(0xfde047));
      this.sparkSlots.push({
        active: false,
        age: 0,
        duration: 0.2,
        px: 0, py: 0, pz: 0,
        vx: 0, vy: 0, vz: 0,
      });
    }
    this.sparkCursor = 0;
    this.sparkMesh.instanceMatrix.needsUpdate = true;
    this.sparkMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.sparkMesh);

    // 4. Pool de Explosões Low-Poly (Bazuca / RPG — InstancedMesh, 1 draw call)
    const expCount = EFFECTS.EXPLOSION_POOL_SIZE || 12;
    const expGeo = new THREE.IcosahedronGeometry(1, 0);
    const expMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
    });
    this.explosionMesh = new THREE.InstancedMesh(expGeo, expMat, expCount);
    this.explosionMesh.frustumCulled = false;
    this.explosionMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.explosionSlots = [];
    for (let i = 0; i < expCount; i++) {
      this.explosionMesh.setMatrixAt(i, _hiddenMat);
      this.explosionMesh.setColorAt(i, _color.setHex(0xf97316));
      this.explosionSlots.push({
        active: false,
        age: 0,
        duration: 0.36,
        maxRadius: 3.5,
        px: 0, py: 0, pz: 0,
      });
    }
    this.explosionCursor = 0;
    this.explosionMesh.instanceMatrix.needsUpdate = true;
    this.explosionMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.explosionMesh);
  }

  getColliders() {
    return this.colliders;
  }

  getSolidMeshes() {
    return this.solidMeshes;
  }

  getSpawnPoint(index) {
    const spawns = this.mapData.spawns;
    return spawns[index % spawns.length];
  }

  addTracer(from, to, colorHex = 0xfef08a, duration = 0.075, speed = 180) {
    _from.set(from.x, from.y, from.z);
    _to.set(to.x, to.y, to.z);
    _dir.subVectors(_to, _from);
    const dist = _dir.length();
    if (dist < 0.05) return;
    _dir.divideScalar(dist);

    const idx = this.tracerCursor;
    this.tracerCursor = (this.tracerCursor + 1) % this.tracerSlots.length;

    const slot = this.tracerSlots[idx];
    slot.active = true;
    slot.age = 0;
    slot.duration = Math.max(duration, Math.min(0.14, dist / speed));
    slot.speed = speed;
    slot.distance = dist;
    slot.fx = from.x;
    slot.fy = from.y;
    slot.fz = from.z;
    slot.dx = _dir.x;
    slot.dy = _dir.y;
    slot.dz = _dir.z;
    slot.quat.setFromUnitVectors(_zAxis, _dir);

    this.tracerMesh.setColorAt(idx, _color.setHex(colorHex));
    this.tracerMesh.instanceColor.needsUpdate = true;
  }

  addBulletHole(point, normal, lifetime = EFFECTS.BULLET_HOLE_LIFETIME) {
    if (!point || !normal) return;

    const idx = this.holeCursor;
    this.holeCursor = (this.holeCursor + 1) % this.holeSlots.length;

    const slot = this.holeSlots[idx];
    slot.active = true;
    slot.age = 0;
    slot.lifetime = lifetime;
    slot.baseScale = 0.85 + Math.random() * 0.35;

    _normal.set(normal.x, normal.y, normal.z).normalize();
    // Pequeno offset na direção da normal para evitar z-fighting
    slot.px = point.x + _normal.x * 0.009;
    slot.py = point.y + _normal.y * 0.009;
    slot.pz = point.z + _normal.z * 0.009;
    slot.quat.setFromUnitVectors(_zAxis, _normal);

    _pos.set(slot.px, slot.py, slot.pz);
    _scale.setScalar(slot.baseScale);
    _mat.compose(_pos, slot.quat, _scale);
    this.holeMesh.setMatrixAt(idx, _mat);
    this.holeMesh.instanceMatrix.needsUpdate = true;
  }

  addImpactSparks(point, normal = null, colorHex = 0xfde047, count = 3) {
    if (!point) return;
    const nx = normal ? normal.x : 0;
    const ny = normal ? normal.y : 1;
    const nz = normal ? normal.z : 0;

    for (let i = 0; i < count; i++) {
      const idx = this.sparkCursor;
      this.sparkCursor = (this.sparkCursor + 1) % this.sparkSlots.length;
      const s = this.sparkSlots[idx];
      s.active = true;
      s.age = 0;
      s.duration = 0.14 + Math.random() * 0.12;
      s.px = point.x + nx * 0.02;
      s.py = point.y + ny * 0.02;
      s.pz = point.z + nz * 0.02;
      const spd = 2.5 + Math.random() * 4.5;
      s.vx = (nx + (Math.random() - 0.5) * 1.4) * spd;
      s.vy = (ny + Math.random() * 0.9) * spd;
      s.vz = (nz + (Math.random() - 0.5) * 1.4) * spd;

      this.sparkMesh.setColorAt(idx, _color.setHex(colorHex));
    }
    this.sparkMesh.instanceColor.needsUpdate = true;
  }

  addExplosion(point, radius = 4.5, colorHex = 0xf97316) {
    if (!point) return;
    const idx = this.explosionCursor;
    this.explosionCursor = (this.explosionCursor + 1) % this.explosionSlots.length;
    const e = this.explosionSlots[idx];
    e.active = true;
    e.age = 0;
    e.duration = 0.34;
    e.maxRadius = Math.max(1.8, radius * 0.58);
    e.px = point.x;
    e.py = point.y;
    e.pz = point.z;

    this.explosionMesh.setColorAt(idx, _color.setHex(colorHex));
    this.explosionMesh.instanceColor.needsUpdate = true;

    this.addImpactSparks(point, { x: 0, y: 1, z: 0 }, 0xfb923c, 12);
  }

  updateEffects(dt) {
    // Atualiza traçadores animados (projétil viajando até o impacto)
    let tracersDirty = false;
    for (let i = 0; i < this.tracerSlots.length; i++) {
      const t = this.tracerSlots[i];
      if (!t.active) continue;
      tracersDirty = true;
      t.age += dt;

      if (t.age >= t.duration) {
        t.active = false;
        this.tracerMesh.setMatrixAt(i, _hiddenMat);
      } else {
        const progress = t.age / t.duration;
        const headDist = Math.min(t.distance, Math.max(1.2, progress * t.distance * 1.35));
        const segLen = Math.min(headDist, Math.max(0.8, t.distance * 0.28, 3.2));
        const midDist = headDist - segLen * 0.5;
        const thickness = 1 - progress * 0.55;

        _pos.set(t.fx + t.dx * midDist, t.fy + t.dy * midDist, t.fz + t.dz * midDist);
        _scale.set(thickness, thickness, segLen);
        _mat.compose(_pos, t.quat, _scale);
        this.tracerMesh.setMatrixAt(i, _mat);
      }
    }
    if (tracersDirty) {
      this.tracerMesh.instanceMatrix.needsUpdate = true;
    }

    // Atualiza marcas de tiro nas paredes (duram 10s e encolhem suavemente nos últimos 1.5s)
    let holesDirty = false;
    for (let i = 0; i < this.holeSlots.length; i++) {
      const h = this.holeSlots[i];
      if (!h.active) continue;
      h.age += dt;

      if (h.age >= h.lifetime) {
        h.active = false;
        this.holeMesh.setMatrixAt(i, _hiddenMat);
        holesDirty = true;
      } else if (h.age > h.lifetime - 1.5) {
        const fade = Math.max(0, (h.lifetime - h.age) / 1.5);
        _pos.set(h.px, h.py, h.pz);
        _scale.setScalar(h.baseScale * fade);
        _mat.compose(_pos, h.quat, _scale);
        this.holeMesh.setMatrixAt(i, _mat);
        holesDirty = true;
      }
    }
    if (holesDirty) {
      this.holeMesh.instanceMatrix.needsUpdate = true;
    }

    // Atualiza faíscas de impacto
    let sparksDirty = false;
    for (let i = 0; i < this.sparkSlots.length; i++) {
      const s = this.sparkSlots[i];
      if (!s.active) continue;
      sparksDirty = true;
      s.age += dt;

      if (s.age >= s.duration) {
        s.active = false;
        this.sparkMesh.setMatrixAt(i, _hiddenMat);
      } else {
        s.vy -= 14 * dt;
        s.px += s.vx * dt;
        s.py += s.vy * dt;
        s.pz += s.vz * dt;
        const shrink = 1 - s.age / s.duration;
        _pos.set(s.px, s.py, s.pz);
        _quat.identity();
        _scale.setScalar(shrink);
        _mat.compose(_pos, _quat, _scale);
        this.sparkMesh.setMatrixAt(i, _mat);
      }
    }
    if (sparksDirty) {
      this.sparkMesh.instanceMatrix.needsUpdate = true;
    }

    // Atualiza explosões low-poly (expansão rápida + contração final)
    let expDirty = false;
    for (let i = 0; i < this.explosionSlots.length; i++) {
      const e = this.explosionSlots[i];
      if (!e.active) continue;
      expDirty = true;
      e.age += dt;
      if (e.age >= e.duration) {
        e.active = false;
        this.explosionMesh.setMatrixAt(i, _hiddenMat);
      } else {
        const t = e.age / e.duration;
        const radius = e.maxRadius * (t < 0.35 ? t / 0.35 : 1 - ((t - 0.35) / 0.65) * 0.75);
        _pos.set(e.px, e.py, e.pz);
        _quat.setFromAxisAngle(_zAxis, e.age * 4);
        _scale.setScalar(Math.max(0.01, radius));
        _mat.compose(_pos, _quat, _scale);
        this.explosionMesh.setMatrixAt(i, _mat);
      }
    }
    if (expDirty) {
      this.explosionMesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    this.scene.remove(this.group);
    for (const mesh of this.solidMeshes) {
      mesh.geometry?.dispose();
    }
    if (this.materials) {
      for (const mat of Object.values(this.materials)) {
        mat?.dispose();
      }
    }
    if (this.textures) {
      for (const tex of Object.values(this.textures)) {
        tex?.dispose();
      }
    }
    if (this._extraTextures) {
      for (const tex of this._extraTextures) {
        tex?.dispose();
      }
    }
    this.scene.remove(this.tracerMesh);
    this.scene.remove(this.holeMesh);
    this.scene.remove(this.sparkMesh);
    this.scene.remove(this.explosionMesh);
    this.tracerMesh.geometry.dispose();
    this.tracerMesh.material.dispose();
    this.holeMesh.geometry.dispose();
    this.holeMesh.material.dispose();
    this.sparkMesh.geometry.dispose();
    this.sparkMesh.material.dispose();
    this.explosionMesh.geometry.dispose();
    this.explosionMesh.material.dispose();
  }
}
