const symbols = {
  scepter:
    "M48 39v37m-7 0h14M48 39 35 28l13-11 13 11Zm-6-12h12m-6-6v12M31 24l-5-5m39 5 5-5",
  bracer:
    "M29 65V43l7-14 11 3 7-6 10 9 5 20-8 10v7H29Zm0-8h35m-30-7 26-6m-20-8 5 7m7-11 5 7",
  ebbCrown:
    "M25 27 38 36l10-14 10 14 13-9-7 20H32Zm-5 27q13-12 28 0t28 0M20 63q13-12 28 0t28 0M28 73h40",
  lament:
    "M24 37 37 45l11-22 11 22 13-8-7 29H31Zm16 5 7 8-4 8 8 7m-25 8h44M28 22v8m40-8v8m-20-14v4",
  blade: "M25 74l13-13m-4-9 10 10m-6-1 8-14 24-24-7 21-13 14-12 3Z",
  shield:
    "M48 23l20 8v18c0 11-8 19-20 25-12-6-20-14-20-25V31Zm0 10v29m-12-14h24",
  chain:
    "M27 58l14-14 10 10-14 14a7 7 0 0 1-10-10Zm18-16 14-14a7 7 0 0 1 10 10L55 52Zm-4 13 15-15",
  bolt: "M53 20 29 51h17l-4 25 25-33H51Z",
  prism: "M48 22 73 64H23Zm0 0v30m0 0L23 64m25-12 25 12M23 64l25 10 25-10",
  river: "M21 39q12-15 27 0t27 0M21 50q12-15 27 0t27 0M21 61q12-15 27 0t27 0",
  gate: "M27 73V47a21 21 0 0 1 42 0v26M35 73V47a13 13 0 0 1 26 0v26M22 73h52m-48-18h9m26 0h8M48 34v39",
  stone: "M23 63 39 29l18-5 16 39-25 12Zm16-34 9 46m9-51-9 51M23 63h50",
  scissors:
    "M49 47 66 25 60 61M47 47 30 25l6 36m13-14 10 13m-12-13L37 60M37 58a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm22 0a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z",
  root: "M48 20v43m0-15L29 32m19 15 19-15M25 63l10-9 13 9 13-9 10 9m-32 10 9-10 9 10",
  bow: "M32 21q42 27 0 54V21m-9 27h51m-9-8 9 8-9 8",
  flower:
    "M48 47c-24-26 24-26 0 0Zm0 0c26-24 26 24 0 0Zm0 0c24 26-24 26 0 0Zm0 0c-26 24-26-24 0 0Zm0 0v27m0-8-13-6m13 6 13-6",
  thorn: "M25 73 72 23M38 59l-1-16 13 5m4-7 13 3 2-12M26 52l8 9m18 2 8 8",
  drop: "M48 21c-5 13-18 22-18 35a18 18 0 0 0 36 0c0-13-13-22-18-35ZM38 57q0 9 9 10",
  moon: "M65 23a25 25 0 1 0 9 39 25 25 0 0 1-9-39Zm-9 24 7-7m-7 0 7 7",
  stitch:
    "M24 69 62 29l8-4-4 9-42 35Zm21-36q-21-8-22 7t24 12q18-4 24 9M40 65l5 5m6-13 5 5",
  lance: "M26 72 65 33m0 0-5-6 14-5-5 15Zm-28 18 11 11",
  claw: "M26 68q0-27 16-43-6 19-2 32m4 17q0-30 16-51-7 24-3 37m5 14q0-25 13-39-4 15 0 23",
  wing: "M25 74q18-45 49-49L63 42l8 6-17 5 5 6-17 3q-8 12-17 12Zm10-15 27-23",
  fire: "M48 20q0 12 13 21t10 19q-4 14-23 14-21 0-23-14-3-10 10-22 0 10 5 12 7-10 8-30Zm0 35q-10 12 0 18 10-6 0-18Z",
  volcano:
    "M22 71l18-32 8 5 8-5 18 32Zm13-24 9 9 4-12m8-5 3 14 7 4m-27-25-5-9m15 13V22m9 10 5-9",
  ice: "M48 21v54M25 35l46 26M25 61l46-26M40 26l8 8 8-8m-16 44 8-8 8 8M25 43l11-2-2-11m28 36-2-11 12-2M26 52l11 3-4 12m39-24-13-2 4-11",
  steam: "M27 72q14-14 0-26t0-23m21 49q14-14 0-26t0-23m21 49q14-14 0-26t0-23",
  anchor:
    "M48 31v44m-13-31h26M48 31a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM25 57q0 18 23 18t23-18m-52 5 6-6 6 6m34 0 6-6 6 6",
  vortex:
    "M26 39a24 24 0 1 1 12 32M38 71l-10-2 5-9m4-6a13 13 0 1 0 11-19m0 0 8-7m-8 7 6 7",
  crown: "M24 33 38 47l10-23 10 23 14-14-6 33H30Zm9 39h30m-22-17h14",
  eye: "M21 48q27-38 54 0-27 38-54 0Zm27-14 8 14-8 14-8-14Zm-20-4 6-7m34 7-6-7m-34 43 6 7m34-7-6 7",
  eclipse: "M61 25a26 26 0 1 0 10 35A24 24 0 0 1 61 25ZM75 25v18m-9-9h18",
  stars:
    "M48 20l5 17 17 5-17 5-5 17-5-17-17-5 17-5Zm-20 36v15m-7-7h14m35-13v19m-9-9h18",
  planet:
    "M48 26a22 22 0 1 0 0 44 22 22 0 0 0 0-44ZM21 55q-8 15 29 1 38-14 28-23-4-4-12-1",
  atom: "M48 22a26 10 90 1 0 0 52 26 10 90 1 0 0-52Zm-23 13a26 10 30 1 0 46 26 26 10 30 1 0-46-26Zm46 0a26 10 150 1 0-46 26 26 10 150 1 0 46-26ZM45 48h6",
  burst:
    "M48 19v15m0 28v15M19 48h15m28 0h15M27 27l11 11m20 20 11 11M27 69l11-11m20-20 11-11M48 39l9 9-9 9-9-9Z",
  lens: "M48 22q-28 26 0 52 28-26 0-52ZM22 40l52 16M22 56l52-16m-26-7v30",
  arrow: "M23 48h51M60 34l14 14-14 14M38 34l14 14-14 14",
  hourglass:
    "M31 23h34M31 73h34M36 24v9q0 8 12 15-12 7-12 15v9m24-48v9q0 8-12 15 12 7 12 15v9m-20-8h16",
  scales: "M48 21v51m-13 0h26M25 34l23-7 23 7m-46 0-9 23h18Zm46 0-9 23h18Z",
  book: "M48 34q-10-11-25-8v39q15-3 25 8 10-11 25-8V26q-15-3-25 8Zm0 0v39M29 39l12 5m-12 5 12 5m14-10 12-5m-12 15 12-5",
  fork: "M35 20v18q0 10 10 10v25m-20-53v18q0 10 10 10h10m9-28v18q0 10-9 10m22 25V22q-11 10-11 26h11",
  puppet:
    "M25 24h46M36 24v15m24-15v15m-12-15v10m0 0a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm-12 5-8 15 20-5 20 5-8-15m-12 10v10l-11 15m11-15 11 15",
  coin: "M48 22a26 26 0 1 0 0 52 26 26 0 0 0 0-52Zm0 8a18 18 0 1 0 0 36 18 18 0 0 0 0-36Zm0 8 10 10-10 10-10-10Z",
  apple:
    "M48 38q-16-10-22 4t4 27q6 9 18 3 12 6 18-3 10-13 4-27t-22-4Zm0 0q-3-11 5-16m-5 11q8-10 19-7-6 10-19 7",
  clay: "M28 68q-4-26 20-40 24 14 20 40Zm10-23 10 7 10-7m-19 13q9 9 18 0M33 73h30",
  halo: "M48 28a20 20 0 1 0 0 40 20 20 0 0 0 0-40ZM48 19v6m0 46v6m-29-29h6m46 0h6m-29-12v24M36 48h24",
  horn: "M26 58h15l23 13V25L41 38H26Zm15-20v20m-11 0 4 12h10l-4-12m29-21 8-4m-8 15h10m-10 11 8 4",
  rune: "M37 23v50m22-50v50M37 34l22 28M27 26l-4-4m46 4 4-4M27 70l-4 4m46-4 4 4",
  knot: "M48 24 72 48 48 72 24 48Zm0 12 12 12-12 12-12-12Zm0-12v12m0 24v12M24 48h12m24 0h12",
  heart: "M48 71 26 49q-9-12 2-20 11-6 20 6 9-12 20-6 11 8 2 20Z",
  mask: "M23 34q10-8 25 4 15-12 25-4l-6 24-19 13-19-13Zm8 10 11 4-6 5Zm34 0-11 4 6 5Z",
} as const;

