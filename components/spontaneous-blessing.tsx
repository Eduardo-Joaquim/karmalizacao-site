"use client";
import "@/app/elemental-maneuvers.css";
import { useState } from "react";
import Link from "next/link";
import { randomDice } from "@/lib/combat-engine";
import { combatId } from "@/lib/combat-id";
import type { CombatAction } from "@/lib/combat-types";
import {
  type CharacterPayload,
  type BlessingGrant,
} from "@/lib/character-model";
import { calculateAutomaticBonuses, getSkillTest } from "@/lib/character-rules";
import { blessingAttribute } from "@/lib/divine-blessings";
import { resolveSpontaneousBlessing } from "@/lib/elemental-runtime";

export function SpontaneousBlessingPanel({
  draft,
  blessing,
  send,
}: {
  draft: CharacterPayload;
  blessing: BlessingGrant;
  send?: (action: CombatAction) => Promise<void>;
}) {
  const [dc, setDC] = useState<0 | 12 | 15>(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  if (!blessing.core || !blessing.name) return null;
  async function activateCore() {
    if (!send || busy) return;
    setBusy(true);
    try {
      const attribute = blessingAttribute(blessing.regentAttribute);
      if (dc && !attribute)
        throw Error("Registre o atributo regente da Bênção.");
      const dice =
        dc && attribute
          ? randomDice(
              getSkillTest(
                draft,
                calculateAutomaticBonuses(draft),
                "Manifestação de Bênção",
                attribute,
              ).dice,
              20,
            )
          : undefined;
      const action = {
        type: "spontaneousBlessing" as const,
        blessingId: blessing.id,
        dc,
        dice,
      };
      const result = resolveSpontaneousBlessing(
        draft,
        Boolean(draft.combatState?.inCombat),
        action,
      );
      await send({
        ...action,
        id: combatId(),
        actorName: draft.name || "Personagem",
        title: "Uso espontâneo · " + blessing.name.slice(0, 97),
      });
      setMessage(result.details);
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Não foi possível registrar o uso.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="elemental-training">
      <summary>Núcleo em exploração</summary>
      <p>
        Use o fenômeno da sua Bênção para resolver um obstáculo. Sem risco, a
        tarefa é automática e gratuita. Sob pressão, gaste 1 Karma e role o
        atributo regente + Manifestação de Bênção contra CD 12 ou 15, sem
        Desvantagem pelo improviso. O Uso Criativo fica disponível para o
        combate.
      </p>
      {blessing.dormant ? (
        <p>Bênção Dormente. A Reparação permite despertar o Núcleo.</p>
      ) : (
        send &&
        !draft.combatState?.inCombat && (
          <div className="elemental-controls">
            <label>
              Situação{" "}
              <select
                value={dc}
                onChange={(e) => setDC(Number(e.target.value) as typeof dc)}
              >
                <option value="0">Sem risco</option>
                <option value="12">Sob pressão · CD 12</option>
                <option value="15">Difícil · CD 15</option>
              </select>
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={() => void activateCore()}
            >
              Usar Núcleo · {dc ? 1 : 0} Karma
            </button>
          </div>
        )
      )}
      <Link href="/regras/13-bencaos-e-comunhao-divina#preparar-uma-outorga">
        Consultar as regras da Outorga
      </Link>
      {message && <p role="status">{message}</p>}
    </details>
  );
}
