// Entidade de jogador (local e remoto) com visual low-poly estilo PS2.
// Duas skins de roupa comum + 3 modelos low-poly de armas (1ª e 3ª pessoa).

import * as THREE from 'three';
import { MATCH, PLAYER, SKINS } from './config.js';

function flatMat(color) {
  return new THREE.MeshLambertMaterial({ color, flatShading: true });
}

function buildWeaponMesh(weaponId) {
  const group = new THREE.Group();
  const darkMetal = flatMat(0x27272a);
  const midMetal = flatMat(0x52525b);
  const woodMat = flatMat(0x784c2a);
  const gripMat = flatMat(0x1c1917);

  if (weaponId === 'shotgun') {
    // Escopeta low-poly com coronha/telha de madeira e cano largo
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.1, 0.34), darkMetal);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.56, 6), midMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.028, -0.36);

    const underTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 6), darkMetal);
    underTube.rotation.x = Math.PI / 2;
    underTube.position.set(0, -0.015, -0.3);

    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.065, 0.22), woodMat);
    pump.position.set(0, -0.02, -0.28);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.11, 0.28), woodMat);
    stock.position.set(0, -0.035, 0.26);
    stock.rotation.x = -0.14;

    group.add(receiver, barrel, underTube, pump, stock);
  } else if (weaponId === 'sniper' || weaponId === 'rifle') {
    // Sniper low-poly alongada com luneta
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.095, 0.46), midMetal);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.58, 6), darkMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.49);

    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.07, 0.28), gripMat);
    handguard.position.set(0, 0.005, -0.26);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.08), darkMetal);
    mag.position.set(0, -0.1, -0.04);

    const scopeBase = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.16), darkMetal);
    scopeBase.position.set(0, 0.06, -0.02);

    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 6), gripMat);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.09, -0.02);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.26), gripMat);
    stock.position.set(0, -0.02, 0.3);

    group.add(receiver, barrel, handguard, mag, scopeBase, scopeTube, stock);
  } else if (weaponId === 'ak47') {
    // AK-47 low-poly com madeira e carregador curvo
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.42), darkMetal);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 6), midMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.4);

    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.075, 0.24), woodMat);
    handguard.position.set(0, 0.01, -0.24);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.2, 0.075), darkMetal);
    mag.position.set(0, -0.12, -0.08);
    mag.rotation.x = 0.28;

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.105, 0.28), woodMat);
    stock.position.set(0, -0.03, 0.28);
    stock.rotation.x = -0.12;

    group.add(receiver, barrel, handguard, mag, stock);
  } else if (weaponId === 'bazooka') {
    // Bazuca verde-oliva com tubo largo
    const oliveMat = flatMat(0x4b5d3f);
    const bandMat = flatMat(0xca8a04);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.05, 8), oliveMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.04, -0.12);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.079, 0.079, 0.1, 8), bandMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.04, -0.35);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.06), gripMat);
    grip.position.set(0, -0.06, -0.12);

    group.add(tube, band, grip);
  } else if (weaponId === 'rpg') {
    // RPG-7: tubo metálico, proteção de madeira e ogiva verde-oliva na frente
    const oliveMat = flatMat(0x3f5233);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.95, 8), darkMetal);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.03, -0.08);

    const woodWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.34, 8), woodMat);
    woodWrap.rotation.x = Math.PI / 2;
    woodWrap.position.set(0, 0.03, -0.14);

    const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.28, 6), oliveMat);
    warhead.rotation.x = -Math.PI / 2;
    warhead.position.set(0, 0.03, -0.66);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.06), gripMat);
    grip.position.set(0, -0.06, -0.18);

    group.add(tube, woodWrap, warhead, grip);
  } else {
    // Metralhadora compacta (SMG) low-poly
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.105, 0.4), darkMetal);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.24, 6), midMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.3);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.17, 0.065), midMetal);
    mag.position.set(0, -0.11, -0.06);
    mag.rotation.x = 0.16;

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, 0.06), gripMat);
    grip.position.set(0, -0.09, 0.11);
    grip.rotation.x = -0.2;

    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.035, 0.028), midMetal);
    sight.position.set(0, 0.068, -0.15);

    group.add(receiver, barrel, mag, grip, sight);
  }

  const flashGeo = new THREE.OctahedronGeometry(0.065, 0);
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffdd55 });
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.visible = false;
  if (weaponId === 'shotgun') {
    muzzleFlash.position.set(0, 0.028, -0.68);
    muzzleFlash.scale.set(1.5, 1.5, 1.9);
  } else if (weaponId === 'sniper' || weaponId === 'rifle') {
    muzzleFlash.position.set(0, 0.02, -0.8);
    muzzleFlash.scale.set(1.25, 1.25, 1.7);
  } else if (weaponId === 'ak47') {
    muzzleFlash.position.set(0, 0.02, -0.64);
    muzzleFlash.scale.set(1.15, 1.15, 1.5);
  } else if (weaponId === 'bazooka' || weaponId === 'rpg') {
    muzzleFlash.position.set(0, 0.04, -0.78);
    muzzleFlash.scale.set(1.9, 1.9, 2.2);
  } else {
    muzzleFlash.position.set(0, 0.02, -0.46);
    muzzleFlash.scale.set(0.95, 0.95, 1.25);
  }
  group.add(muzzleFlash);
  group.userData.muzzleFlash = muzzleFlash;

  return group;
}

