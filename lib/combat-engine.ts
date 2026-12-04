import {
  advanceDivine,
  communionStats,
  applyDivineAction,
  mergeDivineRuntime,
  payDivineDiscount,
} from "@/lib/divine-points";
import {
  ALL_SKILLS,
  type AttributeName,
  type CharacterPayload,
} from "@/lib/character-data";
import {
  calculateAutomaticBonuses,
  calculateDerivedStats,
  defaultApproach,
  getFinalAttribute,
  getStageIndex as getFinalRacialStage,
  getFinalSkill,
  getSkillTest,
  initiativeTest,
  tankProtectionProfile,
  vampireReconstitutionLife,
} from "@/lib/character-rules";
import type {
  CombatAction,
  CombatLog,
  LiveCombatState,
} from "@/lib/combat-types";
import { visualFromRoll } from "@/lib/combat-visuals";
import {
  characterControlDC,
  corruptedFormState,
  markTechniqueCost,
  settleMarkDebt,
} from "@/lib/corrupted-form";
import {
  advanceMarkTurn,
  applyMarkAction,
  reconcileMark,
  resetMarkScene,
} from "@/lib/corrupted-runtime";
import {
  resolveElementalMove,
  resolveSpontaneousBlessing,
} from "@/lib/elemental-runtime";
import { cursedRuneKey } from "@/lib/cursed-runes";
import {
  curseRulesVersion,
  reconcileCursedRuneInscriptions,
} from "@/lib/cursed-rune-model";
import {
  applyCursedAction,
  clearCursedCycles,
} from "@/lib/cursed-rune-runtime";
import { rollDiceExpression } from "@/lib/dice-expression";
import { blessingGrants } from "@/lib/divine-blessings";
import {
  prepareCombatSession,
  completeCombatSession,
} from "@/lib/combat-session";
import {
  activeInvocations,
  calculateInvocationStats,
  invocationCycle,
  invocationMaintenance,
  invocationSceneDue,
  INVOCATION_CYCLE_LENGTH,
} from "@/lib/invocation-rules";
import {
  availableKarma,
  hasVectorInterception,
  interceptedRuneSlotExemption,
  karmicRunes,
  runeInscriptionAction,
  runeInscriptionError,
} from "@/lib/karmic-runes";
import { hasAwakenedPath, hasAxiom } from "@/lib/personal-path";
import {
  conditionForAttack,
  domainActivation,
  resolveRoll,
} from "@/lib/table-play";
import {
  calculateElementalDefense,
  corruptionMatrixRisk,
  techniqueGradeIndex,
} from "@/lib/technique-matrices";
export const clamp = (n: number, max = 99999) =>
  Math.max(0, Math.min(max, Math.floor(n)));
function commitGradeVApex(
  state: LiveCombatState,
  binding: NonNullable<LiveCombatState["gradeVApex"]>,
) {
  const existing = state.gradeVApex;
  if (
    existing &&
    !(
      existing.kind === "rune" &&
      binding.kind === "rune" &&
      existing.sourceId === binding.sourceId
    )
  )
    throw Error(
      `Ápice de Grau V já comprometido nesta cena${existing.label ? `: ${existing.label}` : "."}`,
    );
  state.gradeVApex = binding;
}
export function characterMax(draft: CharacterPayload) {
  return calculateDerivedStats(draft, calculateAutomaticBonuses(draft));
}
export function impetusLimit(draft: CharacterPayload) {
  const stage = getFinalRacialStage(draft.stage);
  return draft.race !== "Humano" ? 0 : stage >= 6 ? 4 : stage >= 4 ? 3 : 2;
}
export function liveState(draft: CharacterPayload): LiveCombatState {
  const max = characterMax(draft),
    old = draft.combat,
    s = draft.combatState;
  return {
    currentDivinePoints: draft.divine.divinePoints ?? draft.divine.favor ?? 0,
    session: s?.session,
    mark: s?.mark ? { ...s.mark } : undefined,
    cursedWeapons: s?.cursedWeapons ?? {},
    cursedTurnClosed: s?.cursedTurnClosed,
    runes: s?.runes ?? [],
    runeBurstUsed: s?.runeBurstUsed ?? false,
    gradeVApex: s?.gradeVApex,
    impetus: clamp(
      s?.impetus ?? Math.min(2, impetusLimit(draft)),
      impetusLimit(draft),
    ),
    impetusBloodied: s?.impetusBloodied ?? false,
    impetusNaturalRound: s?.impetusNaturalRound,
    indomitableSurvivalRound: s?.indomitableSurvivalRound,
    summons: s?.summons ?? {},
    bossPhases: s?.bossPhases ?? {},
    inCombat: s?.inCombat ?? false,
    currentLife: clamp(s?.currentLife ?? old?.life ?? max.life, max.life),
    currentKarma: clamp(s?.currentKarma ?? old?.karma ?? max.karma, max.karma),
    tempShield: clamp(s?.tempShield ?? old?.shield ?? 0, 9999),
    activeConditions: s?.activeConditions ?? [],
    conditionRounds: s?.conditionRounds ?? {},
    conditionPotency: s?.conditionPotency ?? {},
    lastActionLog: s?.lastActionLog ?? null,
    combatFeed: (s?.combatFeed ?? []).slice(-25),
    reactions: clamp(s?.reactions ?? 1, 10),
    round: Math.max(1, clamp(s?.round ?? old?.round ?? 1)),
    domainRounds: s?.domainRounds ?? old?.domainRounds ?? {},
  };
}
export function withLiveState(
  draft: CharacterPayload,
  s: LiveCombatState,
): CharacterPayload {
  return {
    ...draft,
    divine: {
      ...draft.divine,
      divinePoints:
        s.currentDivinePoints ??
        draft.divine.divinePoints ??
        draft.divine.favor ??
        0,
    },
    combatState: s,
    combat: {
      life: s.currentLife,
      karma: s.currentKarma,
      shield: s.tempShield,
      round: s.round,
      domainRounds: s.domainRounds,
      temporaryCharges: draft.combat?.temporaryCharges ?? 0,
    },
  };
}
export function mergeCombat(
  remote: CharacterPayload,
  local: CharacterPayload,
  previousInventory?: CharacterPayload["inventory"],
): CharacterPayload {
  const remoteItems = new Map(remote.inventory.map((item) => [item.id, item]));
  const baseline = new Map(previousInventory?.map((item) => [item.id, item]));
  const inventory = local.inventory.map((item) => {
    const synced = remoteItems.get(item.id);
    const previous = baseline.get(item.id);
    return synced &&
      previous &&
      item.quantity === previous.quantity &&
      item.location === previous.location &&
      item.equipped === previous.equipped
      ? {
          ...item,
          quantity: synced.quantity,
          location: synced.location,
          equipped: synced.equipped,
        }
      : item;
  });
  const mergedDivine = mergeDivineRuntime(remote, local);
  return reconcileCursedRuneInscriptions(
    withLiveState(
      {
        ...local,
        inventory,
        combat: {
          ...local.combat!,
          temporaryCharges: remote.combat?.temporaryCharges ?? 0,
        },
        divine: mergedDivine,
        alchemicalSaturation: remote.alchemicalSaturation,
        corruption: {
          ...local.corruption,
          charge: remote.corruption.charge,
          formStage:
            remote.corruption.formStage ??
            (remote.corruption.formActive ? "full" : "none"),
          formActive: remote.corruption.formActive,
          formTurns: remote.corruption.formTurns,
          formBlocked: remote.corruption.formBlocked,
        },
      },
      { ...liveState(remote), currentDivinePoints: mergedDivine.divinePoints },
    ),
  );
}
export function parseCombatLink(raw: string) {
  let path = raw.trim();
  if (/^https?:\/\//i.test(path)) {
    const u = new URL(path);
    path = u.pathname;
  }
  const match = path.match(
    /^(?:\/ficha\/)?([a-zA-Z0-9-]{12,80})\/([a-zA-Z0-9-]{12,80})\/?$/,
  );
  if (!match)
    throw new Error("Use o link /ficha/id/token ou o código id/token.");
  return { id: match[1], token: match[2] };
}
export function receiveDamage(
  life: number,
  shield: number,
  amount: number,
  resistance = 0,
  bypass = false,
) {
  const protectedDamage = Math.max(0, clamp(amount) - clamp(resistance));
  const absorbed = bypass ? 0 : Math.min(shield, protectedDamage);
  return {
    life: Math.max(0, life - protectedDamage + absorbed),
    shield: shield - absorbed,
    absorbed,
    damage: protectedDamage - absorbed,
  };
}
export { defaultApproach };
export function randomDice(count: number, sides = 20) {
  count = Math.max(1, Math.min(60, Math.floor(count)));
  const limit = Math.floor(4294967296 / sides) * sides;
  return Array.from({ length: count }, () => {
    const a = new Uint32Array(1);
    do {
      crypto.getRandomValues(a);
    } while (a[0] >= limit);
    return (a[0] % sides) + 1;
  });
}
export function rollInitiative(
  agility: number,
  specificBonus = 0,
  diceSource = randomDice,
  specificDice = 0,
) {
  const test = initiativeTest(agility, specificBonus, specificDice);
  const dice = diceSource(test.dice, 20);
  return { ...test, ...resolveRoll(dice, test.bonus), dice };
}

