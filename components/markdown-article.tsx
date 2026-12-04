const crestIds: Record<string, string> = {
  "Valyan": "1",
  "Kaelen": "2",
  "Aurelius": "3",
  "Kravak": "4",
  "Lumina": "5",
  "Tiberius": "6",
  "Zalmon": "7",
  "Gao-Zhan": "8",
  "Cydar": "9",
  "Kusanagi": "10",
  "Iscariot": "11",
  "Vorax": "12",
  "Ouroboros": "13",
  "Avaris": "14",
  "Somnia": "15",
  "Phix": "16",
  "Euryale": "17",
  "Nefera": "18",
  "Tartaros": "19",
  "Pyra": "20",
  "Boiuna": "21",
  "Ignis-Tatá": "22",
  "Abissal": "23",
  "Chakra": "24",
  "Alícea": "25",
  "Aethel": "26",
  "Galea": "27",
  "Rubi": "28",
  "Magnólia": "29",
  "Zamby": "30",
  "Loxley": "31",
  "Tupã-Curu": "32",
  "Caa-Pora": "33",
  "Pererê": "34",
  "Anhangú": "35",
  "Gorja": "36",
  "Chama Sem Rosto": "37",
  "Ocas": "38",
  "Cuco": "39",
  "Homem-Estática": "40",
  "Uyara": "41",
  "O Dançarino Oculto": "42",
  "O Mercador de Couro": "43",
  "Beliar": "44",
  "Quasimo": "45",
  "Força": "46",
  "Velocidade": "47",
  "Resistência": "48",
  "Técnica": "49",
  "Superação": "50",
  "Espírito": "51"
};
const filigree =
  '<svg class="section-filigree" viewBox="0 0 400 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M1 12h144q26 0 38-8l17 8-17 8q-12-8-38-8m255 0H255q-26 0-38-8l-17 8 17 8q12-8 38-8"/><path d="m200 1 11 11-11 11-11-11zM159 12l6-4 6 4-6 4zM229 12l6-4 6 4-6 4z"/></svg>';
const corner =
  '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="M2 18V2h16M5 14V5h9m-9 4 4-4"/></svg>';
const runeSeal =
  '<svg class="rune-seal" viewBox="0 0 64 64" fill="none" stroke="currentColor" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="28"/><circle cx="32" cy="32" r="21" stroke-dasharray="2 5"/><path d="m32 9 20 35H12zM32 55 12 20h40zM32 20v24m-10-12h20"/><circle cx="32" cy="32" r="5"/></svg>';