type Symbol = keyof typeof symbols;
type Theme = {
  accent: string;
  crest: Symbol;
  sequence?: readonly Symbol[];
  frame: string;
};

const themes: Record<string, Theme> = {
  "rainha-aveline": {
    accent: "#e9c992",
    crest: "prism",
    frame: "M48 4 91 48 48 92 5 48Z",
    sequence: [
      "shield",
      "prism",
      "gate",
      "prism",
      "river",
      "scissors",
      "gate",
      "stone",
      "scissors",
      "halo",
    ],
  },
  "rainha-naerith": {
    accent: "#cedc9f",
    crest: "root",
    frame: "M48 5Q90 5 86 49 82 81 48 91 14 81 10 49 6 5 48 5Z",
    sequence: [
      "bow",
      "root",
      "flower",
      "root",
      "moon",
      "thorn",
      "drop",
      "shield",
      "wing",
      "flower",
      "halo",
    ],
  },
  "rainha-nosferato": {
    accent: "#f2a7b7",
    crest: "drop",
    frame: "M48 4C55 21 87 37 87 57a39 35 0 0 1-78 0C9 37 41 21 48 4Z",
    sequence: [
      "lance",
      "drop",
      "river",
      "blade",
      "vortex",
      "stitch",
      "shield",
      "crown",
    ],
  },
  "rainha-valac": {
    accent: "#d1afe3",
    crest: "crown",
    frame: "M9 14 31 8 48 18 65 8 87 14 81 62 48 91 15 62Z",
    sequence: [
      "vortex",
      "shield",
      "gate",
      "crown",
      "claw",
      "eclipse",
      "rune",
      "chain",
      "halo",
      "crown",
    ],
  },
  "rainha-sael": {
    accent: "#f5af7e",
    crest: "wing",
    frame: "M48 4 66 10 84 6 91 30 84 65 48 91 12 65 5 30 12 6 30 10Z",
    sequence: [
      "blade",
      "chain",
      "arrow",
      "shield",
      "wing",
      "crown",
      "bolt",
      "fire",
      "volcano",
      "stone",
      "claw",
      "burst",
    ],
  },
  "atargatis-kalypso": {
    accent: "#a9dadd",
    crest: "anchor",
    frame: "M14 16q15 8 34-7 19 15 34 7l9 33-18 28-25 14-25-14L5 49Z",
    sequence: [
      "ice",
      "gate",
      "steam",
      "steam",
      "blade",
      "scales",
      "claw",
      "shield",
      "vortex",
      "arrow",
      "anchor",
    ],
  },
  "nammu-salacia": {
    accent: "#b2d8ef",
    crest: "scales",
    frame: "M20 11h56l14 15v44L76 85H20L6 70V26Z",
    sequence: [
      "gate",
      "scales",
      "river",
      "ice",
      "heart",
      "scales",
      "crown",
      "shield",
    ],
  },
  "ummu-hubur": {
    accent: "#d8b3ee",
    crest: "eclipse",
    frame: "M48 5 85 19 91 48 78 79 48 91 18 79 5 48 11 19Z",
    sequence: [
      "stone",
      "river",
      "vortex",
      "volcano",
      "burst",
      "blade",
      "eclipse",
      "eye",
      "bolt",
      "prism",
    ],
  },
  "asteria-hubur": {
    accent: "#b9bff5",
    crest: "planet",
    frame:
      "M48 5 59 25 82 12 76 39 92 48 76 57 82 84 59 71 48 91 37 71 14 84 20 57 4 48 20 39 14 12 37 25Z",
    sequence: [
      "stars",
      "river",
      "vortex",
      "planet",
      "burst",
      "fire",
      "stone",
      "eclipse",
      "arrow",
      "eye",
      "halo",
    ],
  },
  "lachesis-hubur": {
    accent: "#b8da9f",
    crest: "atom",
    frame: "M25 9h46l21 39-21 39H25L4 48Z",
    sequence: [
      "atom",
      "hourglass",
      "burst",
      "shield",
      "blade",
      "eclipse",
      "rune",
      "bolt",
    ],
  },
  "atropos-hubur": {
    accent: "#a3d7ed",
    crest: "lens",
    frame: "M5 48 31 12h50l10 36-26 36H15Z",
    sequence: [
      "arrow",
      "vortex",
      "lens",
      "burst",
      "shield",
      "bow",
      "hourglass",
      "lens",
    ],
  },
  euphere: {
    accent: "#efae99",
    crest: "wing",
    frame: "M7 27 29 11l19 8 19-8 22 16-10 43-31 19-31-19Z",
    sequence: [
      "blade",
      "crown",
      "stone",
      "river",
      "claw",
      "bow",
      "eclipse",
      "wing",
      "eye",
    ],
  },
  "joao-e-maria": {
    accent: "#e2b891",
    crest: "fork",
    frame: "M48 12Q26 0 10 24T20 71l28 19 28-19q24-22 10-47T48 12Z",
    sequence: [
      "eclipse",
      "chain",
      "vortex",
      "fork",
      "claw",
      "blade",
      "arrow",
      "eye",
      "volcano",
    ],
  },
  geppeto: {
    accent: "#d4b3ea",
    crest: "puppet",
    frame: "M13 8h70l7 12-9 55-33 17-33-17L6 20Z",
    sequence: [
      "stitch",
      "gate",
      "puppet",
      "horn",
      "wing",
      "claw",
      "mask",
      "river",
      "fire",
    ],
  },
  ganancia: {
    accent: "#e7c689",
    crest: "coin",
    frame:
      "M48 6a42 42 0 1 0 0 84 42 42 0 0 0 0-84ZM12 48h6m60 0h6M48 12v6m0 60v6",
    sequence: ["eclipse", "lance", "heart", "stitch", "gate"],
  },
  nemetor: {
    accent: "#bdd3a4",
    crest: "hourglass",
    frame: "M16 9h64l-8 19 11 20-11 20 8 19H16l8-19-11-20 11-20Z",
    sequence: ["blade", "root", "thorn", "scales", "halo", "shield", "chain"],
  },
  "branca-de-neve": {
    accent: "#f0adc4",
    crest: "apple",
    frame:
      "M48 12C28 0 6 17 7 42c1 31 20 54 41 43 21 11 40-12 41-43C90 17 68 0 48 12Z",
    sequence: ["drop", "arrow", "flower", "rune", "lens", "apple"],
  },
  "maelia-veyr": {
    accent: "#accde5",
    crest: "clay",
    frame:
      "M14 16h13l4-7 17 4 17-4 4 7h13l5 15-3 17 3 17-5 15H69l-4 7-17-4-17 4-4-7H14L9 65l3-17-3-17Z",
    sequence: ["book", "lens", "clay", "shield", "gate"],
  },
  "prorrogadora-da-extincao": {
    accent: "#e9c6a6",
    crest: "halo",
    frame:
      "M48 5 59 17h19v18l13 13-13 13v18H59L48 91 37 79H18V61L5 48l13-13V17h19Z",
    sequence: [
      "stitch",
      "chain",
      "puppet",
      "mask",
      "book",
      "blade",
      "gate",
      "river",
      "stone",
      "prism",
      "heart",
      "crown",
      "coin",
      "apple",
      "clay",
      "fork",
      "fire",
      "hourglass",
    ],
  },
  pinoquio: {
    accent: "#e1be98",
    crest: "puppet",
    frame: "M25 8h46l13 17 7 22-7 24-13 17H25L12 71 5 47l7-22Z",
    sequence: ["chain", "lens", "puppet", "stitch"],
  },
};

