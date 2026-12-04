import { markRuntimeSchema } from "@/lib/mark-schema";
import {
  combatVisualSchema,
  phaseNoticeSchema,
} from "@/lib/combat-visual-schema";
import { divineRuntimeSchema } from "@/lib/divine-points";
import { divineBlessingError } from "@/lib/divine-blessings";
import { invocationAbilityDamageError } from "@/lib/invocation-rules";
import { workshopProfile } from "@/lib/workshop-rules";
import { z } from "zod";
import { ACCEPTED_DAMAGE_TYPES } from "./technique-matrices";
import cursedRunes from "@/data/cursed-runes.json";
import { isCursedRuneWeapon } from "@/lib/cursed-rune-model";

import {
  CHARACTER_SIZES,
  DOMAIN_NAMES,
  INVOCATION_ACTIONS,
  INVOCATION_CALL_FORMS,
  INVOCATION_GRADES,
  INVOCATION_NATURES,
  INVOCATION_PROFILES,
  INVOCATION_RANGES,
  MAX_EMBEDDED_IMAGE_LENGTH,
} from "@/lib/character-data";

const shortText = z.string().max(120);
const longText = (max: number) => z.string().max(max);
const pointValue = z.object({
  base: z.number().int().min(0).max(20),
  bonus: z.number().int().min(0).max(20),
});

const embeddedImage = z
  .string()
  .max(MAX_EMBEDDED_IMAGE_LENGTH)
  .refine(
    (value) =>
      !value ||
      /^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(value),
    "Imagem inválida.",
  );

const allocationsSchema = z.object({
  raceAttributes: z.array(shortText).max(12).default([]),
  raceSkills: z.array(shortText).max(12).default([]),
  humanTraining: shortText.optional(),
  humanSignature: shortText.optional(),
  classAttributes: z.array(shortText).max(12).default([]),
  classSkills: z.array(shortText).max(12).default([]),
  stageAttributes: z.array(shortText).max(20).default([]),
  progressionCommonSkills: z.array(shortText).max(20).default([]),
  progressionEvolutiveSkills: z.array(shortText).max(20).default([]),
  progressionTranscendentalSkills: z.array(shortText).max(10).default([]),
});

const domainSchema = z.object({
  name: z.enum(DOMAIN_NAMES),
  spiritBranch: z.enum(["Onisciência", "Onipotência"]).optional(),
  enabled: z.boolean().default(false),
  marks: z.number().int().min(0).max(3).default(0),
  awakened: z.boolean().default(false),
  refinements: z
    .array(shortText)
    .max(2)
    .default([])
    .transform((values) => [...new Set(values.filter(Boolean))]),
  signal: longText(500).default(""),
  notes: longText(1500).default(""),
});

const personalPathSchema = z.object({
  strictlySelfTaught: z.boolean().optional(),
  axiom: z.number().int().min(1).max(10).optional(),
  branch: z.enum(["independente", "subversao", "emancipacao"]).optional(),
  failedAttempts: z.number().int().min(0).max(999).optional(),
  enabled: z.boolean().default(false),
  name: shortText.default(""),
  signatureTechnique: shortText.default(""),
  identityMarks: z.number().int().min(0).max(5).default(0),
  principle: longText(600).default(""),
  rupture: longText(1500).default(""),
  price: longText(1500).default(""),
});

const corruptionSchema = z.object({
  formName: shortText.optional(),
  formTraits: z
    .array(
      z.enum([
        "carapaca",
        "membros",
        "aceleracao",
        "canalizacao",
        "expansao",
        "tecido",
        "instinto",
        "pele",
        "sifao",
        "foco_parasita",
        "vascularizacao",
        "eco_maldito",
      ]),
    )
    .max(4)
    .optional(),
  formStage: z.enum(["none", "partial", "full"]).optional(),
  formArchetype: z.enum(["predatorio", "profetisa", "simbiotico"]).optional(),
  promiseClause: z
    .enum(["", "ruptura_julgo", "obra_ininterrupta", "recusa_luto"])
    .optional(),
  promiseText: longText(300).optional(),
  signatureTechnique: longText(180).optional(),
  formActive: z.boolean().optional(),
  formBlocked: z.boolean().optional(),
  formTurns: z.number().int().min(0).max(999).optional(),
  formFocus: longText(120).optional(),
  formDamageType: shortText.optional(),
  enabled: z.boolean().default(false),
  charge: z.number().int().min(0).max(10).default(0),
  markName: shortText.default(""),
  voicePromise: longText(600).default(""),
  visibleSign: longText(600).default(""),
  mutation: longText(1000).default(""),
  fissure: longText(1000).default(""),
  formFunction: longText(1000).default(""),
  formLimitation: longText(1000).default(""),
  ruptureIntent: longText(1000).default(""),
});

