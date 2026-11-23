"use client";
import { useState } from "react";
import type { CharacterPayload } from "@/lib/character-model";
import type { CombatAction } from "@/lib/combat-types";
import { combatId } from "@/lib/combat-id";
import {
  communionStats,
  liturgies,
  ritualMolds,
  ritualRules,
  ritualScales,
  type DivineAction,
} from "@/lib/divine-points";

export function DivineCommunionPanel({
  draft,
  send,
  disabled = false,
}: {
  draft: CharacterPayload;
  send?: (action: CombatAction) => Promise<void>;
  disabled?: boolean;
}) {
  const [notice, setNotice] = useState("");
  const [working, setWorking] = useState(false);
  const [mold, setMold] = useState<(typeof ritualMolds)[number]>("Sentença"),
    [scale, setScale] = useState<(typeof ritualScales)[number]>("Sussurro");
  const [enhanced, setEnhanced] = useState(false),
    [firstPulse, setFirstPulse] = useState(false),
    [clause, setClause] = useState(""),
    [target, setTarget] = useState("");
  const [tableCode, setTableCode] = useState("");
  const [source, setSource] = useState(""),
    [balance, setBalance] = useState(10),
    [prayer, setPrayer] = useState("");
  const [liturgy, setLiturgy] = useState(0),
    [paidPD, setPaidPD] = useState(0),
    [oferenda, setOferenda] = useState(false);
  const [customCost, setCustomCost] = useState(2),
    [actionName, setActionName] = useState("");
  const [discountForm, setDiscountForm] = useState(false);
  const { presence, level, stage } = communionStats(draft),
    d = draft.divine,
    rt = d.runtime ?? {},
    active = rt.ritual,
    rite = liturgies[liturgy];
  async function dispatch(
    op:
      | DivineAction
      | {
          type: "execute";
          cost: number;
          divineSpend: number;
          devotionCompatible: true;
          kind: "ability";
        },
    title: string,
  ) {
    if (!send || working || disabled) return;
    setWorking(true);
    try {
      await send({
        ...op,
        id: combatId(),
        actorName: draft.name || "Devoto",
        title,
      });
      setNotice(title);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Falha ao registrar ação.");
    } finally {
      setWorking(false);
    }
  }
  const change = (
    operation: Extract<DivineAction, { type: "divinePoints" }>["operation"],
    reason: string,
    extra: Partial<Extract<DivineAction, { type: "divinePoints" }>> = {},
  ) =>
    dispatch(
      { type: "divinePoints", operation, delta: 0, reason, ...extra },
      reason,
    );
  const usable = Boolean(send) && !working && !disabled && level > 0;
  return (
    <div className="communion-panel">
      <header>
        <h4>
          Pontos Divinos <strong>{d.divinePoints}/10</strong>
        </h4>
        <p>
          Descanso seguro e oração: até {Math.max(1, presence)} PD. Fonte: até{" "}
          {presence} PD conforme o saldo disponível.
        </p>
        {rt.profaned && (
          <p>Comunhão profanada. A Reparação reabre o fluxo de PD.</p>
        )}
      </header>
      {send && (
        <fieldset disabled={!usable}>
          <legend>Reserva da Comunhão</legend>
          {rt.profaned ? (
            <button
              type="button"
              onClick={() => void change("repair", "Reparação concluída")}
            >
              Registrar Reparação
            </button>
          ) : (
            <>
              <div className="live-controls">
                <button
                  type="button"
                  disabled={d.divinePoints < 1}
                  onClick={() => setDiscountForm(!discountForm)}
                >
                  −1 PD · abater até 2 Karma
                </button>
                <button
                  type="button"
                  disabled={rt.offeringUsed || d.divinePoints === 10}
                  onClick={() =>
                    void change("offering", "Lei de Oferenda", { delta: 2 })
                  }
                >
                  +2 PD · Lei de Oferenda
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void change("rest", "Descanso longo seguro", {
                      delta: Math.min(10, Math.max(1, presence)),
                    })
                  }
                >
                  Recuperar · descanso (+{Math.max(1, presence)} PD)
                </button>
                <button
                  type="button"
                  onClick={() => void change("profanation", "Profanação")}
                >
                  Zerar · Profanação
                </button>
              </div>
              {discountForm && (
                <div className="divine-grid">
                  <label>
                    Ação compatível com a devoção
                    <input
                      maxLength={100}
                      value={actionName}
                      onChange={(e) => setActionName(e.target.value)}
                    />
                  </label>
                  <label>
                    Custo final em Karma
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={customCost}
                      onChange={(e) => setCustomCost(Number(e.target.value))}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={
                      !actionName.trim() || customCost < 1 || !d.divinePoints
                    }
                    onClick={() =>
                      void dispatch(
                        {
                          type: "execute",
                          cost: customCost,
                          kind: "ability",
                          divineSpend: 1,
                          devotionCompatible: true,
                        },
                        actionName.trim(),
                      )
                    }
                  >
                    Pagar 1 PD e {Math.max(0, customCost - 2)} Karma
                  </button>
                </div>
              )}
              <details>
                <summary>Oração, Fonte e Jurisdição</summary>
                <div className="divine-grid">
                  <label>
                    Oração · resultado sob pressão (CD 15)
                    <input
                      type="number"
                      placeholder="Sem pressão"
                      value={prayer}
                      onChange={(e) => setPrayer(e.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={rt.prayed}
                    onClick={() =>
                      void change("pray", "Oração de 1 TE", {
                        prayerTotal: prayer === "" ? undefined : Number(prayer),
                      })
                    }
                  >
                    Concluir oração
                  </button>
                  <label>
                    Fonte compartilhada
                    <input
                      value={source}
                      onChange={(e) => setSource(e.target.value)}
                      maxLength={100}
                    />
                  </label>
                  <label>
                    Saldo inicial da Fonte
                    <input
                      type="number"
                      value={balance}
                      min={0}
                      max={99999}
                      onChange={(e) => setBalance(Number(e.target.value))}
                    />
                  </label>
                  <label>
                    Código privado da mesa (opcional)
                    <input
                      placeholder="12 a 80 letras, números ou hífens"
                      value={tableCode}
                      onChange={(e) => setTableCode(e.target.value.trim())}
                      maxLength={80}
                    />
                    <small>
                      Durante o encontro, a Fonte é compartilhada
                      automaticamente. Fora dele, use o mesmo código nas fichas
                      conectadas.
                    </small>
                  </label>
                  <button
                    type="button"
                    disabled={
                      !source.trim() ||
                      (tableCode !== "" &&
                        !/^[a-zA-Z0-9-]{12,80}$/.test(tableCode)) ||
                      !balance ||
                      presence <= 0 ||
                      d.divinePoints === 10
                    }
                    onClick={() =>
                      void change("source", "Comungar com a Fonte", {
                        source,
                        balance,
                        tableCode: tableCode || undefined,
                      })
                    }
                  >
                    Extrair até{" "}
                    {Math.max(
                      0,
                      Math.min(presence, balance, 10 - d.divinePoints),
                    )}{" "}
                    PD
                  </button>
                  <button
                    type="button"
                    disabled={!d.divinePoints}
                    onClick={() =>
                      void change(
                        "jurisdiction",
                        "Jurisdição · +1d20 ou Ato Menor",
                        { delta: -1 },
                      )
                    }
                  >
                    Invocar Jurisdição · 1 PD
                  </button>
                </div>
              </details>
            </>
          )}
        </fieldset>
      )}
      <details>
        <summary>Os quatro moldes de Ritual Divino</summary>
        <p>
          Sussurro · 2–3 PD · Ação Extra ou Movimento · 10 m · 2 rodadas. Édito
          · 5–6 PD · Principal · 15 m · 3 rodadas. Epifania · 8–10 PD ·
          Principal · cena · 4 rodadas.
        </p>
        <dl>
          {ritualRules.map((r) => (
            <div key={r.name}>
              <dt>{r.name}</dt>
              <dd>
                {r.description} {r.effects.join(" / ")}.
              </dd>
            </div>
          ))}
        </dl>
      </details>
      {send && (
        <fieldset disabled={!usable || rt.profaned}>
          <legend>Cláusula Viva</legend>
          <div className="divine-grid">
            <label>
              Molde
              <select
                value={mold}
                onChange={(e) => setMold(e.target.value as typeof mold)}
              >
                {ritualMolds.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              Escala
              <select
                value={scale}
                onChange={(e) => setScale(e.target.value as typeof scale)}
              >
                {ritualScales.map((r, i) => (
                  <option
                    key={r}
                    disabled={stage < [1, 3, 5][i] || level < [1, 1, 2][i]}
                  >
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Condição observável da Jurisdição
              <input
                maxLength={240}
                value={clause}
                onChange={(e) => setClause(e.target.value)}
              />
            </label>
            <label>
              {mold === "Vigília"
                ? "Protegidos (separados por vírgula)"
                : "Alvo do próximo disparo"}
              <input
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                maxLength={240}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={enhanced}
                onChange={(e) => setEnhanced(e.target.checked)}
              />{" "}
              Oferenda ampliada
            </label>
            {enhanced && scale === "Epifania" && (
              <label>
                <input
                  type="checkbox"
                  checked={firstPulse}
                  onChange={(e) => setFirstPulse(e.target.checked)}
                />{" "}
                +1 dado no primeiro disparo em vez de durar a cena
              </label>
            )}
          </div>
          <button
            type="button"
            disabled={!clause.trim()}
            onClick={() =>
              void dispatch(
                {
                  type: "divineRitual",
                  operation: "start",
                  mold,
                  scale,
                  enhanced,
                  firstPulse,
                  clause,
                  targets:
                    mold === "Vigília"
                      ? target
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean)
                      : undefined,
                },
                `Celebrar ${mold}`,
              )
            }
          >
            Celebrar {mold} ·{" "}
            {(enhanced ? [3, 6, 10] : [2, 5, 8])[ritualScales.indexOf(scale)]}{" "}
            PD
          </button>
          {active && (
            <div>
              <p>
                {active.mold} · {active.scale} · {active.clause} ·{" "}
                {active.ends === null
                  ? "até o fim da cena"
                  : `até a rodada ${active.ends}`}
                .
              </p>
              {active.mold === "Vigília" ? (
                active.targets.map((t) => (
                  <button
                    type="button"
                    key={t}
                    disabled={active.used.includes(t)}
                    onClick={() =>
                      void dispatch(
                        {
                          type: "divineRitual",
                          operation: "trigger",
                          target: t,
                        },
                        `Vigília · ${t}`,
                      )
                    }
                  >
                    Disparar em {t}
                  </button>
                ))
              ) : (
                <button
                  type="button"
                  disabled={!target.trim()}
                  onClick={() =>
                    void dispatch(
                      {
                        type: "divineRitual",
                        operation: "trigger",
                        target: target.trim(),
                      },
                      `Disparo de ${active.mold}`,
                    )
                  }
                >
                  Registrar disparo no alvo
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  void dispatch(
                    { type: "divineRitual", operation: "end" },
                    "Encerrar Ritual",
                  )
                }
              >
                Encerrar Ritual
              </button>
            </div>
          )}
        </fieldset>
      )}
      {send && (
        <details>
          <summary>Liturgias e poderes do panteão</summary>
          <fieldset disabled={!usable || rt.profaned}>
            <label>
              Liturgia
              <select
                value={liturgy}
                onChange={(e) => {
                  setLiturgy(Number(e.target.value));
                  setPaidPD(0);
                  setOferenda(false);
                }}
              >
                {liturgies.map((l, i) => (
                  <option key={l.name} value={i} disabled={stage < l.stage}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              PD para abater o custo
              <select
                value={paidPD}
                onChange={(e) => setPaidPD(Number(e.target.value))}
              >
                {Array.from(
                  { length: Math.ceil(rite.karma / 2) + 1 },
                  (_, i) => (
                    <option key={i} value={i}>
                      {i} PD e {Math.max(0, rite.karma - 2 * i)} Karma
                    </option>
                  ),
                )}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={oferenda}
                onChange={(e) => setOferenda(e.target.checked)}
              />
              {liturgy === 6
                ? "Modo rápido · 3 PD ao todo"
                : `Oferenda extra · +${rite.offering} PD`}
            </label>
            <button
              type="button"
              onClick={() =>
                void dispatch(
                  {
                    type: "divineRitual",
                    operation: "liturgy",
                    liturgy,
                    paidPD,
                    enhanced: oferenda,
                  },
                  rite.name,
                )
              }
            >
              Executar liturgia
            </button>
            {stage >= 5 && level >= 2 && (
              <div>
                <button
                  type="button"
                  disabled={rt.wingUsed}
                  onClick={() =>
                    void dispatch(
                      { type: "divineRitual", operation: "wing" },
                      "Manifestação da Asa",
                    )
                  }
                >
                  Asa · 5 PD
                </button>
                <button
                  type="button"
                  disabled={rt.wingUsed}
                  onClick={() =>
                    void dispatch(
                      {
                        type: "divineRitual",
                        operation: "wing",
                        karmaPayment: true,
                      },
                      "Manifestação da Asa",
                    )
                  }
                >
                  Asa · 8 Karma
                </button>
              </div>
            )}
            {stage >= 7 && level >= 3 && (
              <div>
                {[false, true].map((full) => (
                  <button
                    type="button"
                    key={String(full)}
                    disabled={rt.concordatUsed}
                    onClick={() =>
                      void dispatch(
                        {
                          type: "divineRitual",
                          operation: "concordat",
                          enhanced: full,
                        },
                        "Intervenção do Concordato",
                      )
                    }
                  >
                    Concordato · {full ? 10 : 8} PD
                  </button>
                ))}
                {rt.concordatUsed && (
                  <button
                    type="button"
                    onClick={() => void change("adventure", "Nova aventura")}
                  >
                    Iniciar nova aventura
                  </button>
                )}
              </div>
            )}
          </fieldset>
        </details>
      )}
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}
