"use client";
import { useState } from "react";
import type { CharacterPayload } from "@/lib/character-model";
import type { MarkAction } from "@/lib/mark-schema";
import {
  corruptedFormState,
  characterControlDC,
  promiseClauses,
} from "@/lib/corrupted-form";
import {
  calculateAutomaticBonuses,
  getFinalSkill,
} from "@/lib/character-rules";
import { liveState, randomDice, skillRoll } from "@/lib/combat-engine";

type Send = (action: MarkAction, title: string) => void;
function form(d: CharacterPayload) {
  return corruptedFormState(
    d,
    getFinalSkill(d, calculateAutomaticBonuses(d), "Controle da Corrupção"),
  );
}
function rollControl(d: CharacterPayload) {
  const occultist = d.className === "Ocultista";
  return skillRoll(
    d,
    "Controle da Corrupção",
    "Presença",
    occultist ? 1 : 0,
    undefined,
    undefined,
    occultist ? 2 : 0,
  ).total;
}
export function FormActivation({
  draft,
  send,
  disabled = false,
}: {
  draft: CharacterPayload;
  send: Send;
  disabled?: boolean;
}) {
  const f = form(draft),
    s = liveState(draft);
  const [payment, setPayment] = useState<"karma" | "temporary">("karma");
  function change(value: string) {
    if (value === "none") {
      send({ type: "mark", operation: "endForm" }, "Encerrar transformação");
      return;
    }
    const full = value === "full";
    send(
      {
        type: "mark",
        operation: full ? "activateFull" : "activatePartial",
        payment: full ? "karma" : payment,
        controlTotal: rollControl(draft),
        dice:
          f.archetype === "simbiotico"
            ? randomDice(full ? 2 : 1, 8)
            : undefined,
        tissueDice:
          full && f.selected.includes("tecido") ? randomDice(2, 6) : undefined,
      },
      full ? "Despertar a Forma Completa" : "Despertar a Tatuagem Abissal",
    );
  }
  return (
    <div className="mark-activation">
      <label>
        Pagamento da Parcial
        <select
          disabled={disabled}
          value={payment}
          onChange={(e) => setPayment(e.target.value as typeof payment)}
        >
          <option value="karma">2 Karma</option>
          <option value="temporary">1 Carga temporária</option>
        </select>
      </label>
      <label>
        Transformação atual
        <select
          disabled={disabled}
          value={f.formStage}
          onChange={(e) => change(e.target.value)}
        >
          <option value="none">Inativa</option>
          <option value="partial" disabled={!f.partialEligible}>
            Fase 2 · Tatuagem Parcial
          </option>
          <option
            disabled={!f.fullEligible || (s.mark?.fullUsed && !f.full)}
            value="full"
          >
            Fase 3 · Forma Completa
          </option>
        </select>
      </label>
      <p>
        {disabled
          ? "Use os controles do encontro conectado."
          : `Movimento e Controle CD ${characterControlDC(draft)}. A Completa custa 4 Karma, uma vez por cena. Ambas duram quatro rodadas, sem manutenção.`}
        {f.active &&
          ` Restam ${Math.max(0, 4 - (draft.corruption.formTurns ?? 0))} rodadas.`}
      </p>
    </div>
  );
}
export function MarkCombatPanel({
  draft,
  send,
  adjust,
  debt,
  setDebt,
}: {
  draft: CharacterPayload;
  send: Send;
  adjust: (delta: number) => void;
  debt: { karma: number; shield: number };
  setDebt: (v: { karma: number; shield: number }) => void;
}) {
  const f = form(draft),
    s = liveState(draft),
    m = s.mark ?? {};
  const [count, setCount] = useState(1),
    [target, setTarget] = useState(""),
    [condition, setCondition] = useState(""),
    [reduced, setReduced] = useState(""),
    [react, setReact] = useState(false),
    [sides, setSides] = useState<NonNullable<MarkAction["sides"]>>("d6"),
    [distance, setDistance] = useState(0),
    [technique, setTechnique] = useState("");
  if (!draft.corruption.enabled) return null;
  const c = draft.corruption;
  const act = (
    operation: MarkAction["operation"],
    title: string,
    values: Partial<MarkAction> = {},
  ) => send({ type: "mark", operation, ...values }, title);
  return (
    <section className="corrupted-form-editor">
      <header>
        <span>MARCA E CORRUPÇÃO</span>
        <h3>{c.charge === 10 ? "Ruptura" : `Carga ${c.charge} de 10`}</h3>
      </header>
      <div className="live-controls">
        {[-1, 1].map((n) => (
          <button key={n} onClick={() => adjust(n)}>
            {n > 0 ? "+1" : "−1"} Carga
          </button>
        ))}
        <span>
          Controle CD {characterControlDC(draft)} · Matriz CD{" "}
          {characterControlDC(draft, true)}
        </span>
      </div>
      {c.charge === 10 ? (
        <button
          onClick={() =>
            act("breakControl", "Retomar o controle", {
              controlTotal: rollControl(draft),
            })
          }
        >
          Testar Ruptura · CD 24
        </button>
      ) : (
        <FormActivation draft={draft} send={send} />
      )}
      <details open={c.charge > 0 && c.charge < 10}>
        <summary>
          Rede de Enxertos · {m.grafts ?? 0}/{f.graftCount}
        </summary>
        <p>
          Cada Enxerto usa a CA do portador sem bônus de escudo físico. Um ponto
          de dano o destrói. Retorno nesta rodada · {m.returnDamage ?? 0}/2.
        </p>
        <div className="live-controls">
          <label>
            Quantidade
            <input
              type="number"
              min={1}
              max={6}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            />
          </label>
          <button
            disabled={count < 1 || count > f.graftCount - (m.destroyed ?? 0)}
            onClick={() =>
              act("extend", "Estender ou reposicionar a rede", { count })
            }
          >
            Estender esta quantidade
          </button>
          <button
            disabled={count < 1 || count > (m.grafts ?? 0)}
            onClick={() => act("destroy", "Enxertos destruídos", { count })}
          >
            Registrar destruição
          </button>
          <button
            disabled={!m.grafts}
            onClick={() => act("retract", "Recolher Enxertos")}
          >
            Recolher rede
          </button>
        </div>
      </details>
      <details>
        <summary>Dívida da próxima técnica corrupta</summary>
        <p>
          Declare parcelas de 2 pontos. O saldo que os recursos escolhidos não
          cobrem recai sobre a Vida.
        </p>
        <div className="mark-activation">
          {(["karma", "shield"] as const).map((key) => (
            <label key={key}>
              {key === "karma" ? "Karma adicional" : "Escudo Temporário"}
              <select
                value={debt[key]}
                onChange={(e) =>
                  setDebt({ ...debt, [key]: Number(e.target.value) })
                }
              >
                {[0, 2, 4, 6].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </details>
      {f.active && f.archetype === "predatorio" && (
        <button
          disabled={m.predatorRound === s.round}
          onClick={() =>
            act("predator", "Dano do golpe predatório", {
              dice: randomDice(1, f.full ? 8 : 4),
            })
          }
        >
          Registrar acerto predatório · +1d{f.full ? 8 : 4}
        </button>
      )}
      {f.full && (
        <details open>
          <summary>Recursos da Forma Completa</summary>
          <div className="mark-activation">
            {(f.archetype === "simbiotico" ||
              f.selected.includes("vascularizacao") ||
              c.promiseClause === "recusa_luto") && (
              <>
                <label>
                  Aliado voluntário alcançado pela rede
                  <input
                    value={target}
                    maxLength={100}
                    onChange={(e) => setTarget(e.target.value)}
                  />
                </label>
                <label>
                  Distância em metros
                  <input
                    type="number"
                    value={distance}
                    min={0}
                    max={15}
                    onChange={(e) => setDistance(Number(e.target.value))}
                  />
                </label>
              </>
            )}
            {(f.archetype === "simbiotico" ||
              c.promiseClause === "ruptura_julgo") && (
              <label>
                Condição, agarrão ou prisão
                <input
                  value={condition}
                  maxLength={100}
                  onChange={(e) => setCondition(e.target.value)}
                />
              </label>
            )}
            {c.promiseClause && (
              <>
                <label>
                  Declaração
                  <select
                    value={react ? "reaction" : "free"}
                    onChange={(e) => setReact(e.target.value === "reaction")}
                  >
                    <option value="free">Ação Livre</option>
                    <option value="reaction">Reação</option>
                  </select>
                </label>
                <button
                  disabled={m.promiseUsed}
                  onClick={() =>
                    act(
                      "promise",
                      promiseClauses[
                        c.promiseClause! as keyof typeof promiseClauses
                      ].name,
                      { reaction: react, condition, target, distance },
                    )
                  }
                >
                  Cumprir {promiseClauses[c.promiseClause].name} · Intrusão
                  imediata
                </button>
              </>
            )}
            {f.archetype === "simbiotico" && (
              <>
                <label>
                  Condição reduzida em caso de falha
                  <input
                    value={reduced}
                    maxLength={100}
                    onChange={(e) => setReduced(e.target.value)}
                  />
                </label>
                <button
                  disabled={m.absorbRound === s.round}
                  onClick={() =>
                    act("absorb", "Absorver Aflição", {
                      condition,
                      target,
                      distance,
                      reducedCondition: reduced,
                      controlTotal: rollControl(draft),
                    })
                  }
                >
                  Absorver aflição pela rede
                </button>
              </>
            )}
            {f.selected.includes("sifao") && (
              <button
                disabled={m.siphonRound === s.round}
                onClick={() => act("siphon", "Sifão de Essência")}
              >
                Confirmar dano ou condição · recuperar 2 Karma
              </button>
            )}
            {f.selected.includes("vascularizacao") && (
              <>
                <label>
                  Escudo a transferir
                  <input
                    type="number"
                    value={count}
                    min={1}
                    max={Math.floor(s.tempShield / 2)}
                    onChange={(e) => setCount(Number(e.target.value))}
                  />
                </label>
                <button
                  disabled={m.transferRound === s.round}
                  onClick={() =>
                    act("transfer", "Vascularização Protetora", {
                      target,
                      distance,
                      count,
                    })
                  }
                >
                  Transferir escudo
                </button>
              </>
            )}
            {(f.archetype === "profetisa" ||
              f.selected.includes("canalizacao")) && (
              <>
                <label>
                  Maior dado-base da técnica
                  <select
                    value={sides}
                    onChange={(e) => setSides(e.target.value as typeof sides)}
                  >
                    {["d4", "d6", "d8", "d10", "d12", "d20"].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <button
                  disabled={m.bonusDieRound === s.round}
                  onClick={() =>
                    act("bonusDie", "Dado adicional da técnica", {
                      sides,
                      dice: randomDice(1, Number(sides.slice(1))),
                    })
                  }
                >
                  Somar um dado ao dano, cura ou escudo
                </button>
              </>
            )}
            {f.selected.includes("foco_parasita") && (
              <>
                <label>
                  Técnica em Concentração
                  <select
                    value={technique}
                    onChange={(e) => setTechnique(e.target.value)}
                  >
                    <option value="">Escolha uma técnica</option>
                    {draft.techniques.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  disabled={!technique}
                  onClick={() =>
                    act("focus", "Foco Parasita", { target: technique })
                  }
                >
                  Atribuir à Marca
                </button>
              </>
            )}
          </div>
        </details>
      )}
      {m.mourningTarget && (
        <button
          onClick={() =>
            act("mourningHealed", "Recusa do Luto · cura confirmada")
          }
        >
          Confirmar que {m.mourningTarget} recebeu cura
        </button>
      )}
    </section>
  );
}