export class Player {
  constructor({
    id,
    name,
    isLocal = false,
    skinId = MATCH.DEFAULT_SKIN,
    weaponId = MATCH.DEFAULT_WEAPON,
    spawnIndex = 0,
  }) {
    this.id = id;
    this.name = name;
    this.isLocal = isLocal;
    this.skinId = SKINS[skinId] ? skinId : MATCH.DEFAULT_SKIN;
    this.weaponId = weaponId;
    this.spawnIndex = spawnIndex;

    // Estado físico
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.grounded = true;

    // Estado de combate
    this.health = PLAYER.MAX_HEALTH;
    this.alive = true;
    this.respawnTimer = 0;
    this.spawnProtectionTimer = 0;
    this.kills = 0;
    this.deaths = 0;

    // Animação e feedback visual
    this.recoilOffset = 0;
    this.recoilPitch = 0;
    this.muzzleFlashTimer = 0;
    this.hitFlashTimer = 0;
    this.walkPhase = 0;
    this._prevX = 0;
    this._prevZ = 0;

    // Representação 3D
    this.meshGroup = null;
    this.hitMesh = null;
    this.headHitMesh = null;
    this.flashMaterials = [];
    this.remoteWeaponPivot = null;
    this.remoteWeaponMesh = null;
    this.leftLegPivot = null;
    this.rightLegPivot = null;
    this.leftArmPivot = null;
    this.viewmodel = null;
    this.viewmodelWeapon = null;

    if (!this.isLocal) {
      this._createBodyMesh();
    }
  }

