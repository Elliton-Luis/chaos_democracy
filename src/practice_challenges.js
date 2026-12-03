export const PRACTICE_COURSES = [
  { id: 'parkour_east', name: 'Escada do Estaleiro', color: 0x67e8f9, pads: [
    [17, 0.24, 18, 3.0], [17, 0.95, 14.1, 2.6], [17, 1.7, 10.3, 2.6],
    [17, 2.45, 6.4, 2.7], [17, 3.2, 2.3, 2.7], [17, 3.95, -1.8, 3.0],
  ] },
  { id: 'parkour_west', name: 'Zigue-Zague no Céu', color: 0xfbbf24, pads: [
    [-18, 0.24, 19, 3.0], [-18, 1.1, 14.9, 2.45], [-19.3, 1.95, 10.8, 2.4],
    [-16.7, 2.8, 6.7, 2.4], [-19.2, 3.65, 2.6, 2.4], [-16.8, 4.5, -1.5, 2.4],
    [-19.1, 5.35, -5.7, 2.8], [-18, 6.15, -10, 2.9],
  ] },
];

export const PRACTICE_ACHIEVEMENTS = {
  parkour_east: { title: 'Escada do Estaleiro', text: 'Chegou à bandeira leste sem a Minigun na mão.', hint: 'Parkour leste · sem Minigun na chegada', art: 'parkour', color: '#67e8f9' },
  parkour_west: { title: 'Zigue-Zague no Céu', text: 'Conquistou o percurso oeste sem a Minigun na mão.', hint: 'Parkour oeste · sem Minigun na chegada', art: 'parkour', color: '#fbbf24' },
  long_shot: { title: 'De Outra Cidade', text: 'Acertou um alvo a pelo menos 35 metros.', hint: 'Acerte um alvo a 35 m', art: 'shot', color: '#fca5a5' },
  moving_shot: { title: 'Mira no Movimento', text: 'Acertou um bot em movimento a pelo menos 20 metros.', hint: 'Acerte um bot móvel a 20 m', art: 'shot', color: '#a7f3d0' },
  prism_shot: { title: 'Geometria Aplicada', text: 'Acertou um alvo com a Prisma depois de dois ricochetes ou mais.', hint: 'Prisma · acerte após 2 ricochetes', art: 'prism', color: '#c4b5fd' },
};

const PROFILE_KEY = 'arena97_practice_achievements_v1';

export function practiceCourseObstacles() {
  return PRACTICE_COURSES.flatMap(({ pads }) => pads.map(([x, top, z, size], i) => {
    const h = i === 0 ? top : 0.5;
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
    this.blocked = false;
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
      this.blocked = false;
      return null;
    }
    if (player.y < 0.16) this.resetCourse();
    if (!this.course || !onPad(this.course.pads[this.checkpoints])) return null;
    const finish = this.checkpoints === this.course.pads.length - 1;
    if (!finish) { this.checkpoints++; return null; }
    if (weaponId === 'minigun') { this.blocked = true; return null; }
    const id = this.unlock(this.course.id);
    this.resetCourse();
    return id;
  }

  get courseHint() {
    if (this.blocked) return 'Troque da Minigun para outra arma na bandeira.';
    if (!this.course) return 'Parkour: plataformas ciano à direita, douradas à esquerda.';
    return `${this.course.name} · ${this.checkpoints}/${this.course.pads.length} plataformas`;
  }

  recordShot({ distance, movingBot, weaponId, bounces }) {
    const earned = [];
    if (distance >= 35) earned.push(this.unlock('long_shot'));
    if (movingBot && distance >= 20) earned.push(this.unlock('moving_shot'));
    if (weaponId === 'prism_pistol' && bounces >= 2) earned.push(this.unlock('prism_shot'));
    return earned.filter(Boolean);
  }
}
