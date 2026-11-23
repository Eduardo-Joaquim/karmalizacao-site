import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

const vite = await createServer({configFile:false, appType:"custom",resolve:{alias:{"@":process.cwd()}},server:{middlewareMode:true,hmr:false,ws:false}});
after(()=>vite.close());
const load = name => vite.ssrLoadModule("/lib/"+name+".ts");
const [model,rules,moves,runtime,engine,validation,divine] = await Promise.all(["character-data","character-rules","elemental-maneuvers","elemental-runtime","combat-engine","combat-validation","divine-blessings"].map(load));
const action = op => ({id:crypto.randomUUID(),actorName:"Liora",title:"Teste de mesa",...op});
const perform = (d,op) => engine.applyCombatAction(d, validation.combatActionSchema.parse(action(op)));
function elemental(elements={Fogo:1},stage="Etapa VII"){
 const d=model.createBlankCharacter();
 d.stage=stage;d.path="Caminho da Guilda";
 d.attributes.Espírito.base=5;d.attributes.Intelecto.base=3;
 for(const [name,level] of Object.entries(elements)){
   const skill="Controle de "+name;
   d.skills[skill].base=1;
   if(level>=2)d.allocations.progressionEvolutiveSkills.push(skill);
   if(level>=3)d.allocations.progressionTranscendentalSkills.push(skill);
 }
 return d;
}
function lash(d, element="Fogo",roll=14,alt={}){
 const test=rules.getSkillTest(d,rules.calculateAutomaticBonuses(d),"Controle de "+element,"Espírito",undefined,"technique");
 const {target={},...rest}=alt;
 return {type:"elemental",move:"lash",element,grade:"I",regent:"Espírito",dice:Array(test.dice).fill(roll),damageDice:roll===20?[5,5]:[5],target:{armor:18,defenseAttribute:0,ignoreCover:false,burning:false,extinguish:false,...target},...rest};
}
test("afinidade e domínio anotados não concedem manobras; cada Controle usa sua própria escala e seus Graus",()=>{
 const blank=elemental({});
 blank.affinity="Água";blank.elemental.controlledElements=["Fogo"];blank.elemental.masteryLevel=5;
 assert.deepEqual(moves.trainedElements(blank),[]);
 assert.throws(()=>runtime.resolveElementalMove(blank,{type:"elemental",element:"Água",move:"guard",reinforced:false}),/treinado/);
 const levels=moves.trainedElements(elemental({Água:1,Ar:3}));
 assert.deepEqual(levels.map(e=>[e.element,e.level,e.scale.range,e.scale.abundant,e.scale.mass,e.scale.volume,e.grades.at(-1).grade]),[["Água",1,5,10,25,1,"III"],["Ar",3,30,45,500,12,"V"]]);
 assert.deepEqual(moves.trainedElements(elemental({Terra:2}))[0].scale,{name:"Evoluído",range:15,abundant:20,mass:100,volume:4});
 assert.deepEqual(moves.trainedElements(elemental({Luz:1},"Etapa I"))[0].grades.map(e=>e.grade),["I","II"]);
});
test("intervenção e moldagem aplicam o desconto ambiental apenas ao custo próprio",()=>{
 for(const element of moves.ELEMENTS){
  const d=elemental({[element]:1});
  for(const [kind,cost] of [["cotidiana",0],["intervenção",1],["moldagem",2]]){
   for(const abundant of [true,false]){
    const next=perform(d,{type:"elemental",element,move:"manipulate",kind,abundant});
    assert.equal(engine.liveState(d).currentKarma-next.combatState.currentKarma,Math.max(0,cost-Number(abundant)));
   }
  }
 }
});
test("Açoite aplica o traço apenas no Total, respeita cobertura do Ar e crítico sem dobrar bônus fixo",()=>{
 for(const element of moves.ELEMENTS){
  const d=elemental({[element]:1});
  const total=runtime.resolveElementalMove(d,lash(d,element,19));
  assert.equal(total.cost,2);assert.match(total.details,/15 m.*Acerto total · 5 de dano/);
  assert.ok(total.details.includes(moves.ELEMENTAL_TRAITS[element].lash));
  assert.match(runtime.resolveElementalMove(d,lash(d,element,10)).details,/Acerto parcial · 2 de dano/);
  assert.match(runtime.resolveElementalMove(d,lash(d,element,2)).details,/Falha · 0 de dano/);
 }
 assert.equal(moves.lashOutcome(19,20,{attackAttribute:5,defenseAttribute:2},true),"Acerto total");
 assert.equal(moves.lashOutcome(9,20,{attackAttribute:5,defenseAttribute:2},true),"Falha");
 const d=elemental();
 assert.match(runtime.resolveElementalMove(d,lash(d,"Fogo",20,{target:{burning:true}})).details,/Acerto total · 12 de dano/);
 const water=elemental({Água:1});
 assert.match(runtime.resolveElementalMove(water,lash(water,"Água",19,{target:{extinguish:true}})).details,/0 de dano.*Queimando se apaga/);
});
test("Grau V compartilha o Ápice e consome 12 Karma até ao falhar; Graus avançados exigem Etapa e Controle",()=>{
 const low=elemental({Fogo:1});
 assert.throws(()=>perform(low,lash(low,"Fogo",10,{grade:"V",damageDice:[1,2,3]})),/insuficiente/);
 const d=elemental({Fogo:3});
 const op=lash(d,"Fogo",1,{grade:"V",damageDice:[1,2,3],target:{armor:40}});
 const next=perform(d,op);
 assert.equal(next.combatState.currentKarma,engine.liveState(d).currentKarma-12);
 assert.equal(next.combatState.gradeVApex.label,"Açoite Elemental V");
 assert.throws(()=>perform(next,{type:"gradeVApex",label:"Culminação"}),/Ápice/);
 assert.throws(()=>perform(perform(d,{type:"gradeVApex",label:"Culminação"}),op),/Ápice/);
});
test("Guarda compara os graus, usa o melhor bônus, preserva CA e consome uma Reação",()=>{
 const target={armor:18,attackTotal:19,attackAttribute:5,defenseAttribute:4,existingBonus:0};
 for(const element of moves.ELEMENTS){
  const d=elemental({[element]:1}), source={type:"elemental",element,move:"guard",reinforced:false};
  const protectedCharacter=perform(d,{...source,target});
  assert.equal(protectedCharacter.combatState.reactions,0);
  assert.equal(engine.characterMax(protectedCharacter).armor,engine.characterMax(d).armor);
  assert.match(protectedCharacter.combatState.lastActionLog.details,/Acerto total → Acerto parcial/);
  assert.ok(protectedCharacter.combatState.lastActionLog.details.includes(moves.ELEMENTAL_TRAITS[element].guard));
  assert.throws(()=>perform(protectedCharacter,{...source,target}),/Reação indisponível/);
  const covered=runtime.resolveElementalMove(d,{...source,target:{...target,existingBonus:4}});
  assert.ok(!covered.details.includes(moves.ELEMENTAL_TRAITS[element].guard));
  assert.match(covered.details,/CA final 22/);
 }
 const d=elemental({Terra:1});
 const guard=runtime.resolveElementalMove(d,{type:"elemental",element:"Terra",move:"guard",reinforced:true,target:{...target,attackTotal:9}});
 assert.equal(guard.cost,5);assert.match(guard.details,/Acerto parcial → Falha/);assert.ok(!guard.details.includes(moves.ELEMENTAL_TRAITS.Terra.guard));
});
test("Atribuição em suporte dura a cena; técnica própria usa uma execução e o bônus +2 requer Controle 3",()=>{
 const one=elemental({Trevas:1}),three=elemental({Trevas:3});
 const op={type:"elemental",element:"Trevas",move:"attune",style:"intensa",support:"arma"};
 assert.throws(()=>perform(one,op),/Controle 3/);
 for(const [style,cost] of [["simples",1],["imbuída",2],["intensa",4]]){
  const normal=runtime.resolveElementalMove(three,{...op,style});
  assert.equal(normal.cost,cost);assert.match(normal.details,/até o fim da cena/);
  assert.match(runtime.resolveElementalMove(three,{...op,style,support:"técnica"}).details,/por uma execução/);
 }
});
function bearer(){
 const d=elemental({});
 d.divine.enabled=true;d.divine.expression="Bênção";
 const grant={...divine.newBlessing(),core:"Sentir correntes do ar",name:"Corrente guia",regentAttribute:"Espírito",grantOrigin:"Outro"};
 d.divine=divine.withBlessings(d.divine,[grant]);return d;
}
test("Núcleo espontâneo usa a Outorga e o regente próprio, inclusive com Manifestação 0 e sem Comunhão",()=>{
 const d=bearer(),blessingId=d.divine.blessings[0].id;
 const calm=perform(d,{type:"spontaneousBlessing",dc:0,blessingId});
 assert.equal(calm.combatState.currentKarma,engine.liveState(d).currentKarma);
 const op={type:"spontaneousBlessing",dc:12,blessingId,dice:[14]};
 const result=perform(calm,op);
 assert.equal(result.combatState.currentKarma,calm.combatState.currentKarma-1);
 assert.match(result.combatState.lastActionLog.details,/Espírito.*CD 12: 14 · Sucesso/);
 assert.equal(result.combatState.lastActionLog.diceResults.length,1);
 assert.throws(()=>perform(perform(d,{type:"toggle",active:true}),op),/fora de combate/);
 d.divine.blessings[0].dormant=true;assert.throws(()=>perform(d,op),/desperta/);
});
test("exploração após encontro encerrado recebe recibo idempotente próprio e rejeita ordens atrasadas",()=>{
 const d=bearer(),sessionId="alpha-exploration-220", nextId="bravo-exploration-220";
 let active=perform(d,{type:"session",operation:"start",sessionId});
 active=perform(active,{type:"toggle",active:true,combatSessionId:sessionId});
 const closed=perform(active,{type:"session",operation:"close",sessionId});
 assert.equal(closed.combatState.inCombat,false);
 const op=action({type:"spontaneousBlessing",dc:12,blessingId:d.divine.blessings[0].id,dice:[14],explorationAfterSessionId:sessionId});
 const next=engine.applyCombatAction(closed,op);
 assert.strictEqual(engine.applyCombatAction(next,op),next);
 assert.equal(next.combatState.session.status,"closed");
 assert.throws(()=>perform(next,{type:"heal",amount:1,explorationAfterSessionId:sessionId}),/exploração mudou/);
 const {explorationAfterSessionId,...delayed}=op;
 assert.throws(()=>perform(next,{...delayed,combatSessionId:sessionId}),/encerrado/);
 const restarted=perform(next,{type:"session",operation:"start",sessionId:nextId,previousSessionId:sessionId});
 assert.throws(()=>engine.applyCombatAction(restarted,op),/exploração mudou/);
});
