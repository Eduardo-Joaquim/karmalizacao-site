"use client";
import "@/app/elemental-maneuvers.css";

import { useState } from "react";
import type { CharacterPayload } from "@/lib/character-model";
import type { CombatAction } from "@/lib/combat-types";
import { combatId } from "@/lib/combat-id";
import { damageDice, randomDice } from "@/lib/combat-engine";
import { calculateAutomaticBonuses, getSkillTest } from "@/lib/character-rules";
import {
  ELEMENTAL_TRAITS,
  manipulationCost,
  type ElementalMove,
  type TrainedElement,
} from "@/lib/elemental-maneuvers";
import { elementalControlSkill } from "@/lib/elemental-runes";
import { resolveElementalMove } from "@/lib/elemental-runtime";

type Props = {
  draft: CharacterPayload;
  training: TrainedElement[];
  send?: (action: CombatAction) => Promise<void>;
};
export function ElementalManeuversCard({ draft, training, send }: Props) {
  const [selection, setSelection] = useState("");
  const active = training.find((p) => p.element === selection) ?? training[0];
  if (!active) return null;
  return (
    <article className="elemental-training">
      <header>
        <h3>Controle elemental</h3>
        {training.length > 1 ? (
          <label>
            Elemento{" "}
            <select
              value={active.element}
              onChange={(e) => setSelection(e.target.value)}
            >
              {training.map((p) => (
                <option key={p.element}>{p.element}</option>
              ))}
            </select>
          </label>
        ) : (
          <strong>{active.element}</strong>
        )}
      </header>
      <ElementDetails
        key={active.element}
        draft={draft}
        trained={active}
        send={send}
      />
    </article>
  );
}
function ElementDetails({
  draft,
  trained,
  send,
}: {
  draft: CharacterPayload;
  trained: TrainedElement;
  send?: Props["send"];
}) {
  const { element, level, scale } = trained;
  const trait = ELEMENTAL_TRAITS[element];
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [gradeId, setGrade] = useState("I");
  const [regent, setRegent] = useState<"Espírito" | "Intelecto">("Espírito");
  const [abundant, setAbundant] = useState(false);
  const [kind, setKind] = useState<"cotidiana" | "intervenção" | "moldagem">(
    "cotidiana",
  );
  const [reinforced, setReinforced] = useState(false);
  const [style, setStyle] = useState<"simples" | "imbuída" | "intensa">(
    "simples",
  );
  const [support, setSupport] = useState<
    "arma" | "corpo" | "objeto" | "técnica"
  >("arma");
  const grade =
    trained.grades.find((g) => g.grade === gradeId) ?? trained.grades[0];
  const useStyle = style === "intensa" && level < 3 ? "imbuída" : style;
  async function execute(title: string, create: () => ElementalMove) {
    if (!send || busy) return;
    setBusy(true);
    try {
      const op = create();
      const result = resolveElementalMove(draft, op);
      await send({
        ...op,
        id: combatId(),
        actorName: draft.name || "Personagem",
        title,
      });
      setNotice(result.details);
    } catch (e) {
      setNotice(
        e instanceof Error ? e.message : "Não foi possível registrar o uso.",
      );
    } finally {
      setBusy(false);
    }
  }
  function readDefense(form: FormData) {
    const value = (key: string) => {
      const raw = form.get(key);
      if (
        typeof raw !== "string" ||
        !raw.trim() ||
        !Number.isInteger(Number(raw)) ||
        Number(raw) < 0
      )
        throw Error("Preencha os valores da defesa ou desmarque a comparação.");
      return Number(raw);
    };
    return {
      armor: value("armor"),
      defenseAttribute: value("defenseAttribute"),
    };
  }
  return (
    <>
      <p>
        <strong>
          Nível {level} · {scale.name}
        </strong>
      </p>
      <dl className="elemental-scale">
        <div>
          <dt>Alcance</dt>
          <dd>{scale.range} m</dd>
        </div>
        <div>
          <dt>Em abundância</dt>
          <dd>{scale.abundant} m</dd>
        </div>
        <div>
          <dt>Fluido ou fenômeno</dt>
          <dd>{scale.volume} m³</dd>
        </div>
        <div>
          <dt>Carga sólida</dt>
          <dd>{scale.mass} kg</dd>
        </div>
      </dl>
      <details>
        <summary>Manipulação do ambiente</summary>
        <p>
          Em calma, obstáculos simples são automáticos e gratuitos. Sob risco,
          role Espírito ou Intelecto + Controle contra CD 12, ou CD 15 para
          precisão difícil. Fontes abundantes concedem Vantagem.
        </p>
        <p>
          Uma intervenção pontual custa 1 Karma. Moldar terreno difícil,
          cobertura parcial (+2 CA) ou ocultação num raio de 2 m por duas
          rodadas custa 2. Com abundância, os custos caem para 0 e 1. Dano
          estruturado, condições graves e áreas maiores exigem manobra, técnica
          ou runa apropriada.
        </p>
        {send && (
          <div className="elemental-controls">
            <label>
              Manipulação{" "}
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as typeof kind)}
              >
                <option value="cotidiana">Cotidiana</option>
                <option value="intervenção">Intervenção pontual</option>
                <option value="moldagem">Moldagem tática</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={abundant}
                onChange={(e) => setAbundant(e.target.checked)}
              />{" "}
              Fonte abundante
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void execute("Manipulação de " + element, () => ({
                  type: "elemental",
                  element,
                  move: "manipulate",
                  kind,
                  abundant,
                }))
              }
            >
              Registrar · {manipulationCost(kind, abundant)} Karma
            </button>
          </div>
        )}
      </details>
      <details>
        <summary>
          Açoite Elemental <span>Principal · 15 m</span>
        </summary>
        <p>
          Um alvo. Teste Espírito ou Intelecto + Controle contra CA. Total
          aplica o dano e o traço. Parcial causa metade do dano. Falha causa
          zero.
        </p>
        <p>
          <strong>{element}</strong> - {trait.lash}
        </p>
        <p>
          {trained.grades
            .map((g) => g.grade + " · " + g.karma + " Karma / " + g.damage)
            .join("　|　")}
        </p>
        {trained.grades.some((g) => g.grade === "V") && (
          <p>Grau V consome o Ápice da cena.</p>
        )}
        {send && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              void execute("Açoite de " + element, () => {
                const target = form.has("compare")
                  ? {
                      ...readDefense(form),
                      ignoreCover: form.has("cover"),
                      burning: form.has("burning"),
                      extinguish: form.has("extinguish"),
                    }
                  : undefined;
                const test = getSkillTest(
                  draft,
                  calculateAutomaticBonuses(draft),
                  elementalControlSkill(element),
                  regent,
                  undefined,
                  "technique",
                );
                const dice = randomDice(test.dice, 20);
                const critical =
                  (test.selection === "menor"
                    ? Math.min(...dice)
                    : Math.max(...dice)) === 20;
                return {
                  type: "elemental",
                  move: "lash",
                  element,
                  grade: grade.grade,
                  regent,
                  dice,
                  damageDice: damageDice(grade.damage, critical)!.dice,
                  target,
                };
              });
            }}
          >
            <div className="elemental-controls">
              <label>
                Grau{" "}
                <select
                  value={grade.grade}
                  onChange={(e) => setGrade(e.target.value)}
                >
                  {trained.grades.map((g) => (
                    <option key={g.grade}>{g.grade}</option>
                  ))}
                </select>
              </label>
              <label>
                Regente{" "}
                <select
                  value={regent}
                  onChange={(e) => setRegent(e.target.value as typeof regent)}
                >
                  <option>Espírito</option>
                  <option>Intelecto</option>
                </select>
              </label>
            </div>
            <details>
              <summary>Comparar com a defesa do alvo</summary>
              <label>
                <input type="checkbox" name="compare" /> Calcular acerto e dano
              </label>
              <DefenseFields />
              {element === "Ar" && (
                <label>
                  <input type="checkbox" name="cover" /> A CA informada inclui
                  +2 de cobertura parcial; escolher ignorá-la
                </label>
              )}
              {element === "Fogo" && (
                <label>
                  <input type="checkbox" name="burning" /> O alvo já está
                  Queimando
                </label>
              )}
              {element === "Água" && (
                <label>
                  <input type="checkbox" name="extinguish" /> Apagar Queimando
                  em voluntário em lugar de causar dano
                </label>
              )}
            </details>
            <button type="submit" disabled={busy}>
              Usar Açoite · {grade.karma} Karma
            </button>
          </form>
        )}
      </details>
      <details>
        <summary>
          Guarda Elemental <span>Reação · {trained.guardRange} m</span>
        </summary>
        <p>
          Após a rolagem e antes de classificar o acerto, proteja a si ou a um
          aliado voluntário em linha de efeito. Pague 3 Karma por +2 CA ou 5 por
          +4 CA só nessa resolução. Use o maior bônus entre Guardas e Barreiras.
        </p>
        <p>
          <strong>Se reduzir o grau</strong> - {trait.guard}
        </p>
        {send && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              void execute("Guarda de " + element, () => {
                const target = form.has("compare")
                  ? {
                      ...readDefense(form),
                      attackTotal: Number(form.get("attack")),
                      attackAttribute: Number(form.get("attackAttr")),
                      existingBonus: Number(form.get("existing")),
                    }
                  : undefined;
                if (
                  target &&
                  (!String(form.get("attack")).trim() ||
                    !String(form.get("attackAttr")).trim())
                )
                  throw Error("Informe a rolagem e o Atributo do agressor.");
                return {
                  type: "elemental",
                  element,
                  move: "guard",
                  reinforced,
                  target,
                };
              });
            }}
          >
            <label>
              <input
                type="checkbox"
                checked={reinforced}
                onChange={(e) => setReinforced(e.target.checked)}
              />{" "}
              Guarda reforçada (+4 CA)
            </label>
            <details>
              <summary>Comparar antes e depois</summary>
              <label>
                <input type="checkbox" name="compare" /> Calcular mudança do
                grau
              </label>
              <DefenseFields />
              <div className="elemental-controls">
                <label>
                  Rolagem do ataque
                  <input type="number" name="attack" />
                </label>
                <label>
                  Atributo do agressor
                  <input type="number" min="0" name="attackAttr" />
                </label>
                <label>
                  Guarda ou Barreira já aplicada
                  <select name="existing">
                    <option value="0">Nenhuma</option>
                    <option value="2">+2 CA</option>
                    <option value="4">+4 CA</option>
                  </select>
                </label>
              </div>
            </details>
            <button type="submit" disabled={busy}>
              Usar Guarda · {reinforced ? 5 : 3} Karma
            </button>
          </form>
        )}
      </details>
      <details>
        <summary>
          Atribuição Elemental <span>Movimento · cena</span>
        </summary>
        <p>
          Revista uma arma, seu corpo ou um objeto até o fim da cena, ou uma
          técnica própria por uma execução. O dano passa a Elemental / {element}
          .
        </p>
        <p>
          Simples custa 1 Karma. Imbuída custa 2 e acrescenta +1 de dano ao
          primeiro acerto de cada turno, antes do Parcial. O crítico conserva o
          bônus fixo.
          {level === 3 &&
            " Com Controle 3, pague 4 Karma no total para somar +2."}
        </p>
        {send && (
          <div className="elemental-controls">
            <label>
              Atribuição
              <select
                value={useStyle}
                onChange={(e) => setStyle(e.target.value as typeof style)}
              >
                <option value="simples">Simples</option>
                <option value="imbuída">Imbuída (+1)</option>
                {level === 3 && <option value="intensa">Imbuída (+2)</option>}
              </select>
            </label>
            <label>
              Suporte
              <select
                value={support}
                onChange={(e) => setSupport(e.target.value as typeof support)}
              >
                {["arma", "corpo", "objeto", "técnica"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void execute("Atribuição de " + element, () => ({
                  type: "elemental",
                  element,
                  move: "attune",
                  style: useStyle,
                  support,
                }))
              }
            >
              Atribuir ·{" "}
              {useStyle === "simples" ? 1 : useStyle === "imbuída" ? 2 : 4}{" "}
              Karma
            </button>
          </div>
        )}
      </details>
      {notice && <p role="status">{notice}</p>}
    </>
  );
}
function DefenseFields() {
  return (
    <div className="elemental-controls">
      <label>
        CA do protegido ou alvo¹
        <input name="armor" type="number" min="0" />
      </label>
      <label>
        Valor do regente da CA
        <input name="defenseAttribute" type="number" min="0" />
      </label>
      <small>¹ Antes de Guarda ou Barreira.</small>
    </div>
  );
}
