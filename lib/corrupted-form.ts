import mutations from "@/data/corrupted-mutations.json";
import {
  STAGES,
  type CharacterPayload,
  type TechniqueRecord,
} from "@/lib/character-model";
import {
  techniqueGradeIndex,
  techniqueProfile,
} from "@/lib/technique-matrices";

export function corruptionControlDC(
  charge: number,
  temporary = 0,
  matrix = false,
) {
  return (matrix ? 14 : 12) + charge + temporary;
}

export function characterControlDC(
  draft: CharacterPayload,
  matrix = false,
  eligibleTemporary?: number,
) {
  const total = draft.combat?.temporaryCharges ?? 0;
  const temporary =
    eligibleTemporary ??
    (matrix
      ? total
      : Math.max(0, total - (draft.combatState?.mark?.matrixTemporary ?? 0)));
  return Math.max(
    10,
    corruptionControlDC(draft.corruption.charge, temporary, matrix) -
      Number(draft.race === "Demônio"),
  );
}

export const archetypes = {
  predatorio: {
    name: "Predatório",
    partial:
      "+1 CA, +2 m de deslocamento e alcance de 3 m com golpes desarmados ou armas naturais. No primeiro acerto desse tipo por turno, some 1d4 Corrupto antes do parcial, sem dobrar no crítico.",
    full: "+2 CA, Resistência Média (2) contra dano físico, +2 m de deslocamento e alcance de 3 m em corpo a corpo. Um acerto por turno recebe +1d8 Corrupto antes do parcial.",
  },
  profetisa: {
    name: "Profetisa",
    partial:
      "Técnicas corruptas e habilidades de Ocultista ou de Controle custam 1 Karma a menos (mínimo 1). A primeira técnica corrompida ou de controle do turno recebe +1d20 no teste principal.",
    full: "Técnicas corruptas e habilidades de Ocultista custam 2 Karma a menos (mínimo 1) e recebem +1d20 no teste principal. Uma vez por turno, acrescente um dado do maior dado-base ao dano, cura ou escudo após o crítico e antes do parcial. Canalização profana respeita o limite de um dado por resolução.",
  },
  simbiotico: {
    name: "Simbiótico",
    partial:
      "Receba 1d8 + Presença de Escudo Temporário. Curas e escudos pelos Enxertos concedem o valor integral a cada alvo elegível. Conserve custo e número de alvos originais.",
    full: "Receba 2d8 + Presença de Escudo Temporário. Curas e escudos pela rede conservam seu valor integral por alvo. Absorver Aflição permite retirar uma condição de um aliado pela rede a até 15 m, uma vez por rodada como Ação Livre. Receba +1d20 no próximo teste até o fim do turno seguinte. Se falhar no Controle, receba a forma reduzida da condição por uma rodada.",
  },
} as const;
export const promiseClauses = {
  ruptura_julgo: {
    name: "Ruptura de Julgo",
    effect:
      "Encerre uma condição grave, agarrão ou prisão sobrenatural sobre si.",
  },
  obra_ininterrupta: {
    name: "Obra Ininterrupta",
    effect:
      "Conclua ou mantenha uma técnica ou ritual corrompido apesar de Ferimento Grave ou interrupção comum. O portador precisa estar vivo e consciente.",
  },
  recusa_luto: {
    name: "Recusa do Luto",
    effect:
      "Um aliado voluntário pela rede a até 15 m permanece com 1 Vida ao sofrer o golpe que o reduziria a zero. Novo dano segue a regra normal. Se não receber cura até o início do seu próximo turno, ele cai a 0.",
  },
} as const;
export function corruptedFormState(draft: CharacterPayload, control: number) {
  const c = draft.corruption;
  const stage = STAGES.findIndex((value) => value === draft.stage);
  const conscious =
    draft.combatState?.currentLife !== 0 &&
    !draft.combatState?.activeConditions.some((name) =>
      /inconsciente/i.test(name),
    );
  const phase =
    !c.enabled || c.charge < 1 || c.charge >= 10
      ? 0
      : c.charge >= 7
        ? 3
        : c.charge >= 4
          ? 2
          : 1;
  const graftCount = conscious ? phase * 2 : 0;
  const slots = stage >= 7 ? 4 : stage >= 5 ? 3 : stage >= 3 ? 2 : 0;
  const selected = [...new Set(c.formTraits ?? [])];
  const issues: string[] = [];
  if (selected.length > slots)
    issues.push(`A Forma comporta até ${slots} mutações nesta Etapa.`);
  if (selected.some((id) => !mutations.some((m) => m.id === id)))
    issues.push("Há uma mutação desconhecida na ficha.");
  if (selected.includes("expansao") && !selected.includes("membros"))
    issues.push("Expansão predatória exige Membros predatórios.");
  const partialEligible = conscious && phase >= 2 && control >= 1;
  const fullEligible =
    partialEligible &&
    phase === 3 &&
    stage >= 3 &&
    !c.formBlocked &&
    !issues.length;
  const registered = c.formStage ?? (c.formActive ? "full" : "none");
  const formStage =
    registered === "full" && fullEligible
      ? "full"
      : registered === "partial" && partialEligible
        ? "partial"
        : "none";
  const active = formStage !== "none",
    full = formStage === "full",
    archetype = c.formArchetype ?? "predatorio";
  const predator = active && archetype === "predatorio";
  return {
    stage,
    phase,
    graftCount,
    grafts: graftCount,
    graftRange: graftCount ? 15 : 0,
    slots,
    issues,
    partialEligible,
    fullEligible,
    active,
    full,
    formStage,
    archetype,
    selected,
    armorBonus: Math.max(
      predator ? (full ? 2 : 1) : 0,
      Number(full && selected.includes("carapaca")),
    ),
    movementBonus:
      (predator ? 2 : 0) + (full && selected.includes("aceleracao") ? 3 : 0),
    physicalResistance: predator && full ? 2 : 0,
    discount: active && archetype === "profetisa" ? (full ? 2 : 1) : 0,
    controlDC: characterControlDC(draft),
  } as const;
}
export function signatureGradeAllowed(
  stage: number,
  control: number,
  grade: string,
) {
  const index = techniqueGradeIndex(grade);
  return (
    control >= 1 &&
    ((index === 3 && stage >= 3) || (index === 4 && stage >= 7 && control >= 3))
  );
}
export function isFormSignature(
  draft: CharacterPayload,
  technique: TechniqueRecord,
) {
  return Boolean(
    technique.id && draft.corruption.signatureTechnique === technique.id,
  );
}
export function markTechniqueCost(
  draft: CharacterPayload,
  technique: TechniqueRecord,
  cost: number,
  control: number,
  otherReduction = 0,
) {
  const form = corruptedFormState(draft, control),
    signature = isFormSignature(draft, technique);
  if (
    signature &&
    (!form.full ||
      technique.matrix !== "Corrupto" ||
      !signatureGradeAllowed(form.stage, control, technique.grade))
  )
    throw Error(
      "A assinatura exige Forma Completa e Grau IV, ou Etapa VII e Controle 3 para Grau V.",
    );
  if (!form.active || technique.matrix !== "Corrupto") return cost;
  const base = techniqueProfile(
    "Corrupto",
    techniqueGradeIndex(technique.grade),
  ).base;
  const remainingCap = Math.max(
    0,
    Math.min(3, Math.floor(base / 2)) -
      (technique.matrixDiscount ?? 0) -
      otherReduction,
  );
  return Math.max(
    1,
    cost - Math.min(remainingCap, form.discount + (signature ? 2 : 0)),
  );
}
export function settleMarkDebt(
  amount: number,
  requested: { karma?: number; shield?: number },
  freeKarma: number,
  shield: number,
  racialLifeDiscount = 0,
) {
  const karmaRequest = requested.karma ?? 0,
    shieldRequest = requested.shield ?? 0;
  for (const value of [amount, karmaRequest, shieldRequest])
    if (!Number.isInteger(value) || value < 0 || value % 2)
      throw Error("Quite a dívida da Marca em parcelas de 2 pontos.");
  const karma = Math.min(
    karmaRequest,
    amount,
    2 * Math.floor(Math.max(0, freeKarma) / 2),
  );
  const shieldPaid = Math.min(
    shieldRequest,
    amount - karma,
    2 * Math.floor(Math.max(0, shield) / 2),
  );
  const lifeDue = amount - karma - shieldPaid;
  const prevented = Math.min(lifeDue, Math.max(0, racialLifeDiscount));
  return { karma, shield: shieldPaid, life: lifeDue - prevented, prevented };
}
