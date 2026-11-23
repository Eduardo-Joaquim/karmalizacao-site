import assert from "node:assert/strict";

// The 2.2 revision replaces the anatomy and transformation rules. Keep the original
// narrative and procedures in sections outside that revision under regression coverage.
export function assertCorruptionSourcePreserved(chapter, base) {
  const text = (s) => s.replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim();
  const current=text(chapter.html);
  for(const anchor of ["intrusões-da-voz","infecção","reduzir-carga","contaminação-ambiental"]) {
    const section=base.split('id="'+anchor+'"')[1]?.split(/<h2\b/)[0];
    assert(section,anchor);
    for(const block of section.match(/<p\b[^>]*>[\s\S]*?<\/p>/g)??[]) assert(current.includes(text(block)),text(block));
  }
  assert.equal((chapter.html.match(/id="transformação-corrompida"/g)??[]).length,1);
  assert(/12\s*\+\s*Carga efetiva/i.test(current));
  assert(/14\s*\+\s*Carga efetiva/i.test(current));
  assert(/24 fixa|CD 24/i.test(current));
}
