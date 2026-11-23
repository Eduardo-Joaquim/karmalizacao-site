import type { CharacterPayload } from "@/lib/character-model";
import type { LiveCombatState, CombatLog } from "@/lib/combat-types";
import { type MarkAction } from "@/lib/mark-schema";
import {
  characterControlDC,
  corruptedFormState,
  promiseClauses,
} from "@/lib/corrupted-form";
import {
  calculateAutomaticBonuses,
  calculateDerivedStats,
  getFinalAttribute,
  getFinalSkill,
} from "@/lib/character-rules";
import { availableKarma } from "@/lib/karmic-runes";

function clearForm(d: CharacterPayload) {
  d.corruption = {
    ...d.corruption,
    formActive: false,
    formStage: "none",
    formTurns: 0,
  };
}
function note(event: CombatLog, text: string) {
  event.details = [event.details, text].filter(Boolean).join(" ");
}
function rollTotal(dice: number[] | undefined, count: number, sides: number) {
  if (
    !dice ||
    dice.length !== count ||
    dice.some((d) => !Number.isInteger(d) || d < 1 || d > sides)
  )
    throw Error(`Informe a rolagem de ${count}d${sides}.`);
  return dice.reduce((a, b) => a + b, 0);
}
export function resetMarkScene(d: CharacterPayload, s: LiveCombatState) {
  clearForm(d);
  const m = s.mark;
  if (m?.intrinsicShield && m.shieldExpiry && s.tempShield <= m.intrinsicShield)
    s.tempShield = 0;
  s.mark = { matrixTemporary: m?.matrixTemporary };
}
export function advanceMarkTurn(
  d: CharacterPayload,
  s: LiveCombatState,
  event: CombatLog,
) {
  const m = (s.mark = { ...s.mark, returnDamage: 0, destroyed: 0 });
  if (m.mourningTarget) {
    note(
      event,
      `Recusa do Luto: sem cura registrada, ${m.mourningTarget} cai a 0 Vida. Resolva em sua ficha.`,
    );
    delete m.mourningTarget;
  }
  if (m.shieldExpiry !== undefined && s.round >= m.shieldExpiry) {
    if (s.tempShield <= (m.intrinsicShield ?? 0)) s.tempShield = 0;
    delete m.intrinsicShield;
    delete m.shieldExpiry;
  }
  if (m.nextTestThrough !== undefined && s.round > m.nextTestThrough)
    delete m.nextTestThrough;
  if (
    d.corruption.formStage === "partial" ||
    d.corruption.formStage === "full" ||
    d.corruption.formActive
  ) {
    const elapsed = (d.corruption.formTurns ?? 0) + 1;
    if (elapsed >= 4) {
      clearForm(d);
      delete m.focusTechnique;
      note(event, "As quatro rodadas da transformação terminaram.");
    } else d.corruption = { ...d.corruption, formTurns: elapsed };
  }
}
export function reconcileMark(
  d: CharacterPayload,
  s: LiveCombatState,
  event: CombatLog,
) {
  const m = (s.mark = { ...s.mark });
  const charge = d.corruption.charge;
  if (
    !d.corruption.enabled ||
    charge >= 10 ||
    s.currentLife <= 0 ||
    s.activeConditions.some((c) => /inconsciente/i.test(c))
  ) {
    clearForm(d);
    m.grafts = 0;
    delete m.focusTechnique;
    if (d.corruption.enabled && charge >= 10 && !d.corruption.formBlocked) {
      d.corruption = { ...d.corruption, formBlocked: true };
      note(
        event,
        "Ruptura. Recolha os Enxertos e teste Controle CD 24 no início do turno.",
      );
    }
  } else {
    m.grafts = Math.min(
      m.grafts ?? 0,
      charge >= 7 ? 6 : charge >= 4 ? 4 : charge >= 1 ? 2 : 0,
    );
    if (
      (d.corruption.formStage === "partial" && charge < 4) ||
      (d.corruption.formStage === "full" &&
        (charge < 7 || d.corruption.formBlocked))
    ) {
      clearForm(d);
      delete m.focusTechnique;
    }
  }
  m.matrixTemporary = Math.min(
    m.matrixTemporary ?? 0,
    d.combat?.temporaryCharges ?? 0,
  );
}
export function applyMarkAction(
  d: CharacterPayload,
  s: LiveCombatState,
  op: MarkAction,
  event: CombatLog,
) {
  if (!d.corruption.enabled) throw Error("A Marca precisa estar desperta.");
  const m = (s.mark = { ...s.mark });
  const automatic = calculateAutomaticBonuses(d);
  const control = getFinalSkill(d, automatic, "Controle da Corrupção");
  const f = corruptedFormState({ ...d, combatState: s }, control);
  const dc = characterControlDC({ ...d, combatState: s });
  const c = d.corruption;
  const alive =
    s.currentLife > 0 &&
    !s.activeConditions.some((n) => /inconsciente/i.test(n));
  const controlRoll = (difficulty: number) => {
    if (op.controlTotal === undefined)
      throw Error("Informe o resultado do Controle.");
    note(event, `Controle ${op.controlTotal} contra CD ${difficulty}.`);
    return op.controlTotal >= difficulty;
  };
  const requireFull = (id?: string) => {
    if (!f.full || (id && !f.selected.includes(id)))
      throw Error(
        "A Forma Completa e a mutação correspondente precisam estar ativas.",
      );
  };
  const requireAlly = () => {
    if (
      !(m.grafts ?? 0) ||
      !op.target?.trim() ||
      op.distance === undefined ||
      op.distance > 15 ||
      op.distance < 0
    )
      throw Error(
        "Indique um aliado voluntário alcançado pela rede a até 15 m.",
      );
  };
  const operation = op.operation;
  event.kind = "ability";
  if (operation === "breakControl") {
    if (c.charge !== 10) throw Error("O portador precisa estar em Ruptura.");
    if (controlRoll(24)) {
      d.corruption = {
        ...c,
        charge: 7,
        formBlocked: true,
        formActive: false,
        formStage: "none",
        formTurns: 0,
      };
      s.activeConditions = [...new Set([...s.activeConditions, "Exausto"])];
      note(
        event,
        "Controle retomado. Carga 7, Exausto e Forma Completa bloqueada até descanso longo seguro.",
      );
    } else note(event, "A Ruptura continua.");
    return;
  }
  if (operation === "endForm") {
    clearForm(d);
    delete m.focusTechnique;
    note(event, "Forma encerrada. A rede segue sua capacidade própria.");
    return;
  }
  if (operation === "retract") {
    m.grafts = 0;
    return;
  }
  if (!alive || c.charge === 10)
    throw Error("A Marca recolheu a rede e as formas.");
  if (operation === "activatePartial" || operation === "activateFull") {
    const full = operation === "activateFull";
    if (
      (full ? !f.fullEligible : !f.partialEligible) ||
      f.formStage === (full ? "full" : "partial") ||
      (full && m.fullUsed)
    )
      throw Error("Transformação indisponível nesta carga, Etapa ou cena.");
    const temporary = op.payment === "temporary";
    if (full && temporary) throw Error("A Forma Completa exige 4 Karma.");
    const cost = full ? 4 : temporary ? 0 : 2;
    if (availableKarma(s) < cost) throw Error("Karma livre insuficiente.");
    if (temporary && (d.combat?.temporaryCharges ?? 0) >= 10)
      throw Error("As Cargas temporárias já atingiram o limite.");
    const success = controlRoll(dc + Number(temporary));
    let shield = 0;
    if (f.archetype === "simbiotico")
      shield =
        rollTotal(op.dice, full ? 2 : 1, 8) +
        getFinalAttribute(d, automatic, "Presença");
    if (full && f.selected.includes("tecido"))
      shield = Math.max(
        shield,
        rollTotal(op.tissueDice, 2, 6) +
          getFinalAttribute(d, automatic, "Constituição"),
      );
    s.currentKarma -= cost;
    event.karmaSpent = cost;
    d.corruption = {
      ...c,
      formStage: full ? "full" : "partial",
      formActive: true,
      formTurns: 0,
      charge: Math.min(10, c.charge + Number(temporary && !success)),
    };
    if (temporary && success)
      d.combat = {
        life: s.currentLife,
        karma: s.currentKarma,
        shield: s.tempShield,
        round: s.round,
        domainRounds: s.domainRounds,
        ...d.combat,
        temporaryCharges: (d.combat?.temporaryCharges ?? 0) + 1,
      };
    if (full) m.fullUsed = true;
    if (
      shield > s.tempShield ||
      (shield === s.tempShield && m.intrinsicShield)
    ) {
      s.tempShield = shield;
      m.intrinsicShield = shield;
      m.shieldExpiry = s.round + 4;
    }
    if (!success) note(event, "A Voz abre uma Intrusão imediata.");
    note(event, `Forma ${full ? "Completa" : "Parcial"} por quatro rodadas.`);
    return;
  }
  if (operation === "extend") {
    const n = op.count;
    if (n === undefined || n < 1 || n > f.graftCount - (m.destroyed ?? 0))
      throw Error("Quantidade indisponível nesta rodada.");
    m.grafts = n;
    note(event, `${n} Enxertos a até 15 m. Movimento, 0 Karma.`);
    return;
  }
  if (operation === "destroy") {
    const n = op.count ?? 1;
    if (n < 1 || n > (m.grafts ?? 0))
      throw Error("Essa quantidade de Enxertos não está estendida.");
    const damage = Math.max(0, Math.min(n, 2 - (m.returnDamage ?? 0)));
    m.returnDamage = (m.returnDamage ?? 0) + damage;
    m.destroyed = (m.destroyed ?? 0) + n;
    m.grafts = (m.grafts ?? 0) - n;
    s.currentLife = Math.max(0, s.currentLife - damage);
    note(event, `${n} Enxerto(s) destruído(s), ${damage} de dano de retorno.`);
    return;
  }
  if (operation === "mourningHealed") {
    if (!m.mourningTarget) throw Error("Não há aliado sob Recusa do Luto.");
    note(
      event,
      `Cura positiva recebida por ${m.mourningTarget}. A pendência terminou.`,
    );
    delete m.mourningTarget;
    return;
  }
  if (operation === "predator") {
    if (
      !f.active ||
      f.archetype !== "predatorio" ||
      m.predatorRound === s.round
    )
      throw Error("Golpe predatório indisponível nesta rodada.");
    const damage = rollTotal(op.dice, 1, f.full ? 8 : 4);
    m.predatorRound = s.round;
    note(
      event,
      `+${damage} Corrupto antes do parcial, sem multiplicar no crítico.`,
    );
    return;
  }
  if (operation === "promise") {
    requireFull();
    const clause = c.promiseClause;
    if (m.promiseUsed || !clause || !(c.promiseText ?? c.voicePromise).trim())
      throw Error(
        "Registre uma Promessa e uma Cláusula. O limite é um uso por cena.",
      );
    if (op.reaction && s.reactions < 1) throw Error("Reação indisponível.");
    if (clause === "recusa_luto") {
      requireAlly();
      m.mourningTarget = op.target;
    }
    if (clause === "ruptura_julgo") {
      if (!op.condition?.trim())
        throw Error(
          "Nomeie a condição grave, o agarrão ou a prisão que termina.",
        );
      s.activeConditions = s.activeConditions.filter((x) => x !== op.condition);
      s.conditionRounds = { ...s.conditionRounds };
      delete s.conditionRounds[op.condition];
      s.conditionPotency = { ...s.conditionPotency };
      delete s.conditionPotency[op.condition];
    }
    if (op.reaction) s.reactions--;
    m.promiseUsed = true;
    note(
      event,
      `${promiseClauses[clause].name}. ${promiseClauses[clause].effect} Intrusão imediata da Voz.`,
    );
    return;
  }
  if (operation === "absorb") {
    requireFull();
    requireAlly();
    if (
      f.archetype !== "simbiotico" ||
      m.absorbRound === s.round ||
      !op.condition?.trim()
    )
      throw Error(
        "Absorver Aflição exige Simbiótico Pleno, condição e uso disponível.",
      );
    const success = controlRoll(dc);
    if (!success) {
      if (!op.reducedCondition?.trim())
        throw Error("Informe a forma reduzida da condição.");
      s.activeConditions = [
        ...new Set([...s.activeConditions, op.reducedCondition]),
      ];
      s.conditionRounds = { ...s.conditionRounds, [op.reducedCondition]: 1 };
    }
    m.nextTestThrough = s.round + 1;
    m.absorbRound = s.round;
    note(
      event,
      `Retire ${op.condition} de ${op.target}. +1d20 no próximo teste.`,
    );
    return;
  }
  if (operation === "siphon") {
    requireFull("sifao");
    if (m.siphonRound === s.round) throw Error("Sifão já usado nesta rodada.");
    s.currentKarma = Math.min(
      calculateDerivedStats(d, automatic).karma,
      s.currentKarma + 2,
    );
    m.siphonRound = s.round;
    note(event, "Sifão de Essência após dano efetivo ou condição.");
    return;
  }
  if (operation === "transfer") {
    requireFull("vascularizacao");
    requireAlly();
    const amount = op.count ?? 0;
    if (
      m.transferRound === s.round ||
      amount < 1 ||
      amount > Math.floor(s.tempShield / 2)
    )
      throw Error("Transfira até metade do escudo atual, uma vez por rodada.");
    s.tempShield -= amount;
    m.transferRound = s.round;
    note(
      event,
      `${op.target} recebe ${amount} de Escudo Temporário. Registre na ficha do aliado.`,
    );
    return;
  }
  if (operation === "bonusDie") {
    requireFull();
    if (
      (f.archetype !== "profetisa" && !f.selected.includes("canalizacao")) ||
      m.bonusDieRound === s.round ||
      !op.sides
    )
      throw Error("Dado adicional indisponível.");
    const roll = rollTotal(op.dice, 1, Number(op.sides.slice(1)));
    m.bonusDieRound = s.round;
    note(
      event,
      `+${roll} (${op.sides}) ao dano, cura ou escudo da técnica, após o crítico e antes do parcial.`,
    );
    return;
  }
  if (operation === "focus") {
    requireFull("foco_parasita");
    const t = d.techniques.find((t) => t.id === op.target);
    if (!t) throw Error("Escolha a técnica em Concentração.");
    m.focusTechnique = t.id;
    note(
      event,
      `A Marca sustenta ${t.name}. Ferimento Grave ainda exige teste.`,
    );
  }
}
