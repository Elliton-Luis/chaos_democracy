// Construção da arena 3D a partir de dados de mapa.
// Não conhece jogadores nem lógica de rede.

import * as THREE from 'three';
import { buildCollidersFromMap } from './physics.js';

export class World {
  constructor(scene, mapData) {
    this.scene = scene;
    this.mapData = mapData;
    this.group = new THREE.Group();
    this.solidMeshes = [];
    this.colliders = buildCollidersFromMap(mapData);
    this.tracers = [];

    this._setupLighting();
    this._buildGeometry();
    this.scene.add(this.group);
  }

  _setupLighting() {
    this.scene.background = new THREE.Color(0x0f172a);
    this.scene.fog = new THREE.Fog(0x0f172a, 35, 85);

    const hemiLight = new THREE.HemisphereLight(0xe2e8f0, 0x334155, 0.85);
    hemiLight.position.set(0, 25, 0);
    this.group.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(18, 30, 14);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 80;
    const d = 26;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    this.group.add(dirLight);
  }

  _buildGeometry() {
    const { size, wallHeight, wallThickness, floorColor, gridColor, wallColor, obstacles } = this.mapData;
    const half = size / 2;

    // Chão plano
    const floorGeo = new THREE.PlaneGeometry(size, size);
    const floorMat = new THREE.MeshLambertMaterial({ color: floorColor });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.group.add(floor);
    this.solidMeshes.push(floor);

    // Grade sutil no chão para percepção de velocidade e distância
    const grid = new THREE.GridHelper(size, size / 2, gridColor, gridColor);
    grid.position.y = 0.01;
    grid.material.opacity = 0.35;
    grid.material.transparent = true;
    this.group.add(grid);

    // 4 paredes perimetrais
    const wallMat = new THREE.MeshLambertMaterial({ color: wallColor });
    const wallSpecs = [
      { x: 0, y: wallHeight / 2, z: -half - wallThickness / 2, w: size + wallThickness * 2, h: wallHeight, d: wallThickness },
      { x: 0, y: wallHeight / 2, z: half + wallThickness / 2, w: size + wallThickness * 2, h: wallHeight, d: wallThickness },
      { x: -half - wallThickness / 2, y: wallHeight / 2, z: 0, w: wallThickness, h: wallHeight, d: size },
      { x: half + wallThickness / 2, y: wallHeight / 2, z: 0, w: wallThickness, h: wallHeight, d: size },
    ];

    for (const w of wallSpecs) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w.w, w.h, w.d), wallMat);
      mesh.position.set(w.x, w.y, w.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.solidMeshes.push(mesh);
    }

    // Obstáculos de cobertura definidos por dados
    for (const obs of obstacles) {
      const mat = new THREE.MeshLambertMaterial({ color: obs.color ?? 0x94a3b8 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(obs.w, obs.h, obs.d), mat);
      mesh.position.set(obs.x, obs.y, obs.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.solidMeshes.push(mesh);
    }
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

  addTracer(from, to, color = 0xfef08a, duration = 0.055) {
    const points = [
      new THREE.Vector3(from.x, from.y, from.z),
      new THREE.Vector3(to.x, to.y, to.z),
    ];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
    });
    const line = new THREE.Line(geometry, material);
    this.scene.add(line);

    this.tracers.push({ line, age: 0, duration });
  }

  updateEffects(dt) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.age += dt;
      if (t.age >= t.duration) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
        t.line.material.dispose();
        this.tracers.splice(i, 1);
      } else {
        t.line.material.opacity = 1 - t.age / t.duration;
      }
    }
  }

  dispose() {
    for (const t of this.tracers) {
      this.scene.remove(t.line);
      t.line.geometry.dispose();
      t.line.material.dispose();
    }
    this.tracers = [];
    this.scene.remove(this.group);
  }
}
