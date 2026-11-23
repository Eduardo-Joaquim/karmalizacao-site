import type { AttributeName, CharacterPayload } from "@/lib/character-model";
import { calculateAutomaticBonuses, getSkillTest } from "@/lib/character-rules";
import type { CombatLog } from "@/lib/combat-types";
import {
  blessingAttribute,
  playableBlessingGrants,
} from "@/lib/divine-blessings";
import {
  ELEMENTAL_TRAITS,
  guardOutcome,
  lashOutcome,
  manipulationCost,
  trainedElements,
  type ElementalMove,
  type SpontaneousBlessing,
} from "@/lib/elemental-maneuvers";
import { elementalControlSkill } from "@/lib/elemental-runes";
import { damageForAttack, resolveRoll } from "@/lib/table-play";

function skillResult(
  draft: CharacterPayload,
  attribute: AttributeName,
  skill: string,
  dice: number[],
  target?: number,
  purpose?: "technique",
) {
  const test = getSkillTest(
    draft,
    calculateAutomaticBonuses(draft),
    skill,
    attribute,
    undefined,
    purpose,
  );
  if (dice.length !== test.dice)
    throw Error("A reserva de dados mudou. Role novamente com a ficha atual.");
  const roll = resolveRoll(dice, test.bonus, target, "CD", test.selection);
  return {
    test,
    roll,
    log: {
      total: roll.total,
      diceResults: dice,
      rollFormula: `${test.selection} de ${test.dice}d20 ${test.bonus < 0 ? "−" : "+"}${Math.abs(test.bonus)}`,
    },
  };
}
export type ManeuverResolution = {
  cost: number;
  details: string;
  roll?: Pick<CombatLog, "total" | "rollFormula" | "diceResults">;
  apex?: boolean;
  reaction?: boolean;
};

export function resolveElementalMove(
  draft: CharacterPayload,
  op: ElementalMove,
): ManeuverResolution {
  const trained = trainedElements(draft).find(
    (entry) => entry.element === op.element,
  );
  if (!trained)
    throw Error("A manobra exige Controle treinado nesse elemento.");
  const traits = ELEMENTAL_TRAITS[op.element];
  if (op.move === "manipulate") {
    const cost = manipulationCost(op.kind, op.abundant);
    return {
      cost,
      details: `Manipulação de ${op.element} · ${op.kind} · alcance ${op.abundant ? trained.scale.abundant : trained.scale.range} m. ${op.abundant ? "Fonte abundante concede Vantagem nos testes compatíveis." : ""} ${op.kind === "cotidiana" ? "Automática em calma; sob risco, CD 12 ou 15." : op.kind === "intervenção" ? "Uma interação pontual. Resolva a oposição ou a CA na mesa." : "Raio de 2 m por duas rodadas: terreno difícil, cobertura parcial (+2 CA) ou ocultação."}`,
    };
  }
  if (op.move === "attune") {
    if (op.style === "intensa" && trained.level < 3)
      throw Error("O bônus +2 da Atribuição exige Controle 3.");
    const bonus = { simples: 0, imbuída: 1, intensa: 2 }[op.style];
    return {
      cost: { simples: 1, imbuída: 2, intensa: 4 }[op.style],
      details: `${op.support} · dano Elemental / ${op.element} ${op.support === "técnica" ? "por uma execução própria" : "até o fim da cena"}.${bonus ? ` Primeiro acerto por turno: +${bonus} de dano fixo antes do Parcial, sem multiplicar no crítico.` : ""}`,
    };
  }
  if (op.move === "guard") {
    const bonus = op.reinforced ? 4 : 2;
    let details = `+${bonus} CA nesta incidência, após a rolagem e antes de definir o grau. Protege você ou aliado voluntário a até ${trained.guardRange} m com linha de efeito. Com outra Guarda ou Barreira, aplique o maior bônus.`;
    if (op.target) {
      const result = guardOutcome(op.target, bonus);
      details += ` CA final ${result.finalArmor}: ${result.before} → ${result.after}.`;
      if (
        result.improved &&
        (op.element !== "Terra" || result.after === "Acerto parcial")
      )
        details += ` ${traits.guard}`;
    } else details += ` Se a Guarda reduzir o grau: ${traits.guard}`;
    return { cost: op.reinforced ? 5 : 3, reaction: true, details };
  }
  const grade = trained.grades.find((g) => g.grade === op.grade);
  if (!grade) throw Error("Etapa ou Controle insuficiente para esse Grau.");
  const { test, roll, log } = skillResult(
    draft,
    op.regent,
    elementalControlSkill(op.element),
    op.dice,
    undefined,
    "technique",
  );
  const [count, sides] = grade.damage.split("d").map(Number);
  if (
    op.damageDice.length !== count * (roll.naturalTwenty ? 2 : 1) ||
    op.damageDice.some((n) => !Number.isInteger(n) || n < 1 || n > sides)
  )
    throw Error("Dados do dano incompatíveis com o Grau ou crítico.");
  const damage = op.damageDice.reduce((sum, n) => sum + n, 0);
  let details = `Grau ${grade.grade} · ataque ${roll.total} · 15 m, um alvo · dano Elemental / ${op.element} [${op.damageDice.join(", ")}] = ${damage}.`;
  if (op.target) {
    const target = op.target;
    const outcome = lashOutcome(
      roll.total,
      target.armor,
      {
        attackAttribute: test.value,
        defenseAttribute: target.defenseAttribute,
      },
      op.element === "Ar" && target.ignoreCover,
    );
    const total = outcome === "Acerto total";
    const extinguish = op.element === "Água" && target.extinguish;
    const burningBonus =
      op.element === "Fogo" && total && target.burning ? 2 : 0;
    const final = extinguish
      ? 0
      : damageForAttack(damage + burningBonus, outcome);
    details += ` ${outcome} · ${final} de dano antes das proteções.`;
    if (total)
      details += extinguish
        ? " Queimando se apaga no voluntário."
        : ` ${traits.lash}`;
  } else details += ` Em Acerto Total: ${traits.lash}`;
  return { cost: grade.karma, details, roll: log, apex: grade.grade === "V" };
}

export function resolveSpontaneousBlessing(
  draft: CharacterPayload,
  inCombat: boolean,
  op: SpontaneousBlessing,
): ManeuverResolution {
  if (inCombat)
    throw Error("O uso espontâneo do Núcleo exige exploração fora de combate.");
  const grant =
    draft.divine.enabled &&
    draft.divine.expression.includes("Bênção") &&
    playableBlessingGrants(draft.divine).find(
      (b) => b.id === op.blessingId && b.name && b.core,
    );
  if (!grant || grant.dormant)
    throw Error("O Núcleo exige uma Bênção outorgada e desperta.");
  if (!op.dc)
    return {
      cost: 0,
      details: `${grant.name} · obstáculo simples em exploração, sucesso automático.`,
    };
  const regent = blessingAttribute(grant.regentAttribute);
  if (!regent) throw Error("Escolha o atributo regente desta Bênção.");
  const { roll, log } = skillResult(
    draft,
    regent,
    "Manifestação de Bênção",
    op.dice ?? [],
    op.dc,
  );
  return {
    cost: 1,
    roll: log,
    details: `${grant.name} · ${regent} + Manifestação de Bênção contra CD ${op.dc}: ${roll.total} · ${roll.outcome}. Uso Criativo de combate preservado.`,
  };
}
