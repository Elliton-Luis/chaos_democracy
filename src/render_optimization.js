import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const hidden = new THREE.Matrix4().makeScale(0, 0, 0);

// O slot lógico mantém sua identidade; na GPU, apenas os slots ativos formam um bloco contínuo.
export class DenseInstances {
  constructor(mesh, colored = false, withOpacity = false) {
    this.mesh = mesh;
    this.rows = new Int32Array(mesh.count).fill(-1);
    this.slots = new Int32Array(mesh.count);
    mesh.count = 0;
    mesh.visible = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (colored) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.rows.length * 3).fill(1), 3)
      .setUsage(THREE.DynamicDrawUsage);
    if (withOpacity) {
      this.opacityAttr = new THREE.InstancedBufferAttribute(new Float32Array(this.rows.length).fill(1), 1)
        .setUsage(THREE.DynamicDrawUsage);
      mesh.geometry.setAttribute('aOpacity', this.opacityAttr);
    }
  }

  activate(slot) {
    if (this.rows[slot] !== -1) return this.rows[slot];
    const row = this.mesh.count++;
    this.mesh.visible = true;
    this.rows[slot] = row;
    this.slots[row] = slot;
    this.mesh.setMatrixAt(row, hidden);
    this.mesh.instanceMatrix.needsUpdate = true;
    return row;
  }

  setMatrix(slot, matrix) {
    this.mesh.setMatrixAt(this.activate(slot), matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  setColor(slot, color) {
    this.mesh.setColorAt(this.activate(slot), color);
    this.mesh.instanceColor.needsUpdate = true;
  }

  setOpacity(slot, alpha) {
    if (!this.opacityAttr) return;
    this.opacityAttr.setX(this.activate(slot), alpha);
    this.opacityAttr.needsUpdate = true;
  }

  remove(slot) {
    const row = this.rows[slot];
    if (row === -1) return;
    const last = --this.mesh.count;
    this.mesh.visible = last > 0;
    this.rows[slot] = -1;
    if (row === last) return;
    const movedSlot = this.slots[last];
    this.slots[row] = movedSlot;
    this.rows[movedSlot] = row;
    const matrix = this.mesh.instanceMatrix;
    matrix.array.copyWithin(row * 16, last * 16, (last + 1) * 16);
    matrix.needsUpdate = true;
    const color = this.mesh.instanceColor;
    if (color) {
      color.array.copyWithin(row * 3, last * 3, (last + 1) * 3);
      color.needsUpdate = true;
    }
    if (this.opacityAttr) {
      this.opacityAttr.array[row] = this.opacityAttr.array[last];
      this.opacityAttr.needsUpdate = true;
    }
  }
}

export function batchStaticMeshes(group, sources, chunkSize = 24) {
  const chunks = new Map();
  const center = new THREE.Vector3();
  for (const mesh of sources) {
    const geometry = mesh.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    geometry.boundingBox.getCenter(center).applyMatrix4(mesh.matrix);
    // Material e formato de atributos precisam coincidir para uma única chamada de desenho.
    const attrs = Object.keys(geometry.attributes).sort().join(',');
    const key = `${mesh.material.id}/${geometry.index !== null}/${attrs}/${Math.floor(center.x / chunkSize)}/${Math.floor(center.z / chunkSize)}`;
    if (!chunks.has(key)) chunks.set(key, []);
    chunks.get(key).push(mesh);
  }
  const batches = [];
  for (const meshes of chunks.values()) {
    if (meshes.length < 2) continue;
    const copies = meshes.map((mesh) => mesh.geometry.clone().applyMatrix4(mesh.matrix));
    const merged = mergeGeometries(copies);
    for (const geometry of copies) geometry.dispose();
    if (!merged) continue;
    merged.computeBoundingSphere();
    const batch = new THREE.Mesh(merged, meshes[0].material);
    batch.matrixAutoUpdate = false;
    group.add(batch);
    batches.push(batch);
    // Raycaster continua consultando as malhas originais, inclusive suas normais.
    for (const mesh of meshes) mesh.visible = false;
  }
  return batches;
}
