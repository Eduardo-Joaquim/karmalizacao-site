import characterRulesData from "@/data/character-rules.json";
import mageWeapons from "@/data/mage-weapons.json";
import raceBook from "@/data/race-book.json";
import racialProgression from "@/data/racial-progression.json";
import {
  ALL_SKILLS,
  ATTRIBUTES,
  BASE_SKILL_POINT_BUDGET,
  DOMAIN_NAMES,
  PRESENCE_SKILLS,
  SIZE_RULES,
  SKILL_GROUPS,
  getTrainingSkill,
  sizeFromHeight,
  type AttributeName,
  type BindingVow,
  type CharacterPayload,
  type DomainName,
} from "@/lib/character-model";
import { corruptedFormState } from "@/lib/corrupted-form";
import { inventoryState, inventoryTestPenalty } from "@/lib/inventory";
import { hasAwakenedPath, hasAxiom } from "@/lib/personal-path";

export type RuleFeature = {
  activationKarma?: number;
  name: string;
  kind: "Passiva" | "Habilidade" | "Fraqueza" | "Traço";
  description: string;
  stage?: string;
};

export type BonusChoiceSlot = {
  label: string;
  options: readonly string[];
  value: number;
  allowRepeat?: boolean;
  distinctGroup?: string;
};

type NumericBonus = {
  life: number;
  karma: number;
  armor: number;
  movement: number;
  resistance: number;
  attributes: Record<AttributeName, number>;
  skills: Record<string, number>;
};

export type SkillTier = "common" | "evolutive" | "transcendental";

export type SkillTierBonus = Record<SkillTier, number>;

export type SkillLevelBreakdown = {
  baseCommon: number;
  manualCommon: number;
  automaticCommon: number;
  sacrificedCommon: number;
  commonRaw: number;
  common: number;
  evolutiveRaw: number;
  evolutive: number;
  transcendentalRaw: number;
  transcendental: number;
  total: number;
  hasInvalidPoints: boolean;
};

export type RaceRule = {
  name: string;
  summary: string;
  automatic: Partial<Omit<NumericBonus, "attributes" | "skills">> & {
    attributes?: Partial<Record<AttributeName, number>>;
    skills?: Record<string, number>;
  };
  attributeSlots: BonusChoiceSlot[];
  skillSlots: BonusChoiceSlot[];
  features: RuleFeature[];
  customizationLabel?: string;
  customizationPlaceholder?: string;
};

export type ClassDefinition = {
  name: string;
  function: string;
  identity: string;
  initialBonus: string;
  classAttributeBonuses?: Partial<Record<AttributeName, number>>;
  recommendedAttributes: string;
  recommendedSkills: string;
  trait: { name: string; description: string };
  abilities: Array<{ name: string; usage: string; effect: string }>;
  progression: Array<{
    stage: string;
    status: string;
    systemStatus?: string;
    classStatus?: string;
    development: string;
  }>;
  amplifications: Array<{
    abilityName: string;
    name: string;
    description: string;
  }>;
};

type ClassInitialRule = {
  automatic: RaceRule["automatic"];
  attributeSlots?: BonusChoiceSlot[];
  skillSlots?: BonusChoiceSlot[];
};

export type AutomaticBonuses = NumericBonus & {
  attributeSources: Record<
    "race" | "class" | "stages",
    Record<AttributeName, number>
  >;
  skillTiers: Record<string, SkillTierBonus>;
  sources: Array<{ label: string; detail: string }>;
  stageAttributeSlots: BonusChoiceSlot[];
  raceAttributeSlots: BonusChoiceSlot[];
  raceSkillSlots: BonusChoiceSlot[];
  classAttributeSlots: BonusChoiceSlot[];
  classSkillSlots: BonusChoiceSlot[];
  progressionRewards: ProgressionRewards;
  stageGrowth: Pick<NumericBonus, "life" | "karma" | "armor">;
  pathKarma: number;
};

export type ProgressionRewards = {
  common: number;
  evolutive: number;
  transcendental: number;
};

const PHYSICAL_SKILLS = SKILL_GROUPS[0].skills;
const MENTAL_SKILLS = SKILL_GROUPS[1].skills;
const SOCIAL_SKILLS = SKILL_GROUPS[2].skills;
const SUPERNATURAL_SKILLS = SKILL_GROUPS[3].skills;

const anySkillSlot = (label: string, value = 1): BonusChoiceSlot => ({
  label,
  options: ALL_SKILLS,
  value,
});

export const RACE_RULES: Record<string, RaceRule> = Object.fromEntries(
  Object.entries(raceBook).map(([name, content]) => [
    name,
    {
      name,
      summary: content.summary,
      automatic: content.creation.automatic,
      attributeSlots: [],
      skillSlots: [],
      features: content.features as RuleFeature[],
    },
  ]),
);
const lineage = racialProgression as Record<
  string,
  {
    creation: {
      attributes: AttributeName[];
      skills: string[] | "*";
      skillCount: number;
      automatic: RaceRule["automatic"];
    };
    stageVIAttributes: AttributeName[];
  }
>;
for (const [name, { creation }] of Object.entries(lineage)) {
  const rule = RACE_RULES[name];
  rule.automatic = creation.automatic;
  rule.attributeSlots = [
    {
      label: "Atributo de linhagem",
      options: creation.attributes,
      value: 1,
      allowRepeat: true,
    },
  ];
  rule.skillSlots = Array.from({ length: creation.skillCount }, (_, i) => ({
    label: `Perícia de linhagem ${i + 1}`,
    options: creation.skills === "*" ? ALL_SKILLS : creation.skills,
    value: 1,
  }));
}
export function racialFeatures(draft: CharacterPayload) {
  const step = Math.max(1, getStageIndex(draft.stage));
  return (
    getRaceRule(draft.race)?.features.filter(
      (f) =>
        !f.stage ||
        ["I", "II", "III", "IV", "V", "VI", "VII"].indexOf(f.stage) + 1 <= step,
    ) ?? []
  );
}

export function tankProtectionProfile(stage: string, fortress = false) {
  const step = Math.max(1, Math.min(7, getStageIndex(stage)));
  return {
    reserve: 10 + 2 * step + (fortress ? 6 : 0),
    perResolution: fortress ? 6 : 5,
    rounds: fortress ? 4 : 3,
  };
}

export function vampireReconstitutionLife(stage: string) {
  const step = Math.min(7, getStageIndex(stage));
  return step >= 6 ? step * 2 + 2 : 0;
}

