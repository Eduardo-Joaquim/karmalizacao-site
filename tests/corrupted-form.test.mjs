import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {readFileSync} from 'node:fs';
import {assertCorruptionSourcePreserved} from './helpers/book-206-source.mjs';
const vite=await createServer({configFile:false,appType:'custom',resolve:{alias:{'@':process.cwd()}},server:{middlewareMode:true,hmr:false}});after(()=>vite.close());
const data=await vite.ssrLoadModule('/lib/character-data.ts');const rules=await vite.ssrLoadModule('/lib/character-rules.ts');const {corruptedFormState,corruptionControlDC,characterControlDC,settleMarkDebt,signatureGradeAllowed}=await vite.ssrLoadModule('/lib/corrupted-form.ts');const schema=await vite.ssrLoadModule('/lib/character-schema.ts');
function marked(){const d=data.createBlankCharacter();d.name='Mara';d.stage='Etapa IV';d.corruption={...d.corruption,enabled:true,charge:7,formStage:"full",formActive:true,formTraits:['carapaca','aceleracao']};d.skills['Controle da Corrupção'].base=1;return d;}
test('retained corruption paragraphs survive the authorial summaries and one transformation section',()=>{
 const base=readFileSync('docs/corrupcao-marca-base.html','utf8');const chapter=JSON.parse(readFileSync('data/rules.json')).chapters.find(c=>c.number===14);assertCorruptionSourcePreserved(chapter,base);
 assert(chapter.sections.some(s=>s.title==='Transformação Corrompida'));assert(/12 ?\+ ?Carga efetiva/i.test(chapter.searchableText));assert(chapter.searchableText.includes('CD 24'));
});
test('slots depend on stage and training; load and graft counts remain separate',()=>{
 const d=marked();for(const [stage,control,slots]of [['Etapa II',1,0],['Etapa III',1,2],['Etapa IV',1,2],['Etapa VI',1,3],['Etapa VI',2,3],['Etapa VII',3,4]]){d.stage=stage;assert.equal(corruptedFormState(d,control).slots,slots);}
 d.stage='Etapa IV';for(const [charge,grafts]of [[0,0],[1,2],[3,2],[4,4],[6,4],[7,6],[8,6],[9,6],[10,0]]){d.corruption.charge=charge;assert.equal(corruptedFormState(d,2).grafts,grafts);}
});
test('rupture, insufficient charge, access and incompatible choices stop all bonuses',()=>{
 for(const patch of [{charge:10},{charge:6},{formBlocked:true},{formTraits:['expansao']},{formTraits:['carapaca','aceleracao','pele']}]){const d=marked();Object.assign(d.corruption,patch);assert.equal(corruptedFormState(d,1).active,false);assert.equal(corruptedFormState(d,1).armorBonus,0);}
 const d=marked();assert.equal(corruptedFormState(d,0).active,false);
});
test('form only adds stated CA and movement, never life, karma or capacity',()=>{
 const d=marked();let a=rules.calculateAutomaticBonuses(d);const active=rules.calculateDerivedStats(d,a);d.corruption.formStage="none";d.corruption.formActive=false;const normal=rules.calculateDerivedStats(d,a);assert.equal(active.armor,normal.armor+2);assert.equal(active.movement,normal.movement+5);for(const key of ['life','karma','load'])assert.equal(active[key],normal[key]);
});
test('Instinct requires its declared context and never improves Control',()=>{
 const d=marked();d.corruption.formTraits=['instinto'];d.corruption.formFocus='evasion';d.attributes.Agilidade.base=5;d.skills.Reflexos.base=1;const a=rules.calculateAutomaticBonuses(d);
 assert.equal(rules.getSkillTest(d,a,'Reflexos','Agilidade').formDice,0);assert.equal(rules.getSkillTest(d,a,'Reflexos','Agilidade',undefined,'evasion').formDice,1);assert.equal(rules.getSkillTest(d,a,'Controle da Corrupção',undefined,undefined,'evasion').formDice,0);
});
test('form registration survives server schema and old characters remain unchanged',()=>{
 const d=marked();d.corruption.formName='Vigília Oca';d.corruption.formTurns=4;delete d.corruption.formStage;const parsed=schema.characterPayloadSchema.parse(d);const restored=data.normalizeCharacterPayload(parsed);assert.equal(restored.corruption.formName,'Vigília Oca');assert.equal(restored.corruption.formStage,'full');assert.equal(restored.corruption.formTurns,4);assert.equal(corruptedFormState(data.createBlankCharacter(),0).active,false);
});

test('common control, matrix debt and signature prerequisites use their own contexts',()=>{
 const d=marked(); const m=JSON.parse(readFileSync('data/corrupted-mutations.json'));
 assert.equal(m.length,12); assert.equal(new Set(m.map(x=>x.id)).size,12);assert(m.every(x=>['combate','arcano','suporte','geral'].includes(x.archetypeTag)));
 for(const charge of [8,9]) {assert.equal(corruptionControlDC(charge),12+charge);assert.equal(corruptionControlDC(charge,2,true),16+charge);}
 d.corruption.charge=8; d.combat={temporaryCharges:3};d.combatState={mark:{matrixTemporary:2}};
 assert.equal(characterControlDC(d),21);assert.equal(characterControlDC(d,true),25);
 assert.deepEqual(settleMarkDebt(6,{karma:2,shield:2},2,2),{life:2,karma:2,shield:2,prevented:0});
 assert.deepEqual(settleMarkDebt(4,{karma:4},1,0,2),{life:2,karma:0,shield:0,prevented:2});
 assert.throws(()=>settleMarkDebt(4,{karma:1},10,10));
 assert(signatureGradeAllowed(3,1,'IV'));assert(!signatureGradeAllowed(6,3,'V'));assert(!signatureGradeAllowed(7,2,'V'));assert(signatureGradeAllowed(7,3,'V'));
});
test('partial form remains available after Rupture and never grants full mutations',()=>{
 const d=marked();d.stage='Etapa II';Object.assign(d.corruption,{formBlocked:true,formStage:'partial',charge:4});const f=corruptedFormState(d,1);
 assert(f.partialEligible);assert(!f.fullEligible);assert.equal(f.armorBonus,1);assert.equal(f.movementBonus,2);assert.equal(f.graftCount,4);
 d.corruption.charge=10;assert(!corruptedFormState(d,1).active);assert.equal(corruptedFormState(d,1).graftCount,0);
});