  _createBodyMesh() {
    const skin = SKINS[this.skinId] || SKINS.urbano;
    this.meshGroup = new THREE.Group();
    this.flashMaterials = [];

    const skinMat = flatMat(skin.skinTone);
    const hairMat = flatMat(skin.hairColor);
    const torsoMat = flatMat(skin.torsoColor);
    const shirtMat = flatMat(skin.shirtColor);
    const sleeveMat = flatMat(skin.sleeveColor);
    const pantsMat = flatMat(skin.pantsColor);
    const shoeMat = flatMat(skin.shoeColor);
    const eyeMat = flatMat(0x111827);

    // Guarda materiais que piscam ao receber dano
    this.flashMaterials.push(
      { mat: torsoMat, base: skin.torsoColor },
      { mat: sleeveMat, base: skin.sleeveColor },
      { mat: pantsMat, base: skin.pantsColor }
    );

    // Hitbox separada em corpo (0..1.40m) e cabeça (1.40..1.80m) para detecção justa de Headshot
    const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });
    const bodyHitGeo = new THREE.CylinderGeometry(PLAYER.RADIUS, PLAYER.RADIUS, 1.4, 10);
    const bodyHitbox = new THREE.Mesh(bodyHitGeo, hitboxMat);
    bodyHitbox.position.y = 0.7;
    bodyHitbox.userData.playerId = this.id;
    bodyHitbox.userData.isHead = false;
    this.hitMesh = bodyHitbox;

    const headHitGeo = new THREE.BoxGeometry(0.38, 0.4, 0.38);
    const headHitbox = new THREE.Mesh(headHitGeo, hitboxMat);
    headHitbox.position.y = 1.6;
    headHitbox.userData.playerId = this.id;
    headHitbox.userData.isHead = true;
    this.headHitMesh = headHitbox;

    this.meshGroup.add(bodyHitbox, headHitbox);

    // ---- Pernas com pivô no quadril (y = 0.78) ----
    const createLeg = (offsetX) => {
      const pivot = new THREE.Group();
      pivot.position.set(offsetX, 0.78, 0);

      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.64, 0.2), pantsMat);
      thigh.position.y = -0.32;
      thigh.castShadow = true;

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 0.27), shoeMat);
      shoe.position.set(0, -0.71, -0.03);
      shoe.castShadow = true;

      pivot.add(thigh, shoe);
      return pivot;
    };

    this.leftLegPivot = createLeg(-0.12);
    this.rightLegPivot = createLeg(0.12);
    this.meshGroup.add(this.leftLegPivot, this.rightLegPivot);

    // ---- Tronco (jaqueta ou moletom) ----
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), torsoMat);
    torso.position.y = 1.09;
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.meshGroup.add(torso);

    // Faixa frontal de camiseta / detalhe do peito
    const chestDetail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.03), shirtMat);
    chestDetail.position.set(0, 1.1, -0.13);
    this.meshGroup.add(chestDetail);

    // ---- Braço esquerdo (balança ao andar) ----
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.31, 1.33, 0);

    const leftSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.16), sleeveMat);
    leftSleeve.position.y = -0.22;
    leftSleeve.castShadow = true;

    const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), skinMat);
    leftHand.position.y = -0.5;
    this.leftArmPivot.add(leftSleeve, leftHand);
    this.meshGroup.add(this.leftArmPivot);

    // ---- Braço direito + Arma em 3ª pessoa (acompanha pitch) ----
    this.remoteWeaponPivot = new THREE.Group();
    this.remoteWeaponPivot.position.set(0.3, 1.33, 0);

    const rightSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.15), sleeveMat);
    rightSleeve.rotation.x = Math.PI / 2 - 0.15;
    rightSleeve.position.set(0, -0.04, -0.2);
    rightSleeve.castShadow = true;

    const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), skinMat);
    rightHand.position.set(0, -0.06, -0.44);

    this.remoteWeaponPivot.add(rightSleeve, rightHand);
    this.meshGroup.add(this.remoteWeaponPivot);
    this._attachRemoteWeapon(this.weaponId);

    // ---- Cabeça low-poly + rosto simples + cabelo/boné ----
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.57, 0);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.3), skinMat);
    head.castShadow = true;
    headGroup.add(head);

    // Olhos simples estilo PS2
    const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.02), eyeMat);
    leftEye.position.set(-0.065, 0.02, -0.152);
    const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.02), eyeMat);
    rightEye.position.set(0.065, 0.02, -0.152);
    headGroup.add(leftEye, rightEye);

    // Cabelo topo/trás
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.32), hairMat);
    hairTop.position.set(0, 0.15, 0.01);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.22, 0.08), hairMat);
    hairBack.position.set(0, 0.03, 0.13);
    headGroup.add(hairTop, hairBack);

    // Boné opcional (skin Casual)
    if (skin.hasCap) {
      const capMat = flatMat(skin.capColor ?? 0x1c1917);
      const capCrown = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.12, 0.33), capMat);
      capCrown.position.set(0, 0.17, 0);
      const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.035, 0.18), capMat);
      capBrim.position.set(0, 0.12, -0.2);
      headGroup.add(capCrown, capBrim);
    }

    this.meshGroup.add(headGroup);
  }

  _attachRemoteWeapon(weaponId) {
    if (!this.remoteWeaponPivot) return;
    if (this.remoteWeaponMesh) {
      this.remoteWeaponPivot.remove(this.remoteWeaponMesh);
    }
    const mesh = buildWeaponMesh(weaponId);
    mesh.position.set(0, -0.02, -0.52);
    mesh.scale.setScalar(0.95);
    this.remoteWeaponMesh = mesh;
    this.remoteWeaponPivot.add(mesh);
  }

  createViewmodel() {
    const group = new THREE.Group();
    group.position.set(0.24, -0.22, -0.44);
    this.viewmodel = group;
    this.setWeaponModel(this.weaponId);
    return group;
  }

  setWeaponModel(weaponId) {
    this.weaponId = weaponId;

    if (this.viewmodel) {
      if (this.viewmodelWeapon) {
        this.viewmodel.remove(this.viewmodelWeapon);
      }
      this.viewmodelWeapon = buildWeaponMesh(weaponId);
      this.viewmodel.add(this.viewmodelWeapon);
    }

    if (this.remoteWeaponPivot) {
      this._attachRemoteWeapon(weaponId);
    }
  }

  spawnAt(spawnPoint) {
    this.x = spawnPoint.x;
    this.y = spawnPoint.y;
    this.z = spawnPoint.z;
    this._prevX = this.x;
    this._prevZ = this.z;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.yaw = spawnPoint.yaw ?? 0;
    this.pitch = 0;
    this.grounded = true;
    this.health = PLAYER.MAX_HEALTH;
    this.alive = true;
    this.respawnTimer = 0;
    this.spawnProtectionTimer = PLAYER.RESPAWN_PROTECTION_TIME;
    this.syncVisuals();
  }

  setAlive(alive) {
    this.alive = alive;
    if (this.meshGroup) {
      this.meshGroup.visible = alive;
    }
    if (this.viewmodel) {
      this.viewmodel.visible = alive;
    }
  }

  triggerHitFlash() {
    this.hitFlashTimer = 0.12;
  }

  triggerRecoil(amount) {
    this.recoilOffset = Math.min(0.14, this.recoilOffset + amount);
    this.recoilPitch = Math.min(0.28, this.recoilPitch + amount * 2.1);
    this.triggerMuzzleFlash();
  }

  triggerMuzzleFlash() {
    this.muzzleFlashTimer = 0.048;
    const flash = this.viewmodelWeapon?.userData?.muzzleFlash || this.remoteWeaponMesh?.userData?.muzzleFlash;
    if (flash) {
      flash.visible = true;
      flash.rotation.z = Math.random() * Math.PI * 2;
    }
  }

  updateVisuals(dt, isReloading = false) {
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) {
        const vmFlash = this.viewmodelWeapon?.userData?.muzzleFlash;
        const rmFlash = this.remoteWeaponMesh?.userData?.muzzleFlash;
        if (vmFlash) vmFlash.visible = false;
        if (rmFlash) rmFlash.visible = false;
      }
    }

    if (this.viewmodel) {
      this.recoilOffset = Math.max(0, this.recoilOffset - dt * 0.42);
      this.recoilPitch = Math.max(0, this.recoilPitch - dt * 1.15);
      const reloadDrop = isReloading ? -0.14 : 0;
      const reloadTilt = isReloading ? -0.5 : 0;
      this.viewmodel.position.z = -0.44 + this.recoilOffset;
      this.viewmodel.position.y += (-0.22 + reloadDrop - this.viewmodel.position.y) * Math.min(1, dt * 12);
      const targetRotX = reloadTilt + this.recoilPitch;
      this.viewmodel.rotation.x += (targetRotX - this.viewmodel.rotation.x) * Math.min(1, dt * 18);
    }

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= dt;
      const flash = this.hitFlashTimer > 0;
      for (const item of this.flashMaterials) {
        item.mat.color.setHex(flash ? 0xffffff : item.base);
      }
    } else if (this.spawnProtectionTimer > 0) {
      // Leve piscar ciano/claro indicando proteção temporária de respawn
      const pulse = Math.floor(performance.now() / 110) % 2 === 0;
      for (const item of this.flashMaterials) {
        item.mat.color.setHex(pulse ? 0x93c5fd : item.base);
      }
    } else if (this.flashMaterials.length > 0 && this.flashMaterials[0].mat.color.getHex() !== this.flashMaterials[0].base) {
      for (const item of this.flashMaterials) {
        item.mat.color.setHex(item.base);
      }
    }

    // Animação simples de caminhada para jogadores remotos
    if (this.meshGroup && dt > 0) {
      const moved = Math.hypot(this.x - this._prevX, this.z - this._prevZ);
      const speed = moved / dt;
      this._prevX = this.x;
      this._prevZ = this.z;

      if (speed > 0.3) {
        this.walkPhase += dt * Math.min(14, speed * 2.1);
        const swing = Math.sin(this.walkPhase) * 0.55;
        if (this.leftLegPivot) this.leftLegPivot.rotation.x = swing;
        if (this.rightLegPivot) this.rightLegPivot.rotation.x = -swing;
        if (this.leftArmPivot) this.leftArmPivot.rotation.x = -swing * 0.65;
      } else {
        const damp = Math.min(1, dt * 10);
        if (this.leftLegPivot) this.leftLegPivot.rotation.x *= 1 - damp;
        if (this.rightLegPivot) this.rightLegPivot.rotation.x *= 1 - damp;
        if (this.leftArmPivot) this.leftArmPivot.rotation.x *= 1 - damp;
      }
    }

    this.syncVisuals();
  }

  syncVisuals() {
    if (!this.meshGroup) return;
    this.meshGroup.visible = this.alive;
    this.meshGroup.position.set(this.x, this.y, this.z);
    this.meshGroup.rotation.y = this.yaw;
    if (this.remoteWeaponPivot) {
      this.remoteWeaponPivot.rotation.x = this.pitch;
    }
  }

  getHitMeshes(out = []) {
    if (this.headHitMesh) out.push(this.headHitMesh);
    if (this.hitMesh) out.push(this.hitMesh);
    return out;
  }

  getEyePosition() {
    return new THREE.Vector3(this.x, this.y + PLAYER.EYE_HEIGHT, this.z);
  }

  getStateSnapshot() {
    return {
      x: this.x,
      y: this.y,
      z: this.z,
      vx: this.vx,
      vy: this.vy,
      vz: this.vz,
      yaw: this.yaw,
      pitch: this.pitch,
    };
  }
}