const CLASS_INITIAL_RULES: Record<string, ClassInitialRule> = {
  "Escriba Kármico": {
    automatic: {
      life: 2,
      karma: 8,
      attributes: { Intelecto: 2, Espírito: 1 },
      skills: { "Canalização de Karma": 1, Tática: 1 },
    },
  },
  Conjurador: {
    automatic: {
      life: 4,
      karma: 10,
      attributes: { Espírito: 1 },
      skills: { "Canalização de Karma": 1 },
    },
  },
  Mercenário: {
    automatic: { life: 8, karma: 6, skills: { Percepção: 1 } },
    skillSlots: [
      anySkillSlot("Treino mercenário — Perícia 1"),
      anySkillSlot("Treino mercenário — Perícia 2"),
    ],
  },
  Pugilista: {
    automatic: {
      life: 8,
      karma: 6,
      armor: 1,
      attributes: { Força: 1 },
      skills: { Luta: 1, Reflexos: 1 },
    },
  },
  Duelista: {
    automatic: { life: 6, karma: 6, armor: 2, skills: { Reflexos: 1 } },
    attributeSlots: [
      {
        label: "Estilo do Duelista",
        options: ["Agilidade", "Força"],
        value: 1,
      },
    ],
  },
  Tanque: {
    automatic: {
      life: 15,
      karma: 4,
      armor: 2,
      attributes: { Constituição: 1 },
    },
  },
  Ranger: {
    automatic: { karma: 8, armor: 1, attributes: { Agilidade: 1 } },
    skillSlots: [
      anySkillSlot("Treino Ranger — Perícia 1"),
      anySkillSlot("Treino Ranger — Perícia 2"),
    ],
  },
  Ladrão: {
    automatic: {
      life: 4,
      karma: 5,
      attributes: { Agilidade: 1 },
      skills: { Furtividade: 1, Reflexos: 1 },
    },
  },
  Assassino: {
    automatic: {
      life: 5,
      karma: 5,
      attributes: { Agilidade: 1, Presença: 1 },
      skills: { Furtividade: 1 },
    },
  },
  Samaritano: {
    automatic: { life: 4, karma: 12 },
    skillSlots: [
      {
        label: "Formação samaritana — Perícia 1",
        options: [...MENTAL_SKILLS, ...SOCIAL_SKILLS],
        value: 1,
      },
      {
        label: "Formação samaritana — Perícia 2",
        options: [...MENTAL_SKILLS, ...SOCIAL_SKILLS],
        value: 1,
      },
      {
        label: "Formação samaritana — Perícia 3",
        options: [...MENTAL_SKILLS, ...SOCIAL_SKILLS],
        value: 1,
      },
    ],
  },
  Curandeiro: {
    automatic: { life: 2, karma: 12, attributes: { Espírito: 1, Presença: 1 } },
  },
  Alquimista: {
    automatic: { karma: 8, attributes: { Intelecto: 2 } },
    skillSlots: [
      {
        label: "Formação alquímica — Perícia 1",
        options: MENTAL_SKILLS,
        value: 1,
      },
      {
        label: "Formação alquímica — Perícia 2",
        options: MENTAL_SKILLS,
        value: 1,
      },
      {
        label: "Formação alquímica — Perícia 3",
        options: MENTAL_SKILLS,
        value: 1,
      },
    ],
  },
  Inventor: {
    automatic: {
      karma: 8,
      attributes: { Intelecto: 2 },
      skills: { Criação: 1 },
    },
  },
  Bardo: {
    automatic: {
      karma: 12,
      attributes: { Presença: 1 },
      skills: Object.fromEntries(SOCIAL_SKILLS.map((skill) => [skill, 1])),
    },
  },
  Ocultista: {
    automatic: { karma: 8, attributes: { Espírito: 1, Presença: 1 } },
    skillSlots: [
      anySkillSlot("Estudo oculto — Perícia 1"),
      anySkillSlot("Estudo oculto — Perícia 2"),
    ],
  },
  Especialista: {
    automatic: { life: 6, karma: 8, attributes: { Intelecto: 1 } },
    skillSlots: [
      anySkillSlot("Especialização — Perícia 1"),
      anySkillSlot("Especialização — Perícia 2"),
      anySkillSlot("Especialização — Perícia 3"),
    ],
  },
  Invocador: {
    automatic: {
      karma: 10,
      attributes: { Presença: 1, Espírito: 1 },
      skills: { Conjuração: 1 },
    },
  },
  Elementalista: {
    automatic: {
      karma: 10,
      attributes: { Espírito: 1 },
    },
  },
};

// Surplus from an overlapping fixed grant is offered by addInitialBonus.
// It must not become an unconditional extra grant for the class.
CLASS_INITIAL_RULES.Elementalista.skillSlots = [
  {
    label: "Controle do elemento escolhido",
    options: ALL_SKILLS.filter((s) => s.startsWith("Controle de ")),
    value: 1,
  },
  anySkillSlot("Excedente de criação — Perícia coerente"),
];
CLASS_INITIAL_RULES.Samaritano.skillSlots = Array.from(
  { length: 3 },
  (_, i) => ({
    label: `Formação samaritana ${i + 1}`,
    options: [...MENTAL_SKILLS, ...SOCIAL_SKILLS],
    value: 1,
  }),
);

export const DOMAIN_RULES: Record<
  DomainName,
  { regent: string; essence: string; manifestation: string; fissure: string }
> = {
  Força: {
    regent: "Força 5+",
    essence:
      "uma vez por rodada, seu primeiro acerto total corpo a corpo regido por Força ignora 1 ponto de Resistência física. Sua manobra Empurrar começa em 3 metros, em vez de 2.",
    manifestation:
      "acrescente +1d20 aos testes de Força com Luta ou Atletismo. Uma vez por rodada, depois de um acerto total regido por Força, escolha acrescentar um dado do dano-base, rolado como dado adicional depois do crítico, ou empurrar o alvo 4 metros por uma trajetória possível. Esse empurrão não atravessa obstáculos sólidos. Ataques físicos e manobras ignoram Resistência natural Leve, Média ou Alta.",
    fissure:
      "Alcance e apoio físico continuam obrigatórios; alvos fixados ou muito maiores resistem ao deslocamento gratuito.",
  },
  Velocidade: {
    regent: "Agilidade 5+",
    essence:
      "+3 metros de Deslocamento, +1 CA e prioridade em empates de iniciativa contra quem não possuir a mesma Essência. Entre portadores, use o desempate normal.",
    manifestation:
      "acrescente +1d20 aos ataques regidos por Agilidade e aos testes de Reflexos e Acrobacia regidos por Agilidade. Uma vez por rodada, após um acerto total ou uma Evasão bem-sucedida, mova-se 2 metros por um trajeto possível. O movimento não concede outro ataque e continua sujeito a gatilhos explícitos. Receba uma Reação adicional por rodada.",
    fissure:
      "Imobilizado e Deslocamento 0 suspendem os metros adicionais; ataque imperceptível ainda impede Evasão.",
  },
  Resistência: {
    regent: "Constituição 5+",
    essence: "Resistência 1 contra dano de qualquer tipo.",
    manifestation:
      "acrescente +1d20 aos testes de Constituição com Atletismo ou Sobrevivência ligados a esforço físico. Receba mais 2 de Resistência física, totalizando 3 contra dano físico e 1 contra os demais tipos pela combinação deste Domínio. Uma vez durante a Manifestação, quando dano o levaria a 0 Vida, permaneça com 1. Perda direta de Vida que declare ignorar proteção não ativa essa permanência.",
    fissure:
      "Perda direta de Vida, dano mental ou espiritual, veneno, asfixia e condições não são reduzidos sem regra específica.",
  },
  Técnica: {
    regent: "Intelecto 5+",
    essence:
      "+1 no resultado de testes mentais treinados regidos por Intelecto. Esse bônus é separado do bônus Analítico.",
    manifestation:
      "acrescente +1d20 ao teste principal de qualquer técnica utilizada, qualquer que seja seu Atributo regente, desde que o alvo ou a situação seja percebido. Intelecto é o regente de acesso ao Domínio; uma técnica de Presença, Espírito, Força ou Agilidade também recebe o dado. Uma vez por turno, após o acerto total de uma técnica, realize Derrubar, Empurrar ou Desarmar contra um alvo atingido sem gastar outra ação, com o teste oposto normal e um meio coerente para executá-la. Sustente duas concentrações simultâneas.",
    fissure:
      "Alvos não percebidos, múltiplas fontes ocultas, cobertura total e mudança de padrão preservam seus efeitos.",
  },
  Espírito: {
    regent: "Espírito",
    essence:
      "Vontade Soberana — escolha permanentemente a sua vertente ao despertar.",
    manifestation:
      "Onisciência antecipa as ações inimigas e estende o alcance à Linha de Visão. Onipotência protege a primeira técnica sobrenatural e permite, uma vez por turno, conjurar como Ação Livre ou zerar o custo em Karma.",
    fissure: "Escolha uma vertente ao despertar.",
  },
  Superação: {
    regent: "Presença 5+ ou Espírito 5+",
    essence:
      "acrescente +2d20 aos testes contra medo, desespero, coerção, possessão e controle que ameacem diretamente um vínculo registrado ou a integridade de sua identidade. Uma ameaça inventada para justificar qualquer teste não atende ao requisito.",
    manifestation:
      "acrescente +1d20 aos testes de fontes de poder regidos por Presença ou Espírito. Enquanto sua Vida atual estiver em até 75% do máximo, receba +1 de dano e +1 de Resistência; em até 50%, +2; em até 25%, +3. Use apenas a maior faixa alcançada. Cura pode reduzir o benefício imediatamente. O dano fixo entra uma vez por resolução, depois do crítico e antes de divisão parcial ou distribuição entre Enxertos. A Resistência segue a ordem normal de redução. Ignore estados leves e o primeiro estado grave aplicado durante esta Manifestação.",
    fissure: "Exige Vínculo, Atributo e Perícia fixados na primeira Marca.",
  },
};

