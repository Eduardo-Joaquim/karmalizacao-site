import { effectHints } from "@/lib/effect-hints";
import { WorldBlessingCard } from "@/components/world-blessing-card";
import { DossierOrnament, dossierTheme } from "@/components/dossier-ornament";
import { RoyalArmamentCard } from "@/components/royal-armament-card";
import { deities } from "@/lib/divine-blessings";
import {
  getRoyalArmament,
  hasAuthoredWeaponInscription,
  isRoyalArmamentField,
  isRoyalArmamentOwner,
} from "@/lib/royal-armaments";
import { Gem, Orbit, Sparkles, Swords } from "lucide-react";
type Field = { label: string; html: string };
export function NobleTraitCards({
  facts,
  ownerId,
}: {
  facts: { fields: Field[] }[];
  ownerId?: string;
}) {
  const armament = ownerId ? getRoyalArmament(ownerId, facts) : undefined;
  const illustrated = ownerId && dossierTheme(ownerId) ? ownerId : undefined;
  const decorate =
    illustrated || ownerId === "candidata-sahar"
      ? effectHints
      : (html: string) => html;
  const hasRoyalWeapon =
    !!ownerId &&
    isRoyalArmamentOwner(ownerId) &&
    facts.some((fact) =>
      fact.fields.some((field) => /^Arma principal(?:\s|$)/i.test(field.label)),
    );
  const authoredInscription =
    illustrated && hasAuthoredWeaponInscription(illustrated, facts);
  const remainingFacts =
    hasRoyalWeapon && !authoredInscription
      ? facts
          .map((fact) => ({
            fields: fact.fields.filter(
              (field) => !isRoyalArmamentField(field.label),
            ),
          }))
          .filter((fact) => fact.fields.length > 0)
      : facts;
  return (
    <div className="noble-trait-grid">
      {remainingFacts
        .flatMap((fact) => {
          const groups: { fields: Field[] }[] = [];
          let current: Field[] = [];
          for (const field of fact.fields) {
            if (
              (/domínio|bênção|benção|^armas?$|^estilo|^arsenal/i.test(
                field.label,
              ) ||
                (illustrated &&
                  /^(?:caminho|runa|arma principal|passiva|transformação|fase)/i.test(
                    field.label,
                  ))) &&
              current.length
            ) {
              groups.push({ fields: current });
              current = [];
            }
            current.push(field);
          }
          if (current.length) groups.push({ fields: current });
          return groups;
        })
        .map((fact, i) => {
          const worldId = fact.fields
            .map((f) => f.html)
            .join(" ")
            .match(/data-world-blessing=["']([^"']+)["']/)?.[1];
          if (worldId)
            return (
              <WorldBlessingCard
                id={worldId}
                key={worldId}
                ornament={
                  illustrated && (
                    <DossierOrnament
                      owner={illustrated}
                      name={fact.fields[0]?.label ?? ""}
                      kind="blessing"
                    />
                  )
                }
              >
                {fact.fields.map((f, j) => (
                  <div key={j}>
                    {j > 0 && f.label && <b>{f.label}</b>}
                    <div
                      dangerouslySetInnerHTML={{
                        __html: decorate(
                          f.html.replace(
                            /<span data-divine-grant=[\s\S]*?<\/span>/g,
                            "",
                          ),
                        ),
                      }}
                    />
                  </div>
                ))}
              </WorldBlessingCard>
            );
          const firstField = fact.fields.find((f) => f.label);
          const label = firstField?.label ?? "Traços";
          const namedTrait =
            illustrated && /^Traço \d+$/u.test(label)
              ? firstField?.html
                  .trim()
                  .match(/^([^\n<:]{3,55}?)(?:\s+[—–-]\s+|:\s+)/u)?.[1]
              : undefined;
          const first = namedTrait || label;
          const special = /^caminho/i.test(first)
            ? "Caminho"
            : /^runa/i.test(first)
              ? "Runa"
              : undefined;
          const kind = /domínio/i.test(first)
            ? "domain"
            : /bênção|benção/i.test(first)
              ? "blessing"
              : /arma|estilo|arsenal|equipamento|combate básico/i.test(first)
                ? "weapon"
                : "trait";
          const Icon =
            kind === "domain"
              ? Orbit
              : kind === "blessing"
                ? Sparkles
                : kind === "weapon"
                  ? Swords
                  : Gem;
          const category =
            kind === "domain"
              ? "DOMÍNIO"
              : kind === "blessing"
                ? "BÊNÇÃO"
                : kind === "weapon"
                  ? "ARMA / ESTILO"
                  : "TRAÇO E REGRAS";
          const html = fact.fields.map((f) => f.html).join(" ");
          const plain = html.replace(/<[^>]+>/g, " ");
          const grantId = html.match(/data-divine-grant=["']([^"']+)["']/)?.[1];
          const grant = deities.find((d) => d.id === grantId);
          const tags = [
            ...new Set(
              plain.match(
                /\b\d+ Karma\b|\b\d+ PC\b|\b(?:Principal|Reação|Movimento|Livre|Extra)\b|\bnível \d+|\b(?:quatro|cinco|seis|\d+) rodadas|\b\d+ m\b/gi,
              ) ?? [],
            ),
          ].slice(0, 6);
          const title =
            /^(Arma principal|Inscrições rúnicas|Runa da arma)$/i.test(first)
              ? first
              : first.replace(
                  /^(Domínios?|Bênçãos?|Bençãos?|Armas?|Estilo)\s*[—:–-]?\s*/i,
                  "",
                ) || first;
          return (
            <section
              className={`noble-trait noble-trait-${kind}${illustrated && special === "Caminho" ? " dossier-path" : ""}`}
              key={i}
            >
              {illustrated ? (
                <header className="aqwa-technique-header">
                  <DossierOrnament
                    owner={illustrated}
                    name={first}
                    kind={
                      special === "Runa"
                        ? "rune"
                        : kind === "weapon"
                          ? "weapon"
                          : "trait"
                    }
                  />
                  <div>
                    <p>{special || category}</p>
                    <h5>{title}</h5>
                  </div>
                </header>
              ) : (
                <header>
                  <Icon aria-hidden="true" />
                  <span>{category}</span>
                </header>
              )}
              {kind === "blessing" && grant && (
                <div className="divine-outgrant">
                  <small>{grant.pantheon}</small>
                  <strong>Outorgada por {grant.name}</strong>
                  <span>{grant.epithet}</span>
                </div>
              )}
              {!illustrated && <h5>{title}</h5>}
              {!illustrated && tags.length > 0 && (
                <div className="noble-trait-tags">
                  {tags.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              )}
              <div className="noble-trait-content">
                {fact.fields.map((f, j) => (
                  <div
                    className={
                      /uso|efeito|regra|custo|limite|ações|requisito|ativação|manifestação|essência/i.test(
                        f.label,
                      )
                        ? "noble-trait-mechanics"
                        : "noble-trait-description"
                    }
                    key={j}
                  >
                    {j > 0 && f.label && <b>{f.label}</b>}
                    <div
                      dangerouslySetInnerHTML={{ __html: decorate(f.html) }}
                    />
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      {armament && (
        <RoyalArmamentCard
          armament={armament}
          ornament={
            illustrated && (
              <DossierOrnament
                owner={illustrated}
                name={armament.name}
                kind="weapon"
              />
            )
          }
          runeOrnament={
            illustrated && (
              <DossierOrnament
                owner={illustrated}
                name={armament.rune.name}
                kind="rune"
              />
            )
          }
        />
      )}
      {hasRoyalWeapon && !armament && !authoredInscription && (
        <section className="noble-trait" role="status">
          <h5>Arma principal</h5>
          <p>A inscrição desta arma precisa ser conferida antes do uso.</p>
        </section>
      )}
    </div>
  );
}
