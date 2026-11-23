import { z } from "zod";
import type { CharacterPayload, DivineState } from "@/lib/character-model";
import type { LiveCombatState } from "@/lib/combat-types";
import {
  calculateAutomaticBonuses,
  getFinalAttribute,
  getFinalSkill,
  getStageIndex,
} from "@/lib/character-rules";
import { availableKarma } from "@/lib/karmic-runes";

export const ritualMolds = [
  "Sentença",
  "Cálice",
  "Arbitragem",
  "Vigília",
] as const;
export const ritualScales = ["Sussurro", "Édito", "Epifania"] as const;
const label = z.string().trim().min(1).max(100);
const total = z.number().int().min(-999).max(9999);
const points = z.number().int().min(0).max(10);
export const divineActionShapes = [
  {
    type: z.literal("divinePoints"),
    delta: z.number().int().min(-10).max(10),
    reason: z.string().max(180).optional(),
    operation: z
      .enum([
        "adjust",
        "offering",
        "pray",
        "rest",
        "source",
        "profanation",
        "repair",
        "jurisdiction",
        "adventure",
      ])
      .optional(),
    source: label.optional(),
    balance: z.number().int().min(0).max(99999).optional(),
    tableCode: z
      .string()
      .min(12)
      .max(80)
      .regex(/^[a-zA-Z0-9-]+$/)
      .optional(),
    prayerTotal: total.optional(),
  },
  {
    type: z.literal("divineRitual"),
    operation: z.enum([
      "start",
      "trigger",
      "end",
      "wing",
      "concordat",
      "liturgy",
    ]),
    mold: z.enum(ritualMolds).optional(),
    scale: z.enum(ritualScales).optional(),
    enhanced: z.boolean().optional(),
    firstPulse: z.boolean().optional(),
    target: label.optional(),
    clause: z.string().trim().max(240).optional(),
    karmaPayment: z.boolean().optional(),
    liturgy: z.number().int().min(0).max(7).optional(),
    paidPD: points.optional(),
    targets: z.array(label).max(6).optional(),
  },
] as const;
const pointAction = z.object(divineActionShapes[0]),
  ritualAction = z.object(divineActionShapes[1]);
export type DivineAction =
  | z.infer<typeof pointAction>
  | z.infer<typeof ritualAction>;