const blessingGrantSchema = z.object({
  dormant: z.boolean().optional(),
  matrices: z
    .array(z.enum(["Kármico", "Elemental", "Divino", "Marcial", "Corrupto"]))
    .max(5)
    .optional(),
  id: shortText,
  name: shortText.default(""),
  pantheon: shortText.default(""),
  deity: shortText.default(""),
  deityId: shortText.optional(),
  deityEpithet: shortText.default(""),
  grantOrigin: shortText.default(""),
  grantReason: longText(1000).optional(),
  regentAttribute: shortText.default(""),
  tier: shortText.default(""),
  core: longText(800).default(""),
  initialGift: longText(1000).default(""),
  activeManifestation: longText(2500).default(""),
  essentialLimits: longText(1000).default(""),
  precept: longText(600).optional(),
  profanation: longText(600).optional(),
});
const divineSchema = z
  .object({
    deityId: shortText.optional(),
    deityEpithet: shortText.optional(),
    grantOrigin: shortText.optional(),
    grantReason: longText(1000).optional(),
    activeManifestation: longText(2500).optional(),
    blessings: z.array(blessingGrantSchema).max(8).optional(),
    enabled: z.boolean().default(false),
    expression: shortText.default("Bênção"),
    blessingName: shortText.default(""),
    regentAttribute: shortText.default(""),
    core: longText(800).default(""),
    initialGift: longText(1000).default(""),
    essentialLimits: longText(1000).default(""),
    pantheon: shortText.default(""),
    deity: shortText.default(""),
    jurisdictions: longText(600).default(""),
    precept: longText(600).default(""),
    profanation: longText(600).default(""),
    divinePoints: z.number().int().min(0).max(10).optional(),
    favor: z.number().int().min(0).max(10).optional(),
    runtime: divineRuntimeSchema.optional(),
    powerLevel: z.number().int().min(0).max(5).default(0),
    liturgies: longText(2500).default(""),
    miracles: longText(2500).default(""),
  })
  .transform(({ favor, ...divine }) => ({
    ...divine,
    divinePoints: divine.divinePoints ?? favor ?? 0,
  }));

const subBendingSchema = z.object({
  id: shortText,
  name: shortText.default(""),
  parentElement: shortText.default(""),
  concept: longText(700).default(""),
  passive: longText(1000).default(""),
  limits: longText(1000).default(""),
});

const elementalSchema = z.object({
  primaryElement: shortText.optional(),
  controlledElements: z.array(shortText).max(12).default([]),
  masteryLevel: z.number().int().min(0).max(5).default(0),
  manifestation: longText(1000).default(""),
  passive: longText(1000).default(""),
  notes: longText(2500).default(""),
  subBendings: z.array(subBendingSchema).max(20).default([]),
});

const techniqueSchema = z.object({
  effect: longText(2500).optional(),
  matrix: z
    .enum(["Kármico", "Elemental", "Divino", "Marcial", "Corrupto"])
    .optional(),
  damageType: z.enum([...ACCEPTED_DAMAGE_TYPES, "Físico"] as const).optional(),
  lineageCatalyst: shortText.optional(),
  doctrine: shortText.optional(),
  matrixExtras: z.number().min(0).max(999).optional(),
  matrixDiscount: z.number().min(0).max(3).optional(),
  id: shortText,
  name: shortText.default(""),
  concept: longText(800).default(""),
  source: shortText.default(""),
  attribute: shortText.default(""),
  skill: shortText.default(""),
  grade: shortText.default(""),
  action: shortText.default(""),
  range: shortText.default(""),
  targetAreaDuration: longText(500).default(""),
  cost: longText(500).default(""),
  calculation: longText(500).default(""),
  test: longText(600).default(""),
  totalSuccess: longText(1000).default(""),
  partialSuccess: longText(1000).default(""),
  failure: longText(1000).default(""),
  limits: longText(1000).default(""),
  signature: z.boolean().default(false),
});

const itemTacticalBaselineSchema = z.object({
  quantity: z.number().int().min(0).max(999),
  location: z.enum(["ready", "backpack", "external"]).optional(),
  equipped: z.boolean().optional(),
  tacticalRev: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
});

