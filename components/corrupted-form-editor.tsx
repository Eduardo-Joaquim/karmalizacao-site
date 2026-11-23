"use client";
import { useState } from "react";
import Link from "next/link";
import mutations from "@/data/corrupted-mutations.json";
import type { CharacterPayload } from "@/lib/character-model";
import {
  calculateAutomaticBonuses,
  getFinalSkill,
} from "@/lib/character-rules";
import {
  archetypes,
  corruptedFormState,
  promiseClauses,
  signatureGradeAllowed,
} from "@/lib/corrupted-form";
import { applyCombatAction } from "@/lib/combat-engine";
import { combatId } from "@/lib/combat-id";
import { FormActivation } from "@/components/mark-combat-panel";

export function CorruptedFormEditor({
  draft,
  onChange,
  readOnly = false,
}: {
  draft: CharacterPayload;
  onChange?: (draft: CharacterPayload) => void;
  readOnly?: boolean;
}) {
  const c = draft.corruption,
    control = getFinalSkill(
      draft,
      calculateAutomaticBonuses(draft),
      "Controle da Corrupção",
    );
  const f = corruptedFormState(draft, control);
  const [error, setError] = useState("");
  const update = (patch: Partial<typeof c>) =>
    onChange?.({ ...draft, corruption: { ...c, ...patch } });
  const locked = readOnly || f.active;
  const signatureChoices = draft.techniques.filter(
    (t) =>
      t.name &&
      t.matrix === "Corrupto" &&
      signatureGradeAllowed(f.stage, control, t.grade),
  );
  return (
    <section className="corrupted-form-editor">
      <header>
        <span>CAPÍTULO 14</span>
        <h3>As três fases da Marca</h3>
      </header>
      <ol className="mark-phases">
        {[
          ["Rede de Enxertos", "1–3 Cargas", "2 Enxertos"],
          ["Tatuagem Abissal", "4–6 Cargas", "4 Enxertos"],
          ["Forma Completa", "7–9 Cargas", "6 Enxertos"],
        ].map(([name, range, grafts], i) => (
          <li key={name} aria-current={f.phase === i + 1 ? "step" : undefined}>
            <small>
              Fase {i + 1} · {range}
            </small>
            <b>{name}</b>
            <span>{grafts}</span>
          </li>
        ))}
      </ol>
      <p>
        A rede alcança 15 m. Estender ou reposicionar usa Movimento e custa 0
        Karma. O retorno pela destruição de Enxertos causa até 2 de dano por
        rodada.
      </p>
      <label>
        Nome da Forma
        <input
          disabled={locked}
          value={c.formName ?? ""}
          maxLength={120}
          onChange={(e) => update({ formName: e.target.value })}
        />
      </label>
      <label>
        Arquétipo
        <select
          disabled={locked}
          value={f.archetype}
          onChange={(e) =>
            update({ formArchetype: e.target.value as typeof f.archetype })
          }
        >
          {Object.entries(archetypes).map(([id, a]) => (
            <option key={id} value={id}>
              {a.name}
            </option>
          ))}
        </select>
      </label>
      <dl className="mark-benefits">
        <dt>Transformação Parcial</dt>
        <dd>{archetypes[f.archetype].partial}</dd>
        <dt>Forma Completa</dt>
        <dd>{archetypes[f.archetype].full}</dd>
      </dl>
      {readOnly ? (
        <p>
          Forma atual · {f.full ? "Completa" : f.active ? "Parcial" : "Inativa"}
        </p>
      ) : (
        <FormActivation
          draft={draft}
          disabled={
            draft.combatState?.session?.status === "active" &&
            !draft.combatState.session.legacy
          }
          send={(action, title) => {
            try {
              const next = applyCombatAction(draft, {
                ...action,
                id: combatId(),
                actorName: draft.name || "Personagem",
                title,
              });
              onChange?.(next);
              setError("");
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        />
      )}
      {error && <p role="alert">{error}</p>}
      <h4>Promessa pessoal da Voz</h4>
      <label>
        O que você prometeu?
        <textarea
          disabled={locked}
          maxLength={300}
          rows={2}
          value={c.promiseText ?? c.voicePromise}
          onChange={(e) =>
            update({
              promiseText: e.target.value,
              voicePromise: e.target.value,
            })
          }
        />
      </label>
      <label>
        Cláusula
        <select
          disabled={locked}
          value={c.promiseClause ?? ""}
          onChange={(e) =>
            update({ promiseClause: e.target.value as typeof c.promiseClause })
          }
        >
          <option value="">Escolha uma cláusula</option>
          {Object.entries(promiseClauses).map(([id, a]) => (
            <option key={id} value={id}>
              {a.name}
            </option>
          ))}
        </select>
      </label>
      {c.promiseClause && (
        <p>
          {promiseClauses[c.promiseClause].effect} Uma vez por cena durante a
          Forma Completa, por Ação Livre ou Reação. A Voz abre uma Intrusão
          imediata.
        </p>
      )}
      <label>
        Técnica Especial da Forma
        <select
          disabled={locked}
          value={c.signatureTechnique ?? ""}
          onChange={(e) => update({ signatureTechnique: e.target.value })}
        >
          <option value="">Selecione a técnica registrada</option>
          {signatureChoices.map((t) => (
            <option value={t.id} key={t.id}>
              {t.name} · Grau {t.grade}
            </option>
          ))}
          {c.signatureTechnique &&
            !signatureChoices.some((t) => t.id === c.signatureTechnique) && (
              <option value={c.signatureTechnique}>
                Revisar assinatura registrada
              </option>
            )}
        </select>
      </label>
      <p>
        Registre uma técnica da Matriz Corrupta de Grau IV na seção Técnicas. A
        assinatura tem vaga própria e custa até 2 Karma a menos durante a Forma
        Completa. Na Etapa VII com Controle 3, ela pode chegar ao Grau V e usar
        o Ápice da cena.
      </p>
      <h4>
        Mutações Maiores · {f.selected.length}/{f.slots}
      </h4>
      <div className="mutation-options">
        {mutations
          .filter((m) => !readOnly || f.selected.includes(m.id))
          .map((m) => (
            <label
              key={m.id}
              className="mutation-option"
              data-selected={f.selected.includes(m.id)}
            >
              <input
                type="checkbox"
                checked={f.selected.includes(m.id)}
                disabled={
                  locked ||
                  (!f.selected.includes(m.id) &&
                    (f.selected.length >= f.slots ||
                      (m.id === "expansao" && !f.selected.includes("membros"))))
                }
                onChange={(e) =>
                  update({
                    formTraits: e.target.checked
                      ? [...f.selected, m.id]
                      : f.selected.filter(
                          (id) =>
                            id !== m.id &&
                            (m.id !== "membros" || id !== "expansao"),
                        ),
                  })
                }
              />
              <span>
                <em>{m.archetypeTag}</em>
                <b>{m.name}</b>
                <small>{m.effect}</small>
              </span>
            </label>
          ))}
      </div>
      {f.selected.includes("instinto") && (
        <>
          <label>
            Função de Instinto
            <select
              disabled={locked}
              value={c.formFocus ?? ""}
              onChange={(e) => update({ formFocus: e.target.value })}
            >
              <option value="">Escolha uma função</option>
              {[
                ["evasion", "Evasão"],
                ["movement", "Atletismo para deslocamento"],
                ["perception", "Percepção pela rede"],
                ["technique", "Técnica corrompida nomeada"],
              ].map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {c.formFocus === "technique" && (
            <label>
              Técnica do Instinto
              <select
                disabled={locked}
                value={c.formFunction ?? ""}
                onChange={(e) => update({ formFunction: e.target.value })}
              >
                <option value="">Escolha uma técnica</option>
                {draft.techniques
                  .filter((t) => t.matrix === "Corrupto")
                  .map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
        </>
      )}
      {f.selected.includes("pele") && (
        <label>
          Proteção da Pele
          <select
            disabled={locked}
            value={c.formDamageType ?? ""}
            onChange={(e) => update({ formDamageType: e.target.value })}
          >
            <option value="">Escolha dois tipos físicos ou um elemento</option>
            {[
              "Cortante e perfurante",
              "Cortante e contundente",
              "Perfurante e contundente",
              "Fogo",
              "Água",
              "Ar",
              "Terra",
              "Luz",
              "Trevas",
            ].map((n) => (
              <option key={n}>{n}</option>
            ))}
            {c.formDamageType &&
              ![
                "Cortante e perfurante",
                "Cortante e contundente",
                "Perfurante e contundente",
                "Fogo",
                "Água",
                "Ar",
                "Terra",
                "Luz",
                "Trevas",
              ].includes(c.formDamageType) && (
                <option>{c.formDamageType}</option>
              )}
          </select>
        </label>
      )}
      {f.issues.length > 0 && (
        <ul className="form-requirements">
          {f.issues.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      )}
      <Link href="/regras/14-corrupcao-e-a-marca#transformação-corrompida">
        Ler as regras da Marca →
      </Link>
    </section>
  );
}