export const divineRuntimeSchema = z.object({
  initiated: z.boolean().optional(),
  profaned: z.boolean().optional(),
  offeringUsed: z.boolean().optional(),
  prayed: z.boolean().optional(),
  sources: z.array(label).max(100).optional(),
  wingUsed: z.boolean().optional(),
  wingEnds: z.number().int().min(1).optional(),
  concordatUsed: z.boolean().optional(),
  epiphanyUsed: z.boolean().optional(),
  ritual: z
    .object({
      mold: z.enum(ritualMolds),
      scale: z.enum(ritualScales),
      clause: z.string().max(240),
      ends: z.number().int().min(1).nullable(),
      enhanced: z.boolean(),
      firstPulse: z.boolean(),
      targets: z.array(label).max(6),
      used: z.array(label).max(100),
      round: z.number().int().min(1),
      centelhas: z.number().int().min(0).max(6),
    })
    .optional(),
});
export type DivineRuntime = z.infer<typeof divineRuntimeSchema>;
export const liturgies = [
  { name: "Presságio", stage: 1, karma: 2, offering: 1 },
  { name: "Prece de Amparo", stage: 1, karma: 3, offering: 1 },
  { name: "Decreto de Sanção", stage: 1, karma: 3, offering: 1 },
  { name: "Vaso de Graça", stage: 2, karma: 4, offering: 1 },
  { name: "Intercessão", stage: 2, karma: 5, offering: 1 },
  { name: "Testemunho Sagrado", stage: 2, karma: 3, offering: 2 },
  { name: "Purificação Litúrgica", stage: 3, karma: 6, offering: 3 },
  { name: "Expulsão", stage: 3, karma: 7, offering: 2 },
];
export const ritualRules = [
  {
    name: "Sentença",
    description:
      "Declare uma transgressão observável. Cada infrator sofre dano Divino uma vez por rodada. Aplique sua Resistência Divina.",
    effects: ["1d8", "2d8", "3d8"],
  },
  {
    name: "Cálice",
    description:
      "Cada Centelha abate 2 Karma (mínimo 0 em ação compatível ou 1 em outra) ou soma 1d6 Divino ao próximo ataque. Até duas por aliado; expiram no fim da cena.",
    effects: ["2 Centelhas", "4 Centelhas", "6 Centelhas"],
  },
  {
    name: "Arbitragem",
    description:
      "Declare uma verdade da Jurisdição. Ao surgir oposição, role Presença + Comunhão contra o controlador ou CD 10 + 2 × Grau.",
    effects: ["6 m", "12 m", "20 m"],
  },
  {
    name: "Vigília",
    description:
      "Cada protegido que cruzar o limiar de metade da Vida ou chegar a 0 recebe cura, estabiliza e encerra uma condição simples. Uma vez por protegido.",
    effects: [
      "2 alvos · 1d8 + PRE",
      "4 alvos · 2d8 + PRE",
      "6 alvos · 3d8 + PRE",
    ],
  },
];
export function limitDivinePoints(value: number) {
  return Math.max(
    0,
    Math.min(10, Number.isFinite(value) ? Math.trunc(value) : 0),
  );
}
export function communionStats(d: CharacterPayload) {
  const auto = calculateAutomaticBonuses(d);
  return {
    level:
      d.divine.enabled && d.divine.expression.includes("Comunhão")
        ? getFinalSkill(d, auto, "Comunhão Divina")
        : 0,
    presence: getFinalAttribute(d, auto, "Presença"),
    stage: Math.max(1, getStageIndex(d.stage)),
  };
}
export function initiateCommunion(
  previous: CharacterPayload,
  next: CharacterPayload,
): CharacterPayload {
  if (
    next.divine.runtime?.initiated ||
    communionStats(next).level < 1 ||
    communionStats(previous).level > 0
  )
    return next;
  const value = limitDivinePoints(Math.max(1, communionStats(next).presence));
  return {
    ...next,
    divine: {
      ...next.divine,
      divinePoints: value,
      runtime: { ...next.divine.runtime, initiated: true },
    },
    combatState: next.combatState
      ? { ...next.combatState, currentDivinePoints: value }
      : undefined,
  };
}
export function mergeDivineRuntime(
  remote: CharacterPayload,
  local: CharacterPayload,
): DivineState {
  const divine = {
    ...local.divine,
    divinePoints: remote.divine.divinePoints,
    runtime: remote.divine.runtime,
  };
  return initiateCommunion(remote, { ...local, divine }).divine;
}
function requireCommunion(d: CharacterPayload) {
  const stats = communionStats(d);
  if (stats.level < 1) throw Error("Exige vínculo ativo e Comunhão Divina 1.");
  return stats;
}
function debit(d: DivineState, n: number) {
  if (d.runtime?.profaned)
    throw Error("Conclua a Reparação antes de gastar PD.");
  if (!Number.isInteger(n) || n < 0 || n > d.divinePoints)
    throw Error("Pontos Divinos insuficientes.");
  d.divinePoints -= n;
}
export function payDivineDiscount(
  d: CharacterPayload,
  s: LiveCombatState,
  op: {
    title: string;
    divineSpend?: number;
    techniqueId?: string;
    devotionCompatible?: boolean;
    invocationId?: string;
  },
  cost: number,
) {
  const divine = {
    ...d.divine,
    divinePoints: s.currentDivinePoints ?? d.divine.divinePoints,
  };
  const healer =
    op.title === "Restauração Revigorante" &&
    d.className === "Curandeiro" &&
    d.classAbilities.includes(op.title) &&
    Boolean(divine.deity.trim() && communionStats(d).level > 0);
  if (healer) cost = 8;
  const spend = op.divineSpend ?? 0;
  if (!spend) return { divine, karma: cost };
  requireCommunion(d);
  const tech = d.techniques.find((t) => t.id === op.techniqueId);
  if (
    op.invocationId ||
    (!healer &&
      tech?.matrix !== "Divino" &&
      !(op.devotionCompatible && tech?.matrix !== "Corrupto"))
  )
    throw Error("A execução precisa ser compatível com a devoção.");
  if (spend > Math.ceil(cost / 2))
    throw Error("O pagamento excede o custo em Karma.");
  debit(divine, spend);
  return { divine, karma: Math.max(0, cost - 2 * spend) };
}
export function applyDivineAction(
  d: CharacterPayload,
  s: LiveCombatState,
  op: DivineAction,
) {
  const { level, presence, stage } = requireCommunion(d);
  const runtime = { ...d.divine.runtime };
  const divine = {
    ...d.divine,
    divinePoints: s.currentDivinePoints ?? d.divine.divinePoints,
    runtime,
  };
  const before = divine.divinePoints;
  let details = "";
  if (op.type === "divinePoints") {
    const operation = op.operation ?? "adjust";
    let gain = op.delta;
    if (operation === "profanation") {
      runtime.profaned = true;
      runtime.ritual = undefined;
      runtime.wingEnds = undefined;
      divine.divinePoints = 0;
      return { divine, details: "Profanação. Reserva zerada até a Reparação." };
    }
    if (operation === "repair") {
      runtime.profaned = false;
      return { divine, details: "Reparação concluída." };
    }
    if (operation === "adventure") {
      runtime.concordatUsed = false;
      return { divine, details: "Início de uma nova aventura." };
    }
    if (runtime.profaned)
      throw Error("Conclua a Reparação antes de usar ou recuperar PD.");
    if (operation === "offering") {
      if (runtime.offeringUsed)
        throw Error("Lei de Oferenda já cumprida nesta cena.");
      runtime.offeringUsed = true;
      gain = 2;
    }
    if (operation === "rest" || operation === "pray") {
      if (operation === "pray" && runtime.prayed)
        throw Error("A oração já ocorreu desde o descanso.");
      runtime.prayed = operation === "pray";
      gain = Math.max(
        1,
        operation === "pray" &&
          op.prayerTotal !== undefined &&
          op.prayerTotal < 15
          ? Math.floor(presence / 2)
          : presence,
      );
    }
    if (operation === "source") {
      const source = op.source?.trim();
      if (!source || op.balance === undefined)
        throw Error("Informe a Fonte e seu saldo disponível na mesa.");
      if (
        runtime.sources?.some(
          (name) =>
            name.normalize("NFKC").toLocaleLowerCase("pt-BR") ===
            source.normalize("NFKC").toLocaleLowerCase("pt-BR"),
        )
      )
        throw Error("Fonte já visitada nesta cena.");
      gain = Math.min(presence, op.balance, 10 - before);
      if (gain <= 0)
        throw Error("A Fonte não pode transferir PD nesta visita.");
      runtime.sources = [...(runtime.sources ?? []), source];
      details = `${source}: restam ${op.balance - gain} PD na Fonte. `;
    }
    if (operation === "jurisdiction") gain = -1;
    if (gain < 0) debit(divine, -gain);
    else divine.divinePoints = limitDivinePoints(before + gain);
    details += `${op.reason ?? "Pontos Divinos"} · ${before} → ${divine.divinePoints} PD.`;
    return { divine, details };
  }
  if (runtime.profaned)
    throw Error(
      "A Profanação bloqueia liturgias de oferenda e Rituais Divinos.",
    );
  if (op.operation === "liturgy") {
    const rite = liturgies[op.liturgy ?? -1];
    if (!rite || stage < rite.stage)
      throw Error("Etapa insuficiente para a liturgia.");
    const rapid = op.liturgy === 6 && op.enhanced;
    const pd = rapid ? 3 : (op.paidPD ?? 0);
    if (pd > Math.ceil(rite.karma / 2))
      throw Error("O pagamento excede o custo da liturgia.");
    const cost = rapid ? 0 : Math.max(0, rite.karma - pd * 2);
    const payment = pd + (op.enhanced && !rapid ? rite.offering : 0);
    if (availableKarma(s) < cost) throw Error("Karma insuficiente.");
    if (op.liturgy === 4 && !s.reactions)
      throw Error("A Intercessão exige sua Reação.");
    debit(divine, payment);
    s.currentKarma -= cost;
    if (op.liturgy === 4) s.reactions -= 1;
    return {
      divine,
      details: `${rite.name} · ${cost} Karma e ${payment} PD${op.enhanced ? " · com oferenda" : ""}.`,
    };
  }
  if (op.operation === "wing" || op.operation === "concordat") {
    const wing = op.operation === "wing";
    if (
      stage < (wing ? 5 : 7) ||
      level < (wing ? 2 : 3) ||
      !divine.pantheon.trim()
    )
      throw Error("Etapa, Comunhão ou panteão insuficiente.");
    if (wing ? runtime.wingUsed : runtime.concordatUsed)
      throw Error(
        wing
          ? "Asa já utilizada nesta cena."
          : "Concordato já utilizado nesta aventura.",
      );
    if (wing && op.karmaPayment) {
      if (availableKarma(s) < 8) throw Error("A Asa exige 8 Karma livres.");
      s.currentKarma -= 8;
    } else debit(divine, wing ? 5 : op.enhanced ? 10 : 8);
    if (wing) {
      runtime.wingUsed = true;
      runtime.wingEnds = s.round + 3;
    } else {
      if (s.gradeVApex) throw Error("O Ápice da cena já foi usado.");
      s.gradeVApex = {
        kind: "other",
        sourceId: "concordato",
        label: "Intervenção do Concordato",
      };
      runtime.concordatUsed = true;
    }
    return {
      divine,
      details: wing
        ? `Manifestação da Asa por três rodadas · ${op.karmaPayment ? "8 Karma" : "5 PD"}.`
        : `Intervenção do Concordato · ${op.enhanced ? 10 : 8} PD · Ápice de Grau V.`,
    };
  }
  if (op.operation === "end") {
    runtime.ritual = undefined;
    return { divine, details: "Ritual encerrado." };
  }
  if (op.operation === "start") {
    if (!op.scale || !op.mold || !op.clause?.trim())
      throw Error("Escolha molde, escala e Cláusula.");
    const i = ritualScales.indexOf(op.scale);
    if (stage < [1, 3, 5][i] || level < [1, 1, 2][i])
      throw Error("Etapa ou Comunhão insuficiente para a escala.");
    if (i === 2 && runtime.epiphanyUsed)
      throw Error("Epifania já celebrada nesta cena.");
    const targetList = [...new Set(op.targets ?? [])];
    if (
      op.mold === "Vigília" &&
      (!targetList.length || targetList.length > 2 + 2 * i)
    )
      throw Error(
        "Registre os protegidos da Vigília dentro do limite da escala.",
      );
    const cost = (op.enhanced ? [3, 6, 10] : [2, 5, 8])[i];
    debit(divine, cost);
    if (i === 2) runtime.epiphanyUsed = true;
    const wholeScene = i === 2 && op.enhanced && !op.firstPulse;
    runtime.ritual = {
      mold: op.mold,
      scale: op.scale,
      clause: op.clause,
      enhanced: !!op.enhanced,
      firstPulse: !!op.firstPulse && !!op.enhanced && i === 2,
      ends: wholeScene
        ? null
        : s.round + [2, 3, 4][i] + Number(i === 1 && op.enhanced),
      targets: targetList,
      used: [],
      round: s.round,
      centelhas: op.mold === "Cálice" ? 2 + 2 * i : 0,
    };
    return {
      divine,
      details: `${op.mold} · ${op.scale} · ${cost} PD. ${op.clause}`,
    };
  }
  const ritual = runtime.ritual;
  if (!ritual || !op.target)
    throw Error("Informe um alvo para o Ritual ativo.");
  const target = op.target;
  const used =
    ritual.mold === "Vigília" ||
    ritual.mold === "Cálice" ||
    ritual.round === s.round
      ? ritual.used
      : [];
  if (ritual.mold === "Vigília" && !ritual.targets.includes(target))
    throw Error("O alvo não recebeu esta Vigília.");
  if (
    ritual.mold === "Cálice"
      ? !ritual.centelhas || used.filter((t) => t === target).length >= 2
      : used.includes(target)
  )
    throw Error("Limite de disparos atingido para este alvo.");
  runtime.ritual = {
    ...ritual,
    used: [...used, target],
    round: s.round,
    firstPulse: false,
    centelhas: Math.max(0, ritual.centelhas - Number(ritual.mold === "Cálice")),
  };
  return {
    divine,
    details: `${ritual.mold} · ${target} · ${ritualRules.find((m) => m.name === ritual.mold)!.effects[ritualScales.indexOf(ritual.scale)]}${ritual.firstPulse ? " · +1 dado de dano/cura no primeiro disparo" : ""}.`,
  };
}
export function advanceDivine(
  d: CharacterPayload,
  s: LiveCombatState,
  operation: string,
) {
  const runtime = { ...d.divine.runtime };
  let value = d.divine.divinePoints;
  if (operation === "rest" || operation === "scene") {
    runtime.ritual = undefined;
    runtime.wingEnds = undefined;
    runtime.offeringUsed = false;
    runtime.wingUsed = false;
    runtime.sources = [];
    runtime.epiphanyUsed = false;
  }
  if (operation === "rest") {
    runtime.prayed = false;
    const { level, presence } = communionStats(d);
    if (level > 0 && !runtime.profaned)
      value = limitDivinePoints(value + Math.max(1, presence));
  }
  if (
    s.currentLife <= 0 ||
    s.activeConditions.some((c) => c.toLowerCase().includes("inconsciente")) ||
    (runtime.ritual?.ends != null && s.round >= runtime.ritual.ends)
  )
    runtime.ritual = undefined;
  if (runtime.wingEnds && s.round >= runtime.wingEnds)
    runtime.wingEnds = undefined;
  return { ...d.divine, runtime, divinePoints: value };
}
