import {
  ALL_SKILLS,
  ATTRIBUTES,
  CHARACTER_SIZES,
  DOMAIN_NAMES,
  INVOCATION_GRADES,
  PRESENCE_SKILLS,
  createBlankCharacter,
  normalizeEmbeddedImage,
  sizeFromHeight,
  type AttributeName,
  type CharacterPayload,
  type CharacterSize,
  type InvocationGrade,
  type PointValue,
} from "@/lib/character-model";
import {
  calculateAutomaticBonuses,
  calculateDerivedStats,
  getStageIndex,
} from "@/lib/character-rules";
import { canonicalizeBlessings } from "@/lib/divine-blessings";
import { reconcileCursedRuneInscriptions } from "@/lib/cursed-rune-model";
import { communionStats, limitDivinePoints } from "@/lib/divine-points";
export * from "@/lib/character-model";
export function normalizeCharacterPayload(
  payload: Partial<CharacterPayload>,
): CharacterPayload {
  const blank = createBlankCharacter();
  const attributes = Object.fromEntries(
    ATTRIBUTES.map((attribute) => [
      attribute,
      {
        ...blank.attributes[attribute],
        ...(payload.attributes?.[attribute] ?? {}),
      },
    ]),
  ) as Record<AttributeName, PointValue>;
  const skills = Object.fromEntries(
    ALL_SKILLS.map((skill) => [
      skill,
      { ...blank.skills[skill], ...(payload.skills?.[skill] ?? {}) },
    ]),
  );

  const normalized: CharacterPayload = {
    ...blank,
    ...payload,
    version: 1,
    firstMilestoneConfirmed:
      payload.firstMilestoneConfirmed ?? getStageIndex(payload.stage ?? "") > 0,
    classAbilities: (payload.classAbilities ?? []).map(
      (name) =>
        ({
          "Poção Restauradora": "Síntese Alquímica",
          "Torre Mecânica": "Dispositivo Autoral",
          "Leitura Predatória": "Análise Operacional",
          "Bênção Revigorante": "Restauração Revigorante",
        })[name] ?? name,
    ),
    classAmplifications: (payload.classAmplifications ?? []).map(
      (name) =>
        ({
          "Fórmula Concentrada": "Síntese em Lote",
          "Plataforma de Combate": "Engenharia Modular",
        })[name] ?? name,
    ),
    portraitImage: normalizeEmbeddedImage(payload.portraitImage),
    attributes,
    skills,
    allocations: { ...blank.allocations, ...(payload.allocations ?? {}) },
    personalPath: { ...blank.personalPath, ...(payload.personalPath ?? {}) },
    corruption: {
      ...blank.corruption,
      ...(payload.corruption ?? {}),
      promiseText:
        payload.corruption?.promiseText ??
        payload.corruption?.voicePromise ??
        "",
      formStage:
        payload.corruption?.charge === 10
          ? "none"
          : (payload.corruption?.formStage ??
            (payload.corruption?.formActive ? "full" : "none")),
      formActive:
        payload.corruption?.charge !== 10 &&
        (payload.corruption?.formStage
          ? payload.corruption.formStage !== "none"
          : !!payload.corruption?.formActive),
      formBlocked:
        payload.corruption?.charge === 10 || payload.corruption?.formBlocked,
    },
    divine: {
      ...blank.divine,
      ...(payload.divine ?? {}),
      divinePoints: limitDivinePoints(
        payload.divine?.divinePoints ?? payload.divine?.favor ?? 0,
      ),
      favor: undefined,
      blessings: Array.isArray(payload.divine?.blessings)
        ? payload.divine.blessings
        : undefined,
    },
    elemental: {
      ...blank.elemental,
      ...(payload.elemental ?? {}),
      notes: payload.elemental
        ? (payload.elemental.notes ?? "")
        : (payload.elementNotes ?? ""),
      subBendings: payload.elemental?.subBendings ?? [],
    },
    domains: payload.domains?.length
      ? DOMAIN_NAMES.map((name) => ({
          ...blank.domains.find((domain) => domain.name === name)!,
          ...(payload.domains?.find((domain) => domain.name === name) ?? {}),
          name,
          refinements: [
            ...new Set(
              payload.domains?.find((domain) => domain.name === name)
                ?.refinements ?? [],
            ),
          ],
        }))
      : blank.domains,
    workshopDevices: payload.workshopDevices ?? [],
    techniques: (payload.techniques ?? []).map((technique) =>
      PRESENCE_SKILLS.includes(technique.skill)
        ? { ...technique, attribute: "Presença" }
        : technique,
    ),
    invocations: (payload.invocations ?? []).slice(0, 10).map((invocation) => {
      const isCorvo =
        invocation.name?.trim().toLowerCase() === "corvo branco" &&
        invocation.ability?.name?.trim().toLowerCase() ===
          "exoesqueleto de armas brancas";
      return {
        id: invocation.id ?? "",
        name: invocation.name ?? "",
        image: normalizeEmbeddedImage(invocation.image),
        nature: invocation.nature ?? "",
        desire: invocation.desire ?? "",
        service: invocation.service ?? "",
        limit: invocation.limit ?? "",
        price: invocation.price ?? "",
        callForm: invocation.callForm ?? "Manifestação",
        sign: invocation.sign ?? "",
        fractures: Math.max(0, Math.min(3, invocation.fractures ?? 0)),
        grade: INVOCATION_GRADES.includes(invocation.grade as InvocationGrade)
          ? invocation.grade
          : "I",
        profile: invocation.profile ?? "Sem ajuste",
        mainAttribute: invocation.mainAttribute ?? "",
        secondaryAttributes: (invocation.secondaryAttributes ?? []).slice(0, 1),
        mainSkills: (invocation.mainSkills ?? []).slice(0, 2),
        weakSkill: invocation.weakSkill ?? "",
        movementType: invocation.movementType ?? "Terrestre",
        senses: invocation.senses ?? "",
        trait: invocation.trait ?? "",
        weakness: invocation.weakness ?? "",
        command: invocation.command ?? "",
        dissipation: invocation.dissipation ?? "",
        ability: {
          ...invocation.ability,
          name: invocation.ability?.name ?? "",
          grade: INVOCATION_GRADES.includes(
            invocation.ability?.grade as InvocationGrade,
          )
            ? invocation.ability.grade
            : "I",
          concept: invocation.ability?.concept ?? "",
          calculation: isCorvo
            ? "6 Karma · 3d8 + Etapa"
            : (invocation.ability?.calculation ?? ""),
          effect: isCorvo
            ? "Causa 3d8 + Etapa de dano cortante e aplica Sangramento conforme o grau do acerto."
            : (invocation.ability?.effect ?? ""),
          ...(isCorvo ? { damage: "3d8", karma: 6, grade: "IV" as const } : {}),
          limits: invocation.ability?.limits ?? "",
        },
      };
    }),
    vows: payload.vows ?? [],
    sharing: {
      enabled: payload.sharing?.enabled === true,
      token:
        typeof payload.sharing?.token === "string" &&
        /^[a-zA-Z0-9-]{12,80}$/.test(payload.sharing.token)
          ? payload.sharing.token
          : "",
    },
    heightCm: payload.heightCm ?? null,
    size:
      typeof payload.heightCm === "number"
        ? sizeFromHeight(payload.heightCm)
        : CHARACTER_SIZES.includes(payload.size as CharacterSize)
          ? payload.size!
          : "Médio",
    inventory: (payload.inventory ?? blank.inventory).map((item) =>
      item.cursedRune && item.cursedRune.rulesVersion === undefined
        ? { ...item, cursedRune: { ...item.cursedRune, rulesVersion: 1 } }
        : item,
    ),
    alchemicalSaturation: Number.isFinite(payload.alchemicalSaturation)
      ? Math.max(0, Math.min(999, Math.floor(payload.alchemicalSaturation!)))
      : 0,
  };
  normalized.divine = canonicalizeBlessings(normalized.divine);
  if (
    payload.divine?.runtime?.initiated === undefined &&
    communionStats(normalized).level > 0
  )
    normalized.divine.runtime = {
      ...normalized.divine.runtime,
      initiated: true,
    };
  const max = calculateDerivedStats(
    normalized,
    calculateAutomaticBonuses(normalized),
  );
  const old = payload.combat,
    live = payload.combatState;
  normalized.combatState = {
    mark: live?.mark,
    currentDivinePoints: normalized.divine.divinePoints,
    session: live?.session,
    summons: live?.summons ?? {},
    runes: live?.runes ?? [],
    runeBurstUsed: live?.runeBurstUsed ?? false,
    gradeVApex: live?.gradeVApex,
    cursedWeapons: live?.cursedWeapons,
    cursedTurnClosed: live?.cursedTurnClosed,
    impetus: live?.impetus,
    impetusBloodied: live?.impetusBloodied,
    impetusNaturalRound: live?.impetusNaturalRound,
    indomitableSurvivalRound: live?.indomitableSurvivalRound,
    conditionRounds: live?.conditionRounds,
    conditionPotency: live?.conditionPotency,
    inCombat: live?.inCombat ?? false,
    currentLife: Math.max(
      0,
      Math.min(max.life, live?.currentLife ?? old?.life ?? max.life),
    ),
    currentKarma: Math.max(
      0,
      Math.min(max.karma, live?.currentKarma ?? old?.karma ?? max.karma),
    ),
    tempShield: Math.max(
      0,
      Math.min(9999, live?.tempShield ?? old?.shield ?? 0),
    ),
    activeConditions: (live?.activeConditions ?? []).slice(0, 20),
    lastActionLog: live?.lastActionLog ?? null,
    combatFeed: (live?.combatFeed ?? []).slice(-25),
    bossPhases: live?.bossPhases ?? {},
    reactions: live?.reactions ?? 1,
    round: live?.round ?? old?.round ?? 1,
    domainRounds: live?.domainRounds ?? old?.domainRounds ?? {},
  };
  return reconcileCursedRuneInscriptions(normalized);
}
