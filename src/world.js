// Construção da arena 3D low-poly estilo PS2 a partir de dados de mapa.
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
    const skyColor = this.mapData.skyColor ?? 0x6b7f94;
    const fogColor = this.mapData.fogColor ?? skyColor;

    this.scene.background = new THREE.Color(skyColor);
    // Névoa de distância clássica da era PS2
    this.scene.fog = new THREE.Fog(fogColor, 26, 68);

    const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0x3b3a36, 0.9);
    hemiLight.position.set(0, 25, 0);
    this.group.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff4e0, 0.95);
    dirLight.position.set(16, 28, 12);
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
    const {
      size,
      wallHeight,
      wallThickness,
      floorColor,
      gridColor,
      wallColor,
      trimColor = 0x56534d,
      obstacles,
    } = this.mapData;
    const half = size / 2;

    // Chão plano com flatShading
    const floorGeo = new THREE.PlaneGeometry(size, size);
    const floorMat = new THREE.MeshLambertMaterial({ color: floorColor, flatShading: true });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.group.add(floor);
    this.solidMeshes.push(floor);

    // Grade sutil no chão (placas de concreto)
    const grid = new THREE.GridHelper(size, size / 2, gridColor, gridColor);
    grid.position.y = 0.01;
    grid.material.opacity = 0.4;
    grid.material.transparent = true;
    this.group.add(grid);

    // 4 paredes perimetrais com topo/rodapé low-poly
    const wallMat = new THREE.MeshLambertMaterial({ color: wallColor, flatShading: true });
    const trimMat = new THREE.MeshLambertMaterial({ color: trimColor, flatShading: true });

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

      // Detalhe superior (beiral fino de concreto)
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w.w + 0.08, 0.22, w.d + 0.08), trimMat);
      cap.position.set(w.x, wallHeight + 0.05, w.z);
      this.group.add(cap);
    }

    // Obstáculos de cobertura com base/faixa low-poly
    for (const obs of obstacles) {
      const mat = new THREE.MeshLambertMaterial({ color: obs.color ?? 0x8b7e6d, flatShading: true });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(obs.w, obs.h, obs.d), mat);
      mesh.position.set(obs.x, obs.y, obs.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.solidMeshes.push(mesh);

      // Topo ligeiramente mais escuro para leitura de profundidade estilo PS2
      const topCap = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w + 0.04, 0.12, obs.d + 0.04),
        trimMat
      );
      topCap.position.set(obs.x, obs.y + obs.h / 2 - 0.05, obs.z);
      this.group.add(topCap);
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