export function decorateRuleHtml(html: string, chapter: number) {
  if (chapter === 11 || chapter === 13) {
    html = html.replace(/<(h[34])([^>]*)>([^<]+)<\/\1>/g, (original, tag, attrs, title: string) => {
      const parts = title.split(" — ");
      const key = chapter === 11 ? title.replace(/^Domínio (?:da|do) /, "") :
        (crestIds[parts[0]] ? parts[0] : parts[1]);
      if (!crestIds[key]) return original;
      return `<${tag}${attrs} class="illuminated-title"><img alt="" width="68" height="68" src="/selos-divinos/${crestIds[key]}.svg"><span>${title}</span></${tag}>`;
    });
  }
  let heading = 0;
  let n = 0;
  const decorated = html
    .replace(
      /<h2 id="(runas-karmicas|runas-amaldicoadas|runas-elementais-ambientais)">([^<]+)<\/h2>/g,
      '<h2 id="$1" class="rune-catalog-heading">' +
        runeSeal +
        "<span>$2</span></h2>",
    )
    .replace(/<h2\b/g, () => (heading++ === 0 ? "<h2" : filigree + "<h2"))
    .replace(/<table\b[\s\S]*?<\/table>/g, (t) => {
      const kind =
        /Enquanto armada/.test(t) && /Karma Retido/.test(t)
          ? "karmic"
          : /Efeito ambiental/.test(t) && /Origem da inscrição/.test(t)
            ? "elemental"
            : undefined;
      return (
        '<div class="canon-table-wrap tome-table-wrap"' +
        (chapter === 11 && t.includes("Parede enfrentada") ? ' data-awakening="true"' : "") +
        (kind ? ` data-rune-kind="${kind}"` : "") +
        ' tabindex="0" role="region" aria-label="Tabela de regras com rolagem">' +
        t +
        "</div>"
      );
    })
    .replace(
      /<blockquote>/g,
      '<blockquote class="canon-callout">' + corner.repeat(4),
    )
    .replace(/<(h[23])([^>]*)>([^<]+)<\/\1>/g, (match, tag, attrs, label) => {
      if (
        !(
          (chapter === 5 &&
            tag === "h3" &&
            /^(Humano|Elfo|Anão|Demi-humano|Vampiro|Demônio|Ghoul|Tritão|Abissal)$/.test(
              label,
            )) ||
          (chapter === 6 &&
            tag === "h2" &&
            /Mercenário|Pugilista|Duelista|Tanque|Ranger|Ladrão|Assassino|Samaritano|Curandeiro|Alquimista|Inventor|Bardo|Ocultista|Especialista|Invocador|Elementalista|Conjurador/.test(
              label,
            ))
        )
      )
        return match;
      const sides = 3 + (n++ % 7);
      const points = Array.from({ length: sides }, (_, i) => {
        const t = (i * 2 * Math.PI) / sides;
        return `${12 + 9 * Math.cos(t)},${12 + 9 * Math.sin(t)}`;
      }).join(" ");
      return `<${tag}${attrs} class="ornate-lineage"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"><polygon points="${points}"/><circle cx="12" cy="12" r="3"/></svg>${label}</${tag}>`;
    });
  const blocks = decorated
    .replace(
      /<h4([^>]*)>(Etapa [IVX]+|Traço de Classe|Habilidade \d+|Ampliação)\s*[—–-]\s*([^<]+)<\/h4>/g,
      '<h4$1><span class="tome-stage-pill">$2</span>$3</h4>',
    )
    .replace(
      /<h3([^>]*)>(Exemplo[^<]*)<\/h3>/g,
      '<h3$1 class="tome-example-heading"><span class="tome-example-seal">EXEMPLO DE MESA</span>$2</h3>',
    );
  const cards = blocks.replace(
    /(<h4\b[^>]*>[\s\S]*?<\/h4>)([\s\S]*?)(?=<h[1-4]\b|<svg class="section-filigree"|$)/g,
    (_match, heading: string, body: string) =>
      heading.includes('id="cursed-effect-')
        ? '<section class="tome-ability-card tome-rune-card">' +
          heading.replace(/(<h4\b[^>]*>)/, "$1" + runeSeal) +
          body +
          "</section>"
        : '<section class="tome-ability-card">' + heading + body + "</section>",
  );
  const stack: string[] = [];
  return cards
    .split(/(<[^>]+>)/g)
    .map((part) => {
      if (part.startsWith("<")) {
        const close = part.match(/^<\/([a-z0-9]+)/i),
          open = part.match(/^<([a-z0-9]+)/i);
        if (close) {
          const i = stack.lastIndexOf(close[1].toLowerCase());
          if (i >= 0) stack.splice(i);
        } else if (
          open &&
          !/\/\s*>$/.test(part) &&
          !["br", "hr", "img", "input", "meta", "link"].includes(
            open[1].toLowerCase(),
          )
        )
          stack.push(open[1].toLowerCase());
        return part;
      }
      if (
        !stack.some((tag) =>
          ["script", "style", "code", "pre", "abbr"].includes(tag),
        )
      )
        part = part.replace(
          /\bTE\b/g,
          '<abbr title="Tempo de Expedição. 1 TE equivale a 2 horas de trabalho focado.">TE</abbr>',
        );
      if (
        stack.some(
          (t) =>
            /^h[1-6]$/.test(t) ||
            [
              "script",
              "style",
              "code",
              "pre",
              "svg",
              "a",
              "button",
              "span",
            ].includes(t),
        )
      )
        return part;
      return part.replace(
        /\b(?:\d+\s+Karma|Ação Principal|Ação de Movimento|Ação Livre|Ação Extra|Reação|Acerto Total|Acerto Parcial|Falha Crítica)\b/g,
        (term) => {
          const kind = /Karma$/.test(term)
            ? "karma"
            : /^(?:Ação|Reação)/.test(term)
              ? "action"
              : "outcome";
          return `<span class="tome-badge tome-badge-${kind}">${term}</span>`;
        },
      );
    })
    .join("");
}
export function MarkdownArticle({
  html,
  chapter,
}: {
  html: string;
  chapter: number;
}) {
  return (
    <div
      className={`rule-content codex-chapter-${chapter}`}
      dangerouslySetInnerHTML={{ __html: decorateRuleHtml(html, chapter) }}
    />
  );
}