export const PATH_RUPTURES = [
  "Ângulo cego",
  "Recusa do resultado",
  "Sequência própria",
  "Expressão ampliada",
  "Território pessoal",
] as const;

export const PATH_PRICES = [
  "Corpo cobrado",
  "Fôlego consumido",
  "Guarda aberta",
  "Função sacrificada",
] as const;

export const PANTHEONS = [
  "Asa da Glória",
  "Asa da Autoridade",
  "Asa do Destino",
  "Asa da Balança",
  "Asa do Ciclo",
  "Asa da Pureza",
  "Asa do Mandato",
  "Asa do Assombro",
  "Asa da Reciprocidade",
  "Outro panteão",
] as const;

const classDefinitions = characterRulesData.classes as ClassDefinition[];

export function getClassDefinition(name: string): ClassDefinition | undefined {
  return classDefinitions.find((definition) => definition.name === name);
}

export function getRaceRule(name: string): RaceRule | undefined {
  return RACE_RULES[name];
}

export function getStageIndex(stage: string): number {
  const match = stage.match(/Etapa (VII|VI|V|IV|III|II|I)$/);
  if (!match) return 0;
  return ["", "I", "II", "III", "IV", "V", "VI", "VII"].indexOf(match[1]);
}

export function hasConfirmedFirstMilestone(
  draft: Pick<CharacterPayload, "stage" | "firstMilestoneConfirmed">,
): boolean {
  return draft.firstMilestoneConfirmed ?? getStageIndex(draft.stage) > 0;
}

export function getClassAbilityLimit(stage: string): number {
  const index = getStageIndex(stage);
  if (index >= 4) return 3;
  if (index >= 2) return 2;
  return 1;
}

export function getClassAmplificationLimit(stage: string): number {
  const index = getStageIndex(stage);
  if (index >= 7) return 2;
  if (index >= 6) return 1;
  return 0;
}

export function getProgressionRewards(
  path: string,
  stage: string,
  firstMilestoneConfirmed?: boolean,
): ProgressionRewards {
  if (!path || path === "Sem caminho")
    return { common: 0, evolutive: 0, transcendental: 0 };
  const index = Math.max(1, getStageIndex(stage));
  const confirmed = hasConfirmedFirstMilestone({
    stage,
    firstMilestoneConfirmed,
  });
  const common = Math.max(
    0,
    ([0, 1, 2, 3, 4, 5, 5, 5][index] ?? 0) - Number(!confirmed),
  );
  const evolutive = [0, 0, 0, 0, 1, 2, 4, 5][index] ?? 0;
  const transcendental = index >= 7 ? 1 : 0;
  return { common, evolutive, transcendental };
}

function createNumericBonus(): NumericBonus {
  return {
    life: 0,
    karma: 0,
    armor: 0,
    movement: 0,
    resistance: 0,
    attributes: Object.fromEntries(
      ATTRIBUTES.map((name) => [name, 0]),
    ) as Record<AttributeName, number>,
    skills: Object.fromEntries(ALL_SKILLS.map((name) => [name, 0])),
  };
}

function createSkillTierBonuses(): Record<string, SkillTierBonus> {
  return Object.fromEntries(
    ALL_SKILLS.map((name) => [
      name,
      { common: 0, evolutive: 0, transcendental: 0 },
    ]),
  );
}

function addPartialBonus(
  target: NumericBonus & { skillTiers?: Record<string, SkillTierBonus> },
  source?: RaceRule["automatic"],
  skillTier: SkillTier = "common",
) {
  if (!source) return;
  target.life += source.life ?? 0;
  target.karma += source.karma ?? 0;
  target.armor += source.armor ?? 0;
  target.movement += source.movement ?? 0;
  target.resistance += source.resistance ?? 0;
  for (const attribute of ATTRIBUTES) {
    target.attributes[attribute] += source.attributes?.[attribute] ?? 0;
  }
  for (const [skill, value] of Object.entries(source.skills ?? {})) {
    target.skills[skill] = (target.skills[skill] ?? 0) + value;
    if (target.skillTiers?.[skill]) {
      target.skillTiers[skill][skillTier] += value;
    }
  }
}

