export const PRACTICE_VOID = [
  { minX: 14.5, maxX: 22, minZ: -21.5, maxZ: 15.8 },
  { minX: -22, maxX: -14.5, minZ: -21.5, maxZ: 15.8 },
];

const EAST_PADS = [
  [17, 0.24, 19, 3.1], [19.5, 0.9, 13.6, 2.8], [16.4, 1.55, 8.7, 2.7],
  [20, 2.2, 4, 2.6], [16, 2.85, 0.1, 2.5], [19.7, 3.5, -4.55, 2.4],
  [16.35, 4.15, -9.3, 2.3], [19.8, 4.8, -14, 2.2],
  [24, 5.6, -14, 2.1], [29, 6.4, -14, 2.08], [34, 7.2, -14, 2.06],
  [39, 8, -14, 2.04], [44, 8.8, -14, 2.02],
  ...Array.from({ length: 187 }, (_, n) => {
    const angle = n * Math.PI / 3;
    return [49 + n * 0.65 + 6.2 * (Math.cos(angle) - 1), 9.6 + n * 0.8,
      -14 + 6.2 * Math.sin(angle), 2 - n * 0.95 / 186];
  }),
];

const CHECKPOINTS = [0, 3, 6, ...Array.from({ length: 19 }, (_, i) => (i + 1) * 10)];

export const PRACTICE_COURSES = [
  { id: 'parkour_east', name: 'Espiral do Estaleiro', color: 0x67e8f9, checkpoints: CHECKPOINTS, pads: EAST_PADS },
  { id: 'parkour_west', name: 'Espiral no Céu', color: 0xfbbf24, checkpoints: CHECKPOINTS,
    pads: EAST_PADS.map(([x, y, z, size]) => [-x, y, z, size]) },
];

export const PRACTICE_ACHIEVEMENTS = {
  parkour_east: { title: 'Espiral do Estaleiro', text: 'Chegou à bandeira leste sem a Minigun na mão.', hint: 'Parkour leste · sem Minigun na chegada', art: 'parkour', color: '#67e8f9' },
  parkour_west: { title: 'Espiral no Céu', text: 'Conquistou o percurso oeste sem a Minigun na mão.', hint: 'Parkour oeste · sem Minigun na chegada', art: 'parkour', color: '#fbbf24' },
  long_shot: { title: 'De Outra Cidade', text: 'Acertou um alvo a pelo menos 35 metros.', hint: 'Acerte um alvo a 35 m', art: 'shot', color: '#fca5a5' },
  moving_shot: { title: 'Mira no Movimento', text: 'Acertou um bot em movimento a pelo menos 20 metros.', hint: 'Acerte um bot móvel a 20 m', art: 'shot', color: '#a7f3d0' },
  prism_shot: { title: 'Geometria Aplicada', text: 'Acertou um alvo com a Prisma depois de dois ricochetes ou mais.', hint: 'Prisma · acerte após 2 ricochetes', art: 'prism', color: '#c4b5fd' },
};

const PROFILE_KEY = 'arena97_practice_achievements_v1';

export function practiceCourseObstacles() {
  return PRACTICE_COURSES.flatMap(({ pads }) => pads.map(([x, top, z, size], i) => {
    const h = i === 0 ? top : 0.48 - i * 0.0016;
    return { x, y: top - h / 2, z, w: size, d: size, h, mat: 'concrete' };
  }));
}

export class PracticeChallenges {
  constructor(storage) {
    this.storage = storage;
    this.unlocked = new Set();
    try {
      const ids = JSON.parse(storage?.getItem(PROFILE_KEY) ?? '[]');
      if (Array.isArray(ids)) for (const id of ids) if (Object.hasOwn(PRACTICE_ACHIEVEMENTS, id)) this.unlocked.add(id);
    } catch { /* Continua com o progresso da sessão se o storage estiver indisponível. */ }
    this.resetCourse();
  }

  resetCourse() {
    this.course = null;
    this.checkpoints = 0;
    this.savedPad = -1;
    this.blocked = false;
  }

  retryFromCheckpoint() {
    if (!this.course || this.savedPad < 0) return null;
    const { pads } = this.course;
    const [x, y, z] = pads[this.savedPad];
    const [nx, , nz] = pads[this.savedPad + 1];
    this.checkpoints = this.savedPad + 1;
    this.blocked = false;
    return { x, y, z, yaw: Math.atan2(x - nx, z - nz) };
  }

  unlock(id) {
    if (this.unlocked.has(id)) return null;
    this.unlocked.add(id);
    try { this.storage?.setItem(PROFILE_KEY, JSON.stringify([...this.unlocked])); } catch { /* Storage opcional. */ }
    return id;
  }

  step(player, weaponId) {
    if (!player.alive) { this.resetCourse(); return null; }
    if (!player.grounded) return null;
    const onPad = ([x, y, z, size]) => Math.abs(player.y - y) < 0.2 &&
      Math.abs(player.x - x) <= size / 2 + 0.1 && Math.abs(player.z - z) <= size / 2 + 0.1;
    const start = PRACTICE_COURSES.find(({ pads }) => onPad(pads[0]));
    if (start) {
      this.course = start;
      this.checkpoints = 1;
      this.savedPad = 0;
      this.blocked = false;
      return null;
    }
    if (player.y < 0.16) this.resetCourse();
    if (!this.course || !onPad(this.course.pads[this.checkpoints])) return null;
    const finish = this.checkpoints === this.course.pads.length - 1;
    if (!finish) {
      if (this.course.checkpoints.includes(this.checkpoints)) this.savedPad = this.checkpoints;
      this.checkpoints++;
      return null;
    }
    if (weaponId === 'minigun') { this.blocked = true; return null; }
    const id = this.unlock(this.course.id);
    this.resetCourse();
    return id;
  }

  get courseHint() {
    if (this.blocked) return 'Troque da Minigun para outra arma na bandeira.';
    if (!this.course) return 'Parkour: plataformas ciano à direita, douradas à esquerda.';
    return `${this.course.name} · ${this.checkpoints}/${this.course.pads.length} · checkpoint ${this.savedPad + 1}`;
  }

  recordShot({ distance, movingBot, weaponId, bounces }) {
    const earned = [];
    if (distance >= 35) earned.push(this.unlock('long_shot'));
    if (movingBot && distance >= 20) earned.push(this.unlock('moving_shot'));
    if (weaponId === 'prism_pistol' && bounces >= 2) earned.push(this.unlock('prism_shot'));
    return earned.filter(Boolean);
  }
}
