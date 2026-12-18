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

// Grid espacial 2D para acelerar raycasts contra solidMeshes sem alterar nada no visual nem na física.
export class SpatialMeshGrid {
  constructor(meshes, cellSize = 12) {
    this.cellSize = cellSize;
    this.cells = new Map();
    this.globalMeshes = [];
    this._stamp = 0;
    this._out = [];
    const box = new THREE.Box3();

    for (const mesh of meshes) {
      mesh.updateMatrixWorld?.(true);
      box.setFromObject(mesh);
      if (box.isEmpty()) {
        this.globalMeshes.push(mesh);
        continue;
      }
      const minX = Math.floor(box.min.x / cellSize);
      const maxX = Math.floor(box.max.x / cellSize);
      const minZ = Math.floor(box.min.z / cellSize);
      const maxZ = Math.floor(box.max.z / cellSize);
      const span = (maxX - minX + 1) * (maxZ - minZ + 1);
      if (span > 36) {
        this.globalMeshes.push(mesh);
        continue;
      }
      for (let cx = minX; cx <= maxX; cx++) {
        for (let cz = minZ; cz <= maxZ; cz++) {
          const key = `${cx},${cz}`;
          let bucket = this.cells.get(key);
          if (!bucket) {
            bucket = [];
            this.cells.set(key, bucket);
          }
          bucket.push(mesh);
        }
      }
    }
  }

  _collectCell(cx, cz, stamp, out) {
    const bucket = this.cells.get(`${cx},${cz}`);
    if (!bucket) return;
    for (let i = 0; i < bucket.length; i++) {
      const m = bucket[i];
      if (m._gridStamp !== stamp) {
        m._gridStamp = stamp;
        out.push(m);
      }
    }
  }

  querySegment(x0, z0, x1, z1, pad = 0.4) {
    const stamp = ++this._stamp;
    const out = this._out;
    out.length = 0;
    for (let i = 0; i < this.globalMeshes.length; i++) {
      const m = this.globalMeshes[i];
      m._gridStamp = stamp;
      out.push(m);
    }

    const cs = this.cellSize;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const dist = Math.hypot(dx, dz);

    // Segmentos curtos: consulta direta pela bounding box com folga
    if (dist <= cs * 1.5) {
      const minX = Math.floor((Math.min(x0, x1) - pad) / cs);
      const maxX = Math.floor((Math.max(x0, x1) + pad) / cs);
      const minZ = Math.floor((Math.min(z0, z1) - pad) / cs);
      const maxZ = Math.floor((Math.max(z0, z1) + pad) / cs);
      for (let cx = minX; cx <= maxX; cx++) {
        for (let cz = minZ; cz <= maxZ; cz++) {
          this._collectCell(cx, cz, stamp, out);
        }
      }
      return out;
    }

    // Segmentos longos (tiros hitscan): travessia 2D DDA célula a célula
    let cx = Math.floor(x0 / cs);
    let cz = Math.floor(z0 / cs);
    const endCx = Math.floor(x1 / cs);
    const endCz = Math.floor(z1 / cs);
    const stepX = dx >= 0 ? 1 : -1;
    const stepZ = dz >= 0 ? 1 : -1;
    const tDeltaX = Math.abs(dx) > 1e-6 ? cs / Math.abs(dx) : Infinity;
    const tDeltaZ = Math.abs(dz) > 1e-6 ? cs / Math.abs(dz) : Infinity;
    const nextBoundaryX = (cx + (stepX > 0 ? 1 : 0)) * cs;
    const nextBoundaryZ = (cz + (stepZ > 0 ? 1 : 0)) * cs;
    let tMaxX = Math.abs(dx) > 1e-6 ? (nextBoundaryX - x0) / dx : Infinity;
    let tMaxZ = Math.abs(dz) > 1e-6 ? (nextBoundaryZ - z0) / dz : Infinity;

    const maxSteps = Math.abs(endCx - cx) + Math.abs(endCz - cz) + 4;
    for (let s = 0; s <= maxSteps; s++) {
      this._collectCell(cx, cz, stamp, out);
      if (cx === endCx && cz === endCz) break;
      if (tMaxX < tMaxZ) {
        cx += stepX;
        tMaxX += tDeltaX;
      } else {
        cz += stepZ;
        tMaxZ += tDeltaZ;
      }
    }
    return out;
  }

  queryRay(origin, dir, maxRange) {
    return this.querySegment(
      origin.x,
      origin.z,
      origin.x + dir.x * maxRange,
      origin.z + dir.z * maxRange,
      0.35
    );
  }
}