export function pathAwakeningRequirements(draft: CharacterPayload) {
  const hasOutorga = Boolean(
    draft.divine.enabled ||
    draft.divine.blessingName.trim() ||
    blessingGrants(draft.divine).some((grant) =>
      [
        grant.name,
        grant.core,
        grant.initialGift,
        grant.activeManifestation,
      ].some((value) => value?.trim()),
    ),
  );
  const difficult =
    hasOutorga || draft.personalPath.strictlySelfTaught !== true;
  return {
    difficult,
    dc: difficult ? 24 : 20,
    karma: difficult ? 10 : 6,
    irreducibleDamage: difficult ? "2d6" : undefined,
  };
}

export function rollPathAwakening(
  draft: CharacterPayload,
  attribute: AttributeName,
  diceSource = randomDice,
) {
  if (getFinalRacialStage(draft.stage) < 3)
    throw Error("O despertar exige Etapa III ou superior.");
  const automatic = calculateAutomaticBonuses(draft);
  const value = getFinalAttribute(draft, automatic, attribute);
  const requirements = pathAwakeningRequirements(draft);
  const pool =
    Math.max(1, Math.ceil(value / 2)) - Number(requirements.difficult);
  const level = getFinalSkill(draft, automatic, "Canalização de Karma");
  const bonus =
    (value === 0 && level === 0 ? -4 : ([0, 2, 5, 10][level] ?? 0)) +
    (draft.personalPath.failedAttempts ?? 0);
  const dice = diceSource(pool < 1 ? 2 : pool, 20);
  const dc = requirements.dc;
  return {
    ...resolveRoll(dice, bonus, dc, "CD", pool < 1 ? "menor" : "maior"),
    dice,
    bonus,
    dc,
  };
}

export function skillRoll(
  draft: CharacterPayload,
  skill: string,
  approach?: AttributeName,
  circumstance: -1 | 0 | 1 = 0,
  purpose?: "technique",
  diceSource = randomDice,
  extraBonus = 0,
  extraDice = 0,
  impetus = false,
  techniqueIdOrAbilityName?: string,
) {
  if (!ALL_SKILLS.some((s) => s === skill))
    throw new Error("Perícia desconhecida.");
  if (impetus && (!impetusLimit(draft) || !(liveState(draft).impetus ?? 0)))
    throw Error("Ímpeto indisponível para este teste.");
  extraDice += Number(impetus);
  extraBonus += impetus ? 2 : 0;
  const test = getSkillTest(
    draft,
    calculateAutomaticBonuses(draft),
    skill,
    approach ?? defaultApproach(skill),
    undefined,
    purpose,
  );
  const mark = draft.combatState?.mark;
  const round = draft.combatState?.round ?? 1;
  const form = corruptionFormForCombat(draft);
  const technique = draft.techniques.find(
    (t) => t.id === techniqueIdOrAbilityName,
  );
  const profetisa =
    purpose === "technique" &&
    form.discount > 0 &&
    relevantMarkArt(draft, techniqueIdOrAbilityName, form.full) &&
    (form.full || mark?.profetisaRound !== round);
  const namedInstinct =
    purpose === "technique" &&
    skill !== "Controle da Corrupção" &&
    form.full &&
    form.selected.includes("instinto") &&
    draft.corruption.formFocus === "technique" &&
    technique?.matrix === "Corrupto" &&
    [technique.id, technique.name].includes(
      draft.corruption.formFunction.trim(),
    );
  const absorbed = (mark?.nextTestThrough ?? -1) >= round;
  const markDice = Number(profetisa) + Number(namedInstinct) + Number(absorbed);
  extraDice += Math.min(
    markDice,
    Math.max(0, 3 - Math.max(0, circumstance) - test.formDice - extraDice),
  );
  const penalties = test.inventoryPenalty.dicePenalty,
    raw = test.baseDice + circumstance - penalties + extraDice;
  const worst = raw <= 0,
    count = worst ? 2 : Math.min(30, raw),
    dice = diceSource(count, 20);
  const result = resolveRoll(
    dice,
    test.bonus + extraBonus,
    undefined,
    "CD",
    worst ? "menor" : "maior",
  );
  return {
    ...result,
    dice,
    selection: worst ? ("menor" as const) : ("maior" as const),
    formula: `${worst ? "menor" : "maior"} de ${count}d20 ${test.bonus + extraBonus >= 0 ? "+" : ""}${test.bonus + extraBonus}`,
    test,
  };
}
export function damageDice(
  text: string,
  critical = false,
  diceSource = randomDice,
) {
  return rollDiceExpression(text, critical, diceSource);
}
export function fixedCost(text: string): number | null {
  if (/^\s*(?:0|gratuit[ao]|passiv[ao])(?:\s*Karma)?\s*$/i.test(text)) return 0;
  const m =
    text.match(/^\s*(\d+)\s*(?:de\s+)?Karma(?:\s*(?:de Geppeto|[.;,]|$))/i) ??
    text.match(/^\s*(\d+)\s*$/);
  return m ? Number(m[1]) : null;
}
export function registeredTechniqueCost(
  technique: CharacterPayload["techniques"][number],
) {
  const base = fixedCost(technique.cost ?? "");
  if (base === null) return null;
  const fixedReduction = (technique.limits ?? "")
    .split(/\r?\n/)
    .map((line) =>
      line.match(
        /^\s*(?:Redução fixa:?\s*)?[−-]\s*(\d+)\s*(?:de\s+)?Karma[.!]?\s*$/i,
      ),
    )
    .find(Boolean);
  const reduction = Math.min(
    Math.max(0, base - 1),
    Number(fixedReduction?.[1] ?? 0),
  );
  return { base, reduction, total: base - reduction };
}

