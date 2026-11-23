import type {
  CharacterPayload,
  InvocationGrade,
  InvocationRecord,
} from "@/lib/character-model";
import type { LiveCombatState } from "@/lib/combat-types";
import { hasAxiom } from "@/lib/personal-path";
import { extractDiceExpression } from "@/lib/dice-expression";

export const INVOCATION_GRADE_RULES: Record<
  InvocationGrade,
  {
    attribute: number;
    skill: number;
    armor: number;
    life: number;
    damage: string;
    callCost: number;
    maintenance: number;
  }
> = {
  I: {
    attribute: 3,
    skill: 1,
    armor: 12,
    life: 8,
    damage: "1d6",
    callCost: 2,
    maintenance: 0,
  },
  II: {
    attribute: 5,
    skill: 1,
    armor: 14,
    life: 18,
    damage: "1d8",
    callCost: 3,
    maintenance: 1,
  },
  III: {
    attribute: 7,
    skill: 1,
    armor: 16,
    life: 22,
    damage: "2d6",
    callCost: 5,
    maintenance: 2,
  },
  IV: {
    attribute: 9,
    skill: 2,
    armor: 19,
    life: 34,
    damage: "3d8",
    callCost: 8,
    maintenance: 3,
  },
  V: {
    attribute: 12,
    skill: 3,
    armor: 22,
    life: 50,
    damage: "5d8",
    callCost: 13,
    maintenance: 5,
  },
};

export const INVOCATION_MAINTENANCE_LABEL =
  "Manutenção (5 rodadas / entre cenas)";
export const INVOCATION_CYCLE_LENGTH = 5;

type SummonState = NonNullable<LiveCombatState["summons"]>[string];

export function activeInvocations(
  draft: CharacterPayload,
  summons: LiveCombatState["summons"],
) {
  return draft.invocations
    .filter((invocation) => summons?.[invocation.id]?.active)
    .sort(
      (a, b) =>
        (summons?.[a.id]?.callOrder ?? 0) - (summons?.[b.id]?.callOrder ?? 0),
    );
}

export function invocationMaintenance(
  draft: CharacterPayload,
  invocation: InvocationRecord,
  firstId?: string,
) {
  const base = INVOCATION_GRADE_RULES[invocation.grade].maintenance;
  if (!base) return 0;
  const surcharge = Number(firstId !== undefined && firstId !== invocation.id);
  return Math.max(1, base + surcharge - Number(hasAxiom(draft, 7)));
}

export function invocationSceneDue(
  unit: Pick<SummonState, "activeRounds" | "explorationPaid">,
) {
  // Older sheets used this flag for a first effort rather than a scene transition.
  return (unit.activeRounds ?? 0) > 0 && unit.explorationPaid === false;
}

export function invocationCycle(
  unit: Pick<SummonState, "activeRounds" | "maintenanceCoveredThrough">,
) {
  const round = Math.max(1, unit.activeRounds ?? 1);
  const covered = Math.max(
    INVOCATION_CYCLE_LENGTH,
    unit.maintenanceCoveredThrough ?? INVOCATION_CYCLE_LENGTH,
  );
  return {
    round,
    covered,
    due: round > covered,
    position: ((round - 1) % INVOCATION_CYCLE_LENGTH) + 1,
  };
}

const GRADE_INDEX: Record<InvocationGrade, number> = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
};
const LOWER_DAMAGE: Record<string, string> = {
  "1d6": "1d4",
  "1d8": "1d6",
  "2d6": "1d10",
  "3d8": "2d10",
  "5d8": "4d8",
};
const HIGHER_DAMAGE: Record<string, string> = {
  "1d6": "1d8",
  "1d8": "1d10",
  "2d6": "2d8",
  "3d8": "3d10",
  "5d8": "5d10",
};

export type InvocationStats = {
  mainAttribute: number;
  secondaryAttribute: number;
  otherAttribute: number;
  mainSkill: number;
  weakSkill: number;
  armor: number;
  life: number;
  damage: string;
  movement: number;
  callCost: number;
  maintenance: number;
  notes: string[];
};

export function invocationAttack(
  invocation: InvocationRecord,
  fractures = invocation.fractures,
) {
  const stats = calculateInvocationStats(invocation);
  const skill = invocation.mainSkills.includes("Luta") ? "Luta" : "Pontaria";
  const attribute = skill === "Luta" ? "Força" : "Agilidade";
  const value =
    invocation.mainAttribute === attribute
      ? stats.mainAttribute
      : invocation.secondaryAttributes.includes(attribute)
        ? stats.secondaryAttribute
        : stats.otherAttribute;
  const level = invocation.mainSkills.includes(skill) ? stats.mainSkill : 0;
  const dice = level ? Math.max(1, Math.ceil(value / 2)) : 1;
  const bonus = [0, 2, 5, 10][level] - fractures;
  const armor = Math.max(0, stats.armor - fractures);
  return {
    dice,
    bonus,
    armor,
    partial: Math.floor(armor / 2),
    formula: `${dice}d20 ${bonus < 0 ? "−" : "+"} ${Math.abs(bonus)}`,
  };
}