const cursedRuneSchema = z
  .object({
    rulesVersion: z.union([z.literal(1), z.literal(2)]).optional(),
    counterTimeMode: z.enum(["revenge", "charge"]).optional(),
    effectId: z.string().min(1).max(100),
    conditionIds: z
      .array(
        z.enum([
          "C1",
          "C2",
          "C3",
          "C4",
          "C5",
          "C6",
          "C7",
          "C8",
          "C9",
          "C10",
          "C11",
          "C12",
          "C13",
          "C14",
          "C15",
          "C16",
          "C17",
          "C18",
          "C19",
          "C20",
        ]),
      )
      .min(1)
      .max(5),
    damageChoice: z.string().max(12).optional(),
    dcMode: z.enum(["fixed", "scaled"]),
    isolationMode: z.enum(["isolated", "flanked"]).optional(),
    tributeMode: z.enum(["life", "wounded"]).optional(),
    hungerPenalty: z.enum(["damage", "temporaryCharge"]).optional(),
    name: z.string().trim().max(100).optional(),
  })
  .superRefine((rune, ctx) => {
    const ids = new Set(rune.conditionIds);
    const version = rune.rulesVersion ?? 1;
    if (
      (version === 1 &&
        rune.conditionIds.some((id) => Number(id.slice(1)) > 10)) ||
      (version === 2 &&
        ((ids.has("C13") && (ids.has("C3") || ids.has("C4"))) ||
          (ids.has("C5") && ids.has("C14")) ||
          (ids.has("C7") && ids.has("C16"))))
    )
      ctx.addIssue({
        code: "custom",
        path: ["conditionIds"],
        message: "Condições incompatíveis com esta gravação.",
      });
    if (
      version === 2 &&
      (rune.tributeMode === "wounded" ||
        rune.hungerPenalty === "temporaryCharge")
    )
      ctx.addIssue({
        code: "custom",
        message:
          "Novas gravações usam Dízimo de 4 Vida e Fome de 1d6 Corrupto.",
      });
    if (version === 2 && ids.has("C10") && !rune.counterTimeMode)
      ctx.addIssue({
        code: "custom",
        path: ["counterTimeMode"],
        message: "Escolha Vingança ou Investida.",
      });
    if (
      ids.size !== rune.conditionIds.length ||
      (ids.has("C1") && ids.has("C2")) ||
      (ids.has("C3") && ids.has("C4"))
    )
      ctx.addIssue({
        code: "custom",
        path: ["conditionIds"],
        message:
          "Escolha condições distintas e compatíveis; C3 e C4 são alternativas.",
      });
    const effect = cursedRunes.effects.find(
      (entry) => entry.id === rune.effectId,
    );
    if (!effect)
      ctx.addIssue({
        code: "custom",
        path: ["effectId"],
        message: "Efeito de maldição desconhecido.",
      });
    if (
      effect?.fixedComposition &&
      (version !== 2 ||
        (effect.defaultConditions ?? []).length !== ids.size ||
        !(effect.defaultConditions ?? []).every((id) =>
          ids.has(id as (typeof rune.conditionIds)[number]),
        ) ||
        (rune.damageChoice !== undefined &&
          rune.damageChoice !== effect.damageOverride))
    )
      ctx.addIssue({
        code: "custom",
        path: ["conditionIds"],
        message: "Esta fórmula conserva suas condições e seu dano oficiais.",
      });
    if (
      effect?.example &&
      ((effect.defaultConditions ?? []).length !== ids.size ||
        !(effect.defaultConditions ?? []).every((id) =>
          ids.has(id as (typeof rune.conditionIds)[number]),
        ) ||
        (version === 1 && rune.dcMode !== "fixed") ||
        (rune.damageChoice && rune.damageChoice !== effect.damageOverride))
    )
      ctx.addIssue({
        code: "custom",
        path: ["conditionIds"],
        message: "O exemplo Deus Selvagem usa C1 + C4 + C5 e dano 2d6.",
      });
    if (
      effect?.minimumConditions &&
      rune.conditionIds.length < effect.minimumConditions
    )
      ctx.addIssue({
        code: "custom",
        path: ["conditionIds"],
        message: "Este efeito exige mais condições de despertar.",
      });
    const tier = cursedRunes.powerLevels.find(
      (entry) => entry.conditions === rune.conditionIds.length,
    );
    if (
      rune.damageChoice &&
      tier &&
      ![tier.damage, ...tier.alternatives].includes(rune.damageChoice)
    )
      ctx.addIssue({
        code: "custom",
        path: ["damageChoice"],
        message: "Dado de dano incompatível com o número de condições.",
      });
  });