export function dossierTheme(id: string) {
  return Object.hasOwn(themes, id) ? themes[id] : undefined;
}

const weapons: Partial<Record<string, Symbol>> = {
  "rainha-aveline": "scissors",
  "rainha-naerith": "bow",
  "rainha-nosferato": "lance",
  "rainha-valac": "scepter",
  "rainha-sael": "bracer",
  "atargatis-kalypso": "anchor",
  "nammu-salacia": "lance",
  "ummu-hubur": "blade",
};

function dossierSymbol(name: string, fallback: Symbol) {
  const rules: [RegExp, Symbol][] = [
    [/maré sem coroa/i, "ebbCrown"],
    [/terceiro lamento/i, "lament"],
    [/trombeta|julgamento/i, "horn"],
    [/runa|inscriç|maldição/i, "rune"],
    [/fogo|incêndi|brasa|chama|caldeirão/i, "fire"],
    [/sangue|hemorrag/i, "drop"],
    [/espírito|onisciência|olho|visão/i, "eye"],
    [/resistência|guarda|defesa|escudo|armadura/i, "shield"],
    [/velocidade|passo|deslocamento|fuga/i, "arrow"],
    [/técnica|precisão|geometria/i, "prism"],
    [/superação|cura|sopro|sutura/i, "heart"],
    [/força|terra|argila|peso/i, "stone"],
    [/caminho|lamento|imperium/i, "gate"],
    [/corrupç|frankenstein|costura|remendo/i, "stitch"],
    [/bênç|comunhão|divin|graça/i, "halo"],
    [/fio|marionete|cópia/i, "puppet"],
    [/tesoura|prumo|aurival/i, "scissors"],
    [/clavis|âncora/i, "anchor"],
    [/asta|haste|lança/i, "lance"],
    [/arco/i, "bow"],
    [/arma|luta|ataque|garra|corte|punho/i, "blade"],
    [/água|maré/i, "river"],
    [/reação|reflex|inversão/i, "vortex"],
    [/perícia|resolução|registro/i, "book"],
    [/ação|prazo|turno|fase/i, "hourglass"],
    [/maçã/i, "apple"],
  ];
  return rules.find(([rule]) => rule.test(name))?.[1] ?? fallback;
}

export function DossierOrnament({
  owner,
  name,
  kind = "trait",
  index,
}: {
  owner: string;
  name: string;
  kind?:
    | "technique"
    | "signature"
    | "trait"
    | "weapon"
    | "rune"
    | "blessing"
    | "crest";
  index?: number;
}) {
  const theme = dossierTheme(owner);
  if (!theme) return null;
  const fixed = {
    crest: theme.crest,
    rune: "rune",
    weapon: weapons[owner],
  } as const;
  const art =
    fixed[kind as keyof typeof fixed] ??
    (index !== undefined ? theme.sequence?.[index] : undefined) ??
    dossierSymbol(
      name,
      kind === "blessing" ? "halo" : kind === "trait" ? "knot" : theme.crest,
    );
  return (
    <svg
      className="dossier-ornament"
      aria-hidden="true"
      viewBox="0 0 96 96"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={theme.frame} strokeOpacity=".82" />
      <path
        d={theme.frame}
        transform="translate(8 8) scale(.8333)"
        strokeOpacity=".34"
      />
      <circle
        cx="48"
        cy="48"
        r="31"
        strokeOpacity=".24"
        strokeDasharray="1 4"
      />
      <path d={symbols[art]} strokeWidth="1.65" />
    </svg>
  );
}