function parseStageStatus(status: string, stage: string) {
  const bonus = createNumericBonus();
  const slots: BonusChoiceSlot[] = [];
  let remaining = status;

  const pairPattern = new RegExp(
    `\\+(\\d+)\\s+(${ATTRIBUTES.join("|")})\\s+ou\\s+(${ATTRIBUTES.join("|")})`,
    "g",
  );
  remaining = remaining.replace(pairPattern, (_, value, first, second) => {
    slots.push({
      label: `${stage} — Atributo`,
      options: [first, second],
      value: Number(value),
      allowRepeat: true,
    });
    return " ";
  });

  const anyAttributePattern =
    /\+(\d+)\s+pontos? de Atributos?(?: diferentes)? à escolha/g;
  remaining = remaining.replace(anyAttributePattern, (text, value) => {
    for (let index = 0; index < Number(value); index += 1)
      slots.push({
        label: `${stage} — Atributo à escolha${Number(value) > 1 ? ` ${index + 1}` : ""}`,
        options: ATTRIBUTES,
        value: 1,
        allowRepeat: !text.includes("diferentes"),
        distinctGroup: stage,
      });
    return " ";
  });

  bonus.life += [...remaining.matchAll(/\+(\d+)\s+Vida máxima/g)].reduce(
    (sum, match) => sum + Number(match[1]),
    0,
  );
  bonus.karma += [...remaining.matchAll(/\+(\d+)\s+Karma máximo/g)].reduce(
    (sum, match) => sum + Number(match[1]),
    0,
  );
  bonus.armor += [...remaining.matchAll(/\+(\d+)\s+(?:na\s+)?CA/g)].reduce(
    (sum, match) => sum + Number(match[1]),
    0,
  );
  bonus.movement += [
    ...remaining.matchAll(/\+(\d+)\s+metro(?:s)? de Deslocamento/g),
  ].reduce((sum, match) => sum + Number(match[1]), 0);
  bonus.resistance += [...remaining.matchAll(/\+(\d+)\s+Resistência/g)].reduce(
    (sum, match) => sum + Number(match[1]),
    0,
  );

  for (const attribute of ATTRIBUTES) {
    const match = remaining.match(
      new RegExp(`\\+(\\d+)\\s+${attribute}(?:[.;]|\\s+e\\s+|$)`),
    );
    if (match) bonus.attributes[attribute] += Number(match[1]);
  }

  return { bonus, slots };
}

function applySlots(
  target: NumericBonus & { skillTiers?: Record<string, SkillTierBonus> },
  slots: BonusChoiceSlot[],
  selections: string[],
  kind: "attribute" | "skill",
  skillTier: SkillTier = "common",
) {
  slots.forEach((slot, index) => {
    const selected = selections[index];
    if (!selected || !slot.options.includes(selected)) return;
    if (
      kind === "attribute" &&
      bonusChoiceIsDisabled(slots, selections, selected, index)
    )
      return;
    if (
      kind === "attribute" &&
      ATTRIBUTES.includes(selected as AttributeName)
    ) {
      target.attributes[selected as AttributeName] += slot.value;
    }
    if (
      kind === "skill" &&
      ALL_SKILLS.includes(selected as (typeof ALL_SKILLS)[number])
    ) {
      target.skills[selected] = (target.skills[selected] ?? 0) + slot.value;
      if (target.skillTiers?.[selected]) {
        target.skillTiers[selected][skillTier] += slot.value;
      }
    }
  });
}

export function bonusChoiceIsDisabled(
  slots: BonusChoiceSlot[],
  selections: string[],
  option: string,
  slotIndex: number,
): boolean {
  const slot = slots[slotIndex];
  if (!slot || slot.allowRepeat) return false;
  return selections.some(
    (selection, index) =>
      index !== slotIndex &&
      selection === option &&
      (!slot.distinctGroup ||
        slots[index]?.distinctGroup === slot.distinctGroup),
  );
}

function emptyAttributeMap(): Record<AttributeName, number> {
  return Object.fromEntries(ATTRIBUTES.map((name) => [name, 0])) as Record<
    AttributeName,
    number
  >;
}

function attributeDifference(
  current: Record<AttributeName, number>,
  before: Record<AttributeName, number>,
): Record<AttributeName, number> {
  return Object.fromEntries(
    ATTRIBUTES.map((name) => [name, current[name] - before[name]]),
  ) as Record<AttributeName, number>;
}

// An initial level-1 grant never buys an Evolutive level or consumes one of
// the eight base points. A fixed grant that overlaps becomes an explicit choice.
function addInitialBonus(
  draft: CharacterPayload,
  target: AutomaticBonuses,
  source: ClassInitialRule["automatic"],
  slots: BonusChoiceSlot[],
  label: string,
) {
  addPartialBonus(target, { ...source, skills: undefined });
  for (const [skill, value] of Object.entries(source.skills ?? {})) {
    const points = draft.skills[skill] ?? { base: 0, bonus: 0 };
    const trained =
      points.base > getSacrificedPoints(draft, skill) ||
      points.bonus > 0 ||
      (target.skillTiers[skill]?.common ?? 0) > 0;
    if (trained && value === 1) {
      slots.push(anySkillSlot(`${label} — redirecionar ${skill} já treinada`));
    } else {
      addPartialBonus(target, { skills: { [skill]: value } });
    }
  }
}

