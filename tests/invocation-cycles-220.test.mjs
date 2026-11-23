import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false,
  appType: "custom",
  resolve: { alias: { "@": process.cwd() } },
  server: { middlewareMode: true, hmr: false },
});
after(() => vite.close());
const model = await vite.ssrLoadModule("/lib/character-data.ts");
const engine = await vite.ssrLoadModule("/lib/combat-engine.ts");
const rules = await vite.ssrLoadModule("/lib/invocation-rules.ts");

function pact(id, grade) {
  return {
    id,
    name: id,
    grade,
    callForm: "Manifestação",
    profile: "Sem ajuste",
    fractures: 0,
    ability: {},
  };
}
function encounter(invocations, inCombat = true) {
  let draft = model.createBlankCharacter();
  draft.stage = "Etapa VII";
  draft.attributes.Espírito.base = 5;
  draft.path = "Caminho da Guilda";
  draft.skills.Conjuração.base = 1;
  draft.allocations.progressionEvolutiveSkills = ["Conjuração"];
  draft.invocations = invocations;
  draft = engine.withLiveState(draft, { ...engine.liveState(draft), inCombat });
  function act(data) {
    draft = engine.applyCombatAction(draft, {
      id: crypto.randomUUID(),
      actorName: "Invocador",
      title: "Teste",
      ...data,
    });
    return engine.liveState(draft);
  }
  return {
    act,
    state: () => engine.liveState(draft),
    summon: (invocationId, operation, delta) =>
      act({ type: "summon", invocationId, operation, delta }),
    round: () => act({ type: "round" }),
    command: (id) =>
      act({ type: "execute", invocationId: id, kind: "attack", cost: 0 }),
  };
}

test("o primeiro pacto chamado mantém sua isenção mesmo com a ficha em outra ordem", () => {
  const a = pact("primeiro", "II"),
    b = pact("segundo", "II"),
    free = pact("terceiro", "I");
  const e = encounter([b, free, a]);
  e.round();
  e.round();
  e.summon(a.id, "call"); // rodada global 3
  e.round();
  e.round();
  e.summon(b.id, "call");
  e.summon(free.id, "call");
  const starting = e.state().currentKarma;
  for (let i = 0; i < 2; i++) e.round();
  assert.equal(e.state().summons[a.id].activeRounds, 5);
  assert.equal(e.state().currentKarma, starting);
  assert.throws(() => e.summon(a.id, "maintain"), /ciclo já estão cobertas/);
  const due = e.round();
  assert.equal(due.round, 8);
  assert.match(due.lastActionLog.details, /primeiro \(1 Karma\)/);
  assert.doesNotMatch(due.lastActionLog.details, /segundo/);
  assert.throws(() => e.command(a.id), /manutenção/);
  e.command(b.id);
  e.summon(a.id, "maintain");
  assert.equal(e.state().currentKarma, starting - 1);
  for (let i = 0; i < 2; i++) e.round();
  assert.match(e.state().lastActionLog.details, /segundo \(2 Karma\)/);
  e.command(free.id);
  assert.equal(e.state().summons[free.id].maintenanceCoveredThrough, 10);
  e.summon(b.id, "dismiss");
  assert.equal(e.state().summons[b.id].activeRounds, 0);
  assert.equal(e.state().summons[b.id].fractures ?? 0, 0);
  for (let i = 0; i < 3; i++) e.round();
  assert.equal(e.state().summons[a.id].activeRounds, 11);
  assert.equal(e.state().currentKarma, starting - 1);
  assert.throws(() => e.command(a.id), /manutenção/);
});

test("pendência sobrevive a outra rodada e Karma insuficiente permite dispensa sem Fratura", () => {
  const e = encounter([pact("eco", "II")]);
  e.summon("eco", "call");
  for (let i = 0; i < 5; i++) e.round();
  e.act({
    type: "resource",
    resource: "karma",
    delta: -e.state().currentKarma,
  });
  assert.throws(() => e.summon("eco", "maintain"), /Karma insuficiente/);
  e.round();
  assert.equal(e.state().summons.eco.activeRounds, 6);
  assert.throws(() => e.command("eco"), /manutenção/);
  const removed = e.summon("eco", "dismiss").summons.eco;
  assert.equal(removed.active, false);
  assert.equal(removed.fractures ?? 0, 0);
});

