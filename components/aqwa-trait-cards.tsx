import { effectHints } from "@/lib/effect-hints";
import {
  AqwaOrnament,
  AqwaPathOrnament,
} from "@/components/aqwa-technique-ornament";
import { RoyalArmamentCard } from "@/components/royal-armament-card";
import { getRoyalArmament, isRoyalArmamentField } from "@/lib/royal-armaments";
import type { CSSProperties } from "react";

type Field = { label: string; html: string };

const gauntlet =
  "M31 68V44l-4-8 8-9 8 4 5-7 8 3 6-4 8 8v15l-8 15v7M31 59h31m-23-28 3 10m9-13 3 11m9-12 2 11M34 47l10 5 13-6m-26 18h31M29 69h35v7H29Z";
const hailRune =
  "M36 73V23m24 0v50M36 34l24 28M27 26l-4-4m46 4 4-4M27 70l-4 4m46-4 4 4";
const domains = [
  {
    title: "Força",
    accent: "#e6ad87",
    drawing:
      "M48 21v43M36 33l12-12 12 12M31 54l-10 10h54L65 54M35 70h26M37 46l11-10 11 10",
  },
  {
    title: "Resistência",
    accent: "#a7c6d1",
    drawing:
      "M48 22l20 8v16c0 11-7 20-20 27-13-7-20-16-20-27V30Zm0 8 12 5v11c0 7-4 13-12 18-8-5-12-11-12-18V35Zm0 11v12m-6-6h12",
  },
  {
    title: "Superação",
    accent: "#d6bf88",
    drawing:
      "M22 68h11V56h11V44h11V32h19M65 23l9 9-9 9M31 46l5-12-5-12-5 12 5 12Zm19 23 9-9h10",
  },
];

const traitStyles: Partial<
  Record<string, { category: string; accent: string; drawing: string }>
> = {
  Ações: {
    category: "Economia de turno",
    accent: "#c7b594",
    drawing:
      "M32 24h32M32 72h32M36 25v7c0 7 5 12 12 16-7 4-12 9-12 16v7m24-46v7c0 7-5 12-12 16 7 4 12 9 12 16v7M39 64h18M25 42l-6 6 6 6m46-12 6 6-6 6",
  },
  Punhos: {
    category: "Ataque básico",
    accent: "#e2a283",
    drawing:
      "M34 69V53l-7-9a5 5 0 0 1 8-6l6 6V29a4 4 0 0 1 8 0v9-13a4 4 0 0 1 8 0v13-9a4 4 0 0 1 8 0v12-6a4 4 0 0 1 8 0v13l-8 10v11ZM34 63h31M21 54h6m-6-20 4 4m6-13 4 4",
  },
  "Carne obstinada": {
    category: "Passiva",
    accent: "#c1c9a2",
    drawing:
      "M48 23 69 36 66 58 48 72 30 58 27 36Zm-16 17 9 10-6 8m12-34 5 16-9 11 9 9-4 11m19-33-15 2m14 17-14 3",
  },
};

function Copy({ html }: { html: string }) {
  return (
    <div
      className="aqwa-trait-copy"
      dangerouslySetInnerHTML={{ __html: effectHints(html) }}
    />
  );
}

function DomainCard({ field }: { field: Field }) {
  const [common, ...effects] = field.html.split(
    /\s+(?=Força ignora|Resistência dá|Superação protege)/u,
  );
  const structured =
    effects.length === domains.length && !field.html.includes("<");
  return (
    <section
      className="aqwa-technique aqwa-domains"
      id="aqwa-dominios"
      aria-labelledby="aqwa-dominios-titulo"
    >
      <header className="aqwa-technique-header">
        <AqwaOrnament drawing="M48 19 75 66H21Zm0 14 16 27H32Zm0 8 5 9H43ZM48 66v9M24 54l-7-4m55 4 7-4" />
        <div>
          <p>Essência e Manifestação</p>
          <h5 id="aqwa-dominios-titulo">Domínios</h5>
        </div>
      </header>
      <div className="aqwa-technique-rules">
        <Copy html={structured ? common : field.html} />
        {structured && (
          <div className="aqwa-domain-list">
            {domains.map((domain, index) => (
              <section
                className="aqwa-domain"
                key={domain.title}
                style={{ "--aqwa-ink": domain.accent } as CSSProperties}
              >
                <header>
                  <AqwaOrnament drawing={domain.drawing} />
                  <h6>{domain.title}</h6>
                </header>
                <Copy html={effects[index]} />
              </section>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function PathCard({ field }: { field: Field }) {
  const [opening, law, ...rules] = field.html.split(
    /\s+(?=Lei —|Enquanto\s+impõe\s+a\s+Lei,|Afirma\s+a\s+Lei|A\s+Culminação|Ao\s+concluir\s+a\s+Culminação)/u,
  );
  const structured =
    law?.startsWith("Lei —") && rules.length > 0 && !field.html.includes("<");
  return (
    <section
      className="aqwa-technique aqwa-path"
      id="aqwa-caminho"
      aria-labelledby="aqwa-caminho-titulo"
    >
      <header className="aqwa-technique-header">
        <div>
          <p>Caminho</p>
          <h5 id="aqwa-caminho-titulo">
            {field.label.replace(/^Caminho do\s+/u, "")}
          </h5>
        </div>
        <AqwaPathOrnament />
      </header>
      <div className="aqwa-technique-rules">
        {structured ? (
          <>
            <blockquote className="aqwa-path-law">
              <span>Lei</span>
              {law.replace(/^Lei —\s*/u, "")}
            </blockquote>
            <div className="aqwa-path-rules">
              {[opening, ...rules].map((rule) => (
                <Copy key={rule} html={rule} />
              ))}
            </div>
          </>
        ) : (
          <Copy html={field.html} />
        )}
      </div>
    </section>
  );
}

export function AqwaTraitCards({ facts }: { facts: { fields: Field[] }[] }) {
  const armament = getRoyalArmament("al-aqwa", facts);
  const fields = facts.flatMap((fact) => fact.fields);
  return (
    <div className="noble-trait-grid aqwa-traits">
      {armament && (
        <RoyalArmamentCard
          armament={armament}
          ornament={<AqwaOrnament drawing={gauntlet} />}
          runeOrnament={<AqwaOrnament drawing={hailRune} />}
        />
      )}
      {fields.map((field, index) => {
        if (armament && isRoyalArmamentField(field.label)) return null;
        if (/^Domínios\b/u.test(field.label))
          return <DomainCard key={index} field={field} />;
        if (/^Caminho\b/u.test(field.label))
          return <PathCard key={index} field={field} />;
        const style = Object.hasOwn(traitStyles, field.label)
          ? traitStyles[field.label]
          : undefined;
        return (
          <section
            className="aqwa-technique aqwa-trait"
            key={index}
            style={
              { "--aqwa-ink": style?.accent ?? "#c7b594" } as CSSProperties
            }
          >
            <header className="aqwa-technique-header">
              {style && <AqwaOrnament drawing={style.drawing} />}
              <div>
                {style && <p>{style.category}</p>}
                <h5>{field.label || "Traço"}</h5>
              </div>
            </header>
            <div className="aqwa-technique-rules">
              <Copy html={field.html} />
            </div>
          </section>
        );
      })}
    </div>
  );
}