export function calculateAutomaticBonuses(
  draft: CharacterPayload,
): AutomaticBonuses {
  const result = createNumericBonus() as AutomaticBonuses;
  result.skillTiers = createSkillTierBonuses();
  result.attributeSources = {
    race: emptyAttributeMap(),
    class: emptyAttributeMap(),
    stages: emptyAttributeMap(),
  };
  result.sources = [];
  result.stageGrowth = { life: 0, karma: 0, armor: 0 };
  result.pathKarma = 0;
  result.stageAttributeSlots = [];
  result.raceAttributeSlots = [];
  result.raceSkillSlots = [];
  result.classAttributeSlots = [];
  result.classSkillSlots = [];
  result.progressionRewards = getProgressionRewards(
    draft.path,
    draft.stage,
    draft.firstMilestoneConfirmed,
  );

  const race = getRaceRule(draft.race);
  if (race) {
    result.raceSkillSlots = [...race.skillSlots];
    addInitialBonus(
      draft,
      result,
      {
        ...race.automatic,
        movement:
          draft.race === "Demi-humano" ? (race.automatic.movement ?? 0) : 0,
      },
      result.raceSkillSlots,
      "Linhagem",
    );
    const racialStage = Math.max(1, getStageIndex(draft.stage));
    if (draft.race === "Elfo" && racialStage >= 4) result.karma += racialStage;
    if (draft.race === "Anão" && racialStage >= 4)
      result.life += 2 * racialStage;
    result.raceAttributeSlots = [...race.attributeSlots];
    if (racialStage >= 6)
      result.raceAttributeSlots.push({
        label: "Atributo da Etapa VI",
        options: lineage[draft.race].stageVIAttributes,
        value: 1,
        allowRepeat: true,
      });
    if (draft.race === "Elfo" && racialStage >= 2)
      result.raceSkillSlots = [
        ...result.raceSkillSlots,
        {
          label: "Refração do Véu Verde",
          options: ["Canalização de Karma", "Pontaria"],
          value: 1,
        },
      ];
    applySlots(
      result,
      result.raceAttributeSlots,
      draft.allocations.raceAttributes,
      "attribute",
    );
    applySlots(
      result,
      result.raceSkillSlots,
      draft.allocations.raceSkills,
      "skill",
    );
    result.sources.push({ label: `Raça — ${race.name}`, detail: race.summary });
    result.attributeSources.race = { ...result.attributes };
  }

  const classRule = CLASS_INITIAL_RULES[draft.className];
  const classDefinition = getClassDefinition(draft.className);
  const beforeClass = { ...result.attributes };
  if (classRule) {
    result.classSkillSlots = [...(classRule.skillSlots ?? [])];
    addInitialBonus(
      draft,
      result,
      {
        ...classRule.automatic,
        attributes:
          classDefinition?.classAttributeBonuses ??
          classRule.automatic.attributes,
      },
      result.classSkillSlots,
      "Classe",
    );
    if (draft.className === "Inventor")
      addPartialBonus(result, { skills: { Criação: 1 } }, "evolutive");
    result.classAttributeSlots = classRule.attributeSlots ?? [];
    applySlots(
      result,
      result.classAttributeSlots,
      draft.allocations.classAttributes,
      "attribute",
    );
    applySlots(
      result,
      result.classSkillSlots,
      draft.allocations.classSkills,
      "skill",
    );
    result.sources.push({
      label: `Classe — ${draft.className}`,
      detail: classDefinition?.initialBonus ?? "Bônus inicial aplicado.",
    });
  }
  result.attributeSources.class = attributeDifference(
    result.attributes,
    beforeClass,
  );

  const stageIndex = Math.max(1, getStageIndex(draft.stage));
  const beforeStages = { ...result.attributes };
  const firstMilestoneConfirmed = hasConfirmedFirstMilestone(draft);
  classDefinition?.progression
    .slice(0, stageIndex)
    .forEach((progression, index) => {
      if (index === 0 && !firstMilestoneConfirmed) return;
      const parsed = parseStageStatus(progression.status, progression.stage);
      addPartialBonus(result, parsed.bonus);
      for (const stat of ["life", "karma", "armor"] as const)
        result.stageGrowth[stat] += parsed.bonus[stat] ?? 0;
      result.stageAttributeSlots.push(...parsed.slots);
      result.sources.push({
        label: `${draft.className} · ${progression.stage}`,
        detail: progression.status,
      });
    });
  applySlots(
    result,
    result.stageAttributeSlots,
    draft.allocations.stageAttributes,
    "attribute",
  );
  result.attributeSources.stages = attributeDifference(
    result.attributes,
    beforeStages,
  );

  const rewards = result.progressionRewards;
  const progressionSelections: Array<[string[], number, SkillTier]> = [
    [draft.allocations.progressionCommonSkills, rewards.common, "common"],
    [
      draft.allocations.progressionEvolutiveSkills,
      rewards.evolutive,
      "evolutive",
    ],
    [
      draft.allocations.progressionTranscendentalSkills,
      rewards.transcendental,
      "transcendental",
    ],
  ];
  for (const [selections, limit, tier] of progressionSelections) {
    for (const skill of selections.slice(0, limit)) {
      if (ALL_SKILLS.includes(skill as (typeof ALL_SKILLS)[number])) {
        result.skills[skill] = (result.skills[skill] ?? 0) + 1;
        result.skillTiers[skill][tier] += 1;
      }
    }
  }
  if (draft.path !== "Sem caminho" && stageIndex > 0) {
    result.sources.push({
      label: `${draft.path} · ${draft.stage}`,
      detail: `${rewards.common} Comum, ${rewards.evolutive} Evolutivo e ${rewards.transcendental} Transcendental para distribuir.`,
    });
  }

  if (hasAwakenedPath(draft)) {
    const branch = draft.personalPath.branch;
    if (
      branch === "emancipacao" ||
      (branch === "independente" && !draft.divine.enabled)
    ) {
      result.pathKarma = 4;
      result.karma += result.pathKarma;
    }
    if (hasAxiom(draft, 3)) result.movement += 3;
    if (hasAxiom(draft, 4)) {
      result.life += 2 * stageIndex;
      result.armor += 1;
    }
  }
  const strength = getFinalAttribute(draft, result, "Força");
  if (
    draft.inventory.some(
      (item) =>
        item.catalogId === "cetro-de-combate" &&
        item.equipped &&
        item.quantity > 0 &&
        item.location !== "external" &&
        strength >=
          (mageWeapons.find((weapon) => weapon.id === item.catalogId)
            ?.strength ?? Infinity),
    )
  ) {
    result.attributes.Espírito += 1;
  }
  const awakenedDomains = draft.domains.filter(
    (domain) => domain.enabled && domain.awakened,
  );
  if (awakenedDomains.some((domain) => domain.name === "Velocidade")) {
    result.armor += 1;
    result.movement += 3;
    result.sources.push({
      label: "Domínio da Velocidade",
      detail: "Essência: +1 CA e +3 metros de Deslocamento.",
    });
  }
  if (awakenedDomains.some((domain) => domain.name === "Resistência")) {
    result.resistance += 1;
    result.sources.push({
      label: "Domínio da Resistência",
      detail: "Essência: Resistência 1 contra qualquer dano.",
    });
  }

  return result;
}

export function getEffectiveAttributes(
  draft: CharacterPayload,
  bonuses: AutomaticBonuses = calculateAutomaticBonuses(draft),
): Record<AttributeName, number> {
  return Object.fromEntries(
    ATTRIBUTES.map((attribute) => {
      const points = draft.attributes[attribute];
      return [
        attribute,
        points.base + points.bonus + bonuses.attributes[attribute],
      ];
    }),
  ) as Record<AttributeName, number>;
}

export function getAttributeBreakdown(
  draft: CharacterPayload,
  bonuses: AutomaticBonuses,
  attribute: AttributeName,
) {
  const race = bonuses.attributeSources?.race[attribute] ?? 0;
  const classBonus = bonuses.attributeSources?.class[attribute] ?? 0;
  const stages = bonuses.attributeSources?.stages[attribute] ?? 0;
  return {
    base: draft.attributes[attribute].base,
    race,
    class: classBonus,
    stages,
    other: bonuses.attributes[attribute] - race - classBonus - stages,
    manual: draft.attributes[attribute].bonus,
    total: getEffectiveAttributes(draft, bonuses)[attribute],
  };
}

export function attributeBreakdownText(
  draft: CharacterPayload,
  bonuses: AutomaticBonuses,
  attribute: AttributeName,
) {
  const value = getAttributeBreakdown(draft, bonuses, attribute);
  return `${value.base} Base + ${value.race} Raça + ${value.class} Classe + ${value.stages} Etapas${value.other ? ` + ${value.other} outros` : ""}${value.manual ? ` + ${value.manual} ajuste` : ""} = ${value.total} Total`;
}

export function getFinalAttribute(
  draft: CharacterPayload,
  bonuses: AutomaticBonuses,
  attribute: AttributeName,
): number {
  return getEffectiveAttributes(draft, bonuses)[attribute];
}

export function getFinalSkill(
  draft: CharacterPayload,
  bonuses: AutomaticBonuses,
  skill: string,
): number {
  return getSkillLevelBreakdown(draft, bonuses, skill).total;
}

