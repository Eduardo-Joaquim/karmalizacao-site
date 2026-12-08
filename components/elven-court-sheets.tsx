import { effectHints } from "@/lib/effect-hints";
import {
  AqwaOrnament,
  aqwaTechniqueTypes,
} from "@/components/aqwa-technique-ornament";
import { AqwaTraitCards } from "@/components/aqwa-trait-cards";
import { DiceRoller } from "@/components/dice-roller";
import { DossierOrnament, dossierTheme } from "@/components/dossier-ornament";
import { DossierReading } from "@/components/dossier-reading";
import { RoyalSignatureCard } from "@/components/royal-signature-card";
import { RoyalTechniqueTools } from "@/components/royal-technique-tools";
import { TechniqueCost } from "@/components/technique-cost";
import { abilityCostFields } from "@/lib/ability-cost-fields";
import { bestiaryClassification } from "@/lib/bestiary-classification";
import { costDisclosureHtml } from "@/lib/cost-disclosure";
import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Crown,
  Flame,
  Footprints,
  Gem,
  Heart,
  Orbit,
  Shield,
  Sparkles,
  Sun,
  Swords,
  TreePine,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { NobleTraitCards } from "@/components/noble-details";
import { NobleOrnament } from "@/components/noble-ornament";
import { SkillPanel } from "@/components/skill-panel";
import elven from "@/data/elven-gaeria.json";

export type CourtProfile = Omit<
  (typeof elven.courtProfiles)[number],
  "abilities" | "pc"
> & {
  pc: number | null;
  abilities: Array<{
    id: string;
    name: string;
    kind: string;
    source: string;
    grade: string;
    cost: string | number;
    action: string;
    fields: Array<{ label: string; html: string }>;
    matrix?: string;
    damageType?: string;
    baseDamage?: string;
    royalMechanics?: {
      reflectionMultiplier?: number;
      karmaMaxDecayPercent?: number;
      chancePercent?: number;
      chanceSuccessLabel?: string;
      chanceFailureLabel?: string;
    };
    damageFormulas?: string[];
  }>;
};
type Profile = CourtProfile;
export type CourtIdentity = {
  role: string;
  stage: string;
  rank: string;
  Icon: LucideIcon;
  accent: string;
  jewel: string;
};
type Ability = Profile["abilities"][number];

const identities = [
  {
    role: "RAINHA DE ELARANTH",
    stage: "VII",
    rank: "SSS",
    Icon: Crown,
    accent: "#d5cf7e",
    jewel: "#79b88d",
  },
  {
    role: "HERDEIRA DA COROA",
    stage: "VI",
    rank: "S",
    Icon: Flame,
    accent: "#e1a06d",
    jewel: "#d86b51",
  },
  {
    role: "DUQUE DE SOLVALDREN",
    stage: "VI",
    rank: "SS",
    Icon: Sun,
    accent: "#e2be71",
    jewel: "#d89058",
  },
  {
    role: "HERDEIRO DUCAL",
    stage: "IV",
    rank: "A",
    Icon: Swords,
    accent: "#d6c18b",
    jewel: "#9eb78e",
  },
];

function Fields({
  fields,
  useLabel = "Uso",
  showEffectHints = false,
}: {
  fields: Ability["fields"];
  useLabel?: string;
  showEffectHints?: boolean;
}) {
  return (
    <div className="elven-fields">
      {fields
        .filter((f) => !/^(Fonte e Grau|Grau)$/.test(f.label))
        .map((field, index) => {
          if (field.label === "Composição de Karma")
            return <TechniqueCost key={index} html={field.html} />;
          return (
            <div
              className={
                "elven-field" + (field.label ? "" : " elven-field-unlabelled")
              }
              key={index}
            >
              {field.label && (
                <span>{field.label === "Uso" ? useLabel : field.label}</span>
              )}
              <div
                className={
                  field.label === "Uso" ? "ability-mechanics" : undefined
                }
              >
                {field.label === "Uso" && useLabel === "Uso" && (
                  <small>EFEITO EM JOGO</small>
                )}
                <div
                  dangerouslySetInnerHTML={{
                    __html: costDisclosureHtml(
                      showEffectHints ? effectHints(field.html) : field.html,
                    ),
                  }}
                />
              </div>
            </div>
          );
        })}
    </div>
  );
}

