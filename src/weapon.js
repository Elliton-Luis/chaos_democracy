// Lógica de arma e disparo hitscan com THREE.Raycaster.
// Não conhece a camada de rede.

import * as THREE from 'three';

const raycaster = new THREE.Raycaster();

export class Weapon {
  constructor(weaponConfig) {
    this.config = weaponConfig;
    this.ammo = weaponConfig.magSize;
    this.fireCooldown = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this._wasTriggerHeld = false;
  }

  get fireInterval() {
    return 60 / this.config.rpm;
  }

  reset() {
    this.ammo = this.config.magSize;
    this.fireCooldown = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this._wasTriggerHeld = false;
  }

  update(dt) {
    if (this.fireCooldown > 0) {
      this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    }

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloading = false;
        this.reloadTimer = 0;
        this.ammo = this.config.magSize;
        return { reloadFinished: true };
      }
    }

    return { reloadFinished: false };
  }

  startReload() {
    if (this.reloading || this.ammo >= this.config.magSize) {
      return false;
    }
    this.reloading = true;
    this.reloadTimer = this.config.reloadTime;
    return true;
  }

  tryFire(triggerHeld) {
    const justPressed = triggerHeld && !this._wasTriggerHeld;
    this._wasTriggerHeld = triggerHeld;

    if (!triggerHeld) return { fired: false };
    if (!this.config.automatic && !justPressed) return { fired: false };
    if (this.reloading || this.fireCooldown > 0) return { fired: false };

    if (this.ammo <= 0) {
      const startedReload = this.startReload();
      return { fired: false, empty: true, startedReload };
    }

    this.ammo -= 1;
    this.fireCooldown = this.fireInterval;

    return {
      fired: true,
      autoReload: this.ammo === 0 ? this.startReload() : false,
    };
  }

  performHitscan(origin, baseDirection, worldMeshes, playerMeshes) {
    const dir = baseDirection.clone().normalize();

    // Dispersão leve para sensação de metralhadora
    if (this.config.spread > 0) {
      dir.x += (Math.random() - 0.5) * this.config.spread;
      dir.y += (Math.random() - 0.5) * this.config.spread;
      dir.z += (Math.random() - 0.5) * this.config.spread;
      dir.normalize();
    }

    raycaster.set(origin, dir);
    raycaster.near = 0.05;
    raycaster.far = this.config.maxRange;

    const worldHits = raycaster.intersectObjects(worldMeshes, false);
    const closestWorldDist = worldHits.length > 0 ? worldHits[0].distance : this.config.maxRange;

    const playerHits = playerMeshes.length > 0 ? raycaster.intersectObjects(playerMeshes, false) : [];
    const closestPlayerHit = playerHits.length > 0 ? playerHits[0] : null;

    if (closestPlayerHit && closestPlayerHit.distance < closestWorldDist) {
      return {
        origin: { x: origin.x, y: origin.y, z: origin.z },
        direction: { x: dir.x, y: dir.y, z: dir.z },
        hitPoint: {
          x: closestPlayerHit.point.x,
          y: closestPlayerHit.point.y,
          z: closestPlayerHit.point.z,
        },
        hitPlayerId: closestPlayerHit.object.userData.playerId ?? null,
        distance: closestPlayerHit.distance,
      };
    }

    const endPoint = worldHits.length > 0
      ? worldHits[0].point
      : origin.clone().addScaledVector(dir, this.config.maxRange);

    return {
      origin: { x: origin.x, y: origin.y, z: origin.z },
      direction: { x: dir.x, y: dir.y, z: dir.z },
      hitPoint: { x: endPoint.x, y: endPoint.y, z: endPoint.z },
      hitPlayerId: null,
      distance: closestWorldDist,
    };
  }
}