export function getSkillLevelBreakdown(
  draft: CharacterPayload,
  bonuses: AutomaticBonuses,
  skill: string,
): SkillLevelBreakdown {
  skill = getTrainingSkill(skill);
  const points = draft.skills[skill] ?? { base: 0, bonus: 0 };
  const tierBonuses = bonuses.skillTiers?.[skill] ?? {
    common: bonuses.skills[skill] ?? 0,
    evolutive: 0,
    transcendental: 0,
  };
  const sacrificedCommon = getSacrificedPoints(draft, skill);
  const baseCommon = Math.max(0, points.base - sacrificedCommon);
  const manualCommon = Math.max(0, points.bonus);
  const automaticCommon = Math.max(0, tierBonuses.common);
  const commonRaw = baseCommon + manualCommon + automaticCommon;
  const common = Math.min(1, commonRaw);
  const evolutiveRaw = Math.max(0, tierBonuses.evolutive);
  const evolutive = common === 1 ? Math.min(1, evolutiveRaw) : 0;
  const transcendentalRaw = Math.max(0, tierBonuses.transcendental);
  const transcendental =
    getStageIndex(draft.stage) === 7 && common === 1 && evolutive === 1
      ? Math.min(1, transcendentalRaw)
      : 0;

  return {
    baseCommon,
    manualCommon,
    automaticCommon,
    sacrificedCommon,
    commonRaw,
    common,
    evolutiveRaw,
    evolutive,
    transcendentalRaw,
    transcendental,
    total: common + evolutive + transcendental,
    hasInvalidPoints:
      points.base < sacrificedCommon ||
      commonRaw > 1 ||
      evolutiveRaw > 1 ||
      (evolutiveRaw > 0 && common < 1) ||
      transcendentalRaw > 1 ||
      (transcendentalRaw > 0 && (common < 1 || evolutive < 1)),
  };
}

export function canAllocateSkillPoint(
  draft: CharacterPayload,
  bonuses: AutomaticBonuses,
  skill: string,
  tier: SkillTier,
  value = 1,
  currentlyAssigned = false,
): boolean {
  const breakdown = getSkillLevelBreakdown(draft, bonuses, skill);
  const alreadyCounted = currentlyAssigned ? value : 0;

  if (tier === "common") {
    return breakdown.commonRaw - alreadyCounted + value <= 1;
  }

  if (tier === "evolutive") {
    return (
      breakdown.common === 1 &&
      breakdown.evolutiveRaw - alreadyCounted + value <= 1
    );
  }

  return (
    getStageIndex(draft.stage) === 7 &&
    breakdown.common === 1 &&
    breakdown.evolutive === 1 &&
    breakdown.transcendentalRaw - alreadyCounted + value <= 1
  );
}

export function redirectManualSkillGrant(
  draft: CharacterPayload,
  source: string,
  target: string,
): CharacterPayload {
  if (
    source === target ||
    !ALL_SKILLS.includes(target as (typeof ALL_SKILLS)[number])
  )
    throw new Error("Escolha outra Perícia Comum elegível.");
  const sourcePoints = draft.skills[source];
  const automatic = calculateAutomaticBonuses(draft);
  if (
    !sourcePoints?.bonus ||
    getSkillLevelBreakdown(draft, automatic, source).commonRaw <= 1
  )
    throw new Error("Não há treinamento adicional sobreposto nesta Perícia.");
  if (getSkillLevelBreakdown(draft, automatic, target).commonRaw !== 0)
    throw new Error("A Perícia de destino já possui treinamento Comum.");
  return {
    ...draft,
    skills: {
      ...draft.skills,
      [source]: { ...sourcePoints, bonus: sourcePoints.bonus - 1 },
      [target]: {
        ...(draft.skills[target] ?? { base: 0, bonus: 0 }),
        bonus: 1,
      },
    },
  };
}

export function getDomainRegentAttribute(
  name: DomainName,
): AttributeName | null {
  const mapping: Record<DomainName, AttributeName | null> = {
    Força: "Força",
    Velocidade: "Agilidade",
    Resistência: "Constituição",
    Técnica: "Intelecto",
    Superação: null,
    Espírito: "Espírito",
  };
  return mapping[name];
}

export const BASE_ARMOR = 12;
export const BASE_KARMA = 10;
export { SIZE_RULES, sizeFromHeight } from "@/lib/character-model";

export function calculateDerivedStats(
  draft: CharacterPayload,
  automatic: AutomaticBonuses,
) {
  const attributes = getEffectiveAttributes(draft, automatic);
  const strength = attributes.Força;
  const agility = attributes.Agilidade;
  const constitution = attributes.Constituição;
  const spirit = attributes.Espírito;
  const size =
    SIZE_RULES[
      draft.heightCm === null ? draft.size : sizeFromHeight(draft.heightCm)
    ];
  const burden = inventoryState(
    draft.inventory,
    strength,
    agility,
    draft.heightCm === null ? draft.size : sizeFromHeight(draft.heightCm),
    (draft.loadModifier ?? 0) + (draft.race === "Anão" ? 2 : 0),
  );
  const form = corruptedFormState(
    draft,
    getFinalSkill(draft, automatic, "Controle da Corrupção"),
  );
  const baseMovement = Math.max(
    1,
    5 +
      agility +
      size.movement +
      automatic.movement +
      form.movementBonus -
      (draft.race === "Anão" ? 0 : burden.equipmentMovement),
  );
  const finalMovement =
    burden.tier === 4
      ? 0
      : burden.tier === 3
        ? Math.max(1, Math.floor(baseMovement / 4))
        : Math.max(
            burden.tier === 2 ? 2 : 1,
            baseMovement + burden.movementBonus,
          );
  return {
    initiative: initiativeTest(agility),
    lifeBreakdown: `${size.life} base do porte + ${2 * constitution} Constituição (2 × ${constitution}) + ${strength} Força + ${automatic.stageGrowth.life} Etapa + ${automatic.life - automatic.stageGrowth.life} outros bônus`,
    karmaBreakdown: `${BASE_KARMA} base + ${2 * spirit} Espírito (2 × ${spirit}) + ${automatic.stageGrowth.karma} Etapa + ${automatic.pathKarma} Caminho + ${automatic.karma - automatic.stageGrowth.karma - automatic.pathKarma} outros bônus`,
    armorBreakdown: `${BASE_ARMOR} base + ${Math.min(agility, burden.agilityCap)} Agilidade + ${automatic.stageGrowth.armor} Etapa + ${burden.armorBonus} equipamento + ${size.armor + automatic.armor - automatic.stageGrowth.armor + form.armorBonus - burden.armorPenalty} outros ajustes`,
    armorRegent: "Agilidade" as const,
    armorRegentValue: agility,
    life: size.life + 2 * constitution + strength + automatic.life,
    karma: BASE_KARMA + 2 * spirit + automatic.karma,
    armor: Math.max(
      0,
      BASE_ARMOR +
        Math.min(agility, burden.agilityCap) +
        size.armor +
        automatic.armor +
        burden.armorBonus +
        form.armorBonus -
        burden.armorPenalty,
    ),
    movement: finalMovement,
    load: burden.capacity,
    resistance: automatic.resistance,
  };
}

export function initiativeTest(
  agility: number,
  specificBonus = 0,
  specificDice = 0,
) {
  const dice =
    agility === 0 ? 1 : Math.max(1, Math.ceil(agility / 2) + specificDice);
  const bonus = agility === 0 ? -4 : agility + specificBonus;
  return {
    agility,
    dice,
    bonus,
    formula: `${dice}d20 ${bonus < 0 ? "−" : "+"} ${Math.abs(bonus)}`,
  };
}