function AbilityTools({ ability }: { ability: Ability }) {
  return (
    <>
      <RoyalTechniqueTools
        reflection={ability.royalMechanics?.reflectionMultiplier}
        entropy={ability.royalMechanics?.karmaMaxDecayPercent}
      />
      {ability.damageFormulas?.length ? (
        <div className="thalassia-ability-rolls">
          {[...new Set(ability.damageFormulas)].map((formula) => (
            <DiceRoller
              key={formula}
              formula={formula}
              successAtMost={
                formula === "1d100"
                  ? ability.royalMechanics?.chancePercent
                  : undefined
              }
              successLabel={ability.royalMechanics?.chanceSuccessLabel}
              failureLabel={ability.royalMechanics?.chanceFailureLabel}
              label={ability.name}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}

function AbilityCard({
  ability,
  index,
  Mark = TreePine,
  showSource = false,
  owner,
  artIndex,
}: {
  owner: string;
  ability: Ability;
  index: number;
  Mark?: LucideIcon;
  showSource?: boolean;
  artIndex?: number;
}) {
  const signature = ability.kind === "signature";
  const reaction = ability.kind === "reaction";
  const themed = dossierTheme(owner);
  const ornament = themed ? (
    <DossierOrnament
      owner={owner}
      name={ability.name}
      kind={signature ? "signature" : "technique"}
      index={artIndex}
    />
  ) : null;
  if (signature)
    return (
      <RoyalSignatureCard
        id={ability.id}
        name={ability.name}
        source={ability.source}
        grade={ability.grade}
        cost={ability.cost}
        action={ability.action}
        damageType={ability.damageType}
        showSource={showSource}
        ornament={ornament}
        showEffectHints={Boolean(themed) || owner === "candidata-sahar"}
        fields={abilityCostFields(owner, ability.name, ability.fields)}
      >
        <AbilityTools ability={ability} />
      </RoyalSignatureCard>
    );
  if (themed)
    return (
      <section
        className="aqwa-technique dossier-art"
        id={ability.id}
        aria-labelledby={`${ability.id}-titulo`}
      >
        <header className="aqwa-technique-header">
          {ornament}
          <div>
            <p>{reaction ? "Reação" : ability.source || "Técnica"}</p>
            <h5 id={`${ability.id}-titulo`}>{ability.name}</h5>
          </div>
        </header>
        <dl className="aqwa-technique-specs">
          {[
            ["Ação", ability.action],
            ["Custo", ability.cost],
            ["Dano", ability.damageType],
            [ability.grade === "Especial" ? "Natureza" : "Grau", ability.grade],
          ]
            .filter(([, value]) => value !== undefined && value !== "")
            .map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
        </dl>
        <div className="aqwa-technique-rules">
          <Fields
            showEffectHints
            fields={abilityCostFields(owner, ability.name, ability.fields)}
          />
          <AbilityTools ability={ability} />
        </div>
      </section>
    );
  return (
    <section
      className={"elven-ability" + (reaction ? " elven-reaction" : "")}
      id={ability.id}
    >
      <header>
        <span>{String(index + 1).padStart(2, "0")}</span>
        <div>
          {reaction && <p>REAÇÃO DA COROA</p>}
          <h5>{ability.name}</h5>
        </div>
        {reaction ? <Orbit aria-hidden="true" /> : <Mark aria-hidden="true" />}
      </header>
      <div className="elven-ability-meta">
        {ability.damageType && <span>{ability.damageType}</span>}
        {showSource && ability.source && (
          <span className="ability-source">{ability.source}</span>
        )}
        {ability.grade && (
          <span>
            {ability.grade === "Especial"
              ? "Técnica exclusiva"
              : "Grau " + ability.grade}
          </span>
        )}
        <span>{ability.cost}</span>
        <span>{ability.action}</span>
      </div>
      <Fields
        showEffectHints={owner === "candidata-sahar"}
        fields={abilityCostFields(owner, ability.name, ability.fields)}
      />
      <AbilityTools ability={ability} />
    </section>
  );
}

function AqwaRepertoire({ abilities }: { abilities: Ability[] }) {
  return (
    <div className="elven-ability-grid aqwa-repertoire">
      {abilities.map((ability, index) => {
        const type =
          aqwaTechniqueTypes[ability.id as keyof typeof aqwaTechniqueTypes];
        if (!type) {
          return (
            <AbilityCard
              key={ability.id}
              owner="al-aqwa"
              ability={ability}
              index={index}
              showSource
            />
          );
        }
        return (
          <section
            className="aqwa-technique"
            key={ability.id}
            id={ability.id}
            data-signature={ability.kind === "signature"}
            aria-labelledby={`${ability.id}-titulo`}
            style={{ "--aqwa-ink": type.accent } as CSSProperties}
          >
            <header className="aqwa-technique-header">
              <AqwaOrnament drawing={type.drawing} />
              <div>
                <p>{type.label}</p>
                <h5 id={`${ability.id}-titulo`}>{ability.name}</h5>
              </div>
            </header>
            <dl className="aqwa-technique-specs">
              <div>
                <dt>Ação</dt>
                <dd>{ability.action}</dd>
              </div>
              <div>
                <dt>Custo</dt>
                <dd>{ability.cost}</dd>
              </div>
              <div>
                <dt>Fonte</dt>
                <dd>{ability.source}</dd>
              </div>
              <div>
                <dt>Grau</dt>
                <dd>{ability.grade}</dd>
              </div>
            </dl>
            <div className="aqwa-technique-rules">
              <Fields
                fields={abilityCostFields(
                  "al-aqwa",
                  ability.name,
                  ability.fields,
                )}
                useLabel="Efeito em jogo"
                showEffectHints
              />
              <AbilityTools ability={ability} />
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function CourtDossier({
  initialReading = "summary",
  profile,
  index,
  identity,
  motto = "“Toda raiz é uma promessa feita ao que ainda não nasceu.”",
  arsenal = "Arsenal de Nemeton",
  Mark = TreePine,
  solar = index === 2,
  showSources = false,
  repertoire,
  afterCombat,
  className = "",
}: {
  className?: string;
  initialReading?: string;
  repertoire?: ReactNode;
  afterCombat?: ReactNode;
  profile: Profile;
  index: number;
  identity: CourtIdentity;
  motto?: string;
  arsenal?: string;
  Mark?: LucideIcon;
  solar?: boolean;
  showSources?: boolean;
}) {
  if (!identity) {
    throw new Error(`Identidade do dossiê ausente: ${profile.id}.`);
  }
  const Icon = identity.Icon;
  const theme = dossierTheme(profile.id);
  const classification = bestiaryClassification(profile.identity, identity);
  const queen = index === 0;
  const shared = profile.id === "joao-e-maria";
  const duke = solar;
  const skillFacts = profile.facts.filter((f) =>
    f.fields.some((v) => v.label === "Perícias"),
  );
  const otherFacts = profile.facts.filter(
    (f) => !f.fields.some((v) => v.label === "Perícias"),
  );
  const techniques = profile.abilities.filter((a) => a.kind === "technique");
  const reactions = profile.abilities.filter((a) => a.kind === "reaction");
  const signatures = profile.abilities.filter((a) => a.kind === "signature");
  const customRepertoire =
    repertoire ??
    (profile.id === "al-aqwa" ? (
      <AqwaRepertoire abilities={profile.abilities} />
    ) : null);
  const sources = techniques.reduce<Record<string, number>>((all, a) => {
    if (a.source) all[a.source] = (all[a.source] ?? 0) + 1;
    return all;
  }, {});
  return (
    <article
      className={
        "elven-sheet " +
        (theme ? "dossier-illustrated " : "") +
        className +
        (queen ? " elven-sheet-queen" : "") +
        (duke ? " elven-sheet-solar" : "")
      }
      style={
        {
          "--elven-accent": identity.accent,
          "--elven-jewel": identity.jewel,
          ...(theme && { "--aqwa-ink": theme.accent }),
        } as CSSProperties
      }
      aria-labelledby={profile.id}
    >
      <header className="elven-identity">
        <div className="elven-identity-copy">
          <p className="elven-eyebrow">
            <Icon aria-hidden="true" />
            {identity.role}
          </p>
          <h3 id={profile.id}>
            {profile.name.replace(
              /^(Rainha|Princesa|Duque|Marquesa|Marquês|Condessa|Viscondessa) /,
              "",
            )}
          </h3>
          <p className="elven-title">{profile.title}</p>
          <div className="elven-tags">
            <span>
              {profile.identity
                .split(/ (?:·|-) /)
                .slice(0, 2)
                .join(" - ")}
            </span>
            <span>
              {classification.stage === "—"
                ? "Ofício civil"
                : `Etapa ${classification.stage}`}
            </span>
            {classification.rank !== "—" && (
              <span title="Ranque de ameaça do encontro; não é a Etapa de progressão.">
                Ameaça {classification.rank}
              </span>
            )}
          </div>
          {queen && <p className="elven-motto">{motto}</p>}
        </div>
        {theme ? (
          <div className="dossier-heraldry">
            <DossierOrnament
              owner={profile.id}
              name={profile.name}
              kind="crest"
            />
          </div>
        ) : (
          <NobleOrnament id={profile.id} />
        )}
      </header>
      <DossierReading initialView={initialReading}>
        <section className="elven-lore" aria-labelledby={profile.loreId}>
          <div className="elven-part-heading">
            <BookOpen aria-hidden="true" />
            <p>História e Origem</p>
            <span>I</span>
          </div>
          <h4 id={profile.loreId} className="sr-only">
            História e Origem de {profile.name}
          </h4>
          <div dangerouslySetInnerHTML={{ __html: profile.loreHtml }} />
        </section>
        <section className="elven-combat" aria-labelledby={profile.combatId}>
          <div className="elven-part-heading">
            <Swords aria-hidden="true" />
            <p>{profile.sheetLabel}</p>
            <span>II</span>
          </div>
          <h4 id={profile.combatId} className="sr-only">
            {profile.sheetLabel} de {profile.name}
          </h4>

          <dl
            className={
              "elven-resource-grid" +
              (profile.pc ? " elven-resources-four" : "")
            }
          >
            <div className="elven-resource elven-life">
              <dt>
                <Heart aria-hidden="true" />
                {shared ? "Vida compartilhada" : "Vida máxima"}
              </dt>
              <dd>{profile.life}</dd>
              <span>
                {shared ? "Uma reserva · dois corpos" : "Pontos de Vida"}
              </span>
            </div>
            <div className="elven-resource elven-karma">
              <dt>
                <Sparkles aria-hidden="true" />
                Karma
              </dt>
              <dd>{profile.karma}</dd>
              <span>
                {shared
                  ? "João / Maria · reservas individuais"
                  : "Reserva de poder"}
              </span>
            </div>
            <div className="elven-resource elven-defense">
              <dt>
                <Shield aria-hidden="true" />
                CA Parcial / Total
              </dt>
              <dd>
                {Number.isFinite(Number(profile.ca))
                  ? `${Math.floor(Number(profile.ca) / 2)} / ${profile.ca}`
                  : profile.ca}
              </dd>
              <span>Defesa atual</span>
            </div>
            {profile.pc && (
              <div className="elven-resource elven-corruption">
                <dt>
                  <Orbit aria-hidden="true" />
                  Corrupção
                </dt>
                <dd>{profile.pc}</dd>
                <span>Pontos Corruptos</span>
              </div>
            )}
          </dl>
          <dl className="elven-attribute-grid">
            {profile.attributes.map((a, i) => (
              <div key={a.name}>
                <dt>{a.name}</dt>
                <dd>{a.value}</dd>
                <span>{["FOR", "AGI", "CON", "INT", "PRE", "ESP"][i]}</span>
              </div>
            ))}
          </dl>
          <div className="elven-movement">
            <Footprints aria-hidden="true" />
            <span>Deslocamento</span>
            <strong>{profile.movement}</strong>
          </div>
          {skillFacts.map((fact, i) => (
            <SkillPanel
              key={i}
              html={fact.fields.map((f) => f.html).join(" ")}
            />
          ))}
          {profile.id === "al-aqwa" ? (
            <AqwaTraitCards facts={otherFacts} />
          ) : (
            <NobleTraitCards facts={otherFacts} ownerId={profile.id} />
          )}
          {profile.abilities.length > 0 && (
            <div className="elven-repertoire-heading">
              <Gem aria-hidden="true" />
              <span>{queen ? arsenal : "Repertório"}</span>
              <i />
            </div>
          )}
          {showSources && (
            <dl
              className="court-source-grid"
              aria-label="Fontes das técnicas, sem contar a assinatura"
            >
              {Object.entries(sources).map(([name, count]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>
                    {count}
                    <small>{count === 1 ? "técnica" : "técnicas"}</small>
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {customRepertoire ?? (
            <>
              <div className="elven-ability-grid">
                {techniques.map((ability, i) => (
                  <AbilityCard
                    owner={profile.id}
                    key={ability.id}
                    ability={ability}
                    index={i}
                    artIndex={
                      theme ? profile.abilities.indexOf(ability) : undefined
                    }
                    Mark={Mark}
                    showSource={showSources}
                  />
                ))}
              </div>
              {reactions.length > 0 && (
                <>
                  <div className="elven-subheading">
                    <Orbit aria-hidden="true" />
                    <span>Respostas e contragolpes</span>
                  </div>
                  <div className="elven-reaction-grid">
                    {reactions.map((ability, i) => (
                      <AbilityCard
                        owner={profile.id}
                        key={ability.id}
                        ability={ability}
                        index={techniques.length + i}
                        artIndex={
                          theme ? profile.abilities.indexOf(ability) : undefined
                        }
                      />
                    ))}
                  </div>
                </>
              )}
              {signatures.map((ability, i) => (
                <AbilityCard
                  owner={profile.id}
                  key={ability.id}
                  ability={ability}
                  index={techniques.length + reactions.length + i}
                  artIndex={
                    theme ? profile.abilities.indexOf(ability) : undefined
                  }
                  Mark={Mark}
                  showSource={showSources}
                />
              ))}
            </>
          )}
          {afterCombat}
        </section>
      </DossierReading>
    </article>
  );
}

export function ElvenCourtSheets() {
  return (
    <div className="elven-court-sheets">
      {elven.courtProfiles.map((profile, index) => (
        <CourtDossier
          key={profile.id}
          profile={profile}
          index={index}
          identity={identities[index]}
        />
      ))}
    </div>
  );
}
