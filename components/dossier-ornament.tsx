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
  "candidata-sahar": {
    accent: "#e8af86",
    crest: "blade",
    frame:
      "M48.0 10.6L62.5 21.6L78.9 29.3L77.0 48.0L78.9 66.7L62.5 74.4L48.0 85.4L33.5 74.4L17.1 66.7L19.0 48.0L17.1 29.3L33.5 21.6Z",
    sequence: ["blade", "drop", "vortex", "claw", "arrow", "moon", "crown"],
  },
  "candidata-naima": {
    accent: "#c8dda5",
    crest: "drop",
    frame:
      "M48.0 10.6L63.8 20.9L80.8 29.3L79.7 48.0L80.8 66.7L63.8 75.1L48.0 85.4L32.2 75.1L15.2 66.7L16.3 48.0L15.2 29.3L32.2 20.9Z",
    sequence: ["bolt", "heart", "shield", "prism", "river", "eye"],
  },
  "candidata-zahra": {
    accent: "#e1b8a5",
    crest: "vortex",
    frame:
      "M48.0 10.6L65.2 20.1L82.6 29.3L82.4 48.0L82.6 66.7L65.2 75.9L48.0 85.4L30.8 75.9L13.4 66.7L13.6 48.0L13.4 29.3L30.8 20.1Z",
    sequence: ["vortex", "shield", "wing", "gate", "eye", "eclipse"],
  },
  "princesa-alucard": {
    accent: "#f4a7bb",
    crest: "moon",
    frame:
      "M48.0 10.6L66.6 19.4L84.5 29.3L85.2 48.0L84.5 66.7L66.6 76.6L48.0 85.4L29.4 76.6L11.5 66.7L10.8 48.0L11.5 29.3L29.4 19.4Z",
    sequence: [
      "eye",
      "blade",
      "moon",
      "drop",
      "mask",
      "gate",
      "eclipse",
      "halo",
    ],
  },
  "princesa-savia": {
    accent: "#b5dfcd",
    crest: "heart",
    frame:
      "M48.0 9.7L64.2 17.9L78.9 28.9L80.4 48.0L78.9 67.1L64.2 78.1L48.0 86.3L31.8 78.1L17.1 67.1L15.6 48.0L17.1 28.9L31.8 17.9Z",
    sequence: ["heart", "drop", "shield", "halo", "scales", "gate"],
  },
  "marquesado-dorne": {
    accent: "#bdd3e5",
    crest: "stone",
    frame:
      "M48.0 9.7L63.4 21.0L80.8 28.9L78.8 48.0L80.8 67.1L63.4 75.0L48.0 86.3L32.6 75.0L15.2 67.1L17.2 48.0L15.2 28.9L32.6 21.0Z",
    sequence: ["shield", "stone", "gate", "prism", "book"],
  },
  "marquesado-kessel": {
    accent: "#e8af86",
    crest: "lance",
    frame:
      "M48.0 9.7L64.7 20.3L82.6 28.9L81.5 48.0L82.6 67.1L64.7 75.7L48.0 86.3L31.3 75.7L13.4 67.1L14.5 48.0L13.4 28.9L31.3 20.3Z",
    sequence: ["blade", "arrow", "shield", "knot", "lance"],
  },
  "marques-andras": {
    accent: "#c8dda5",
    crest: "mask",
    frame:
      "M48.0 9.7L66.1 19.5L84.5 28.9L84.3 48.0L84.5 67.1L66.1 76.5L48.0 86.3L29.9 76.5L11.5 67.1L11.7 48.0L11.5 28.9L29.9 19.5Z",
    sequence: ["eye", "blade", "moon", "drop", "arrow"],
  },
  "marquesa-marchosias": {
    accent: "#e1b8a5",
    crest: "claw",
    frame:
      "M48.0 8.9L63.8 18.1L78.9 28.4L79.5 48.0L78.9 67.6L63.8 77.9L48.0 87.1L32.2 77.9L17.1 67.6L16.5 48.0L17.1 28.4L32.2 18.1Z",
    sequence: ["claw", "chain", "stone", "shield", "burst"],
  },
  "marquesa-iren": {
    accent: "#f4a7bb",
    crest: "book",
    frame:
      "M48.0 8.9L65.2 17.3L80.8 28.4L82.3 48.0L80.8 67.6L65.2 78.7L48.0 87.1L30.8 78.7L15.2 67.6L13.7 48.0L15.2 28.4L30.8 17.3Z",
    sequence: ["book", "gate", "stitch", "scales", "rune"],
  },
  "marques-torren": {
    accent: "#b5dfcd",
    crest: "prism",
    frame:
      "M48.0 8.9L64.3 20.4L82.6 28.4L80.5 48.0L82.6 67.6L64.3 75.6L48.0 87.1L31.7 75.6L13.4 67.6L15.5 48.0L13.4 28.4L31.7 20.4Z",
    sequence: ["shield", "burst", "chain", "stone", "gate"],
  },
  "condessa-octavia": {
    accent: "#bdd3e5",
    crest: "coin",
    frame:
      "M48.0 8.9L65.6 19.6L84.5 28.4L83.3 48.0L84.5 67.6L65.6 76.4L48.0 87.1L30.4 76.4L11.5 67.6L12.7 48.0L11.5 28.4L30.4 19.6Z",
    sequence: ["coin", "moon", "hourglass", "heart", "arrow"],
  },
  "valentino-heathcliff": {
    accent: "#e8af86",
    crest: "shield",
    frame:
      "M48.0 8.0L63.4 18.2L78.9 28.0L78.7 48.0L78.9 68.0L63.4 77.8L48.0 88.0L32.6 77.8L17.1 68.0L17.3 48.0L17.1 28.0L32.6 18.2Z",
    sequence: ["shield", "gate", "halo", "stone", "wing"],
  },
  "alaric-voss": {
    accent: "#c8dda5",
    crest: "stone",
    frame:
      "M48.0 8.0L64.7 17.4L80.8 28.0L81.4 48.0L80.8 68.0L64.7 78.6L48.0 88.0L31.3 78.6L15.2 68.0L14.6 48.0L15.2 28.0L31.3 17.4Z",
    sequence: ["chain", "blade", "shield", "vortex", "claw", "mask", "halo"],
  },
  "princesa-brigida": {
    accent: "#e1b8a5",
    crest: "bolt",
    frame:
      "M48.0 8.0L66.1 16.6L82.6 28.0L84.3 48.0L82.6 68.0L66.1 79.4L48.0 88.0L29.9 79.4L13.4 68.0L11.7 48.0L13.4 28.0L29.9 16.6Z",
    sequence: ["stone", "arrow", "shield", "blade", "chain", "wing", "fire"],
  },
  "conselheiro-tomas": {
    accent: "#f4a7bb",
    crest: "gate",
    frame:
      "M48.0 8.0L65.1 19.8L84.5 28.0L82.3 48.0L84.5 68.0L65.1 76.2L48.0 88.0L30.9 76.2L11.5 68.0L13.7 48.0L11.5 28.0L30.8 19.8Z",
    sequence: ["shield", "gate", "blade", "heart", "stone", "knot", "arrow"],
  },
  "caelen-solvarden": {
    accent: "#b5dfcd",
    crest: "stars",
    frame:
      "M48.0 7.1L62.9 18.4L78.9 27.6L77.9 48.0L78.9 68.4L62.9 77.6L48.0 88.8L33.1 77.6L17.1 68.4L18.1 48.0L17.1 27.6L33.1 18.4Z",
    sequence: ["blade", "lens", "shield", "burst", "prism"],
  },
  "glaukos-halikarnos": {
    accent: "#bdd3e5",
    crest: "anchor",
    frame:
      "M48.0 7.1L64.3 17.6L80.8 27.6L80.6 48.0L80.8 68.4L64.3 78.4L48.0 88.8L31.7 78.4L15.2 68.4L15.4 48.0L15.2 27.6L31.7 17.6Z",
    sequence: ["chain", "shield", "gate", "stone", "scales", "prism", "knot"],
  },
  "phorcys-pelagia": {
    accent: "#e8af86",
    crest: "lance",
    frame:
      "M48.0 7.1L65.7 16.7L82.6 27.6L83.3 48.0L82.6 68.4L65.7 79.3L48.0 88.8L30.3 79.3L13.4 68.4L12.7 48.0L13.4 27.6L30.3 16.7Z",
    sequence: ["lance", "vortex", "chain", "river", "eye", "drop", "arrow"],
  },
  "nereu-eclusa": {
    accent: "#c8dda5",
    crest: "knot",
    frame:
      "M48.0 7.1L67.1 15.9L84.5 27.6L86.2 48.0L84.5 68.4L67.1 80.1L48.0 88.8L28.9 80.1L11.5 68.4L9.8 48.0L11.5 27.6L28.9 15.9Z",
    sequence: ["river", "chain", "stone", "gate", "vortex", "prism"],
  },
  "beroso-salmoura": {
    accent: "#e1b8a5",
    crest: "scales",
    frame:
      "M48.0 6.3L62.5 18.6L78.9 27.1L77.0 48.0L78.9 68.9L62.5 77.4L48.0 89.7L33.5 77.4L17.1 68.9L19.0 48.0L17.1 27.1L33.5 18.6Z",
    sequence: ["book", "eye", "scales", "halo", "shield", "rune"],
  },
  "adapa-eclusa": {
    accent: "#f4a7bb",
    crest: "rune",
    frame:
      "M48.0 6.3L63.8 17.8L80.8 27.1L79.7 48.0L80.8 68.9L63.8 78.2L48.0 89.7L32.2 78.2L15.2 68.9L16.3 48.0L15.2 27.1L32.2 17.8Z",
    sequence: ["vortex", "gate", "shield", "scales", "chain", "arrow"],
  },
  "princesa-isadora": {
    accent: "#e8ba93",
    crest: "horn",
    frame:
      "M48.0 5.0L65.0 24.5L88.9 34.7L75.6 57.0L73.3 82.8L48.0 77.0L22.7 82.8L20.4 57.0L7.1 34.7L31.0 24.5Z",
    sequence: ["shield", "knot", "burst", "heart", "arrow", "gate", "halo"],
  },
  "princesa-belial": {
    accent: "#c5d9a2",
    crest: "blade",
    frame:
      "M48.0 5.0L64.2 22.8L87.1 30.1L77.7 52.3L80.5 76.2L56.5 76.8L35.9 89.3L25.3 67.6L5.4 54.1L20.7 35.5L24.8 11.8Z",
    sequence: ["eye", "blade", "fire", "vortex", "chain", "crown", "halo"],
  },
  "princesa-astaroth": {
    accent: "#b5d7ec",
    crest: "drop",
    frame:
      "M48.0 5.0L63.5 21.2L85.2 26.5L79.0 48.0L85.2 69.5L63.5 74.8L48.0 91.0L32.5 74.8L10.8 69.5L17.0 48.0L10.8 26.5L32.5 21.2Z",
    sequence: ["drop", "heart", "lens", "river", "shield", "volcano"],
  },
  "princesa-asmodeus": {
    accent: "#e8aab9",
    crest: "wing",
    frame:
      "M48.0 5.0L62.9 19.7L83.4 23.6L79.8 44.1L88.2 63.2L69.2 72.0L58.3 89.8L40.3 79.1L19.5 80.2L18.1 59.3L5.3 42.8L21.7 29.8L28.0 9.9Z",
    sequence: ["chain", "horn", "wing", "burst", "shield", "crown", "gate"],
  },
  "princesa-bael": {
    accent: "#d5b8ec",
    crest: "stone",
    frame:
      "M48.0 5.0L62.3 18.3L81.6 21.2L80.2 40.7L89.9 57.6L73.8 68.6L66.7 86.7L48.0 81.0L29.3 86.7L22.2 68.6L6.1 57.6L15.8 40.7L14.4 21.2L33.7 18.3Z",
    sequence: ["stone", "shield", "knot", "gate", "eye", "burst"],
  },
  "duque-agares": {
    accent: "#e8ba93",
    crest: "drop",
    frame:
      "M48.0 5.0L68.0 20.5L88.9 34.7L80.3 58.5L73.3 82.8L48.0 82.0L22.7 82.8L15.7 58.5L7.1 34.7L28.0 20.5Z",
    sequence: ["drop", "stitch", "heart", "crown", "chain"],
  },
  "princesa-maelis": {
    accent: "#c5d9a2",
    crest: "shield",
    frame:
      "M48.0 5.0L66.9 18.6L87.1 30.1L82.6 53.0L80.5 76.2L57.9 81.6L35.9 89.3L21.5 70.9L5.4 54.1L16.2 33.5L24.8 11.8Z",
    sequence: ["shield", "eye", "fire", "arrow", "gate", "stars", "wing"],
  },
  "duque-darian": {
    accent: "#b5d7ec",
    crest: "wing",
    frame:
      "M48.0 5.0L66.0 16.8L85.2 26.5L84.0 48.0L85.2 69.5L66.0 79.2L48.0 91.0L30.0 79.2L10.8 69.5L12.0 48.0L10.8 26.5L30.0 16.8Z",
    sequence: ["vortex", "chain", "scissors", "wing"],
  },
  "baronesa-otilia": {
    accent: "#e8aab9",
    crest: "bow",
    frame:
      "M48.0 5.0L65.2 15.2L83.4 23.6L84.7 43.5L88.2 63.2L72.5 75.7L58.3 89.8L39.1 83.9L19.5 80.2L13.4 61.1L5.3 42.8L17.5 27.0L28.0 9.9Z",
    sequence: ["bow", "gate", "chain"],
  },
  "condado-senn": {
    accent: "#d5b8ec",
    crest: "heart",
    frame:
      "M48.0 5.0L60.6 21.9L81.6 21.2L76.3 41.5L89.9 57.6L70.7 66.1L66.7 86.7L48.0 77.0L29.3 86.7L25.3 66.1L6.1 57.6L19.7 41.5L14.4 21.2L35.4 21.9Z",
    sequence: ["heart", "stitch", "shield"],
  },
  "viscondado-kost": {
    accent: "#e8ba93",
    crest: "eye",
    frame:
      "M48.0 5.0L65.6 23.7L88.9 34.7L76.5 57.3L73.3 82.8L48.0 78.0L22.7 82.8L19.5 57.3L7.1 34.7L30.4 23.7Z",
    sequence: ["eye", "bow", "arrow"],
  },
  "caroline-lunaviel": {
    accent: "#c5d9a2",
    crest: "moon",
    frame:
      "M48.0 5.0L64.8 21.9L87.1 30.1L78.7 52.4L80.5 76.2L56.7 77.7L35.9 89.3L24.6 68.3L5.4 54.1L19.8 35.1L24.8 11.8Z",
    sequence: [
      "moon",
      "mask",
      "blade",
      "burst",
      "claw",
      "vortex",
      "eclipse",
      "crown",
      "lens",
    ],
  },
  "eirik-malm": {
    accent: "#b5d7ec",
    crest: "prism",
    frame:
      "M48.0 5.0L64.0 20.3L85.2 26.5L80.0 48.0L85.2 69.5L64.0 75.7L48.0 91.0L32.0 75.7L10.8 69.5L16.0 48.0L10.8 26.5L32.0 20.3Z",
    sequence: [
      "steam",
      "drop",
      "fire",
      "arrow",
      "planet",
      "prism",
      "bow",
      "stone",
      "bolt",
    ],
  },
  "oren-damar": {
    accent: "#e8aab9",
    crest: "coin",
    frame:
      "M48.0 5.0L63.3 18.8L83.4 23.6L80.8 44.0L88.2 63.2L69.9 72.7L58.3 89.8L40.1 80.0L19.5 80.2L17.1 59.7L5.3 42.8L20.8 29.3L28.0 9.9Z",
    sequence: ["mask", "stone", "coin", "chain", "blade", "gate", "crown"],
  },
  "haldor-rusk": {
    accent: "#d5b8ec",
    crest: "scales",
    frame:
      "M48.0 5.0L62.8 17.4L81.6 21.2L81.1 40.4L89.9 57.6L74.6 69.2L66.7 86.7L48.0 82.0L29.3 86.7L21.4 69.2L6.1 57.6L14.9 40.4L14.4 21.2L33.2 17.4Z",
    sequence: ["scales", "gate", "chain", "prism", "shield", "blade", "arrow"],
  },
  "saira-namar": {
    accent: "#e8ba93",
    crest: "claw",
    frame:
      "M48.0 5.0L68.6 19.7L88.9 34.7L81.3 58.8L73.3 82.8L48.0 83.0L22.7 82.8L14.7 58.8L7.1 34.7L27.4 19.7Z",
    sequence: ["eclipse", "eye", "blade", "vortex", "stitch", "lens", "book"],
  },
  "idris-khar": {
    accent: "#c5d9a2",
    crest: "halo",
    frame:
      "M48.0 5.0L67.5 17.7L87.1 30.1L83.6 53.1L80.5 76.2L58.1 82.5L35.9 89.3L20.8 71.6L5.4 54.1L15.3 33.0L24.8 11.8Z",
    sequence: ["stars", "stone", "lance", "halo", "arrow", "shield", "fire"],
  },
  "galateia-kalypso": {
    accent: "#b5d7ec",
    crest: "lance",
    frame:
      "M48.0 5.0L66.5 16.0L85.2 26.5L85.0 48.0L85.2 69.5L66.5 80.0L48.0 91.0L29.5 80.0L10.8 69.5L11.0 48.0L10.8 26.5L29.5 16.0Z",
    sequence: ["ice", "shield", "lance", "vortex", "gate", "crown"],
  },
  "cymopoleia-kalypso": {
    accent: "#e8aab9",
    crest: "steam",
    frame:
      "M48.0 5.0L61.5 22.3L83.4 23.6L76.8 44.5L88.2 63.2L67.2 69.7L58.3 89.8L41.1 76.2L19.5 80.2L20.9 58.3L5.3 42.8L24.1 31.5L28.0 9.9Z",
    sequence: ["bolt", "steam", "vortex", "claw", "arrow", "burst"],
  },
  "proteus-bathys": {
    accent: "#d5b8ec",
    crest: "book",
    frame:
      "M48.0 5.0L61.0 21.0L81.6 21.2L77.2 41.3L89.9 57.6L71.5 66.7L66.7 86.7L48.0 78.0L29.3 86.7L24.5 66.7L6.1 57.6L18.8 41.3L14.4 21.2L35.0 21.0Z",
    sequence: ["book", "gate", "arrow", "scales"],
  },
  "triton-apsu": {
    accent: "#e8ba93",
    crest: "heart",
    frame:
      "M48.0 5.0L66.2 22.9L88.9 34.7L77.5 57.6L73.3 82.8L48.0 79.0L22.7 82.8L18.5 57.6L7.1 34.7L29.8 22.9Z",
    sequence: ["stitch", "chain", "shield", "halo"],
  },
  "princesa-ilyra": {
    accent: "#c5d9a2",
    crest: "bow",
    frame:
      "M48.0 5.0L65.3 21.1L87.1 30.1L79.7 52.6L80.5 76.2L57.0 78.7L35.9 89.3L23.8 69.0L5.4 54.1L18.9 34.7L24.8 11.8Z",
    sequence: ["fire", "drop", "volcano", "stars", "flower"],
  },
  "duque-thaerion": {
    accent: "#b5d7ec",
    crest: "lens",
    frame:
      "M48.0 5.0L64.5 19.4L85.2 26.5L81.0 48.0L85.2 69.5L64.5 76.6L48.0 91.0L31.5 76.6L10.8 69.5L15.0 48.0L10.8 26.5L31.5 19.4Z",
    sequence: ["halo", "lens", "prism", "drop", "eclipse"],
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