const inventoryItemSchema = z.object({
  cursedRune: cursedRuneSchema.optional(),
  tacticalRev: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).default(0),
  catalogId: shortText.optional(),
  category: z
    .enum(["weapon", "armor", "shield", "ammo", "focus", "gear"])
    .optional(),
  equipped: z.boolean().optional(),
  location: z.enum(["ready", "backpack", "external"]).optional(),
  armorClass: z.number().finite().min(0).max(20).optional(),
  agilityCap: z.number().finite().min(0).max(99).optional(),
  minStrength: z.number().int().min(0).max(20).optional(),
  movementPenalty: z.number().finite().min(0).max(20).optional(),
  id: shortText,
  name: shortText.default(""),
  quantity: z.number().int().min(0).max(999).default(1),
  spaces: z.number().finite().min(0).max(9999).default(1),
  notes: longText(500).default(""),
});

const invocationAbilitySchema = z.object({
  action: z.enum(INVOCATION_ACTIONS).optional(),
  karma: z.number().int().min(0).max(99).optional(),
  range: z.enum(INVOCATION_RANGES).optional(),
  damage: z
    .string()
    .regex(/^\d{1,2}d(?:4|6|8|10|12)$/)
    .optional(),
  name: shortText.default(""),
  grade: z.enum(INVOCATION_GRADES).default("I"),
  concept: longText(1000).default(""),
  calculation: longText(1000).default(""),
  effect: longText(1500).default(""),
  limits: longText(1500).default(""),
});

const invocationSchema = z.object({
  id: shortText,
  name: shortText.default(""),
  image: embeddedImage.default(""),
  nature: z.union([z.enum(INVOCATION_NATURES), shortText]).default(""),
  desire: longText(1000).default(""),
  service: longText(1000).default(""),
  limit: longText(1000).default(""),
  price: longText(1000).default(""),
  callForm: z.enum(INVOCATION_CALL_FORMS).default("Manifestação"),
  sign: longText(700).default(""),
  fractures: z.number().int().min(0).max(3).default(0),
  grade: z.enum(INVOCATION_GRADES).default("I"),
  profile: z.enum(INVOCATION_PROFILES).default("Sem ajuste"),
  mainAttribute: shortText.default(""),
  // Aceita até dois valores de fichas antigas e conserva apenas o primeiro.
  secondaryAttributes: z
    .array(shortText)
    .max(2)
    .transform((attributes) => attributes.slice(0, 1))
    .default([]),
  mainSkills: z.array(shortText).max(2).default([]),
  weakSkill: shortText.default(""),
  movementType: shortText.default("Terrestre"),
  senses: longText(700).default(""),
  trait: longText(700).default(""),
  weakness: longText(1000).default(""),
  command: longText(1000).default(""),
  dissipation: longText(1000).default(""),
  ability: invocationAbilitySchema,
});

const sharingSchema = z.object({
  enabled: z.boolean().default(false),
  token: z
    .string()
    .max(80)
    .regex(/^$|^[a-zA-Z0-9-]{12,80}$/)
    .default(""),
});

const vowSchema = z.object({
  id: shortText,
  name: shortText,
  kind: z.enum(["personal", "mutual", "sacrifice"]),
  weight: z.number().int().min(1).max(5),
  restriction: longText(1500),
  benefit: longText(1500),
  trigger: longText(1000),
  duration: longText(500),
  breach: longText(1500),
  approved: z.boolean(),
  status: z.enum(["draft", "sealed", "spent", "broken", "completed"]),
  targetSkill: shortText,
  sacrifices: z
    .array(
      z.object({ skill: shortText, points: z.number().int().min(1).max(2) }),
    )
    .max(4),
});

