// Percursos de treino: o bot gera comandos de movimento e usa a física normal do jogador.
export class PracticeBot {
  constructor({ route, speed, jumpEvery }) {
    this.route = route;
    this.speed = speed;
    this.jumpEvery = jumpEvery;
    this.input = { moveX: 0, moveZ: 0, jump: false, speedMult: speed };
    this.reset();
  }

  reset() {
    this.waypoint = 0;
    this.jumps = 0;
    this.jumpTimer = this.jumpEvery;
  }

  step(player, dt, { autoJump = false, noJump = false, speedMult = 1 } = {}) {
    let point = this.route[this.waypoint];
    if (Math.hypot(point.x - player.x, point.z - player.z) < 0.65) {
      this.waypoint = (this.waypoint + 1) % this.route.length;
      point = this.route[this.waypoint];
    }

    player.yaw = Math.atan2(player.x - point.x, player.z - point.z);
    this.input.moveZ = 1;
    this.input.speedMult = this.speed * speedMult;
    this.jumpTimer -= dt;
    this.input.jump = player.grounded && !noJump && (autoJump || this.jumpTimer <= 0);
    if (this.input.jump) {
      // Alternar o intervalo deixa o salto menos previsível sem usar o relógio real.
      this.jumpTimer = this.jumpEvery * (++this.jumps % 2 ? 1.25 : 0.8);
    }
    return this.input;
  }
}