export function invocationGradeIndex(grade: InvocationGrade): number {
  return GRADE_INDEX[grade];
}

export function isInvocationFormAllowed(
  form: string,
  grade: InvocationGrade,
): boolean {
  return form !== "Fusão" || invocationGradeIndex(grade) >= 3;
}

export function calculateInvocationStats(
  invocation: InvocationRecord,
): InvocationStats {
  const base = INVOCATION_GRADE_RULES[invocation.grade];
  let armor = base.armor;
  let life = base.life;
  let damage = base.damage;
  let movement = 8;
  let callCost = base.callCost;
  const notes: string[] = [];

  if (invocation.profile === "Guardião") {
    armor += 4;
    damage = LOWER_DAMAGE[damage] ?? damage;
    notes.push("Guardião: +4 CA e dano reduzido em um passo.");
  } else if (invocation.profile === "Predador") {
    armor -= 4;
    damage = HIGHER_DAMAGE[damage] ?? damage;
    notes.push("Predador: dano aumentado em um passo e −4 CA.");
  } else if (invocation.profile === "Batedor") {
    movement += 3;
    life = Math.floor(life * 0.75);
    notes.push(
      "Batedor: +3 m, −25% Vida e +1 dado em Percepção ou Sobrevivência.",
    );
  } else if (invocation.profile === "Resistente") {
    life = Math.ceil(life * 1.25);
    armor -= 2;
    notes.push("Resistente: +25% Vida e −2 CA.");
  }

  if (invocation.callForm === "Projeção") {
    life = Math.floor(life / 2);
    callCost = Math.max(1, callCost - 3);
    notes.push(
      "Projeção: metade da Vida, chamada −3, não carrega objetos e atravessa matéria comum.",
    );
  } else if (invocation.callForm === "Fusão") {
    callCost += 3;
    notes.push(
      "Fusão: Grau III mínimo, chamada +3; não age separadamente e ambos ficam Abalados ao terminar.",
    );
  } else if (invocation.callForm === "Âncora") {
    callCost = Math.ceil(callCost / 2);
    movement = 0;
    notes.push(
      "Âncora: chamada pela metade; apenas uma ativa e sua destruição causa dano espiritual e Fratura.",
    );
  }

  return {
    mainAttribute: base.attribute,
    secondaryAttribute: Math.max(1, base.attribute - 2),
    otherAttribute: 1,
    mainSkill: base.skill,
    weakSkill: 0,
    armor,
    life,
    damage,
    movement,
    callCost,
    maintenance: base.maintenance,
    notes,
  };
}

function averageDamage(formula: string): number {
  return (extractDiceExpression(formula) ?? "")
    .split("+")
    .reduce((sum, term) => {
      const [dice, sides] = term.toLowerCase().split("d").map(Number);
      return sum + (sides ? (dice * (sides + 1)) / 2 : dice);
    }, 0);
}

export function invocationDamageOptions(
  invocation: InvocationRecord,
): string[] {
  const basic = calculateInvocationStats(invocation).damage;
  const next = HIGHER_DAMAGE[basic];
  return next ? [basic, next] : [basic];
}

export function invocationAbilityDamageError(
  invocation: InvocationRecord,
): string | undefined {
  const { ability } = invocation;
  const legacyPaid = /[1-9]\d*\s*(?:de\s+)?Karma/i.test(ability.calculation);
  const damage =
    ability.damage ??
    (legacyPaid
      ? extractDiceExpression(
          ability.effect.match(/[^.!?]*dano[^.!?]*/i)?.[0] ?? "",
        )
      : null);
  if (
    (ability.karma ?? Number(legacyPaid)) > 0 &&
    damage &&
    averageDamage(damage) <
      averageDamage(calculateInvocationStats(invocation).damage)
  ) {
    return "O dano de uma habilidade paga deve alcançar pelo menos o dano médio do ataque básico.";
  }
}
export function getInvocationWarnings(invocation: InvocationRecord): string[] {
  const warnings: string[] = [];
  const damageError = invocationAbilityDamageError(invocation);
  if (damageError) warnings.push(damageError);
  if (!isInvocationFormAllowed(invocation.callForm, invocation.grade))
    warnings.push("Fusão exige uma Invocação de Grau III ou maior.");
  if (
    invocation.ability.grade &&
    invocationGradeIndex(invocation.ability.grade) >
      invocationGradeIndex(invocation.grade)
  )
    warnings.push(
      "A habilidade não pode ter Grau maior que a própria Invocação.",
    );
  if (invocation.secondaryAttributes.length > 1)
    warnings.push("Escolha somente um Atributo secundário.");
  if (invocation.secondaryAttributes.includes(invocation.mainAttribute))
    warnings.push("O Atributo secundário deve ser diferente do principal.");
  if (
    new Set(invocation.mainSkills).size !== invocation.mainSkills.length ||
    invocation.mainSkills.includes(invocation.weakSkill)
  )
    warnings.push(
      "As Perícias principais devem ser distintas e não podem ser a Perícia fraca.",
    );
  return warnings;
}