export { PRESENCE_SKILLS };

export function defaultApproach(skill: string): AttributeName {
  if (["Luta", "Atletismo"].includes(skill)) return "Força";
  if (
    [
      "Acrobacia",
      "Furtividade",
      "Pontaria",
      "Reflexos",
      "Ladinagem",
      "Condução",
    ].includes(skill)
  )
    return "Agilidade";
  if (skill === "Sobrevivência") return "Constituição";
  if ((MENTAL_SKILLS as readonly string[]).includes(skill)) return "Intelecto";
  if (
    (SOCIAL_SKILLS as readonly string[]).includes(skill) ||
    PRESENCE_SKILLS.includes(skill)
  )
    return "Presença";
  return "Espírito";
}

export function skillBonusExplanation(
  test: ReturnType<typeof getSkillTest>,
): string {
  if (test.value === 0 && !test.level)
    return `${test.attribute} 0: −4 no teste destreinado.`;
  if (!test.level)
    return "Perícia destreinada: 1d20 de base, sem treinamento nem Analítico.";
  const parts = [
    `${test.trainingBonus} Treinamento`,
    test.analyticBonus && `${test.analyticBonus} Analítico`,
    test.domainBonus && `${test.domainBonus} Domínio da Técnica`,
    test.focusBonus && `${test.focusBonus} Foco`,
  ].filter(Boolean);
  return `+${parts.join(" + ")} = +${test.bonus}`;
}

export function getSkillTest(
  draft: CharacterPayload,
  automatic: AutomaticBonuses,
  skill: string,
  approach?: AttributeName,
  oneUseVowId?: string,
  testPurpose?: "evasion" | "movement" | "perception" | "technique",
) {
  const intellect = getFinalAttribute(draft, automatic, "Intelecto");
  const mental =
    (MENTAL_SKILLS as readonly string[]).includes(skill) ||
    skill === "Sobrevivência";
  const attribute: AttributeName =
    skill === "Persuasão" && approach === "Intelecto"
      ? "Intelecto"
      : PRESENCE_SKILLS.includes(skill) ||
          (SOCIAL_SKILLS as readonly string[]).includes(skill)
        ? "Presença"
        : (approach ?? defaultApproach(skill));
  const value = getFinalAttribute(draft, automatic, attribute);
  const permanentLevel = getFinalSkill(draft, automatic, skill);
  const vow = draft.vows.find((item) => item.id === oneUseVowId);
  const oneUse = Boolean(
    vow &&
    vow.kind === "sacrifice" &&
    vow.status === "sealed" &&
    vow.approved &&
    vow.targetSkill === getTrainingSkill(skill) &&
    permanentLevel === 2 &&
    getVowErrors(draft, automatic).length === 0,
  );
  const level = permanentLevel;
  const form = corruptedFormState(
    draft,
    getFinalSkill(draft, automatic, "Controle da Corrupção"),
  );
  const racialStage = getStageIndex(draft.stage);
  const racialDice = Number(
    draft.race === "Demônio" &&
      racialStage >= 4 &&
      ["Intimidação", "Comunhão Divina", "Controle da Corrupção"].includes(
        skill,
      ),
  );
  const formDice =
    racialDice +
    (form.full &&
    form.selected.includes("instinto") &&
    draft.corruption.formFocus === testPurpose &&
    ((testPurpose === "evasion" && skill === "Reflexos") ||
      (testPurpose === "movement" && skill === "Atletismo") ||
      (testPurpose === "perception" && skill === "Percepção"))
      ? 1
      : 0);
  const inventoryPenalty = inventoryTestPenalty(
    draft.inventory,
    getFinalAttribute(draft, automatic, "Força"),
    getFinalAttribute(draft, automatic, "Agilidade"),
    draft.heightCm === null ? draft.size : sizeFromHeight(draft.heightCm),
    draft.loadModifier ?? 0,
    skill,
    ["Força", "Agilidade", "Constituição"].includes(attribute) ||
      [
        "Atletismo",
        "Acrobacia",
        "Furtividade",
        "Luta",
        "Reflexos",
        "Evasão",
      ].includes(skill),
  );
  const equipped = (id: string) =>
    draft.inventory.some(
      (item) =>
        item.catalogId === id &&
        item.equipped &&
        item.quantity > 0 &&
        item.location !== "external",
    );
  const analyticIntellect = intellect + (equipped("grimorio") ? 1 : 0);
  const runeAnalytic =
    draft.className === "Escriba Kármico" &&
    skill === "Canalização de Karma" &&
    testPurpose === "technique";
  const focusBonus =
    level > 0 &&
    value > 0 &&
    skill === "Canalização de Karma" &&
    equipped("orbe-de-convergencia")
      ? 2
      : 0;
  const analyticBonus =
    attribute === "Intelecto" &&
    (mental || runeAnalytic) &&
    !(SOCIAL_SKILLS as readonly string[]).includes(skill) &&
    level > 0 &&
    value > 0
      ? Math.min(3, analyticIntellect)
      : 0;
  const manifested = (name: string) =>
    draft.domains.some((d) => d.name === name && d.enabled && d.awakened) &&
    (draft.combat?.domainRounds[name] ?? 0) > 0;
  const domainDice =
    Number(
      attribute === "Força" &&
        ["Luta", "Atletismo"].includes(skill) &&
        manifested("Força"),
    ) +
    Number(
      attribute === "Agilidade" &&
        ["Luta", "Pontaria", "Reflexos", "Acrobacia"].includes(skill) &&
        manifested("Velocidade"),
    ) +
    Number(
      attribute === "Constituição" &&
        ["Atletismo", "Sobrevivência"].includes(skill) &&
        manifested("Resistência"),
    ) +
    Number(testPurpose === "technique" && manifested("Técnica")) +
    Number(
      ["Presença", "Espírito"].includes(attribute) &&
        testPurpose === "technique" &&
        manifested("Superação"),
    );
  const trainingBonus = oneUse ? 10 : ([0, 2, 5, 10][level] ?? 0);
  const domainBonus = Number(
    attribute === "Intelecto" &&
      mental &&
      intellect >= 5 &&
      level > 0 &&
      draft.domains.some(
        (domain) =>
          domain.name === "Técnica" && domain.enabled && domain.awakened,
      ),
  );
  const trainedPool = value > 0 && level > 0;
  const baseDice = trainedPool
    ? Math.ceil(value / 2) + formDice + domainDice
    : 1;
  const pool = baseDice - inventoryPenalty.dicePenalty;
  return {
    attribute,
    value,
    level,
    permanentLevel,
    analyticBonus,
    domainBonus,
    trainingBonus,
    focusBonus,
    oneUse,
    inventoryPenalty,
    formDice: trainedPool ? formDice : 0,
    domainDice: trainedPool ? domainDice : 0,
    baseDice,
    bonus:
      value === 0 && !level
        ? -4
        : trainingBonus + analyticBonus + focusBonus + domainBonus,
    dice: pool <= 0 ? 2 : pool,
    selection: pool <= 0 ? ("menor" as const) : ("maior" as const),
  };
}