function corruptionFormForCombat(draft: CharacterPayload) {
  return corruptedFormState(
    draft,
    getFinalSkill(
      draft,
      calculateAutomaticBonuses(draft),
      "Controle da Corrupção",
    ),
  );
}

function relevantMarkArt(
  draft: CharacterPayload,
  idOrName: string | undefined,
  full: boolean,
) {
  if (!idOrName) return false;
  const technique = draft.techniques.find((t) => t.id === idOrName);
  if (technique)
    return (
      technique.matrix === "Corrupto" ||
      (!full &&
        (technique.skill === "Controle da Corrupção" ||
          /^controle$/i.test((technique.concept ?? "").trim())))
    );
  return (
    draft.className === "Ocultista" && draft.classAbilities.includes(idOrName)
  );
}

export function registeredMarkCost(
  draft: CharacterPayload,
  idOrName: string,
  cost: number,
) {
  const technique = draft.techniques.find((t) => t.id === idOrName);
  const control = getFinalSkill(
    draft,
    calculateAutomaticBonuses(draft),
    "Controle da Corrupção",
  );
  const form = corruptedFormState(draft, control);
  if (
    technique &&
    (technique.matrix === "Corrupto" ||
      draft.corruption.signatureTechnique === technique.id)
  ) {
    const registered = registeredTechniqueCost(technique);
    return markTechniqueCost(
      draft,
      technique,
      registered?.total ?? cost,
      control,
      registered?.reduction,
    );
  }
  if (cost > 0 && form.discount && relevantMarkArt(draft, idOrName, form.full))
    return Math.max(1, cost - form.discount);
  return cost;
}