test("cenas de exploração usam decisão explícita e a chamada já cobre a primeira", () => {
  const e = encounter([pact("eco", "II")], false);
  e.summon("eco", "call");
  const karma = e.state().currentKarma;
  e.command("eco");
  e.round();
  assert.equal(e.summon("eco", "explore").currentKarma, karma);
  assert.equal(e.state().summons.eco.activeRounds, 1);
  e.act({ type: "scene" });
  assert.equal(e.state().currentKarma, karma);
  assert.throws(() => e.command("eco"), /manutenção/);
  const paid = e.summon("eco", "explore");
  assert.equal(paid.currentKarma, karma - 1);
  e.command("eco");
  assert.equal(e.summon("eco", "explore").currentKarma, karma - 1);
  e.act({ type: "scene" });
  e.summon("eco", "dismiss");
  assert.equal(e.state().summons.eco.fractures ?? 0, 0);
});

test("Regência desconta o custo positivo, inclusive o adicional, e preserva base zero", () => {
  const d = model.createBlankCharacter();
  d.stage = "Etapa VII";
  d.personalPath.enabled = true;
  d.personalPath.axiom = 7;
  assert.equal(rules.invocationMaintenance(d, pact("zero", "I"), "outro"), 0);
  assert.equal(rules.invocationMaintenance(d, pact("base", "II"), "base"), 1);
  assert.equal(rules.invocationMaintenance(d, pact("extra", "IV"), "base"), 3);
  for (const legacy of [{}, { activeRounds: 0, explorationPaid: false }]) {
    assert.equal(rules.invocationCycle(legacy).position, 1);
    assert.equal(rules.invocationCycle(legacy).due, false);
    assert.equal(rules.invocationSceneDue(legacy), false);
  }
});

test("encerrar o combate na quinta rodada dispensa a taxa e concede um novo ciclo no próximo combate", () => {
  const e = encounter([pact("eco", "II")]);
  e.summon("eco", "call");
  for (let i = 0; i < 4; i++) e.round();
  const before = e.state().currentKarma;
  assert.equal(e.state().summons.eco.activeRounds, 5);
  const ended = e.act({ type: "toggle", active: false });
  assert.equal(ended.currentKarma, before);
  assert.equal(ended.summons.eco.active, true);
  assert.equal(ended.summons.eco.fractures ?? 0, 0);
  e.act({ type: "toggle", active: true });
  assert.equal(e.state().summons.eco.activeRounds, 1);
  for (let i = 0; i < 4; i++) e.round();
  e.command("eco");
  assert.equal(e.state().currentKarma, before);
  assert.match(e.round().lastActionLog.details, /Manutenção devida/);
});

test("decisão pendente e comprovante de pagamento sobrevivem à sincronização e reconexão", () => {
  let persisted = model.createBlankCharacter();
  const invocation = pact("eco", "II");
  persisted.invocations = [invocation];
  const unit = {
    life: 18,
    active: true,
    activeRounds: 6,
    maintenanceCoveredThrough: 5,
  };
  persisted = engine.withLiveState(persisted, {
    ...engine.liveState(persisted),
    inCombat: true,
    summons: { eco: unit },
  });
  const reload = (payload) =>
    engine.mergeCombat(
      JSON.parse(JSON.stringify(payload)),
      JSON.parse(JSON.stringify(persisted)),
    );
  let copy = reload(persisted);
  const command = {
    id: crypto.randomUUID(),
    actorName: "Mesa",
    title: "Ataque",
    type: "execute",
    kind: "attack",
    invocationId: "eco",
    cost: 0,
  };
  assert.throws(() => engine.applyCombatAction(copy, command), /manutenção/);
  const amount = engine.liveState(copy).currentKarma;
  const pay = {
    id: crypto.randomUUID(),
    actorName: "Mesa",
    title: "Pagar",
    type: "summon",
    invocationId: "eco",
    operation: "maintain",
  };
  copy = reload(engine.applyCombatAction(copy, pay));
  assert.equal(copy.combatState.summons.eco.maintenanceCoveredThrough, 10);
  const replay = engine.applyCombatAction(copy, pay);
  assert.equal(engine.liveState(replay).currentKarma, amount - 1);
  assert.equal(replay, copy);
});