export const combatLogSchema = z.object({
  id: z
    .string()
    .min(12)
    .max(80)
    .regex(/^[a-zA-Z0-9-]+$/),
  timestamp: z.string().datetime(),
  actorName: shortText,
  kind: z.enum([
    "skill",
    "attack",
    "technique",
    "ability",
    "damage",
    "heal",
    "resource",
  ]),
  title: shortText,
  rollFormula: shortText.optional(),
  diceResults: z.array(z.number().int().min(1).max(100)).max(60).optional(),
  total: z.number().finite().min(-99999).max(99999).optional(),
  visual: combatVisualSchema.optional(),
  karmaDelta: z.number().int().min(-99999).max(99999).optional(),
  shieldDelta: z.number().int().min(-9999).max(9999).optional(),
  inventoryItemId: shortText.optional(),
  karmaSpent: z.number().int().min(0).max(99999).optional(),
  lifeDelta: z.number().int().min(-99999).max(99999).optional(),
  details: longText(2000).optional(),
});
export const liveCombatSchema = z.object({
  mark: markRuntimeSchema.optional(),
  currentDivinePoints: z.number().int().min(0).max(10).optional(),
  session: z
    .object({
      id: z.string().min(1).max(80),
      status: z.enum(["active", "closed"]),
      round: z.number().int().min(1).max(99999),
      lastRoundTransitionId: z.string().min(1).max(160).optional(),
      appliedActionIds: z.array(z.string().min(1).max(80)),
      retiredSessionIds: z.array(z.string().min(1).max(80)),
      legacy: z.boolean().optional(),
    })
    .optional(),
  runes: z
    .array(
      z.object({
        id: shortText,
        runeId: z.number().int().min(1).max(25),
        weaponId: shortText.optional(),
        spent: z.boolean().optional(),
        releaseRound: z.number().int().min(1).max(99999).optional(),
        temporary: z.boolean().optional(),
        personalSlotExempt: z.boolean().optional(),
      }),
    )
    .max(100)
    .optional(),
  runeBurstUsed: z.boolean().optional(),
  gradeVApex: z
    .object({
      kind: z.enum(["rune", "technique", "other"]),
      sourceId: shortText,
      label: shortText.optional(),
    })
    .optional(),
  cursedTurnClosed: z.boolean().optional(),
  cursedWeapons: z
    .record(
      z
        .string()
        .min(1)
        .max(120)
        .refine(
          (key) => !["__proto__", "prototype", "constructor"].includes(key),
        ),
      z.object({
        runeKey: z.string().max(1200).optional(),
        targets: z.record(
          z
            .string()
            .min(1)
            .max(120)
            .refine(
              (key) => !["__proto__", "prototype", "constructor"].includes(key),
            ),
          z.object({
            marks: z.number().int().min(0).max(4),
            hasTotal: z.boolean(),
          }),
        ),
        lastTargetId: z
          .string()
          .min(1)
          .max(120)
          .refine(
            (key) => !["__proto__", "prototype", "constructor"].includes(key),
          )
          .optional(),
        bloodFed: z.boolean().optional(),
        dormant: z.boolean().optional(),
        combatScene: z.boolean().optional(),
      }),
    )
    .optional(),
  summons: z
    .record(
      z.string().max(80),
      z.object({
        life: z.number().int().min(0).max(99999),
        active: z.boolean(),
        fractures: z.number().int().min(0).max(3).optional(),
        maintainedThroughRound: z.number().int().min(1).max(99999).optional(),
        callOrder: z.number().int().min(0).max(10).optional(),
        activeRounds: z.number().int().min(0).max(99999).optional(),
        maintenanceCoveredThrough: z
          .number()
          .int()
          .min(0)
          .max(100004)
          .optional(),
        explorationPaid: z.boolean().optional(),
      }),
    )
    .default({}),
  impetus: z.number().int().min(0).max(4).optional(),
  impetusBloodied: z.boolean().optional(),
  impetusNaturalRound: z.number().int().min(1).max(99999).optional(),
  indomitableSurvivalRound: z.number().int().min(1).max(99999).optional(),
  inCombat: z.boolean(),
  currentLife: z.number().int().min(0).max(99999),
  currentKarma: z.number().int().min(0).max(99999),
  tempShield: z.number().int().min(0).max(9999),
  activeConditions: z.array(z.string().min(1).max(80)).max(20),
  conditionPotency: z
    .record(z.string().min(1).max(80), z.number().int().min(0).max(99999))
    .optional(),
  conditionRounds: z
    .record(z.string().min(1).max(80), z.number().int().min(1).max(99))
    .optional(),
  lastActionLog: combatLogSchema.nullable(),
  combatFeed: z.array(combatLogSchema).max(25),
  bossPhases: z
    .record(z.string().max(80), phaseNoticeSchema)
    .refine((v) => Object.keys(v).length <= 20)
    .optional(),
  reactions: z.number().int().min(0).max(10).default(1),
  round: z.number().int().min(1).max(99999).default(1),
  domainRounds: z
    .partialRecord(z.enum(DOMAIN_NAMES), z.number().int().min(0).max(6))
    .default({}),
});

