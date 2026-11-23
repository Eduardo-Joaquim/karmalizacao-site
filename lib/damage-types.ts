import { corruptedFormState } from "@/lib/corrupted-form";
import type { CharacterPayload } from "@/lib/character-model";
import {
  calculateAutomaticBonuses,
  getStageIndex,
  getFinalSkill,
} from "@/lib/character-rules";
import {
  calculateElementalDefense,
  type DamageType,
} from "@/lib/technique-matrices";
export function damageResistance(
  draft: CharacterPayload,
  type: DamageType,
  expression = "",
) {
  const automatic = calculateAutomaticBonuses(draft);
  const form = corruptedFormState(
    draft,
    getFinalSkill(draft, automatic, "Controle da Corrupção"),
  );
  const skin =
    form.full && form.selected.includes("pele")
      ? (draft.corruption.formDamageType ?? "")
      : "";
  const physical = type === "Marcial";
  const chosenPhysical =
    physical &&
    skin
      .toLowerCase()
      .split(/[^a-záéíóú]+/)
      .includes(expression.toLowerCase()) &&
    ["cortante", "perfurante", "contundente"].includes(
      expression.toLowerCase(),
    );
  const chosenElement =
    skin && type.startsWith("Elemental / ")
      ? calculateElementalDefense({ [skin]: 2 }, type)
      : 0;
  const base = Math.max(
      automatic.resistance,
      physical ? form.physicalResistance : 0,
      chosenPhysical ? 2 : 0,
      chosenElement,
    ),
    stage = getStageIndex(draft.stage);
  const element = type.startsWith("Elemental / ") ? type.slice(12) : expression;
  if (draft.race === "Demônio")
    return Math.max(
      base,
      /^calor$/i.test(element)
        ? 3
        : calculateElementalDefense({ Fogo: 3 }, element),
    );
  if (draft.race === "Tritão")
    return Math.max(base, calculateElementalDefense({ Água: 3 }, element));
  if (
    draft.race === "Abissal" &&
    (type === "Mental" || /^sombra$/i.test(element))
  )
    return Math.max(base, 3);
  if (
    draft.race === "Vampiro" &&
    stage >= 4 &&
    /sangramento|necrótico|veneno|sombra/i.test(element)
  )
    return Math.max(base, 3);
  return base;
}