export const VOW_WEIGHTS = [
  {
    weight: 1,
    name: "Limitado",
    potency: 1,
    dc: 15,
    karma: 1,
    slots: 1,
    restriction:
      "Uma opção útil fica indisponível por uma cena, ou uma condição tática pode ser explorada.",
    ceiling: "+1 dado em um teste definido, uma vez.",
  },
  {
    weight: 2,
    name: "Severo",
    potency: 3,
    dc: 18,
    karma: 3,
    slots: 1,
    restriction:
      "Uma ferramenta, posição ou opção central fica indisponível durante um conflito inteiro.",
    ceiling:
      "+2 CA sob um gatilho específico por uma cena OU −2 Karma em uma técnica nomeada, uma vez por turno durante essa cena.",
  },
  {
    weight: 3,
    name: "Grave",
    potency: 7,
    dc: 21,
    karma: 5,
    slots: 2,
    restriction:
      "Um recurso importante é comprometido por longo prazo, ou ocorre um sacrifício menor irrevogável.",
    ceiling:
      "+2 dados em um teste definido OU uma técnica conhecida um grau acima, até IV, uma vez OU o sacrifício especial.",
  },
  {
    weight: 4,
    name: "Sacrificial",
    potency: 15,
    dc: 24,
    karma: 8,
    slots: 3,
    restriction:
      "Uma capacidade central, acesso importante ou parte da identidade é perdida permanentemente.",
    ceiling:
      "Uma técnica preparada de grau V, uma vez, OU dobrar somente os dados-base de uma execução.",
  },
  {
    weight: 5,
    name: "Absoluto",
    potency: 31,
    dc: 27,
    karma: 13,
    slots: 3,
    restriction:
      "Uma fonte inteira, um futuro indispensável ou uma consequência irreversível de campanha é colocado em jogo.",
    ceiling:
      "Até duas permissões Sacrificiais na mesma execução definida OU uma exceção narrativa equivalente e finita.",
  },
] as const;

export function getVowCapacity(
  draft: CharacterPayload,
  automatic: AutomaticBonuses,
) {
  return Math.max(
    1,
    1 + Math.floor(getFinalAttribute(draft, automatic, "Espírito") / 2),
  );
}

export function getSacrificedPoints(
  draft: CharacterPayload,
  skill?: string,
): number {
  return draft.vows
    .filter(
      (vow) =>
        vow.kind === "sacrifice" &&
        vow.approved &&
        ["sealed", "spent", "broken"].includes(vow.status),
    )
    .flatMap((vow) => vow.sacrifices)
    .filter((entry) => !skill || entry.skill === skill)
    .reduce((sum, entry) => sum + entry.points, 0);
}

export function getVowErrors(
  draft: CharacterPayload,
  automatic: AutomaticBonuses,
): string[] {
  const errors: string[] = [];
  const sealed = draft.vows.filter((vow) => vow.status !== "draft");
  if (new Set(draft.vows.map((vow) => vow.id)).size !== draft.vows.length)
    errors.push("Cada Voto precisa de um identificador único.");
  if (
    sealed.filter(
      (vow) => vow.kind === "sacrifice" && vow.status !== "completed",
    ).length > 1
  )
    errors.push(
      "Conclua o marco do Voto anterior antes de selar outra Memória.",
    );
  const occupied = sealed
    .filter(
      (vow) =>
        vow.status === "sealed" ||
        (vow.kind === "sacrifice" && ["spent", "broken"].includes(vow.status)),
    )
    .reduce((sum, vow) => sum + (VOW_WEIGHTS[vow.weight - 1]?.slots ?? 99), 0);
  if (occupied > getVowCapacity(draft, automatic))
    errors.push("Votos selados excedem a capacidade de vínculos do Espírito.");
  for (const vow of sealed) {
    if (
      !vow.approved ||
      ![
        vow.name,
        vow.restriction,
        vow.benefit,
        vow.trigger,
        vow.duration,
        vow.breach,
      ].every((text) => text.trim())
    ) {
      errors.push(
        `${vow.name || "Voto"}: complete as cláusulas e registre a aprovação do Mestre antes de selar.`,
      );
    }
    if (vow.kind !== "sacrifice") continue;
    if (vow.weight !== 3)
      errors.push("O voto dos quatro pontos usa peso Grave (3).");
    if (!ALL_SKILLS.includes(vow.targetSkill as (typeof ALL_SKILLS)[number]))
      errors.push("Escolha uma perícia existente para o uso evolutivo.");
    if (vow.sacrifices.reduce((sum, entry) => sum + entry.points, 0) !== 4)
      errors.push("O sacrifício exige exatamente quatro pontos-base comuns.");
    if (
      new Set(vow.sacrifices.map((entry) => entry.skill)).size !==
      vow.sacrifices.length
    )
      errors.push(
        "Agrupe os pontos sacrificados por perícia, sem repetir a fonte.",
      );
    if (
      ALL_SKILLS.reduce((sum, skill) => sum + draft.skills[skill].base, 0) >
      BASE_SKILL_POINT_BUDGET
    )
      errors.push("O sacrifício não aumenta o orçamento de 8 pontos-base.");
    for (const entry of vow.sacrifices) {
      if (
        !ALL_SKILLS.includes(entry.skill as (typeof ALL_SKILLS)[number]) ||
        entry.skill === vow.targetSkill ||
        entry.points < 1 ||
        entry.points > 1 ||
        (draft.skills[entry.skill]?.base ?? 0) < entry.points
      )
        errors.push(
          "Sacrifique apenas pontos-base realmente possuídos, fora da perícia-alvo (1 por perícia).",
        );
    }
    if (
      vow.status === "sealed" &&
      getFinalSkill(draft, automatic, vow.targetSkill) !== 2
    )
      errors.push(
        "A perícia-alvo precisa permanecer no nível 2 até consumir ou encerrar o voto.",
      );
  }
  return [...new Set(errors)];
}

export function validateVowTransition(
  previous: BindingVow[],
  next: BindingVow[],
): string | null {
  for (const old of previous.filter((vow) => vow.status !== "draft")) {
    const current = next.find((vow) => vow.id === old.id);
    if (!current)
      return "Votos selados não podem ser apagados; encerre ou registre a quebra.";
    const { status: oldStatus, ...oldTerms } = old;
    const { status: newStatus, ...newTerms } = current;
    if (JSON.stringify(oldTerms) !== JSON.stringify(newTerms))
      return "As cláusulas de um Voto selado são imutáveis.";
    if (
      newStatus === "draft" ||
      (oldStatus !== "sealed" &&
        newStatus !== oldStatus &&
        newStatus !== "completed")
    )
      return "Um Voto consumido ou quebrado não pode ser reativado.";
  }
  return null;
}

export {
  CLASS_INITIAL_RULES,
  DOMAIN_NAMES,
  MENTAL_SKILLS,
  PHYSICAL_SKILLS,
  SOCIAL_SKILLS,
  SUPERNATURAL_SKILLS,
};
