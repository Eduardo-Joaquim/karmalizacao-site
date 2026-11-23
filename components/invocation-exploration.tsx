"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { CharacterPayload } from "@/lib/character-model";
import { liveState } from "@/lib/combat-engine";
import { combatId } from "@/lib/combat-id";
import type { CombatAction } from "@/lib/combat-types";
import { availableKarma } from "@/lib/karmic-runes";
import {
  activeInvocations,
  calculateInvocationStats,
  invocationMaintenance,
  invocationSceneDue,
} from "@/lib/invocation-rules";

export function InvocationExploration({
  draft,
  send,
}: {
  draft: CharacterPayload;
  send: (action: CombatAction) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const state = liveState(draft);
  const active = activeInvocations(draft, state.summons);
  async function act(
    operation: "scene" | "call" | "explore" | "dismiss",
    title: string,
    id?: string,
  ) {
    setBusy(true);
    setError("");
    try {
      const event = {
        id: combatId(),
        actorName: draft.name || "Personagem",
        title,
      };
      if (operation === "scene") await send({ ...event, type: "scene" });
      else if (id)
        await send({ ...event, type: "summon", invocationId: id, operation });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível registrar a ação.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="combat-inventory">
      <summary>Invocações em exploração</summary>
      <p>
        A chamada cobre a cena atual. Registre a passagem para outra cena
        substancial conforme o pacto.
      </p>
      {active.length > 0 && (
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => {
            if (
              confirm(
                "Iniciar uma nova cena substancial? A rodada e os Domínios serão reiniciados.",
              )
            )
              void act("scene", "Nova cena substancial");
          }}
        >
          Nova cena substancial
        </Button>
      )}
      {draft.invocations.map((pact) => {
        const unit = state.summons?.[pact.id];
        const cost = invocationMaintenance(draft, pact, active[0]?.id);
        const call =
          calculateInvocationStats(pact).callCost + Number(active.length > 0);
        return (
          <div key={pact.id} className="live-controls">
            <strong>{pact.name || "Invocação"}</strong>
            {unit?.active ? (
              <>
                {invocationSceneDue(unit) && cost > 0 ? (
                  <Button
                    type="button"
                    disabled={busy || availableKarma(state) < cost}
                    onClick={() =>
                      void act(
                        "explore",
                        "Pagar manutenção entre cenas",
                        pact.id,
                      )
                    }
                  >
                    Pagar manutenção ({cost} Karma)
                  </Button>
                ) : (
                  <span>Cena coberta</span>
                )}
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    void act("dismiss", "Dispensar sem Fratura", pact.id)
                  }
                >
                  Dispensar sem Fratura
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                disabled={busy || availableKarma(state) < call}
                onClick={() =>
                  void act("call", "Chamar em exploração", pact.id)
                }
              >
                Chamar ({call} Karma)
              </Button>
            )}
          </div>
        );
      })}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
