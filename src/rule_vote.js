import { WEAPON_CATEGORIES } from './config.js';

// Regras de caos e votação autoritativa. O relógio é passado pelo jogo.
export const RULE_VOTE_DURATION_MS = 20_000;
export const RULE_VOTE_INTERVAL_MS = 180_000;
export const ACCUMULATE_RULE = 'accumulate';
export const REMOVE_RULE = 'remove_rule';
export const BAN_WEAPON = 'ban_weapon';

export const CHAOS_RULES = {
  moon: { name: 'Gravidade de Lua', description: 'A gravidade cai para 40%. Todo mundo demora para pousar.', effects: { gravity: 0.4 } },
  ice: { name: 'Sabão Congelado', description: 'O chão vira gelo. Boa sorte tentando frear.', effects: { ice: true, friction: 0.11 } },
  sticky: { name: 'Paredes de Cola', description: 'Encostou numa parede no ar? Você fica grudado e desliza bem devagar até se afastar.', effects: { stickyWalls: true } },
  invisible: { name: 'Cadê Todo Mundo?', description: 'Jogadores e seus nomes somem. Tiros e sons ainda entregam posições.', effects: { invisible: true } },
  infinite_ammo: { name: 'Carregador Sem Fundo', description: 'Armas sem recarga e granadas, molotovs e outros arremessáveis à vontade.', effects: { infiniteAmmo: true } },
  knives_only: { name: 'Só na Faca', description: 'Todo mundo recebe uma faca. As outras armas e granadas são bloqueadas.', effects: { forcedWeapon: 'knife' } },
  pistols_only: { name: 'Só na Pistola', description: 'Todo mundo recebe a pistola 9 mm. As outras armas e granadas são bloqueadas.', effects: { forcedWeapon: 'pistol9mm' } },
  mirror: { name: 'Teclado do Avesso', description: 'WASD invertido: frente vira trás e esquerda vira direita.', effects: { invertMovement: true } },
  turbo: { name: 'Café Demais', description: 'Todo mundo se move 50% mais rápido.', effects: { speed: 1.5 } },
  glass: { name: 'Todo Mundo de Vidro', description: 'Todo dano é dobrado.', effects: { damage: 2 } },
  no_regen: { name: 'Plano de Saúde Cancelado', description: 'A vida para de regenerar sozinha.', effects: { disableRegen: true } },
  trampoline: { name: 'Pernas de Mola', description: 'Pular dá 45% mais impulso vertical.', effects: { jump: 1.45 } },
  popcorn: { name: 'Chão de Pipoca', description: 'Pisou no chão? Você pula de novo sem pedir.', effects: { autoJump: true } },
  blackout: { name: 'Apagão', description: 'Uma neblina preta engole o mapa. Só dá para enxergar de perto.', effects: { blackout: true } },
  recoil: { name: 'Patada de Recuo', description: 'Todo disparo de arma de fogo joga o atirador para trás.', effects: { recoil: true } },
  inverted_mouse: { name: 'Seu Mouse Te Odeia', description: 'O mouse gira a câmera no sentido contrário em ambos os eixos.', effects: { invertLook: true } },
  [ACCUMULATE_RULE]: { name: 'Acumular todas as regras de agora em diante', description: 'Mantém as regras atuais e adiciona cada nova vencedora até o fim do round.' },
  [REMOVE_RULE]: { name: 'Derrubar uma Regra', description: 'Abre uma votação entre todas as regras em vigor. A mais votada sai.' },
  [BAN_WEAPON]: { name: 'Banir uma Arma', description: 'Abre uma votação entre as armas disponíveis. A mais votada fica proibida até a troca de mapa.' },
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
    this.bannedWeapons = [];
    this.stage = 'rules';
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
    const pool = Object.keys(CHAOS_RULES).filter((id) => CHAOS_RULES[id].effects && !this.bannedWeapons.includes(CHAOS_RULES[id].effects.forcedWeapon));
    const inactive = shuffled(pool.filter((id) => !this.activeRules.includes(id)), this.random);
    const active = shuffled(this.activeRules, this.random);
    const options = this.accumulating ? [] : [ACCUMULATE_RULE];
    if (this.activeRules.length || this.accumulating) options.push(REMOVE_RULE);
    if (this.banCandidates().length) options.push(BAN_WEAPON);
    // Se restarem poucas regras novas, ainda ofereça quatro opções distintas.
    this.options = shuffled([...options, ...inactive, ...active].slice(0, 4), this.random);
    this.roundDeadline = now + RULE_VOTE_DURATION_MS;
    this.openStage('rules', this.options, options.includes(REMOVE_RULE) || options.includes(BAN_WEAPON) ? now + RULE_VOTE_DURATION_MS / 2 : this.roundDeadline);
    return true;
  }

  banCandidates() {
    return Object.values(WEAPON_CATEGORIES).flatMap((ids) => {
      const available = ids.filter((id) => !this.bannedWeapons.includes(id));
      return available.length > 1 ? available : [];
    });
  }

  openStage(stage, options, deadline) {
    this.stage = stage;
    this.options = options;
    this.deadline = deadline;
    this.id += 1;
    this.votes.clear();
    this.result = null;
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
    const tie = top > 0 && tied.length > 1;
    if (this.stage === 'rules' && (winner === REMOVE_RULE || winner === BAN_WEAPON) && now < this.roundDeadline) {
      const options = winner === REMOVE_RULE
        ? [...this.activeRules, ...(this.accumulating ? [ACCUMULATE_RULE] : [])]
        : this.banCandidates();
      if (options.length) {
        this.openStage(winner, options, this.roundDeadline);
        return true;
      }
    }

    if (this.stage === BAN_WEAPON && winner) {
      this.bannedWeapons.push(winner);
      this.activeRules = this.activeRules.filter((id) => CHAOS_RULES[id].effects?.forcedWeapon !== winner);
    } else if (this.stage === REMOVE_RULE && winner) {
      if (winner === ACCUMULATE_RULE) {
        this.accumulating = false;
        this.activeRules = this.activeRules.slice(-1);
      } else {
        this.activeRules = this.activeRules.filter((id) => id !== winner);
      }
    } else if (winner === ACCUMULATE_RULE) {
      this.accumulating = true;
    } else if (winner && CHAOS_RULES[winner]?.effects && this.accumulating) {
      // Restrições de arma são mutuamente exclusivas; a última vencedora entra no lugar da anterior.
      if (CHAOS_RULES[winner].effects?.forcedWeapon) {
        this.activeRules = this.activeRules.filter((id) => !CHAOS_RULES[id].effects?.forcedWeapon);
      }
      if (!this.activeRules.includes(winner)) this.activeRules.push(winner);
    } else if (winner && CHAOS_RULES[winner]?.effects) {
      this.activeRules = [winner];
    }
    this.result = { winner: this.stage === 'rules' && (winner === REMOVE_RULE || winner === BAN_WEAPON) ? null : winner, tie, stage: this.stage };
    this.options = [];
    this.votes.clear();
    this.nextVoteAt = now + RULE_VOTE_INTERVAL_MS;
    return true;
  }

  snapshot(now, eligibleCount) {
    return {
      id: this.id,
      stage: this.stage,
      options: [...this.options],
      votes: [...this.votes],
      eligibleCount,
      activeRules: [...this.activeRules],
      accumulating: this.accumulating,
      bannedWeapons: [...this.bannedWeapons],
      result: this.result,
      remainingMs: Math.max(0, (this.open ? this.deadline : this.nextVoteAt) - now),
    };
  }
}