export function applyCombatAction(
  draft: CharacterPayload,
  op: CombatAction,
  timestamp = new Date().toISOString(),
): CharacterPayload {
  let s = liveState(draft);
  const prepared = prepareCombatSession(s, op);
  if (prepared.duplicate) return draft;
  const next = { ...draft };
  const max = characterMax(draft);
  const before = s.currentLife,
    karmaBefore = s.currentKarma,
    shieldBefore = s.tempShield;
  const event: CombatLog = {
    id: op.id,
    timestamp,
    actorName: op.actorName,
    title: op.title,
    kind: "resource",
  };
  if (op.type === "session") {
    if (op.operation === "close") s.inCombat = false;
    event.details =
      op.operation === "start"
        ? "Encontro conectado iniciado."
        : "Encontro conectado encerrado.";
  }
  if (op.type === "damage") {
    const resistance =
      op.incomingElement && op.primaryDefenses
        ? calculateElementalDefense(op.primaryDefenses, op.incomingElement)
        : op.resistance;
    const r = receiveDamage(
      s.currentLife,
      s.tempShield,
      op.amount,
      resistance,
      op.bypassShield,
    );
    s = { ...s, currentLife: r.life, tempShield: r.shield };
    event.kind = "damage";
    event.details = `${op.amount} bruto − ${resistance} Resistência; ${r.absorbed} no escudo; ${r.damage} na Vida.`;
  }
  if (op.type === "cursedTurnEnd") {
    s = clearCursedCycles(draft, s, "C3");
    s.cursedTurnClosed = true;
    event.kind = "ability";
    event.details =
      "Turno encerrado; ciclos de duas marcas deste turno expiraram.";
  }
  if (op.type === "cursedStrike" || op.type === "cursedWeapon") {
    const result = applyCursedAction(
      draft,
      s,
      op,
      event,
      max.life,
      receiveDamage,
    );
    s = result.state;
    if (result.temporaryChargeAdded)
      next.combat = {
        ...draft.combat!,
        temporaryCharges: clamp((draft.combat?.temporaryCharges ?? 0) + 1),
      };
  }
  if (op.type === "summon") {
    const invocation = draft.invocations.find((i) => i.id === op.invocationId);
    if (!invocation) throw Error("Invocação não registrada.");
    const stats = calculateInvocationStats(invocation),
      current = s.summons?.[invocation.id] ?? {
        life: stats.life,
        active: false,
      };
    const active = activeInvocations(draft, s.summons);

    if (op.operation === "explore" && !current.active)
      throw Error("A manutenção entre cenas exige uma invocação ativa.");
    if (op.operation === "explore" && !invocationSceneDue(current))
      return draft;
    if (op.operation === "repair" && (s.inCombat || current.active))
      throw Error("Repare a invocação recolhida fora de combate.");
    const fractures = current.fractures ?? invocation.fractures;
    if (op.operation === "repair" && fractures === 0)
      throw Error("A invocação não tem Fraturas registradas.");
    if (op.operation === "call" && fractures >= 3)
      throw Error(
        "Colapso Estrutural: conclua o reparo em oficina antes de chamar.",
      );
    const cost =
      op.operation === "call"
        ? stats.callCost + Number(active.length > 0)
        : op.operation === "maintain" || op.operation === "explore"
          ? invocationMaintenance(draft, invocation, active[0]?.id)
          : 0;
    if (op.operation === "maintain" && !invocationCycle(current).due)
      throw Error("As cinco rodadas deste ciclo já estão cobertas.");
    if (op.operation === "maintain" && (!s.inCombat || !current.active))
      throw Error("A manutenção exige combate e uma invocação ativa.");
    if (op.operation === "call" && current.active)
      throw Error("Invocação já ativa.");
    if (op.operation === "call") {
      const level = getFinalSkill(
          draft,
          calculateAutomaticBonuses(draft),
          "Conjuração",
        ),
        grade = ["I", "II", "III", "IV", "V"].indexOf(invocation.grade) + 1,
        stage = getFinalRacialStage(draft.stage),
        maxGrade = stage >= 7 ? 5 : stage >= 5 ? 4 : stage >= 3 ? 3 : 2;
      if (level < 1 || grade > maxGrade)
        throw Error(
          "Treinamento ou Etapa insuficientes para chamar esta criatura.",
        );
      const sum = active.reduce(
        (v, i) => v + ["I", "II", "III", "IV", "V"].indexOf(i.grade) + 1,
        0,
      );
      if (active.length >= level * 2 || sum + grade > level * 4)
        throw Error("Capacidade de presenças ou soma de Graus excedida.");
    }
    if (availableKarma(s) < cost) throw Error("Karma insuficiente.");
    s.currentKarma -= cost;
    const unit = { ...current };
    if (op.operation === "call") {
      unit.active = true;
      unit.activeRounds = 1;
      unit.maintenanceCoveredThrough = INVOCATION_CYCLE_LENGTH;
      unit.explorationPaid = true;
      // Compact the active order so a later call never displaces the first pact.
      s.summons = Object.fromEntries(
        Object.entries(s.summons ?? {}).map(([id, entry]) => {
          const index = active.findIndex((pact) => pact.id === id);
          return [id, index < 0 ? entry : { ...entry, callOrder: index }];
        }),
      );
      unit.callOrder = active.length;
      if (unit.life <= 0)
        throw Error(
          "Restaure a criatura pelos procedimentos de reparação antes de chamar.",
        );
    }
    if (op.operation === "dismiss") {
      unit.active = false;
      unit.activeRounds = 0;
      unit.maintenanceCoveredThrough = 0;
      unit.explorationPaid = undefined;
      unit.callOrder = undefined;
    }
    if (op.operation === "maintain")
      unit.maintenanceCoveredThrough =
        invocationCycle(current).covered + INVOCATION_CYCLE_LENGTH;
    if (op.operation === "explore") unit.explorationPaid = true;
    if (op.operation === "repair") {
      unit.fractures = 0;
      unit.life = stats.life;
    }
    if (op.operation === "life") {
      unit.life = clamp(unit.life + (op.delta ?? 0), stats.life);
      if (current.active && current.life > 0 && unit.life === 0) {
        unit.active = false;
        unit.activeRounds = 0;
        unit.maintenanceCoveredThrough = 0;
        unit.callOrder = undefined;
        unit.explorationPaid = undefined;
        unit.fractures = clamp(fractures + 1, 3);
      }
    }
    s.summons = { ...s.summons, [invocation.id]: unit };
    event.kind = "ability";
    event.karmaSpent = cost;
    event.details = `${invocation.name}: ${unit.life}/${stats.life} Vida · ${cost} Karma · ${unit.active ? "ativa" : "recolhida"} · ${unit.fractures ?? fractures}/3 Fraturas${op.operation === "repair" ? " · Reparo registrado após 1 TE, Criação CD 14 e 2 M$ em peças." : ""}`;
  }
  if (op.type === "divinePoints" || op.type === "divineRitual") {
    const result = applyDivineAction(next, s, op);
    next.divine = result.divine;
    s.currentDivinePoints = result.divine.divinePoints;
    event.details = result.details;
    event.kind = "resource";
  }
  if (op.type === "inventoryUse") {
    const item = draft.inventory.find((entry) => entry.id === op.itemId);
    if (!item) throw Error("Item não registrado.");
    const consumed = op.consume ?? 0;
    if (!Number.isInteger(consumed) || consumed < 0)
      throw Error("Consumo inválido.");
    const quantity = item.quantity - consumed;
    if (quantity < 0) throw Error("Quantidade insuficiente.");
    const location = op.location ?? item.location;
    const equipped =
      quantity > 0 && location !== "external" && (op.equipped ?? item.equipped);
    next.inventory = draft.inventory.map((entry) =>
      entry.id === item.id
        ? {
            ...entry,
            quantity,
            location,
            equipped,
            tacticalRev:
              (entry.tacticalRev ?? 0) +
              Number(
                quantity !== entry.quantity ||
                  location !== entry.location ||
                  Boolean(equipped) !== Boolean(entry.equipped),
              ),
          }
        : entry,
    );
    event.inventoryItemId = item.id;
    event.details = `${item.name}: ${quantity} unidade(s)${equipped ? " · equipado" : ""}.`;
  }
  if (op.type === "heal") {
    s.currentLife = Math.min(max.life, s.currentLife + op.amount);
    event.kind = "heal";
  }
  if (op.type === "resource") {
    if (op.resource === "life")
      s.currentLife = clamp(s.currentLife + op.delta, max.life);
    if (op.resource === "karma") {
      if (op.delta < 0 && availableKarma(s) + op.delta < 0)
        throw Error("Karma insuficiente.");
      s.currentKarma = clamp(s.currentKarma + op.delta, max.karma);
    }
    if (op.resource === "shield")
      s.tempShield = clamp(s.tempShield + op.delta, 9999);
    if (op.resource === "reactions")
      s.reactions = clamp(s.reactions + op.delta, 10);
    if (op.resource === "favor") {
      if (communionStats(next).level < 1 || next.divine.runtime?.profaned)
        throw Error("A Comunhão deve estar ativa e reparada.");
      next.divine = {
        ...next.divine,
        divinePoints: clamp(next.divine.divinePoints + op.delta, 10),
      };
      s.currentDivinePoints = next.divine.divinePoints;
    }
    if (op.resource === "saturation")
      next.alchemicalSaturation = clamp(
        (draft.alchemicalSaturation ?? 0) + op.delta,
        999,
      );
    if (op.resource === "charge")
      next.corruption = {
        ...draft.corruption,
        charge: clamp(draft.corruption.charge + op.delta, 10),
      };
    event.details = `${op.resource}: ${op.delta >= 0 ? "+" : ""}${op.delta}`;
  }
  if (op.type === "indomitableSurvival") {
    const stage = getFinalRacialStage(draft.stage);
    if (draft.race !== "Humano" || stage < 4 || !s.impetus || !s.reactions)
      throw Error(
        "Sobrevivência Indomável exige Humano na Etapa IV, 1 Ímpeto e uma Reação.",
      );
    if (s.indomitableSurvivalRound === s.round)
      throw Error("Sobrevivência Indomável já foi usada nesta rodada.");
    const automatic = calculateAutomaticBonuses(draft);
    const shield = getFinalAttribute(draft, automatic, "Constituição") + stage;
    s.impetus -= 1;
    s.reactions -= 1;
    s.tempShield = clamp(Math.max(s.tempShield, shield), 9999);
    s.indomitableSurvivalRound = s.round;
    event.kind = "ability";
    event.details = `Escudo Temporário ${shield}. Ignore as penalidades de uma condição física ou mental até o fim do próximo turno.`;
  }
  if (op.type === "condition") {
    const applied =
      !op.remove && op.attackOutcome
        ? conditionForAttack(
            op.condition,
            op.attackOutcome,
            op.rounds,
            op.potency,
          )
        : { name: op.condition, rounds: op.rounds, potency: op.potency };
    if (!applied?.name) return draft;
    const conditionName = applied.name;
    if (applied.loseReaction && !op.remove) s.reactions = 0;
    event.details = [
      conditionName !== op.condition
        ? `${op.condition} → ${conditionName}`
        : conditionName,
      applied.potency !== undefined ? `Potência ${applied.potency}` : "",
      applied.manualNote ?? "",
    ]
      .filter(Boolean)
      .join(" · ");
    s.activeConditions = op.remove
      ? s.activeConditions.filter((c) => c !== conditionName)
      : [...new Set([...s.activeConditions, conditionName])].slice(0, 20);
    s.conditionRounds = Object.fromEntries(
      Object.entries(s.conditionRounds ?? {}).filter(
        ([name]) => name !== conditionName,
      ),
    );
    s.conditionPotency = Object.fromEntries(
      Object.entries(s.conditionPotency ?? {}).filter(
        ([name]) => name !== conditionName,
      ),
    );
    if (
      applied.potency !== undefined &&
      !op.remove &&
      s.activeConditions.includes(conditionName)
    ) {
      s.conditionPotency = {
        ...s.conditionPotency,
        [conditionName]: applied.potency,
      };
    }
    if (
      applied.rounds &&
      !op.remove &&
      s.activeConditions.includes(conditionName)
    ) {
      s.conditionRounds = {
        ...s.conditionRounds,
        [conditionName]: applied.rounds,
      };
    }
  }
  // An encounter boundary ends the combat cycle without charging a partial cycle.
  const endOfCombat = op.type === "toggle" && s.inCombat && !op.active;
  const encounterBoundary =
    op.type === "session" &&
    (op.operation === "close" ||
      (s.session !== undefined && s.session.id !== op.sessionId));
  if (endOfCombat || encounterBoundary) {
    s.summons = Object.fromEntries(
      Object.entries(s.summons ?? {}).map(([id, unit]) => [
        id,
        unit.active
          ? {
              ...unit,
              activeRounds: 1,
              maintenanceCoveredThrough: INVOCATION_CYCLE_LENGTH,
              explorationPaid: !invocationSceneDue(unit),
            }
          : unit,
      ]),
    );
  }
  if (op.type === "toggle") s.inCombat = op.active;
  if (op.type === "execute") {
    let riskText = "";
    let markDebt = 0;
    let cost = op.cost;
    const artKey = op.techniqueId ?? op.title;
    if (!op.invocationId && (op.kind === "ability" || op.kind === "technique"))
      cost = registeredMarkCost(draft, artKey, cost);
    if (op.diceResults?.length && !op.invocationId && s.mark) {
      delete s.mark.nextTestThrough;
      const form = corruptionFormForCombat(draft);
      if (
        form.formStage === "partial" &&
        form.archetype === "profetisa" &&
        (op.kind === "ability" || op.kind === "technique") &&
        relevantMarkArt(draft, artKey, false)
      )
        s.mark.profetisaRound = s.round;
    }
    if (
      op.kind === "ability" &&
      draft.className === "Tanque" &&
      /Inabalável|Corpo Fortaleza/.test(op.title)
    ) {
      const profile = tankProtectionProfile(
        draft.stage,
        draft.classAmplifications.includes("Corpo Fortaleza"),
      );
      riskText += `Proteção: reserva ${profile.reserve}, até ${profile.perResolution} por resolução, ${profile.rounds} rodadas. Resolva a absorção escolhida em mesa; não é Escudo Temporário. `;
    }
    if (
      op.kind === "ability" &&
      draft.race === "Vampiro" &&
      op.title.includes("Trono Imortal")
    ) {
      const life = vampireReconstitutionLife(draft.stage);
      if (!life) throw Error("Trono Imortal exige Etapa VI ou VII.");
      riskText += `Reconstituição: ${life} Vida, a até 6 m, uma vez por cena. Confirme o gatilho e registre a Vida recomposta em mesa. `;
    }
    if (op.impetus) {
      if (!impetusLimit(draft) || !(s.impetus ?? 0) || !op.diceResults?.length)
        throw Error("Ímpeto indisponível para este teste.");
      s.impetus = (s.impetus ?? 0) - 1;
      riskText = "1 Ímpeto gasto. ";
      if (
        getFinalRacialStage(draft.stage) >= 2 &&
        (op.kind === "attack" || op.kind === "technique")
      )
        riskText +=
          "Leitura de Brecha: próximo ataque aliado contra o alvo reduz em 2 ambos os limiares de acerto. ";
    }
    if (
      impetusLimit(draft) &&
      s.impetusNaturalRound !== s.round &&
      (op.kind === "attack" ||
        op.kind === "technique" ||
        op.kind === "skill") &&
      op.title !== "Iniciativa" &&
      op.diceResults?.length &&
      op.diceResults.every((die) => die <= 20) &&
      (op.selection === "menor"
        ? Math.min(...op.diceResults)
        : Math.max(...op.diceResults)) === 20
    ) {
      const gained = (s.impetus ?? 0) < impetusLimit(draft);
      if (gained) s.impetusNaturalRound = s.round;
      s.impetus = clamp((s.impetus ?? 0) + 1, impetusLimit(draft));
      riskText += gained
        ? "20 natural · Inconformismo: +1 Ímpeto. "
        : "20 natural · Ímpeto no limite. ";
    }

    if (op.techniqueId) {
      const art = draft.techniques.find((t) => t.id === op.techniqueId);
      if (!art) throw Error("Técnica não registrada.");
      const grade = techniqueGradeIndex(art.grade);
      if (grade === 4)
        commitGradeVApex(s, {
          kind: "technique",
          sourceId: op.id,
          label: art.name,
        });

      if (art.matrix === "Corrupto" && grade >= 0) {
        if (!draft.corruption.enabled)
          throw Error("A matriz Corrupta exige a Marca.");
        const natural = op.diceResults?.length
          ? op.selection === "menor"
            ? Math.min(...op.diceResults)
            : Math.max(...op.diceResults)
          : 0;
        if (grade <= 1 && op.succeeded === undefined)
          throw Error(
            "Registre o resultado do ataque antes de resolver a técnica.",
          );
        const risk = corruptionMatrixRisk(grade, op.succeeded ?? true, natural);
        next.corruption = {
          ...draft.corruption,
          charge: clamp(draft.corruption.charge + risk.charge, 10),
        };
        next.combat = {
          ...draft.combat!,
          temporaryCharges: clamp(
            (draft.combat?.temporaryCharges ?? 0) + risk.temporary,
            10,
          ),
        };
        markDebt = risk.life;
        const addedTemporary =
          next.combat.temporaryCharges - (draft.combat?.temporaryCharges ?? 0);
        s.mark = {
          ...s.mark,
          matrixTemporary: Math.min(
            next.combat.temporaryCharges,
            (s.mark?.matrixTemporary ?? 0) + Math.max(0, addedTemporary),
          ),
        };
        const dc = characterControlDC({ ...next, combatState: s }, true);
        riskText += `Risco da matriz: +${risk.temporary} temporárias, +${risk.charge} efetiva. ${next.corruption.charge === 10 ? "Ruptura: Controle CD 24." : risk.immediateControl ? `Faça um Controle imediato CD ${dc}${risk.disadvantage ? " com Desvantagem" : ""}.` : risk.endOfTurnControl ? `Faça um Controle CD ${dc} no fim do turno.` : "O desgaste já foi aplicado."} `;
      }
    }
    if (op.invocationId) {
      const invocation = draft.invocations.find(
        (entry) => entry.id === op.invocationId,
      );
      const unit = s.summons?.[op.invocationId];
      if (!invocation || !unit?.active)
        throw Error("Chame a invocação antes de comandar.");
      if (op.kind === "ability" && invocation.ability.karma !== undefined)
        cost = invocation.ability.karma;
      if (
        (invocationSceneDue(unit) || invocationCycle(unit).due) &&
        invocationMaintenance(draft, invocation) > 0
      )
        throw Error("Pague a manutenção do ciclo ou dispense a invocação.");
    }
    const divinePayment = payDivineDiscount(next, s, op, cost);
    next.divine = divinePayment.divine;
    s.currentDivinePoints = divinePayment.divine.divinePoints;
    cost = divinePayment.karma;
    if (availableKarma(s) < cost) throw Error("Karma insuficiente.");
    s.currentKarma -= cost;
    if (markDebt) {
      const tolerance =
        draft.race === "Demônio" &&
        getFinalRacialStage(draft.stage) >= 2 &&
        s.mark?.demonDebtRound !== s.round;
      const paid = settleMarkDebt(
        markDebt,
        { karma: op.debtKarma, shield: op.debtShield },
        availableKarma(s),
        s.tempShield,
        tolerance ? 2 : 0,
      );
      s.currentKarma -= paid.karma;
      cost += paid.karma;
      s.tempShield -= paid.shield;
      s.currentLife = Math.max(0, s.currentLife - paid.life);
      if (paid.prevented) s.mark = { ...s.mark, demonDebtRound: s.round };
      riskText += `Dívida da Marca: ${paid.karma} Karma, ${paid.shield} Escudo, ${paid.life} Vida${paid.prevented ? " (Tolerância racial aplicada)" : ""}. `;
    }
    Object.assign(event, {
      kind: op.kind,
      karmaSpent: cost,
      rollFormula: op.rollFormula,
      diceResults: op.diceResults,
      total: op.total,
      details:
        `${riskText}${op.details ?? ""} Karma restante: ${s.currentKarma}/${max.karma}.`.trim(),
    });
  }
  if (op.type === "execute" || op.type === "spectacle")
    event.visual = visualFromRoll(
      op.rollFormula,
      op.diceResults,
      op.total,
      op.selection,
    );
  if (op.type === "spectacle")
    Object.assign(event, {
      kind: "attack",
      rollFormula: op.rollFormula,
      diceResults: op.diceResults,
      total: op.total,
      details: op.details,
    });
  if (op.type === "phase") {
    const known = s.bossPhases?.[op.phase.bossKey];
    if (
      known &&
      (known.order > op.phase.order ||
        (known.order === op.phase.order && !known.pending && op.phase.pending))
    )
      return draft;
    const entries = Object.entries({
      ...s.bossPhases,
      [op.phase.bossKey]: op.phase,
    }).slice(-20);
    s.bossPhases = Object.fromEntries(entries);
    event.kind = "ability";
    event.visual = op.phase;
    event.details = op.phase.defense;
  }
  if (op.type === "armRune") {
    const rune = karmicRunes.find((entry) => entry.id === op.runeId);
    if (!rune) throw Error("Runa desconhecida.");
    const inscriptions = s.runes ?? [];
    const error = runeInscriptionError(draft, s, rune, op.weaponId);
    if (error) throw Error(error);
    s.runes = [
      ...inscriptions,
      { id: op.id, runeId: rune.id, weaponId: op.weaponId },
    ];
    event.kind = "ability";
    event.details = `${runeInscriptionAction(draft, rune)} · ${rune.retained} Karma retidos. ${rune.grade === "V" ? "A inscrição não consome o Ápice. Registre o primeiro benefício antes de aplicar a passiva de Grau V. " : ""}${rune.passive}`;
  }
  if (op.type === "runeBenefit") {
    const inscription = s.runes?.find(
      (entry) => entry.id === op.inscriptionId && !entry.spent,
    );
    const rune = karmicRunes.find((entry) => entry.id === inscription?.runeId);
    if (!inscription || !rune || techniqueGradeIndex(rune.grade) !== 4)
      throw Error("Escolha uma Runa de Grau V armada.");
    commitGradeVApex(s, {
      kind: "rune",
      sourceId: inscription.id,
      label: rune.name,
    });
    event.kind = "ability";
    event.details = `Ápice da cena vinculado a ${rune.name}. A passiva e o Estouro desta inscrição compartilham o mesmo Ápice.`;
  }
  if (op.type === "gradeVApex") {
    commitGradeVApex(s, { kind: "other", sourceId: op.id, label: op.label });
    event.kind = "ability";
    event.details = `Ápice de Grau V da cena comprometido: ${op.label}. Resolva ação, custos e demais requisitos da fonte em mesa.`;
  }
  if (op.type === "interceptRune") {
    if (!hasVectorInterception(draft))
      throw Error(
        "Registre Sobrescrita de Vetor entre suas habilidades de Escriba.",
      );
    if (op.referenceKind === "cd" && op.hostilePartial)
      throw Error("Uma CD não concede Acerto Parcial à Sobrescrita.");
    if (
      !Number.isFinite(op.reference) ||
      !Number.isFinite(op.testTotal) ||
      !Number.isInteger(op.damageBeforeMitigation) ||
      op.damageBeforeMitigation < 0
    )
      throw Error(
        "Informe o ataque ou CD e o dano elegível antes de registrar a Sobrescrita.",
      );
    const success = op.testTotal >= op.reference;
    if (
      success &&
      (!Number.isInteger(op.mitigationDie) ||
        op.mitigationDie! < 1 ||
        op.mitigationDie! > 8)
    )
      throw Error("O sucesso exige a rolagem de 1d8 da redução.");
    if (s.reactions < 1) throw Error("Reação indisponível.");
    if (availableKarma(s) < 4) throw Error("Karma insuficiente.");
    const intellect = getFinalAttribute(
      draft,
      calculateAutomaticBonuses(draft),
      "Intelecto",
    );
    const reduction = success ? op.mitigationDie! + intellect : 0;
    const remaining = Math.max(0, op.damageBeforeMitigation - reduction);
    const capture = (success && remaining === 0) || op.hostilePartial;
    s.currentKarma -= 4;
    s.reactions -= 1;
    let captureText = "Nenhuma Runa gerada.";
    if (capture && op.runeId !== undefined) {
      const rune = karmicRunes.find((entry) => entry.id === op.runeId);
      const exempt = interceptedRuneSlotExemption(draft);
      const error =
        !rune || techniqueGradeIndex(rune.grade) > 1
          ? "A captura exige uma fórmula conhecida de Grau I ou II."
          : runeInscriptionError(draft, s, rune, op.weaponId, {
              captured: true,
              waivePersonalSlot: exempt,
            });
      if (error)
        captureText = `${error} Nenhuma Runa nasce; os 4 Karma e a Reação permanecem gastos.`;
      else if (rune) {
        s.runes = [
          ...(s.runes ?? []),
          {
            id: op.id,
            runeId: rune.id,
            weaponId: op.weaponId,
            temporary: true,
            personalSlotExempt: exempt,
          },
        ];
        captureText = `${rune.name} capturada sem Karma Retido. Encerre-a no fim do próximo turno do Escriba; a expiração é registrada manualmente.`;
      }
    } else if (capture)
      captureText =
        "Captura disponível, mas nenhuma fórmula e suporte foram declarados. Nenhuma Runa nasce.";
    event.kind = "ability";
    event.karmaSpent = 4;
    event.total = op.testTotal;
    event.details = `Sobrescrita: Intelecto + ${op.skill} ${op.testTotal} contra ${op.referenceKind === "attack" ? "ataque" : "CD"} ${op.reference}: ${success ? "sucesso" : "falha"}. Redução ${reduction}; dano restante ${remaining} antes de Escudo Temporário e Vida. Aplique esse dano separadamente. ${captureText}`;
  }
  if (op.type === "burstRune") {
    const inscription = s.runes?.find(
      (entry) => entry.id === op.inscriptionId && !entry.spent,
    );
    const rune = karmicRunes.find((entry) => entry.id === inscription?.runeId);
    if (!inscription || !rune) throw Error("Runa armada não encontrada.");
    if (!op.disarm && techniqueGradeIndex(rune.grade) === 4)
      commitGradeVApex(s, {
        kind: "rune",
        sourceId: inscription.id,
        label: rune.name,
      });
    const releaseRound =
      draft.className === "Escriba Kármico"
        ? Math.min(99999, s.round + 1)
        : undefined;
    s.runes = s.runes?.map((entry) =>
      entry.id === inscription.id
        ? { ...entry, spent: true, releaseRound }
        : entry,
    );
    const circuit =
      !op.disarm &&
      !inscription.temporary &&
      hasAxiom(draft, 5) &&
      !s.runeBurstUsed;
    if (circuit) s.currentKarma = Math.min(max.karma, s.currentKarma + 3);
    if (!op.disarm) s.runeBurstUsed = true;
    event.kind = "ability";
    event.details = `${op.disarm ? "Runa desarmada sem ativar o Estouro. O Karma retorna no prazo normal." : rune.burst}${circuit ? " Circuito Rúnico Autônomo: +2 na CD ou no acerto e recuperação de até 3 Karma." : ""}`;
  }
  if (op.type === "domain") {
    const d = draft.domains.find(
      (d) => d.name === op.name && d.enabled && d.awakened,
    );
    if (!d) throw Error("Domínio não despertado.");
    if (Object.hasOwn(s.domainRounds, op.name))
      throw Error("Domínio já manifestado nesta cena.");
    const activation = domainActivation(d, hasAwakenedPath(draft));
    if (availableKarma(s) < activation.cost) throw Error("Karma insuficiente.");
    s.currentKarma -= activation.cost;
    s.domainRounds = { ...s.domainRounds, [op.name]: activation.rounds };
    if (op.name === "Velocidade") s.reactions += 1;
    event.karmaSpent = activation.cost;
    event.kind = "ability";
  }
  if (op.type === "elemental" || op.type === "spontaneousBlessing") {
    const result =
      op.type === "elemental"
        ? resolveElementalMove(draft, op)
        : resolveSpontaneousBlessing(draft, s.inCombat, op);
    if (result.cost > availableKarma(s)) throw Error("Karma insuficiente.");
    if (result.reaction && s.reactions < 1) throw Error("Reação indisponível.");
    if (result.apex)
      commitGradeVApex(s, {
        kind: "other",
        sourceId: op.id,
        label: "Açoite Elemental V",
      });
    if (result.reaction) s.reactions -= 1;
    s.currentKarma -= result.cost;
    Object.assign(event, result.roll, {
      kind: "ability",
      karmaSpent: result.cost,
      details: result.details,
    });
  }
  if (op.type === "barrier") {
    if (
      getFinalSkill(
        draft,
        calculateAutomaticBonuses(draft),
        "Canalização de Karma",
      ) < 1
    )
      throw Error("Barreira exige Canalização de Karma 1.");
    const cost = op.reinforced ? 5 : 3,
      bonus = op.reinforced ? 4 : 2;
    if (availableKarma(s) < cost) throw Error("Karma insuficiente.");
    if (s.reactions < 1) throw Error("Reação indisponível.");
    s.currentKarma -= cost;
    s.reactions -= 1;
    event.kind = "ability";
    event.karmaSpent = cost;
    event.details = `Barreira Kármica: +${bonus} CA apenas nesta incidência; CA pessoal de referência ${max.armor + bonus}. Compare antes do dano. Não inclui Esquiva/Bloqueio; contra aliado use a CA dele. A CA permanente não muda.`;
  }
  if (op.type === "mark") applyMarkAction(next, s, op, event);
  if (op.type === "form") {
    // A client opened before 2.2 can still deactivate or activate the full form.
    const roll = op.active
      ? skillRoll(
          draft,
          "Controle da Corrupção",
          "Presença",
          draft.className === "Ocultista" ? 1 : 0,
          undefined,
          randomDice,
          draft.className === "Ocultista" ? 2 : 0,
        )
      : undefined;
    applyMarkAction(
      next,
      s,
      {
        type: "mark",
        operation: op.active ? "activateFull" : "endForm",
        controlTotal: roll?.total,
        dice:
          op.active && draft.corruption.formArchetype === "simbiotico"
            ? randomDice(2, 8)
            : undefined,
        tissueDice:
          op.active && draft.corruption.formTraits?.includes("tecido")
            ? randomDice(2, 6)
            : undefined,
      },
      event,
    );
  }
  if (op.type === "round" && s.round < 99999) {
    s = clearCursedCycles(draft, s, "C3");
    s.cursedTurnClosed = false;
    s.round += 1;
    s.runes = s.runes?.filter(
      (rune) => rune.releaseRound === undefined || rune.releaseRound > s.round,
    );
    s.reactions = (s.domainRounds["Velocidade"] ?? 0) > 1 ? 2 : 1;
    s.domainRounds = Object.fromEntries(
      Object.entries(s.domainRounds).map(([name, rounds]) => [
        name,
        Math.max(0, rounds - 1),
      ]),
    );
    s.activeConditions = s.activeConditions.filter(
      (name) => s.conditionRounds?.[name] !== 1,
    );
    s.conditionPotency = Object.fromEntries(
      Object.entries(s.conditionPotency ?? {}).filter(([name]) =>
        s.activeConditions.includes(name),
      ),
    );
    s.conditionRounds = Object.fromEntries(
      Object.entries(s.conditionRounds ?? {})
        .filter(([, rounds]) => rounds > 1)
        .map(([name, rounds]) => [name, rounds - 1]),
    );
    const active = activeInvocations(draft, s.summons);
    const summons = { ...s.summons };
    const due: string[] = [];
    for (const invocation of s.inCombat ? active : []) {
      const unit = summons[invocation.id];
      const cycle = invocationCycle(unit);
      if (cycle.due || invocationSceneDue(unit)) continue;
      const activeRounds = Math.min(99999, cycle.round + 1);
      let covered = cycle.covered;
      if (activeRounds > covered) {
        const cost = invocationMaintenance(draft, invocation, active[0]?.id);
        if (cost === 0) covered += INVOCATION_CYCLE_LENGTH;
        else due.push(`${invocation.name || "Invocação"} (${cost} Karma)`);
      }
      summons[invocation.id] = {
        ...unit,
        activeRounds,
        explorationPaid: true,
        maintenanceCoveredThrough: covered,
      };
    }
    s.summons = summons;
    event.karmaSpent = 0;
    event.details = due.length
      ? `Manutenção devida: ${due.join(", ")}. Escolha pagar ou dispensar sem Fratura.`.slice(
          0,
          1600,
        )
      : "Rodada avançada.";
    if (next.corruption.enabled || s.mark) advanceMarkTurn(next, s, event);
  }
  if (op.type === "scene") {
    s.cursedTurnClosed = false;
    s.cursedWeapons = Object.fromEntries(
      draft.inventory.flatMap((item) => {
        if (!item.cursedRune) return [];
        const current = s.cursedWeapons?.[item.id];
        const same = current?.runeKey === cursedRuneKey(item.cursedRune);
        const starved =
          curseRulesVersion(item.cursedRune) === 1 &&
          item.cursedRune.conditionIds.includes("C10") &&
          ((s.inCombat && item.quantity > 0 && item.location !== "external") ||
            (same && current?.combatScene)) &&
          !(same && current?.bloodFed);
        return [
          [
            item.id,
            {
              runeKey: cursedRuneKey(item.cursedRune),
              targets: {},
              bloodFed: false,
              combatScene: false,
              dormant: Boolean((same && current?.dormant) || starved),
            },
          ],
        ];
      }),
    );
    s.runes = s.runes?.filter((rune) => !rune.spent && !rune.temporary);
    s.runeBurstUsed = false;
    s.gradeVApex = undefined;
    s.impetus = Math.min(2, impetusLimit(draft));
    s.impetusBloodied = false;
    s.impetusNaturalRound = undefined;
    s.indomitableSurvivalRound = undefined;
    s.summons = Object.fromEntries(
      Object.entries(s.summons ?? {}).map(([id, unit]) => [
        id,
        {
          ...unit,
          maintainedThroughRound: undefined,
          activeRounds: unit.active ? 1 : 0,
          maintenanceCoveredThrough: unit.active ? INVOCATION_CYCLE_LENGTH : 0,
          explorationPaid:
            unit.active &&
            !s.inCombat &&
            draft.invocations.some(
              (invocation) =>
                invocation.id === id &&
                invocationMaintenance(draft, invocation) > 0,
            )
              ? false
              : true,
        },
      ]),
    );
    s.round = 1;
    s.reactions = 1;
    s.domainRounds = {};
    if (next.corruption.enabled || s.mark) resetMarkScene(next, s);
  }
  if (op.type === "rest") {
    s.cursedTurnClosed = false;
    s = {
      ...s,
      summons: Object.fromEntries(
        Object.entries(s.summons ?? {}).map(([id, unit]) => [
          id,
          {
            ...unit,
            active: false,
            activeRounds: 0,
            maintenanceCoveredThrough: 0,
            callOrder: undefined,
            maintainedThroughRound: undefined,
            explorationPaid: undefined,
          },
        ]),
      ),
      runes: [],
      runeBurstUsed: false,
      gradeVApex: undefined,
      cursedWeapons: Object.fromEntries(
        Object.entries(s.cursedWeapons ?? {}).map(([id, unit]) => [
          id,
          { ...unit, targets: {} },
        ]),
      ),
      impetusNaturalRound: undefined,
      indomitableSurvivalRound: undefined,
      impetusBloodied: false,
      inCombat: false,
      currentLife: max.life,
      currentKarma: max.karma,
      tempShield: 0,
      domainRounds: {},
      round: 1,
      reactions: 1,
    };
    next.alchemicalSaturation = 0;
    next.combat = {
      life: s.currentLife,
      karma: s.currentKarma,
      shield: 0,
      round: 1,
      domainRounds: {},
      temporaryCharges: 0,
    };
    resetMarkScene(next, s);
    next.corruption = { ...next.corruption, formBlocked: false };
    event.details =
      "Descanso longo seguro: recursos restaurados e Saturação limpa; Carga de Corrupção e condições exigem suas regras próprias.";
  }
  if (
    ["round", "scene", "rest", "session"].includes(op.type) ||
    (next.divine.runtime?.ritual &&
      (s.currentLife === 0 ||
        s.activeConditions.some((c) =>
          c.toLowerCase().includes("inconsciente"),
        )))
  ) {
    next.divine = advanceDivine(
      next,
      s,
      op.type === "session" ? "scene" : op.type,
    );
    s.currentDivinePoints = next.divine.divinePoints;
  }
  if (
    op.type === "session" &&
    op.operation === "start" &&
    s.session &&
    s.session.id !== op.sessionId
  )
    resetMarkScene(next, s);
  if (next.corruption.enabled || s.mark) reconcileMark(next, s, event);
  if (
    !s.impetusBloodied &&
    before > Math.floor(max.life / 2) &&
    s.currentLife <= Math.floor(max.life / 2)
  ) {
    s.impetusBloodied = true;
    const gained = (s.impetus ?? 0) < impetusLimit(draft);
    if (gained) s.impetus = (s.impetus ?? 0) + 1;
    const triggers = [
      gained && "+1 Ímpeto",
      s.runes?.some(
        (rune) =>
          !rune.spent &&
          karmicRunes.some(
            (entry) => entry.id === rune.runeId && /Berkano/i.test(entry.name),
          ),
      ) && "Confira a Runa Berkano",
      draft.className === "Inventor" && "Confira Pulso Autoral, se registrado",
    ].filter(Boolean);
    event.details =
      `${event.details ?? ""} Metade da Vida: primeiro limiar da cena.${triggers.length ? ` ${triggers.join(" · ")}.` : ""}`
        .trim()
        .slice(0, 2000);
  }
  if (s.currentLife < before && op.type !== "cursedStrike")
    s = clearCursedCycles(draft, s, "C13");
  event.lifeDelta = s.currentLife - before;
  event.karmaDelta = s.currentKarma - karmaBefore;
  event.shieldDelta = s.tempShield - shieldBefore;
  s.lastActionLog = event;
  s.combatFeed = [...s.combatFeed, event].slice(-25);
  s.session = completeCombatSession(prepared.session, op);
  return withLiveState(next, s);
}
