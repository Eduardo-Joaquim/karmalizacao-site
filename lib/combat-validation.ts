import { ELEMENTS } from "@/lib/elemental-maneuvers";
import { markActionShape } from "@/lib/mark-schema";
import { divineActionShapes } from "@/lib/divine-points";
import { phaseNoticeSchema } from "@/lib/combat-visual-schema";
import { z } from "zod";
const num = z.number().int().min(0).max(99999),
  delta = z.number().int().min(-99999).max(99999);
const base = z
  .object({
    id: z
      .string()
      .min(12)
      .max(80)
      .regex(/^[a-zA-Z0-9-]+$/),
    explorationAfterSessionId: z
      .string()
      .min(12)
      .max(80)
      .regex(/^[a-zA-Z0-9-]+$/)
      .optional(),
    combatSessionId: z
      .string()
      .min(12)
      .max(80)
      .regex(/^[a-zA-Z0-9-]+$/)
      .optional(),
    actorName: z.string().min(1).max(120),
    title: z.string().min(1).max(120),
  })
  .strict();
const elemental = base.extend({
  type: z.literal("elemental"),
  element: z.enum(ELEMENTS),
});
const d20s = z.array(z.number().int().min(1).max(20)).min(1).max(100);
const elementalActionSchema = z.discriminatedUnion("move", [
  elemental.extend({
    move: z.literal("lash"),
    grade: z.enum(["I", "II", "III", "IV", "V"]),
    regent: z.enum(["Espírito", "Intelecto"]),
    dice: d20s,
    damageDice: z.array(z.number().int().min(1).max(10)).min(1).max(6),
    target: z
      .object({
        armor: num,
        defenseAttribute: num,
        ignoreCover: z.boolean(),
        burning: z.boolean(),
        extinguish: z.boolean(),
      })
      .strict()
      .optional(),
  }),
  elemental.extend({
    move: z.literal("guard"),
    reinforced: z.boolean(),
    target: z
      .object({
        armor: num,
        attackTotal: delta,
        attackAttribute: num,
        defenseAttribute: num,
        existingBonus: z.union([z.literal(0), z.literal(2), z.literal(4)]),
      })
      .strict()
      .optional(),
  }),
  elemental.extend({
    move: z.literal("attune"),
    style: z.enum(["simples", "imbuída", "intensa"]),
    support: z.enum(["arma", "corpo", "objeto", "técnica"]),
  }),
  elemental.extend({
    move: z.literal("manipulate"),
    kind: z.enum(["cotidiana", "intervenção", "moldagem"]),
    abundant: z.boolean(),
  }),
]);
export const combatActionSchema = z.discriminatedUnion("type", [
  base.extend(markActionShape),
  base.extend(divineActionShapes[0]),
  base.extend(divineActionShapes[1]),
  elementalActionSchema,
  base.extend({
    type: z.literal("spontaneousBlessing"),
    blessingId: z.string().min(1).max(120),
    dc: z.union([z.literal(0), z.literal(12), z.literal(15)]),
    dice: d20s.optional(),
  }),
  base.extend({ type: z.literal("cursedTurnEnd") }),
  base.extend({
    type: z.literal("cursedStrike"),
    weaponId: z
      .string()
      .min(1)
      .max(120)
      .refine(
        (key) => !["__proto__", "prototype", "constructor"].includes(key),
      ),
    targetId: z
      .string()
      .min(1)
      .max(120)
      .refine(
        (key) => !["__proto__", "prototype", "constructor"].includes(key),
      ),
    outcome: z.enum(["Acerto total", "Acerto parcial", "Falha"]),
    selectedNatural: z.number().int().min(1).max(20),
    vector: z.enum(["melee", "ranged"]),
    distance: z.number().finite().min(0).max(99999),
    isolated: z.boolean().optional(),
    flanked: z.boolean().optional(),
    targetDebilitated: z.boolean().optional(),
    movedDistance: z.number().finite().min(0).max(99999).optional(),
    higherGround: z.boolean().optional(),
    targetDamagedBearer: z.boolean().optional(),
    elementalOrArcane: z.boolean().optional(),
    effectiveDamage: num.optional(),
    nearbyAllies: z.number().int().min(0).max(100).optional(),
    targetPresence: num.optional(),
    allyDamagedTarget: z.boolean().optional(),
    sheltered: z.boolean().optional(),
    controlTotal: z.number().int().min(-99999).max(99999).optional(),
    hungerDie: z.number().int().min(1).max(6).optional(),
  }),
  base.extend({
    type: z.literal("cursedWeapon"),
    weaponId: z
      .string()
      .min(1)
      .max(120)
      .refine(
        (key) => !["__proto__", "prototype", "constructor"].includes(key),
      ),
    operation: z.enum(["feed", "torpor", "wake"]),
    controlTotal: z.number().int().min(-99999).max(99999).optional(),
    ritualDC: z.number().int().min(0).max(99999).optional(),
    ritualCompleted: z.boolean().optional(),
  }),
  base.extend({
    type: z.literal("damage"),
    amount: num,
    resistance: num,
    incomingElement: z.string().max(80).optional(),
    primaryDefenses: z.record(z.string().max(40), num).optional(),
    bypassShield: z.boolean().optional(),
  }),
  base.extend({
    type: z.literal("summon"),
    invocationId: z.string().min(1).max(80),
    operation: z.enum([
      "call",
      "maintain",
      "life",
      "dismiss",
      "repair",
      "explore",
    ]),
    delta: delta.optional(),
  }),
  base.extend({ type: z.literal("heal"), amount: num }),
  base.extend({
    type: z.literal("resource"),
    resource: z.enum([
      "karma",
      "life",
      "shield",
      "saturation",
      "charge",
      "reactions",
      "favor",
    ]),
    delta,
  }),
  base.extend({
    type: z.literal("condition"),
    condition: z.string().min(1).max(80),
    remove: z.boolean(),
    rounds: z.number().int().min(1).max(99).optional(),
    attackOutcome: z
      .enum(["Acerto total", "Acerto parcial", "Falha"])
      .optional(),
    potency: z.number().int().min(0).max(99999).optional(),
  }),
  base
    .extend({
      type: z.literal("inventoryUse"),
      itemId: z.string().min(1).max(120),
      location: z.enum(["backpack", "ready", "external"]).optional(),
      equipped: z.boolean().optional(),
      consume: z.number().int().min(1).max(999).optional(),
    })
    .strict(),
  base.extend({
    type: z.literal("execute"),
    debtKarma: z.number().int().min(0).max(6).multipleOf(2).optional(),
    debtShield: z.number().int().min(0).max(6).multipleOf(2).optional(),
    divineSpend: z.number().int().min(0).max(10).optional(),
    devotionCompatible: z.boolean().optional(),
    invocationId: z.string().min(1).max(80).optional(),
    techniqueId: z.string().min(1).max(80).optional(),
    succeeded: z.boolean().optional(),
    impetus: z.boolean().optional(),
    cost: num,
    kind: z.enum(["skill", "attack", "technique", "ability"]),
    selection: z.enum(["maior", "menor"]).optional(),
    rollFormula: z.string().max(120).optional(),
    diceResults: z.array(z.number().int().min(1).max(100)).max(60).optional(),
    total: z.number().finite().min(-99999).max(99999).optional(),
    details: z.string().max(1500).optional(),
  }),
  base.extend({ type: z.literal("phase"), phase: phaseNoticeSchema }),
  base.extend({
    type: z.literal("spectacle"),
    rollFormula: z.string().max(120),
    diceResults: z.array(z.number().int().min(1).max(20)).min(1).max(30),
    total: z.number().finite().min(-99999).max(99999),
    selection: z.enum(["maior", "menor"]),
    details: z.string().max(1500).optional(),
  }),
  base.extend({
    type: z.literal("armRune"),
    runeId: z.number().int().min(1).max(25),
    weaponId: z.string().min(1).max(120).optional(),
  }),
  base.extend({
    type: z.literal("burstRune"),
    inscriptionId: z.string().min(1).max(80),
    disarm: z.boolean().optional(),
  }),
  base.extend({
    type: z.literal("runeBenefit"),
    inscriptionId: z.string().min(1).max(80),
  }),
  base.extend({
    type: z.literal("gradeVApex"),
    label: z.string().min(1).max(120),
  }),
  base.extend({
    type: z.literal("interceptRune"),
    runeId: z.number().int().min(1).max(25).optional(),
    weaponId: z.string().min(1).max(120).optional(),
    referenceKind: z.enum(["attack", "cd"]),
    reference: z.number().int().min(0).max(99999),
    testTotal: z.number().int().min(-99999).max(99999),
    mitigationDie: z.number().int().min(1).max(8).optional(),
    damageBeforeMitigation: num,
    hostilePartial: z.boolean(),
    skill: z.enum(["Tática", "Canalização de Karma"]),
  }),
  base.extend({ type: z.literal("domain"), name: z.string().max(80) }),
  base.extend({ type: z.literal("form"), active: z.boolean() }),
  base.extend({ type: z.literal("barrier"), reinforced: z.boolean() }),
  base.extend({ type: z.literal("indomitableSurvival") }),
  base.extend({
    type: z.literal("round"),
    targetRound: z.number().int().min(2).max(99999).optional(),
    transitionId: z.string().min(1).max(160).optional(),
  }),
  base.extend({
    type: z.literal("session"),
    operation: z.enum(["start", "close"]),
    previousSessionId: z
      .string()
      .min(12)
      .max(80)
      .regex(/^[a-zA-Z0-9-]+$/)
      .optional(),
    sessionId: z
      .string()
      .min(12)
      .max(80)
      .regex(/^[a-zA-Z0-9-]+$/),
  }),
  base.extend({ type: z.literal("scene") }),
  base.extend({ type: z.literal("rest") }),
  base.extend({ type: z.literal("toggle"), active: z.boolean() }),
]);
export const combatRequestSchema = z
  .object({
    id: z
      .string()
      .min(12)
      .max(80)
      .regex(/^[a-zA-Z0-9-]+$/),
    action: combatActionSchema,
  })
  .strict();