export const characterPayloadSchema = z.object({
  version: z.literal(1),
  combatState: liveCombatSchema.optional(),
  combat: z
    .object({
      life: z.number().int().min(0).max(99999),
      karma: z.number().int().min(0).max(99999),
      shield: z.number().int().min(0).max(9999),
      temporaryCharges: z.number().int().min(0).max(10),
      round: z.number().int().min(1).max(99999),
      domainRounds: z.partialRecord(
        z.enum(DOMAIN_NAMES),
        z.number().int().min(0).max(6),
      ),
    })
    .optional(),
  name: z.string().trim().min(1).max(80),
  portraitImage: embeddedImage.optional(),
  pronouns: shortText,
  heightCm: z.number().finite().min(30).max(1000).nullable().optional(),
  size: z.enum(CHARACTER_SIZES).optional(),
  concept: longText(600),
  origin: shortText,
  race: shortText,
  className: shortText,
  path: shortText,
  stage: shortText,
  firstMilestoneConfirmed: z.boolean().optional(),
  commonLanguage: shortText,
  bond: longText(500),
  affinity: shortText,
  elementNotes: longText(2500),
  attributes: z.record(z.string(), pointValue),
  skills: z.record(z.string(), pointValue),
  equipment: longText(6000),
  notes: longText(8000),
  allocations: allocationsSchema.optional(),
  racialCustomization: longText(1000).optional(),
  classAbilities: z.array(shortText).max(3).optional(),
  classAmplifications: z.array(shortText).max(2).optional(),
  domains: z.array(domainSchema).max(6).optional(),
  personalPath: personalPathSchema.optional(),
  corruption: corruptionSchema.optional(),
  divine: divineSchema.optional(),
  elemental: elementalSchema.optional(),
  techniques: z.array(techniqueSchema).max(30).optional(),
  invocations: z.array(invocationSchema).max(10).optional(),
  workshopDevices: z
    .array(
      z.object({
        id: shortText,
        name: z.string().trim().min(1).max(80),
        kind: z.enum([
          "Ofensivo",
          "Ferramenta",
          "Manipulação",
          "Emissor de Escudo Cinético",
        ]),
        active: z.boolean(),
      }),
    )
    .max(8)
    .optional(),
  alchemicalSaturation: z.number().int().min(0).max(999).optional(),
  loadModifier: z.number().finite().min(-100).max(200).optional(),
  inventory: z.array(inventoryItemSchema).max(100).optional(),
  vows: z.array(vowSchema).max(20).optional(),
  sharing: sharingSchema.optional(),
});

export const saveCharacterSchema = z
  .object({
    baseRevision: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
    id: z
      .string()
      .min(12)
      .max(80)
      .regex(/^[a-zA-Z0-9-]+$/),
    name: z.string().trim().min(1).max(80),
    payload: characterPayloadSchema.extend({
      inventory: z
        .array(
          inventoryItemSchema.extend({
            _clientBase: itemTacticalBaselineSchema.optional(),
          }),
        )
        .max(100)
        .optional(),
    }),
  })
  .superRefine(({ payload }, ctx) => {
    for (const [index, item] of (payload.inventory ?? []).entries()) {
      if (item.cursedRune && (!isCursedRuneWeapon(item) || item.quantity > 1))
        ctx.addIssue({
          code: "custom",
          path: ["payload", "inventory", index, "cursedRune"],
          message:
            "A maldição exige uma arma individual; separe as unidades antes de selar.",
        });
    }
    for (const [index, invocation] of (payload.invocations ?? []).entries()) {
      if (!invocation.ability.damage) continue;
      const error = invocationAbilityDamageError(invocation);
      if (error)
        ctx.addIssue({
          code: "custom",
          message: error,
          path: ["payload", "invocations", index, "ability", "damage"],
        });
    }
    const devices = payload.workshopDevices ?? [];
    const profile = workshopProfile(payload.stage);
    if (
      payload.className === "Inventor" &&
      (devices.length > profile.prepared ||
        devices.filter((device) => device.active).length > profile.active ||
        devices.filter(
          (device) =>
            device.active && device.kind === "Emissor de Escudo Cinético",
        ).length > 1)
    ) {
      ctx.addIssue({
        code: "custom",
        message: "A Oficina ultrapassa o limite de dispositivos da Etapa.",
        path: ["payload", "workshopDevices"],
      });
    }
    if (!payload.divine) return;
    const error = divineBlessingError(payload.divine);
    if (error)
      ctx.addIssue({
        code: "custom",
        message: error,
        path: ["payload", "divine"],
      });
  });
