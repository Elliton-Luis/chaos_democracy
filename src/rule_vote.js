// Regras de caos e votação autoritativa. O relógio é passado pelo jogo.
export const RULE_VOTE_DURATION_MS = 20_000;
export const RULE_VOTE_INTERVAL_MS = 180_000;
export const ACCUMULATE_RULE = 'accumulate';

export const CHAOS_RULES = {
  moon: { name: 'Gravidade de Lua', description: 'A gravidade cai para 40%. Todo mundo demora para pousar.', effects: { gravity: 0.4 } },
  ice: { name: 'Sabão Congelado', description: 'O chão vira gelo. Boa sorte tentando frear.', effects: { ice: true, friction: 0.11 } },
  sticky: { name: 'Paredes de Cola', description: 'Encostou numa parede no ar? Você fica grudado e desliza bem devagar até se afastar.', effects: { stickyWalls: true } },
  invisible: { name: 'Cadê Todo Mundo?', description: 'Jogadores e seus nomes somem. Tiros e sons ainda entregam posições.', effects: { invisible: true } },
  infinite_ammo: { name: 'Carregador Sem Fundo', description: 'Munição infinita, sem precisar recarregar. O Lançador de Vento continua limitado.', effects: { infiniteAmmo: true } },
  knives_only: { name: 'Só na Faca', description: 'Todo mundo recebe uma faca. As outras armas e granadas são bloqueadas.', effects: { forcedWeapon: 'knife' } },
  pistols_only: { name: 'Só na Pistola', description: 'Todo mundo recebe a pistola 9 mm. As outras armas e granadas são bloqueadas.', effects: { forcedWeapon: 'pistol9mm' } },
  mirror: { name: 'Teclado do Avesso', description: 'WASD invertido: frente vira trás e esquerda vira direita.', effects: { invertMovement: true } },
  turbo: { name: 'Café Demais', description: 'Todo mundo se move 50% mais rápido.', effects: { speed: 1.5 } },
  glass: { name: 'Todo Mundo de Vidro', description: 'Todo dano é dobrado.', effects: { damage: 2 } },
  no_regen: { name: 'Plano de Saúde Cancelado', description: 'A vida para de regenerar sozinha.', effects: { disableRegen: true } },
  trampoline: { name: 'Pernas de Mola', description: 'Pular dá 45% mais impulso vertical.', effects: { jump: 1.45 } },
  [ACCUMULATE_RULE]: { name: 'Acumular todas as regras de agora em diante', description: 'Mantém as regras atuais e adiciona cada nova vencedora até o fim do round.' },
};

export function getChaosEffects(activeRules) {
  return Object.assign({}, ...activeRules.map((id) => CHAOS_RULES[id]?.effects));
}

function shuffled(items, random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export class RuleVoteRound {
  constructor(random = Math.random) {
    this.random = random;
    this.id = 0;
    this.reset();
  }

  reset() {
    this.activeRules = [];
    this.accumulating = false;
    this.options = [];
    this.votes = new Map();
    this.deadline = 0;
    this.nextVoteAt = 0;
    this.result = null;
  }

  get open() {
    return this.options.length > 0;
  }

  start(now) {
    if (this.open) return false;
    const pool = Object.keys(CHAOS_RULES).filter((id) => id !== ACCUMULATE_RULE);
    const inactive = shuffled(pool.filter((id) => !this.activeRules.includes(id)), this.random);
    const active = shuffled(this.activeRules, this.random);
    const options = this.accumulating ? [] : [ACCUMULATE_RULE];
    // Se restarem poucas regras novas, ainda ofereça quatro opções distintas.
    this.options = shuffled([...options, ...inactive, ...active].slice(0, 4), this.random);
    this.id += 1;
    this.votes.clear();
    this.result = null;
    this.deadline = now + RULE_VOTE_DURATION_MS;
    return true;
  }

  cast(id, voterId, choice, now, eligible) {
    if (!this.open || this.id !== id || now >= this.deadline || !eligible.has(voterId)) return false;
    if (!this.options.includes(choice) || this.votes.has(voterId)) return false;
    this.votes.set(voterId, choice);
    return true;
  }

  tally() {
    const counts = new Map(this.options.map((id) => [id, 0]));
    for (const choice of this.votes.values()) counts.set(choice, counts.get(choice) + 1);
    return counts;
  }

  shouldFinish(now, eligible) {
    return this.open && (now >= this.deadline || (eligible.size > 0 && (
      this.votes.size === eligible.size || [...this.tally().values()].some((count) => count > eligible.size / 2)
    )));
  }

  finish(now) {
    if (!this.open) return false;
    const counts = this.tally();
    const top = Math.max(...counts.values());
    const tied = this.options.filter((id) => counts.get(id) === top);
    const winner = top > 0 ? tied[Math.floor(this.random() * tied.length)] : null;
    if (winner === ACCUMULATE_RULE) {
      this.accumulating = true;
    } else if (winner && this.accumulating) {
      // Restrições de arma são mutuamente exclusivas; a última vencedora entra no lugar da anterior.
      if (CHAOS_RULES[winner].effects?.forcedWeapon) {
        this.activeRules = this.activeRules.filter((id) => !CHAOS_RULES[id].effects?.forcedWeapon);
      }
      if (!this.activeRules.includes(winner)) this.activeRules.push(winner);
    } else if (winner) {
      this.activeRules = [winner];
    }
    this.result = { winner, tie: top > 0 && tied.length > 1 };
    this.options = [];
    this.votes.clear();
    this.nextVoteAt = now + RULE_VOTE_INTERVAL_MS;
    return true;
  }

  snapshot(now, eligibleCount) {
    return {
      id: this.id,
      options: [...this.options],
      votes: [...this.votes],
      eligibleCount,
      activeRules: [...this.activeRules],
      accumulating: this.accumulating,
      result: this.result,
      remainingMs: Math.max(0, (this.open ? this.deadline : this.nextVoteAt) - now),
    };
  }
}
