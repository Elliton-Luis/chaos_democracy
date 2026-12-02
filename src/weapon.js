// Lógica de arma e disparo hitscan com THREE.Raycaster (suporta múltiplos projéteis/escopeta e troca de arma).
// Não conhece a camada de rede.

import * as THREE from 'three';

const raycaster = new THREE.Raycaster();

export class Weapon {
  constructor(weaponConfig) {
    this.ammoByWeapon = new Map();
    this.setWeapon(weaponConfig, true);
  }

  setWeapon(weaponConfig, resetAmmo = false) {
    if (this.config && !resetAmmo) {
      this.ammoByWeapon.set(this.config.id, this.ammo);
    }

    this.config = weaponConfig;
    if (resetAmmo || !this.ammoByWeapon.has(weaponConfig.id)) {
      this.ammo = weaponConfig.magSize;
      this.ammoByWeapon.set(weaponConfig.id, this.ammo);
    } else {
      this.ammo = this.ammoByWeapon.get(weaponConfig.id);
    }

    this.fireCooldown = 0.15; // pequeno tempo de saque ao trocar
    this.reloading = false;
    this.reloadTimer = 0;
    this._wasTriggerHeld = false;
  }

  get fireInterval() {
    return 60 / this.config.rpm;
  }

  reset() {
    this.ammoByWeapon.clear();
    this.ammo = this.config.magSize;
    this.ammoByWeapon.set(this.config.id, this.ammo);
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
        this.ammoByWeapon.set(this.config.id, this.ammo);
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
    this.ammoByWeapon.set(this.config.id, this.ammo);
    this.fireCooldown = this.fireInterval;

    return {
      fired: true,
      autoReload: this.ammo === 0 ? this.startReload() : false,
    };
  }

  // Retorna lista de resultados hitscan (1 para SMG/Carabina, N para Escopeta)
  performHitscan(origin, baseDirection, worldMeshes, playerMeshes) {
    const pelletCount = this.config.pellets ?? 1;
    const results = [];

    for (let i = 0; i < pelletCount; i++) {
      const dir = baseDirection.clone().normalize();

      if (this.config.spread > 0) {
        dir.x += (Math.random() - 0.5) * this.config.spread * 2;
        dir.y += (Math.random() - 0.5) * this.config.spread * 2;
        dir.z += (Math.random() - 0.5) * this.config.spread * 2;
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
        results.push({
          hitPoint: {
            x: closestPlayerHit.point.x,
            y: closestPlayerHit.point.y,
            z: closestPlayerHit.point.z,
          },
          hitPlayerId: closestPlayerHit.object.userData.playerId ?? null,
          distance: closestPlayerHit.distance,
        });
      } else {
        const endPoint = worldHits.length > 0
          ? worldHits[0].point
          : origin.clone().addScaledVector(dir, this.config.maxRange);

        results.push({
          hitPoint: { x: endPoint.x, y: endPoint.y, z: endPoint.z },
          hitPlayerId: null,
          distance: closestWorldDist,
        });
      }
    }

    return results;
  }
}
