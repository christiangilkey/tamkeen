// Conversations on rails (Tier 0; web/js/rails.js and web/js/rails/es.js): every scenario tagged, the Spanish scripts
// well formed, replies matched to meanings by keywords (and by a stand-in for the understanding model), goals in any
// order, the gentle path when a reply isn't understood, a reply in English, the grammar rules, hints and the end.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { SCENARIOS, goalsOf, scenario } from "../../web/js/conversedata.js";
import { ACCEPT, RAILS_FIT, applyRules, examplesOf, fold, guidedChecks, intentsNow, keyScore, matchIntent, nearestExample, newRails, notInLanguage,
  railsFor, railsHint, railsLanguage, railsOpening, railsSummary, railsTurn } from "../../web/js/rails.js";
import es from "../../web/js/rails/es.js";

const dice = (seed = 3) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
async function say(talk, text, similar = null) {
  const m = await matchIntent(text, intentsNow(talk), similar, talk.pack || talk.lang); // (as the app does: the pack holds the word lists)
  const r = railsTurn(talk, text, m);
  return { ...r, mine: talk.turns[talk.turns.length - 2], theirs: talk.turns[talk.turns.length - 1] };
}

test("every scenario is tagged: a conversation on rails, a guided task, or AI only", () => {
  for (const s of SCENARIOS) assert.ok(["talk", "guided", "ai"].includes(RAILS_FIT[s.id]), `${s.id} is tagged`);
  assert.equal(Object.keys(RAILS_FIT).length, SCENARIOS.length, "no tag for a scenario that doesn't exist");
  assert.equal(RAILS_FIT.persuade, "ai");
  assert.equal(RAILS_FIT.opinion, "guided");
  assert.ok(railsLanguage("es"));
  assert.ok(!railsLanguage("tl"), "only Spanish so far");
});

test("the Spanish scripts are well formed: goals covered, facts filled, lines in pairs", () => {
  for (const [id, sc] of Object.entries(es.scenarios)) {
    assert.equal(RAILS_FIT[id], "talk", `${id} is a scenario for rails`);
    const goals = goalsOf(scenario(id)).map((g) => g.id);
    const ticked = new Set(Object.values(sc.intents).map((it) => it.goal).filter(Boolean));
    for (const g of goals) assert.ok(ticked.has(g), `${id}: an intent ticks ${g}`);
    const lines = [sc.open, sc.close, ...Object.values(sc.intents).map((it) => it.reply).filter(Boolean), ...Object.values(sc.nudge || {}), ...(sc.twist ? [sc.twist.line] : [])].flat();
    if (scenario(id).twist) {
      assert.ok(sc.twist && sc.twist.line, `${id}: the complication is said`);
      assert.ok(Object.values(sc.intents).some((it) => it.twist && it.goal === "tw"), `${id}: an answer to the complication ticks it`);
    }
    for (const l of lines) {
      assert.ok(Array.isArray(l) && l.length === 2 && l[0] && l[1], `${id}: a line is [Spanish, meaning]: ${JSON.stringify(l)}`);
      for (const [, name] of `${l[0]} ${l[1]}`.matchAll(/\{(\w+)\}/g)) assert.ok(sc.facts && sc.facts[name], `${id}: the fact {${name}} exists`);
    }
    for (const it of Object.values(sc.intents)) assert.ok(it.examples.length >= 3, `${id}: several ways to say each meaning`);
    assert.ok(sc.warmup && sc.warmup.practice.length === 3 && sc.warmup.examples.length === 2, `${id} has its warm-up`);
    assert.equal(sc.phrases.length, 3);
  }
});

