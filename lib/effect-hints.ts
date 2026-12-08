import glossary from "@/data/effect-glossary.json";

export const effectGlossary: Readonly<
  Record<string, { type: string; description: string }>
> = glossary;
const names = new Map(
  Object.keys(effectGlossary).map((name) => [
    name.toLocaleLowerCase("pt-BR"),
    name,
  ]),
);
const term = new RegExp(
  `(?<![\\p{L}\\p{M}\\p{N}])(?:${[...names.keys()].sort((a, b) => b.length - a.length).join("|")})(?![\\p{L}\\p{M}\\p{N}])`,
  "giu",
);

export function effectHints(html: string) {
  let blocked = 0;
  return html
    .split(/(<!--[\s\S]*?-->|<(?:[^"'<>]|"[^"]*"|'[^']*')+>|&(?:#\w+|\w+);)/g)
    .map((token, index) => {
      if (index % 2) {
        if (/^<\/(?:a|button|summary|script|style|code|pre)\b/i.test(token))
          blocked = Math.max(0, blocked - 1);
        else if (/^<(?:a|button|summary|script|style|code|pre)\b/i.test(token))
          blocked++;
        return token;
      }
      if (blocked) return token;
      return token.replace(term, (label) => {
        const name = names.get(label.toLocaleLowerCase("pt-BR"));
        return name
          ? `<button type="button" class="effect-hint" data-effect="${name}">${label}</button>`
          : label;
      });
    })
    .join("");
}
