import type { CharacterPayload } from "@/lib/character-model";
import {
  calculateAutomaticBonuses,
  getFinalSkill,
  getStageIndex,
} from "@/lib/character-rules";
import {
  elementalControlSkill,
  type ElementalRuneElement,
} from "@/lib/elemental-runes";
import { type AttackOutcome, resolveAttack } from "@/lib/table-play";

export type Element = ElementalRuneElement;
export const ELEMENTS = [
  "Fogo",
  "Água",
  "Terra",
  "Ar",
  "Luz",
  "Trevas",
] as const satisfies readonly Element[];
export const ELEMENTAL_SCALES = [
  { name: "Iniciado", range: 5, abundant: 10, volume: 1, mass: 25 },
  { name: "Evoluído", range: 15, abundant: 20, volume: 4, mass: 100 },
  { name: "Transcendental", range: 30, abundant: 45, volume: 12, mass: 500 },
] as const;
export const LASH_GRADES = [
  { grade: "I", stage: 0, level: 1, karma: 2, damage: "1d10" },
  { grade: "II", stage: 0, level: 1, karma: 3, damage: "2d6" },
  { grade: "III", stage: 3, level: 1, karma: 4, damage: "2d8" },
  { grade: "IV", stage: 5, level: 2, karma: 6, damage: "2d10" },
  { grade: "V", stage: 7, level: 3, karma: 12, damage: "3d10" },
] as const;
export type LashGrade = (typeof LASH_GRADES)[number]["grade"];

export const ELEMENTAL_TRAITS: Record<
  Element,
  { lash: string; guard: string }
> = {
  Fogo: {
    lash: "Acende material inflamável exposto. Se o alvo já estiver Queimando, soma 2 ao dano.",
    guard:
      "Se estiver a até 2 m do protegido, o agressor sofre 1d4 de dano Elemental / Fogo.",
  },
  Água: {
    lash: "Empurra ou puxa o alvo 2 m por rota livre. Em um voluntário, pode apagar Queimando e abrir mão de todo o dano.",
    guard:
      "Após a resolução, o protegido pode deslizar 2 m por rota livre sem provocar reação de movimento do agressor.",
  },
  Ar: {
    lash: "Ignora a cobertura parcial (+2 CA) ou empurra o alvo 2 m.",
    guard:
      "Após a resolução, o protegido pode deslizar 2 m por rota livre sem provocar reação de movimento do agressor.",
  },
  Terra: {
    lash: "Reduz o Deslocamento do alvo em 2 m até o fim do próximo turno dele.",
    guard:
      "Em Acerto Parcial, reduza em 2 o dano restante antes do Escudo Temporário e da Vida.",
  },
  Luz: {
    lash: "O alvo fica iluminado até o início do seu próximo turno e só a escuridão comum já não o oculta.",
    guard:
      "O agressor sofre −2 no próximo ataque direto até o fim do turno atual dele.",
  },
  Trevas: {
    lash: "O alvo sofre −1 no próximo ataque direto até o início do seu próximo turno.",
    guard:
      "O agressor sofre −2 no próximo ataque direto até o fim do turno atual dele.",
  },
};

export function trainedElements(
  draft: CharacterPayload,
  automatic = calculateAutomaticBonuses(draft),
) {
  const stage = getStageIndex(draft.stage);
  return ELEMENTS.flatMap((element) => {
    const level = getFinalSkill(
      draft,
      automatic,
      elementalControlSkill(element),
    );
    if (level < 1) return [];
    return [
      {
        element,
        level,
        scale: ELEMENTAL_SCALES[level - 1],
        grades: LASH_GRADES.filter((g) => g.stage <= stage && g.level <= level),
        guardRange: stage >= 3 ? 15 : 5,
      },
    ];
  });
}
export type TrainedElement = ReturnType<typeof trainedElements>[number];
export type Manipulation = "cotidiana" | "intervenção" | "moldagem";
export function manipulationCost(kind: Manipulation, abundant: boolean) {
  const base = { cotidiana: 0, intervenção: 1, moldagem: 2 }[kind];
  return Math.max(0, base - Number(abundant));
}
export type GuardTarget = {
  armor: number;
  attackTotal: number;
  attackAttribute: number;
  defenseAttribute: number;
  existingBonus: number;
};
export function guardOutcome(target: GuardTarget, bonus: number) {
  const baseline = target.armor + target.existingBonus;
  const finalArmor = target.armor + Math.max(target.existingBonus, bonus);
  const before = resolveAttack(target.attackTotal, baseline, target);
  const after = resolveAttack(target.attackTotal, finalArmor, target);
  const improved =
    before !== after && (after === "Acerto parcial" || after === "Falha");
  return { before, after, improved, finalArmor };
}
export function lashOutcome(
  total: number,
  armor: number,
  comparison: { attackAttribute: number; defenseAttribute: number },
  ignoreCover: boolean,
): AttackOutcome {
  if (
    ignoreCover &&
    resolveAttack(total, Math.max(0, armor - 2), comparison) === "Acerto total"
  )
    return "Acerto total";
  return resolveAttack(total, armor, comparison) as AttackOutcome;
}

export type ElementalMove = { type: "elemental"; element: Element } & (
  | {
      move: "lash";
      grade: LashGrade;
      regent: "Espírito" | "Intelecto";
      dice: number[];
      damageDice: number[];
      target?: {
        armor: number;
        defenseAttribute: number;
        ignoreCover: boolean;
        burning: boolean;
        extinguish: boolean;
      };
    }
  | { move: "guard"; reinforced: boolean; target?: GuardTarget }
  | {
      move: "attune";
      style: "simples" | "imbuída" | "intensa";
      support: "arma" | "corpo" | "objeto" | "técnica";
    }
  | { move: "manipulate"; kind: Manipulation; abundant: boolean }
);
export type SpontaneousBlessing = {
  type: "spontaneousBlessing";
  blessingId: string;
  dc: 0 | 12 | 15;
  dice?: number[];
};