test("a café on rails by keywords alone: goals in any order, a nudge to the next, the close", async () => {
  const t = newRails("cafe", { lang: "es", rand: dice() });
  assert.ok(t.rails && t.warmup);
  const open = railsOpening(t);
  assert.ok(/tomar|pongo/.test(open.text));
  let r = await say(t, "¿Qué tienen para comer?"); // the food first
  assert.deepEqual(r.ticked, ["g2"]);
  assert.match(r.theirs.text, /Para comer tenemos .+\./);
  assert.doesNotMatch(r.theirs.text, /\{/, "the facts are put in");
  r = await say(t, "Quiero un cafe con leche");
  assert.deepEqual(r.ticked, ["g1"]);
  assert.match(r.theirs.text, /¿Algo más\?$/, "a nudge toward the last open goal");
  r = await say(t, "cuanto es todo?");
  assert.deepEqual(r.ticked, ["g3"]);
  assert.ok(t.ended);
  assert.match(r.theirs.text, /aproveche/);
  const before = t.turns.length;
  r = await say(t, "Gracias");
  assert.doesNotMatch(r.theirs.text, /aproveche/, "the closing line isn't said twice");
  assert.equal(t.turns.length, before + 2);
  assert.deepEqual(railsSummary(t).phrases.length, 3);
  assert.equal(railsSummary(t).done, 3);
});

test("not understood: a gentle line, a hint after two; English is asked for in Spanish", async () => {
  const t = newRails("taxi", { lang: "es", rand: dice() });
  railsOpening(t);
  let r = await say(t, "el perro es azul");
  assert.equal(r.understood, false);
  assert.match(r.theirs.text, /no le he entendido|no sé si le entiendo/i);
  assert.equal(t.misses, 1);
  await say(t, "mañana llueve");
  assert.equal(t.misses, 2, "the screen shows a hint now");
  const h = railsHint(t);
  assert.equal(h.clue, "Tell the driver where you are going");
  assert.ok(h.full.startsWith(h.starter));
  r = await say(t, "I want to go to the airport please");
  assert.equal(r.mine.effort, "low");
  assert.match(r.theirs.text, /en español/);
  assert.deepEqual(t.done, [], "nothing ticked for English");
  r = await say(t, "Lléveme al aeropuerto");
  assert.deepEqual(r.ticked, ["g1"]);
  assert.equal(t.misses, 0);
  // "could you repeat" repeats the last line, slower
  const last = t.turns[t.turns.length - 1].text;
  r = await say(t, "¿Puede repetir, por favor?");
  assert.equal(r.theirs.text, last);
  assert.equal(r.theirs.slower, true);
});

test("a goal that waits for another, and the understanding model's say", async () => {
  const t = newRails("booking", { lang: "es", rand: dice() });
  railsOpening(t);
  assert.ok(!intentsNow(t).some((x) => x.id === "refuse"), "turning down the answer waits for the explanation");
  let r = await say(t, "Reservé hace una semana por internet");
  assert.deepEqual(r.ticked, ["g1"]);
  assert.doesNotMatch(r.theirs.text, /¿Qué le parece\?/, "no nudge toward a goal that can't be reached yet");
  // a stand-in for the model: this reply is close in meaning to "refuse" though it shares no key word
  const similar = async (text, intents) => intents.map((it) => (it.id === "refuse" ? ACCEPT + 0.02 : 0.8));
  r = await say(t, "Eso no me sirve de nada, señor", similar);
  assert.equal(r.matched, "refuse");
  assert.match(r.theirs.text, /Le puedo ofrecer .+\. ¿Qué le parece\?/);
  // the model unsure, the keywords sure
  r = await say(t, "Vale, de acuerdo", async (text, intents) => intents.map(() => 0.80));
  assert.equal(r.matched, "accept");
  assert.ok(t.ended);
  // the model unsure and no keywords: not understood
  const u = newRails("hotel", { lang: "es", rand: dice() });
  railsOpening(u);
  r = await say(u, "Mi gato duerme", async (text, intents) => intents.map(() => 0.84));
  assert.equal(r.understood, false);
  assert.ok(examplesOf(u).length > 20, "every example for the model to prepare");
});

test("the better version: a rule's fix marks words wrong; otherwise only another way to say it", async () => {
  const t = newRails("hotel", { lang: "es", rand: dice() });
  railsOpening(t);
  let r = await say(t, "Hola, tengo una reserva a nombre de Ruiz.");
  assert.equal(r.mine.natural, true, "nothing wrong");
  r = await say(t, "Estoy hambre. ¿A qué hora es el desayuno?");
  assert.equal(r.mine.natural, false);
  assert.equal(r.mine.better, "Tengo hambre. ¿A qué hora es el desayuno?");
  assert.match(r.mine.why[0], /tener/);
  assert.deepEqual(r.ticked, ["g2"], "understood all the same");
  r = await say(t, "y el wifi?");
  assert.equal(r.mine.natural, true);
  assert.ok(r.mine.better, "another way to say it, from the examples");
  assert.ok(nearestExample("hay wifi", es.scenarios.hotel.intents.wifi.examples)[0].includes("wifi"));
});

test("Spanish rules: sure mistakes put right, correct Spanish left alone", () => {
  const fix = (s) => applyRules(s, "es").text;
  assert.equal(fix("Voy a el centro de el pueblo."), "Voy al centro del pueblo.");
  assert.equal(fix("La problema es la agua."), "El problema es el agua.");
  assert.equal(fix("el habitación y un ciudad"), "la habitación y una ciudad");
  assert.equal(fix("Soy cansada y estamos sed."), "Estoy cansada y tenemos sed.");
  assert.equal(fix("Soy 30 años."), "Tengo 30 años.");
  assert.equal(fix("Yo gusto el café, es más mejor."), "Me gusta el café, es mejor.");
  assert.equal(fix("Una mesa por dos personas."), "Una mesa para dos personas.");
  assert.equal(fix("¿donde está?"), "¿dónde está?");
  assert.equal(fix("Mi llamo Ana."), "Me llamo Ana.");
  for (const ok of ["El problema es el agua.", "Estoy cansado.", "Tengo hambre.", "Pagamos por dos noches.", "Es bien sabido.", "Donde vivo hay un parque.",
    "La gente es amable.", "El viaje fue largo.", "Es el día de la madre."]) assert.equal(fix(ok), ok, `left alone: ${ok}`);
  assert.equal(applyRules("x", "tl").text, "x", "a language with no rules");
});

test("keywords: word starts, exact words, a typing slip, not a loose match", () => {
  assert.equal(fold("Habitación"), "habitacion");
  assert.equal(keyScore("¿Me pone un té?", { keys: [["te="]] }), 1);
  assert.equal(keyScore("Tengo una reserva", { keys: [["te="]] }), 0, "\"te=\" is that word only");
  assert.equal(keyScore("reservé ayer", { keys: [["reserv"], ["ayer"]] }), 1);
  assert.equal(keyScore("una tarta", { keys: [["carta"]] }), 0, "a short key doesn't match a different word");
  assert.equal(keyScore("el desyauno", { keys: [["desayuno"]] }), 0, "letters swapped are two slips");
  assert.equal(keyScore("la contrasña", { keys: [["contrasena"]] }), 1, "one letter missing in a long word");
  assert.ok(notInLanguage("I would like a coffee please", "es"));
  assert.ok(!notInLanguage("Un café, please", "es"));
  assert.ok(notInLanguage("hello", "ar"), "another alphabet: no Arabic letters at all");
  assert.ok(!notInLanguage("I want a coffee", "en"));
});

test("Spanish word lists: Latin American words count for the keys, and the new scripts run by keywords", async () => {
  assert.equal(keyScore("Un jugo de naranja", es.scenarios.cafe.intents.drink, "es"), 1, "jugo for zumo");
  assert.equal(keyScore("Un jugo de naranja", es.scenarios.cafe.intents.drink), 0, "only with the language's lists");
  assert.equal(keyScore("¿Dónde tomo el colectivo?", { keys: [["autobus"]] }, "es"), 1);
  const runs = {
    hello: ["Hola, me llamo Tom.", "¿Cómo te llamas?", "¿De dónde eres?", "Bueno, ¡hasta luego!"],
    market: ["Un kilo de duraznos, por favor", "¿A cuánto están?", "¿A qué hora cierra?"],
    train: ["Un billete para Valencia, por favor", "¿A qué hora sale el próximo tren?", "¿De qué andén sale?", "¿Cuánto cuesta el billete?"],
    clinic: ["Me duele la cabeza", "Quería pedir cita", "¿Qué tengo que llevar?", "Vale, mañana a las nueve"],
  };
  for (const [id, lines] of Object.entries(runs)) {
    const t = newRails(id, { lang: "es", rand: dice() });
    railsOpening(t);
    for (const l of lines) await say(t, l);
    assert.equal(t.done.length, t.goals.length, `${id}: every goal by keywords alone (${t.done.join(",")})`);
    assert.ok(t.ended, `${id} closes`);
    assert.ok(!t.turns.some((x) => /{w+}/.test(x.text)), `${id}: every fact put in`);
  }
});

test("the screens offer rails only where a script exists, and the model is the learner's choice", () => {
  const ui = readFileSync(new URL("../../web/js/components/conversepanel2.js", import.meta.url), "utf8");
  assert.match(ui, /const useRails = \(id\) => !!railsFor\(id, lang, variety\)/, "the kind of Arabic chooses the pack");
  assert.match(ui, /loadModel\(\(p\) =>/, "the download starts from the learner's button");
  const und = readFileSync(new URL("../../web/js/understand.js", import.meta.url), "utf8");
  assert.match(und, /Xenova\/multilingual-e5-small/);
  assert.match(und, /dtype: "q8"/);
  const lic = JSON.parse(readFileSync(new URL("../../licenses/index.json", import.meta.url), "utf8"));
  for (const f of ["transformers-js.txt", "onnxruntime-web.txt", "multilingual-e5-small.txt"]) assert.ok(lic.some((l) => l.file === f), `${f} is listed`);
  assert.ok(railsFor("cafe", "es") && !railsFor("cafe", "fr"));
  assert.ok(railsFor("opinion", "es").steps, "a guided task has its prompts");
  for (const id of ["partner", "neighbour", "persuade", "proverb"]) assert.equal(railsFor(id, "es"), null, `${id} needs an AI`);
});

test("Spanish varieties: the scripts in Latin America's Spanish or Spain's, both accepted in what the learner says", async () => {
  const lat = newRails("cafe", { lang: "es", variety: "es-419", rand: dice() });
  const spa = newRails("cafe", { lang: "es", variety: "es-ES", rand: dice() });
  assert.equal(lat.variety, "es-419");
  assert.ok(lat.script.open.some(([t]) => t.includes("¿Qué le sirvo?")), "Latin America: ¿Qué le sirvo?");
  assert.ok(spa.script.open.some(([t]) => t.includes("¿Qué le pongo?")), "Spain: ¿Qué le pongo?");
  assert.ok(lat.script.intents.drink.examples.some(([t]) => /\bjugo\b/.test(t)) && !lat.script.intents.drink.examples.some(([t]) => /\bzumo\b/.test(t)));
  assert.ok(spa.script.intents.drink.examples.some(([t]) => /\bzumo\b/.test(t)));
  assert.ok(lat.facts.price[0].match(/^\d+$/), "prices in pesos");
  railsOpening(lat);
  const r = await say(lat, "¿Cuánto es todo?");
  assert.match(r.theirs.text, /pesos/);
  assert.doesNotMatch(r.theirs.text, /euros/);
  assert.match(lat.script.close[0][0], /¡Buen provecho!/);
  assert.match(lat.warmup.point, /¿Me da…\?/);
  // what the learner says: either variety's words
  railsOpening(spa);
  assert.deepEqual((await say(spa, "Un jugo de naranja, por favor")).ticked, ["g1"], "Spain's script understands jugo");
  const lat2 = newRails("cafe", { lang: "es", variety: "es-419", rand: dice() });
  railsOpening(lat2);
  assert.deepEqual((await say(lat2, "Un zumo, por favor")).ticked, ["g1"], "Latin America's understands zumo");
  assert.equal(newRails("cafe", { lang: "es", rand: dice() }).script, es.scenarios.cafe, "no variety: the script as written");
});

test("Level 1 talk on rails (family, work, free time, a trip, learning), by keywords alone, with a learner's mistakes", async () => {
  const runs = {
    family: ["mi familia es pequeño, mi padre, mi madre y yo", "la mayor es enfermera en un hospital", "y como es tu familia?"],
    work: ["yo es estudiante de ingles", "cada dia tengo clases de ocho a dos y despues trabajo en un cafe", "me encanta porque mis compañeros son muy simpaticos"],
    freetime: ["yo gusto mucho el baloncesto", "lo juego tres veces por semana", "tu tienes algun aficion?"],
    trip: ["el año pasado yo fui a Japón", "yo visité muchos templos y yo comí sushi", "me gustó mas la comida"],
    learning: ["yo estudio español desde 2022 para mi trabajo", "para mi lo mas dificil es escuchar", "quiero trabajar en Madrid"],
  };
  for (const [id, lines] of Object.entries(runs)) {
    const talk = newRails(id, { lang: "es", rand: dice() });
    railsOpening(talk);
    for (const l of lines) await say(talk, l);
    assert.equal(talk.done.length, talk.goals.length, `${id}: every goal reached`);
    assert.ok(talk.ended, `${id}: the conversation closes`);
  }
  // "yo gusto" is understood (keys read the reply as the rules put it right) and still corrected
  const free = newRails("freetime", { lang: "es", rand: dice() });
  railsOpening(free);
  const r = await say(free, "yo gusto mucho el baloncesto");
  assert.deepEqual(r.ticked, ["g1"]);
  assert.match(r.mine.better, /me gusta/);
  // the other person answers a question back with their own story
  assert.match((await say(free, "¿Y a ti qué te gusta hacer?")).theirs.text, /montaña|guitarra|cine/);
});

test("keywords: a tie goes to the reply with more keys; a short word from the lists is only itself", async () => {
  const free = newRails("freetime", { lang: "es", rand: dice() });
  railsOpening(free);
  assert.deepEqual((await say(free, "lo juego tres veces por semana")).ticked, ["g2"], "how often, not what");
  const train = newRails("train", { lang: "es", rand: dice() });
  railsOpening(train);
  assert.deepEqual((await say(train, "necesito viajar a Bilbao hoy")).ticked, ["g1"], "viajar is not vía");
  const r = await say(train, "¿Por dónde se coge?");
  assert.deepEqual(r.ticked, ["g3"]);
  assert.match(r.theirs.text, /^Sale del andén/);
});

test("Level 1 in Latin America's Spanish", () => {
  const trip = newRails("trip", { lang: "es", variety: "es-419", rand: dice() });
  assert.equal(trip.script.intents.did.reply[0][0], "¡Qué bien la pasaste!");
  assert.equal(trip.script.phrases[0][0], "La pasé genial.");
  const work = newRails("work", { lang: "es", variety: "es-419", rand: dice() });
  assert.match(work.script.close[0][0], /^Me encantó hablar contigo/);
  assert.equal(newRails("trip", { lang: "es", variety: "es-ES", rand: dice() }).script.phrases[0][0], "Me lo pasé genial.");
});

test("another way to say it never swaps what the learner said for something else", () => {
  assert.equal(nearestExample("lo que más me gustó fue la gente", es.scenarios.trip.intents.liked.examples), null);
  assert.equal(nearestExample("el año pasado fui a Japón", es.scenarios.trip.intents.where.examples), null);
  assert.ok(nearestExample("y el wifi", es.scenarios.hotel.intents.wifi.examples), "a fragment still gets a whole sentence");
});

test("Level 2 on rails: the complication comes once the talk is under way, is answered, and the talk closes", async () => {
  const runs = {
    luggage: ["hola, mi maleta no ha salido", "vengo de Londres en el vuelo BA 460", "es una maleta negra grande con ruedas", "pero no tengo nada de ropa, que hago?",
      "me alojo en el hotel Atlantico cuatro noches", "me da un numero de referencia?"],
    phone: ["buenos dias, cuanto cuesta el movil nuevo?", "que colores tienen?", "y cuantos años de garantia tiene?", "bueno, no pasa nada, me lo llevo en negro", "me lo pueden mandar a casa?"],
    directions: ["sal por la puerta principal y gira a la izquierda", "vas a ver un hotel muy alto, mi casa esta al lado", "son quince minutos caminando", "tranquilo, dime qué ves y te explico"],
    faulty: ["compre este movil el viernes y ya no carga", "quiero que me devuelvan el dinero", "vale, perfecto, tengo que firmar algo?", "pero lo necesito para trabajar, me pueden dejar otro?"],
  };
  for (const [id, lines] of Object.entries(runs)) {
    const talk = newRails(id, { lang: "es", rand: dice() });
    assert.equal(talk.twist, "waiting", `${id}: a complication is coming`);
    railsOpening(talk);
    let before = null;
    for (const [i, l] of lines.entries()) {
      const r = await say(talk, l);
      if (talk.twist === "given" && before === null) {
        before = i;
        assert.ok(r.theirs.text.includes(talk.script.twist.line[0][0].slice(0, 20)), `${id}: the complication is said`);
        assert.ok(talk.goals.some((g) => g.id === "tw"), `${id}: and becomes a goal`);
      }
    }
    assert.ok(before >= 2, `${id}: not before the third message`);
    assert.ok(talk.done.includes("tw"), `${id}: the complication was dealt with`);
    assert.equal(talk.done.length, talk.goals.length, `${id}: every goal reached`);
    assert.ok(talk.ended, `${id}: the conversation closes`);
  }
});

test("Level 2 in Latin America's Spanish: the complication too, and pesos", () => {
  const f = newRails("faulty", { lang: "es", variety: "es-419", rand: dice() });
  assert.match(f.script.twist.line[0][0], /^Un momento… Mi gerente dice/);
  assert.match(f.script.intents.insist.reply[0][0], /celular de préstamo/);
  const b = newRails("borrowed", { lang: "es", variety: "es-419", rand: dice() });
  assert.match(b.script.open[0][0], /con la laptop/);
  const c = newRails("conference", { lang: "es", variety: "es-419", rand: dice() });
  assert.match(c.facts.price[0], /pesos/);
  assert.match(newRails("directions", { lang: "es", variety: "es-419", rand: dice() }).script.intents.route.examples[2][0], /^Toma la segunda calle/);
  assert.match(newRails("faulty", { lang: "es", variety: "es-ES", rand: dice() }).script.twist.line[0][0], /Mi encargada/);
});

test("guided speaking tasks: every one well formed, a step per goal, and a model answer for each", () => {
  const guidedIds = Object.entries(RAILS_FIT).filter(([, v]) => v === "guided").map(([k]) => k);
  assert.deepEqual(Object.keys(es.guided).sort(), guidedIds.sort(), "a script for every guided task");
  for (const [id, sc] of Object.entries(es.guided)) {
    const goals = goalsOf(scenario(id)).map((g) => g.id);
    assert.deepEqual(sc.steps.map((st) => st.goal), goals, `${id}: one step per goal, in order`);
    for (const variety of ["es-ES", "es-419"]) {
      for (let k = 0; k < 6; k++) {
        const talk = newRails(id, { lang: "es", variety, rand: dice(k + 1) });
        const open = railsOpening(talk);
        assert.ok(!/\{\w+\}/.test(open.text + open.meaning), `${id}: the opening is filled in`);
        for (const st of talk.script.steps) {
          const m = railsHint({ ...talk, done: talk.goals.map((g) => g.id).filter((g) => g < st.goal) });
          assert.ok(m && m.full && !/\{\w+\}/.test(m.full + m.meaning), `${id} ${st.goal}: a model answer, filled in`);
        }
      }
    }
    assert.ok(sc.warmup && sc.warmup.practice.length === 3 && sc.phrases.length === 3, `${id}: warm-up and phrases`);
  }
});

test("a guided task: too short asks for more, a real answer moves on with what Tamkeen checked", async () => {
  const talk = newRails("suppose", { lang: "es", rand: dice(2) });
  railsOpening(talk);
  let r = await say(talk, "sí");
  assert.deepEqual(r.ticked, []);
  assert.equal(r.mine.effort, "low");
  assert.match(r.theirs.text, /Sigue imaginando/);
  r = await say(talk, "Si mañana desapareciera internet, la gente no podría trabajar y los bancos cerrarían durante unos días, sería un caos total");
  assert.deepEqual(r.ticked, ["g1"]);
  const text = r.mine.checks.map((c) => `${c.ok ? "+" : "-"}${c.text}`).join(" | ");
  assert.match(text, /\+si \+ the imperfect subjunctive: Si mañana desapareciera/);
  assert.match(text, /\+The conditional: podría/);
  r = await say(talk, "Entonces volveríamos a escribir cartas y con el tiempo hablaríamos más con los vecinos, así que la vida sería más lenta");
  assert.match(r.mine.checks.map((c) => c.text).join(" "), /Linking words: entonces/);
  r = await say(talk, "I think it would be fine");
  assert.equal(r.mine.effort, "low", "English is asked for in Spanish");
  r = await say(talk, "En resumen, si no hubiera internet, viviríamos más tranquilos");
  assert.ok(talk.ended && talk.done.length === 3);
  // a rule still corrects inside a long answer
  const o = newRails("opinion", { lang: "es", rand: dice() });
  railsOpening(o);
  r = await say(o, "Yo pienso que la gente tienen una vida mejor en el campo, porque es más tranquila y hay menos ruido");
  assert.match(r.mine.better, /la gente tiene una vida/);
  // (never half a fix: with a plural adjective after it, "la gente son" is left as it is)
  assert.equal(applyRules("la gente son más felices en el campo", "es").text, "la gente son más felices en el campo");
  assert.equal(applyRules("la gente están en la calle", "es").text, "la gente está en la calle");
  assert.ok(r.mine.checks.some((c) => c.ok && /A clear position/.test(c.text)));
});

test("topic chats on rails (Free chat with no AI): a friend's questions, ¿y tú? answered, no goals or checklist", async () => {
  assert.deepEqual(Object.keys(es.topics).sort(), ["chat", "family", "films", "food", "hobbies", "travel", "week", "work"]);
  for (const id of Object.keys(es.topics)) {
    const talk = newRails(`topic:${id}`, { lang: "es", variety: "es-419", rand: dice() });
    assert.ok(talk && talk.free && talk.rails && talk.goals.length === 0, `${id}: a free chat on rails`);
    const open = railsOpening(talk);
    assert.match(open.text, /\?/, `${id}: opens with a question`);
    assert.ok(railsHint(talk).full, `${id}: a hint to say`);
    let r = await say(talk, "Bien, ¿y tú?");
    assert.equal(r.mine.checks.length, 0, `${id}: no checklist`);
    assert.equal(r.theirs.text.split(/[.!?]/)[0], talk.script.steps[0].own[0][0].split(/[.!?]/)[0], `${id}: ¿y tú? gets the friend's own answer`);
    r = await say(talk, "ok");
    assert.equal(r.mine.effort, "low", `${id}: too short asks for more`);
    for (const l of ["Pues esta semana trabajé mucho y fui al cine", "Me gusta mucho porque es muy divertido", "No sé, quizás voy a ir a la playa con mis amigos"]) await say(talk, l);
    assert.ok(talk.ended, `${id}: the chat comes to an end`);
  }
  assert.equal(railsFor("topic:nothing", "es"), null);
  const ui = readFileSync(new URL("../../web/js/components/conversepanel2.js", import.meta.url), "utf8");
  assert.match(ui, /if \(id && useRails\(id\)\) startRailsTopic\(/, "a topic chat runs on rails only where the learner talks offline or has no AI");
});

// ---------------------------------------------------------------- Arabic (rails/ar.js: Standard Arabic)
import ar from "../../web/js/rails/ar.js";
import { packKey } from "../../web/js/rails.js";
const MARKS = /[ً-ْ]/;

test("Standard Arabic scripts: well formed, vowel marks at Starter and Level 1, and only Standard Arabic has a pack so far", () => {
  for (const [id, sc] of Object.entries(ar.scenarios)) {
    assert.equal(RAILS_FIT[id], "talk", `${id} is a scenario for rails`);
    const goals = goalsOf(scenario(id)).map((g) => g.id);
    const ticked = new Set(Object.values(sc.intents).map((it) => it.goal).filter(Boolean));
    for (const g of goals) assert.ok(ticked.has(g), `${id}: an intent ticks ${g}`);
    const lines = [sc.open, sc.close, ...Object.values(sc.intents).map((it) => it.reply).filter(Boolean), ...Object.values(sc.nudge || {})].flat();
    for (const l of lines) {
      assert.ok(Array.isArray(l) && l.length === 2 && l[0] && l[1], `${id}: a line is [Arabic, meaning]`);
      for (const [, name] of `${l[0]} ${l[1]}`.matchAll(/\{(\w+)\}/g)) assert.ok(sc.facts && sc.facts[name], `${id}: the fact {${name}} exists`);
      if (Number(scenario(id).level) <= 1 && !/^\{\w+\}$/.test(l[0])) assert.match(l[0], MARKS, `${id}: written with vowel marks at Starter and Level 1: ${l[0]}`);
    }
    for (const it of Object.values(sc.intents)) assert.ok(it.examples.length >= 3, `${id}: several ways to say each meaning`);
    assert.ok(sc.warmup && sc.warmup.practice.length === 3 && sc.phrases.length === 3, `${id}: warm-up and phrases`);
  }
  assert.equal(packKey("ar", ""), "ar");
  assert.equal(packKey("ar", "lev"), "ar-lev");
  assert.equal(packKey("es", "es-419"), "es");
  assert.ok(railsFor("cafe", "ar") && railsLanguage("ar"));
  assert.equal(railsFor("cafe", "ar", "egy"), null, "a dialect with no pack gets no Standard Arabic scripts in its place");
  assert.equal(newRails("cafe", { lang: "ar", variety: "egy" }), null);
});

test("Standard Arabic by keywords: with or without vowel marks, ال and و in front, ة before an ending, and dialect words", async () => {
  const runs = {
    cafe: ["انا يريد فنجان قهوة", "شو في أكل؟", "كم الحساب لو سمحت"],
    train: ["بدي روح على حلب", "إمتى القطار الجاي؟", "وين الرصيف؟", "تذكرة ذهاب وإياب من فضلك"],
    clinic: ["راسي بيوجعني كتير", "عندكم موعد اليوم؟", "شو لازم جيب معي؟", "طيب، بعد غد الساعة الرابعة والنصف"],
    hello: ["مرحبا انا جارك الجديد اسمي سام", "شو اسمك؟", "انتي من هون؟", "يلا باي، فرصة سعيدة"],
    hotel: ["عِنْدِي حَجْزٌ بِاسْمِ عَلِي", "وَمَتَى الْفُطُورُ؟", "هل يوجد واي فاي في الغرفة؟", "متى المغادرة؟"],
  };
  for (const [id, lines] of Object.entries(runs)) {
    const talk = newRails(id, { lang: "ar", rand: dice() });
    assert.equal(talk.pack, "ar");
    railsOpening(talk);
    for (const l of lines) await say(talk, l);
    assert.equal(talk.done.length, talk.goals.length, `${id}: every goal reached`);
  }
  // with full marks and without, the same keys
  const intent = ar.scenarios.cafe.intents.drink;
  assert.equal(keyScore("أُرِيدُ فِنْجَانَ قَهْوَةٍ", intent, "ar"), 1);
  assert.equal(keyScore("اريد فنجان قهوه", intent, "ar"), 1);
  assert.equal(keyScore("وقهوتي من فضلك", intent, "ar"), 1, "و in front, ة written ت before an ending");
  assert.equal(keyScore("الطقس جميل اليوم", intent, "ar"), 0);
  // an off-subject line ticks nothing, and isn't taken for a greeting
  const cafe = newRails("cafe", { lang: "ar", rand: dice() });
  railsOpening(cafe);
  const r = await say(cafe, "الطقس جميل اليوم");
  assert.deepEqual(r.ticked, []);
  assert.equal(r.mine.intent, "");
});

test("Standard Arabic rules: sure mistakes put right, correct Arabic, names, dialect and impersonal verbs left alone", () => {
  const fix = (t) => applyRules(t, "ar").text;
  assert.equal(fix("هذا السيارة جميلة"), "هذه السيارة جميلة");
  assert.equal(fix("السيارة جديد"), "السيارة جديدة");
  assert.equal(fix("عندي سيارة جديد"), "عندي سيارة جديدة");
  assert.equal(fix("بيت الكبير قريب"), "البيت الكبير قريب");
  assert.equal(fix("عندي اثنين كتاب"), "عندي كتابان");
  assert.equal(fix("أنا يريد قهوة"), "أنا أريد قهوة");
  assert.equal(fix("هي يذهب إلى المدرسة"), "هي تذهب إلى المدرسة");
  assert.equal(fix("وهي جميل جدا"), "وهي جميلة جدا");
  assert.equal(fix("حقيبة سوداء كبير"), "حقيبة سوداء كبيرة");
  assert.equal(fix("ماء بارد"), "ماء بارد");
  for (const ok of ["الغرفة كبيرة", "البيت كبير", "بيتي الكبير", "أنا يوسف", "أنا ياسمين", "انا يعجبني الفيلم", "أنا يجب أن أذهب", "أنا بدي قهوة",
    "أنا بحب القهوة", "هي بتروح", "هذه السيارة", "عندي كتابان", "أنا يمني"]) assert.equal(fix(ok), ok, `left alone: ${ok}`);
  assert.match(applyRules("السيارة جديد", "ar").why[0], /agrees/);
});

test("Standard Arabic Level 2: every role-play with its complication, by keywords, with dialect words", async () => {
  for (const [id, sc] of Object.entries(ar.scenarios)) {
    if (!scenario(id).twist) continue;
    assert.ok(sc.twist && sc.twist.line, `${id}: the complication is said`);
    assert.ok(Object.values(sc.intents).some((it) => it.twist && it.goal === "tw"), `${id}: an answer to it ticks it`);
  }
  const runs = {
    luggage: ["شنطتي ما طلعت", "وصلت من دبي على الرحلة ٢٢٠", "هي حقيبة ظهر حمراء صغيرة", "ممكن اشتري ملابس وتعطوني المال بعدين؟", "انا نازل عند اصحابي لحد الاحد", "إمتى بتوصلني الشنطة؟"],
    faulty: ["اشتريت هذا الهاتف يوم الجمعة ولا يشحن", "أريد أن تعيدوا لي المال", "موافق، هل يجب أن أوقع على شيء؟", "لكنني أحتاجه للعمل، هل تعطونني هاتفا بديلا؟"],
    booking: ["انا حجزت امبارح بالتلفون", "ما بقدر روح هلق، الوقت متأخر كتير", "تمام، موافق"],
    phone: ["شو الالوان اللي عندكم؟", "بكم الجوال الجديد؟", "إذا انكسر شو بصير؟", "ما في مشكلة، بستنى للأسبوع القادم", "ممكن استلمه من المحل؟"],
  };
  for (const [id, lines] of Object.entries(runs)) {
    const talk = newRails(id, { lang: "ar", rand: dice() });
    railsOpening(talk);
    for (const l of lines) await say(talk, l);
    assert.equal(talk.done.length, talk.goals.length, `${id}: every goal reached`);
    if (scenario(id).twist) assert.ok(talk.done.includes("tw"), `${id}: the complication dealt with`);
  }
  // Level 2 is written without vowel marks
  assert.doesNotMatch(ar.scenarios.flight.open[0][0], MARKS);
});

test("Standard Arabic guided tasks and topic chats: all there, well formed, checked for sure", async () => {
  const guidedIds = Object.entries(RAILS_FIT).filter(([, v]) => v === "guided").map(([k]) => k);
  assert.deepEqual(Object.keys(ar.guided).sort(), guidedIds.sort());
  assert.deepEqual(Object.keys(ar.topics).sort(), Object.keys(es.topics).sort(), "the same Free chat topics as Spanish");
  for (const [id, sc] of Object.entries(ar.guided)) {
    assert.deepEqual(sc.steps.map((st) => st.goal), goalsOf(scenario(id)).map((g) => g.id), `${id}: a step per goal`);
    for (let k = 0; k < 4; k++) {
      const talk = newRails(id, { lang: "ar", rand: dice(k + 1) });
      const open = railsOpening(talk);
      assert.ok(!/\{\w+\}/.test(open.text + open.meaning), `${id}: the opening is filled in`);
      assert.ok(!/\{\w+\}/.test(railsHint(talk).full), `${id}: the model answer is filled in`);
    }
  }
  const talk = newRails("suppose", { lang: "ar", rand: dice(1) });
  railsOpening(talk);
  let r = await say(talk, "نعم");
  assert.equal(r.mine.effort, "low", "too short asks for more");
  r = await say(talk, "لو اختفى الإنترنت غدا لتوقفت البنوك والشركات عن العمل");
  assert.deepEqual(r.ticked, ["g1"]);
  const checks = r.mine.checks.map((c) => `${c.ok ? "+" : "-"}${c.text}`).join(" | ");
  assert.match(checks, /\+لو/);
  assert.match(checks, /\+What would follow \(لـ or سـ\): لتوقفت/);
  // topic chat: "وأنت؟" gets the friend's own answer
  const chat = newRails("topic:chat", { lang: "ar", rand: dice() });
  railsOpening(chat);
  r = await say(chat, "بخير، وأنت؟");
  assert.match(r.theirs.text, /^أنا بخير، لكن عندي عمل كثير/);
  // set phrases with ذلك are left alone
  assert.equal(applyRules("ومع ذلك الحياة صعبة", "ar").text, "ومع ذلك الحياة صعبة");
  assert.equal(applyRules("بعد ذلك الرحلة", "ar").text, "بعد ذلك الرحلة");
});

// ---------------------------------------------------------------- Levantine (rails/ar-lev.js)
import lev from "../../web/js/rails/ar-lev.js";

test("Levantine scripts: well formed, Levantine vowel marks at Starter and Level 1, chosen by the kind of Arabic", () => {
  for (const [id, sc] of Object.entries(lev.scenarios)) {
    assert.equal(RAILS_FIT[id], "talk", `${id} is a scenario for rails`);
    const ticked = new Set(Object.values(sc.intents).map((it) => it.goal).filter(Boolean));
    for (const g of goalsOf(scenario(id)).map((x) => x.id)) assert.ok(ticked.has(g), `${id}: an intent ticks ${g}`);
    const lines = [sc.open, sc.close, ...Object.values(sc.intents).map((it) => it.reply).filter(Boolean), ...Object.values(sc.nudge || {})].flat();
    for (const l of lines) {
      for (const [, name] of `${l[0]} ${l[1]}`.matchAll(/\{(\w+)\}/g)) assert.ok(sc.facts && sc.facts[name], `${id}: the fact {${name}} exists`);
      if (Number(scenario(id).level) <= 1 && !/^\{\w+\}$/.test(l[0]) && l[0].split(" ").length > 1) assert.match(l[0], MARKS, `${id}: Levantine vowel marks: ${l[0]}`);
    }
    for (const it of Object.values(sc.intents)) assert.ok(it.examples.length >= 3, `${id}: several ways to say each meaning`);
  }
  assert.ok(railsFor("cafe", "ar", "lev") === lev.scenarios.cafe && railsLanguage("ar", "lev"));
  const talk = newRails("cafe", { lang: "ar", variety: "lev", rand: dice() });
  assert.equal(talk.pack, "ar-lev");
  assert.match(talk.script.open[0][0], /شو بْتِشْرَب/);
  assert.ok(lev.thresholds && lev.thresholds.accept >= 0.95);
});

test("Levantine by keywords: Levantine and Standard Arabic both understood, Levantine never corrected into Standard Arabic", async () => {
  const runs = {
    cafe: ["أنا بيريد قهوة", "شو في شي ناكلو؟", "قديش بدك مني؟"],
    hotel: ["عندي حجز باسم علي", "وين الفطور؟", "في واي فاي بالأوضة؟", "أيمتى التشك أوت؟"],
    train: ["رايح على حمص", "أيمتى في تران؟", "وين الرصيف؟", "تذكرة روحة ورجعة لو سمحت"],
    taxi: ["عالشيراتون لو سمحت", "بعيد الطريق؟", "قديش المشوار؟"],
    market: ["أريد كيلو تفاح من فضلك", "قديش حق الكيلو؟", "لأيمتى فاتح اليوم؟"],
  };
  for (const [id, lines] of Object.entries(runs)) {
    const talk = newRails(id, { lang: "ar", variety: "lev", rand: dice() });
    railsOpening(talk);
    for (const l of lines) await say(talk, l);
    assert.equal(talk.done.length, talk.goals.length, `${id}: every goal reached`);
  }
  const fix = (t) => applyRules(t, "ar-lev").text;
  assert.equal(fix("هاد السيارة حلوة"), "هاي السيارة حلوة");
  assert.equal(fix("أنا بيروح عالشغل"), "أنا بروح عالشغل");
  assert.equal(fix("انا عم بيشتغل هلق"), "انا عم بشتغل هلق");
  assert.equal(fix("هي بيشتغل بمستشفى"), "هي بتشتغل بمستشفى");
  assert.equal(fix("السيارة جديد"), "السيارة جديدة", "agreement holds in Levantine too");
  for (const ok of ["أنا أريد قهوة", "أنا بحب القهوة", "بدي روح هلق", "شو بدك؟", "أنا بيت", "هي بيروتية", "رح سافر بكرا"]) assert.equal(fix(ok), ok, `left alone: ${ok}`);
  // Standard Arabic's rules don't run on Levantine: "أنا يروح" isn't made into Standard Arabic here
  assert.equal(fix("أنا يحب"), "أنا يحب");
});

test("Levantine Level 2: every role-play with its complication, understood by keywords alone, with learner slips", async () => {
  for (const [id, sc] of Object.entries(lev.scenarios)) {
    if (!scenario(id).twist) continue;
    assert.ok(sc.twist && sc.twist.line, `${id}: the complication is said`);
    assert.ok(Object.values(sc.intents).some((it) => it.twist && it.goal === "tw"), `${id}: an answer to it ticks it`);
  }
  assert.equal(Object.keys(lev.scenarios).length, 23, "every rail-fit scenario in Levantine");
  const runs = {
    flight: ["راحت علي الطيارة لأنو الطابور بالتفتيش كان طويل", "إيمتى الطيارة الجاي؟", "قديش لازم ادفع للتغيير؟", "طيب حطني عليستة الانتظار لو سمحت", "وشنطتي شو بيصير فيها؟"],
    accident: ["رفيقي انصاب بإيده شوي", "عند الدوار بمدخل البلد", "السواق التاني ما وقف عند الستوب وصدمني", "معي كاميرا بالسيارة صورت كل شي", "لازم نستنى هون؟"],
    nocash: ["آسف كتير، ما معي كاش، معي كرت بس", "في صراف قريب من هون؟", "بتركلك باسبوري وبرجع بعد عشر دقايق", "فيني حولك المبلغ عالموبايل؟"],
    booking: ["بس أنا حجزت من جمعتين عالإنترنت", "آسف، بس ما فيني دور على فندق تاني هالساعة", "ماشي، بقبل، يسلمو"],
    luggage: ["عفشي ما وصل", "أنا جاي من باريس", "شنطة ضهر خضرا عليها اسمي", "رح ضل عند رفقاتي جمعة", "الشركة بتدفع حق التياب اللي لازم اشتريها؟", "إيمتى بتوصلني الشنطة؟"],
  };
  for (const [id, lines] of Object.entries(runs)) {
    const talk = newRails(id, { lang: "ar", variety: "lev", rand: dice() });
    railsOpening(talk);
    for (const l of lines) await say(talk, l);
    assert.equal(talk.done.length, talk.goals.length, `${id}: every goal reached`);
  }
  // a short word from the lists is a whole word: الان "now" (listed with هلا "hi") doesn't make الانتظار a greeting
  const flight = newRails("flight", { lang: "ar", variety: "lev", rand: dice() });
  railsOpening(flight);
  assert.notEqual((await matchIntent("ليستة الانتظار", intentsNow(flight), null, "ar-lev"))?.id, "common:greet");
});

test("Levantine guided tasks and topic chats: all there, every model answer passes its own checks, Levantine checks", async () => {
  const guidedIds = Object.entries(RAILS_FIT).filter(([, v]) => v === "guided").map(([k]) => k);
  assert.deepEqual(Object.keys(lev.guided).sort(), guidedIds.sort());
  assert.deepEqual(Object.keys(lev.topics).sort(), Object.keys(es.topics).sort(), "the same Free chat topics as Spanish");
  assert.ok(railsFor("topic:chat", "ar", "lev") === lev.topics.chat && railsFor("story", "ar", "lev") === lev.guided.story);
  for (const [id, sc] of Object.entries(lev.guided)) {
    assert.deepEqual(sc.steps.map((st) => st.goal), goalsOf(scenario(id)).map((g) => g.id), `${id}: a step per goal`);
    for (const p of sc.pick || [{}]) for (const st of sc.steps) {
      const model = st.model[0][0].replace(/\{(\w+)\}/g, (_, k) => p[k][0]);
      assert.deepEqual(guidedChecks(model, st, sc).filter((c) => !c.ok), [], `${id} ${st.goal}: the model answer passes`);
    }
    for (let k = 0; k < 3; k++) {
      const talk = newRails(id, { lang: "ar", variety: "lev", rand: dice(k + 1) });
      const open = railsOpening(talk);
      assert.ok(!/\{\w+\}/.test(open.text + open.meaning + railsHint(talk).full), `${id}: filled in`);
    }
  }
  const check = (id, i, text) => guidedChecks(text, lev.guided[id].steps[i], lev.guided[id]).map((c) => `${c.ok ? "+" : "-"}${c.text}`).join(" | ");
  // Levantine forms pass, and are shown as written
  assert.match(check("story", 1, "فجأة انقطعت الكهربا بنص الحفلة، بعدين ولعنا شموع وكفينا الرقص بالعتمة"), /\+In the past: انقطعت/);
  assert.match(check("suppose", 1, "بعدين رح يصير في شغل كتير للبريد وكنا قرينا كتب أكتر"), /\+What would follow \(كان or رح\): وكنا/);
  assert.match(check("suppose", 0, "لو اختفى الإنترنت كان الناس رجعوا يحكوا مع بعض أكتر"), /\+لو.*\+What would follow/);
  assert.match(check("howto", 2, "فهمت علي؟ بعيدلك إذا بدك"), /\+You checked with the listener/);
  assert.match(check("condolence", 0, "الله يرحمها"), /\+Words of condolence: الله يرحمها/);
  // and a real miss is a miss: the present where the past is asked for
  assert.match(check("story", 0, "بروح عالبحر كل يوم مع رفقاتي وبنسبح"), /-Keep to the past/);
  // topic chat: "وإنت؟" gets the friend's own answer
  const chat = newRails("topic:chat", { lang: "ar", variety: "lev", rand: dice() });
  railsOpening(chat);
  let r = await say(chat, "منيح، وإنتي؟");
  assert.match(r.theirs.text, /^منيحة، بس عندي شغل كتير/);
  const week = newRails("topic:week", { lang: "ar", variety: "lev", rand: dice() });
  railsOpening(week);
  r = await say(week, "كانت منيحة وإنتو");
  assert.match(r.theirs.text, /^جمعتي كانت مجنونة/, "the plural وإنتو asks back too");
});
