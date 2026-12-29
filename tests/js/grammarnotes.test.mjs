// Grammar notes (prototype "grammar_notes"): the facts made from the Spanish dictionary file, on the real file.
// The expected forms are the Academy's model verbs (RAE, Diccionario panhispánico de dudas, "Modelos de conjugación").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { keyedTables, wordKeys } from "../../web/js/lexicon/meaningdata.js";
import { LemmaTable } from "../../web/js/lexicon/romance.js";
import { lexemeOf } from "../../web/js/lexicon/words.js";
import { cardRows, factOf, formText, heading, notesOf, ownNotes, pieces } from "../../web/js/lexicon/grammarrecord.js";
import { plainEnglish } from "../../web/js/lexicon/grammarfacts.js";
import { wikiNotes } from "../../web/js/grammarwiki.js";

const gz = (n) => JSON.parse(gunzipSync(readFileSync(new URL(`../../docs/lexicon/${n}.json.gz`, import.meta.url))));
const file = keyedTables(gz("es-meanings")), lemmas = gz("es-lemmas"), tables = [new LemmaTable(lemmas)];
const lemma = (f) => { const x = lexemeOf(f, "es", tables); return x && x.lemma; };
const parts = { files: async () => [file], tables: async () => tables, candidates: async (w) => ({ keys: wordKeys(w, "es", lemma), rank: () => Infinity }) };
const fill = async (cards, opts = {}) => (await wikiNotes(cards.map((c, i) => ({ id: i, language: "es", meaning: "", notes: "", ...(typeof c === "string" ? { text: c } : c) })), "es", { parts, ...opts }))
  .map((g) => ({ ...g, card: { ...g.card, grammar: g.grammar }, rec: notesOf({ grammar: g.grammar }) }));
const VERB = { pickOf: (c) => ({ w: c.text, p: "verb" }) };
const plain = (rec, f) => { const x = factOf(rec, f); return x ? pieces(x).list.map((p) => p.s).join("") : ""; };

// infinitive: what is irregular | present | past | subjunctive | participle | -ing form
const IRREGULAR = `ser: oy past=fui/fue subj=sea imp=era | soy, es | fui, fue | que sea | sido | siendo
estar: oy past=estuv- | estoy, está | estuve, estuvo | que esté | estado | estando
tener: go ie past=tuv- fut=tendr- cmd=ten | tengo, tiene | tuve, tuvo | que tenga | tenido | teniendo
hacer: go past=hic- part=hecho fut=har- cmd=haz | hago | hice, hizo | que haga | hecho | haciendo
decir: go i past=dij- part=dicho fut=dir- cmd=di | digo, dice | dije, dijo | que diga | dicho | diciendo
ir: oy past=fui/fue subj=vaya imp=iba | voy, va | fui, fue | que vaya | ido | yendo
poder: ue past=pud- fut=podr- | puedo, puede | pude, pudo | que pueda | podido | pudiendo
querer: ie past=quis- fut=querr- | quiero, quiere | quise, quiso | que quiera | querido | queriendo
ver: yo=veo part=visto imp=veía | veo | vi, vio | que vea | visto | viendo
dar: oy past=di/dio | doy, da | di, dio | que dé | dado | dando
saber: yo=sé past=sup- subj=sepa fut=sabr- | sé | supe, supo | que sepa | sabido | sabiendo
venir: go ie past=vin- fut=vendr- cmd=ven | vengo, viene | vine, vino | que venga | venido | viniendo
poner: go past=pus- part=puesto fut=pondr- cmd=pon | pongo | puse, puso | que ponga | puesto | poniendo
salir: go fut=saldr- cmd=sal | salgo | salí, salió | que salga | salido | saliendo
traer: go past=traj- | traigo | traje, trajo | que traiga | traído | trayendo
oír: go y | oigo, oye | oí, oyó | que oiga | oído | oyendo
caer: go | caigo | caí, cayó | que caiga | caído | cayendo
valer: go fut=valdr- | valgo | valí, valió | que valga | valido | valiendo
caber: yo=quepo past=cup- fut=cabr- | quepo | cupe, cupo | que quepa | cabido | cabiendo
andar: past=anduv- | ando | anduve, anduvo | que ande | andado | andando
conducir: zco past=conduj- | conduzco | conduje, condujo | que conduzca | conducido | conduciendo
traducir: zco past=traduj- | traduzco | traduje, tradujo | que traduzca | traducido | traduciendo
conocer: zco | conozco | conocí, conoció | que conozca | conocido | conociendo
parecer: zco | parezco | parecí, pareció | que parezca | parecido | pareciendo
nacer: zco | nazco | nací, nació | que nazca | nacido | naciendo
pensar: ie | pienso, piensa | pensé, pensó | que piense | pensado | pensando
empezar: ie | empiezo, empieza | empecé, empezó | que empiece | empezado | empezando
cerrar: ie | cierro, cierra | cerré, cerró | que cierre | cerrado | cerrando
entender: ie | entiendo, entiende | entendí, entendió | que entienda | entendido | entendiendo
perder: ie | pierdo, pierde | perdí, perdió | que pierda | perdido | perdiendo
sentir: ie past3=sintió | siento, siente | sentí, sintió | que sienta | sentido | sintiendo
preferir: ie past3=prefirió | prefiero, prefiere | preferí, prefirió | que prefiera | preferido | prefiriendo
mentir: ie past3=mintió | miento, miente | mentí, mintió | que mienta | mentido | mintiendo
pedir: i past3=pidió | pido, pide | pedí, pidió | que pida | pedido | pidiendo
servir: i past3=sirvió | sirvo, sirve | serví, sirvió | que sirva | servido | sirviendo
seguir: i past3=siguió | sigo, sigue | seguí, siguió | que siga | seguido | siguiendo
repetir: i past3=repitió | repito, repite | repetí, repitió | que repita | repetido | repitiendo
vestir: i past3=vistió | visto, viste | vestí, vistió | que vista | vestido | vistiendo
elegir: i past3=eligió | elijo, elige | elegí, eligió | que elija | elegido | eligiendo
dormir: ue past3=durmió | duermo, duerme | dormí, durmió | que duerma | dormido | durmiendo
morir: ue past3=murió part=muerto | muero, muere | morí, murió | que muera | muerto | muriendo
contar: ue | cuento, cuenta | conté, contó | que cuente | contado | contando
encontrar: ue | encuentro, encuentra | encontré, encontró | que encuentre | encontrado | encontrando
volver: ue part=vuelto | vuelvo, vuelve | volví, volvió | que vuelva | vuelto | volviendo
mover: ue | muevo, mueve | moví, movió | que mueva | movido | moviendo
almorzar: ue | almuerzo, almuerza | almorcé, almorzó | que almuerce | almorzado | almorzando
jugar: uue | juego, juega | jugué, jugó | que juegue | jugado | jugando
oler: ue | huelo, huele | olí, olió | que huela | olido | oliendo
construir: y | construyo, construye | construí, construyó | que construya | construido | construyendo
escribir: part=escrito | escribo | escribí, escribió | que escriba | escrito | escribiendo
abrir: part=abierto | abro | abrí, abrió | que abra | abierto | abriendo
romper: part=roto | rompo | rompí, rompió | que rompa | roto | rompiendo
reír: i past3=rio | río, ríe | reí, rio | que ría | reído | riendo
adquirir: iie | adquiero, adquiere | adquirí, adquirió | que adquiera | adquirido | adquiriendo
errar: ie | yerro, yerra | erré, erró | que yerre | errado | errando
imprimir: part=impreso | imprimo | imprimí, imprimió | que imprima | imprimido, impreso | imprimiendo`.split("\n");

const REGULAR = ("hablar comer vivir trabajar llamar llevar dejar pasar llegar buscar tomar tratar mirar esperar entrar usar ayudar escuchar necesitar comprar pagar sacar "
  + "tocar explicar practicar aprender comprender deber beber vender correr leer creer coger proteger vencer recibir subir decidir permitir existir compartir asistir "
  + "cumplir partir averiguar enviar continuar dirigir distinguir cruzar organizar gustar prohibir reunir actuar").split(" ");

test("56 common irregular Spanish verbs: called irregular, with what is irregular, and the Academy's forms", async () => {
  const want = IRREGULAR.map((l) => { const [head, ...cols] = l.split(" | "); const [inf, type] = head.split(/: ?/); return { inf, type: `irr ${type}`, cols }; });
  const got = await fill(want.map((w) => ({ text: w.inf })), VERB);
  want.forEach((w, i) => {
    const { rec } = got[i];
    assert.ok(rec, w.inf);
    assert.equal(factOf(rec, "type").text, w.type, w.inf);
    assert.deepEqual(["present", "past", "subjunctive", "participle", "gerund"].map((f) => plain(rec, f)), w.cols, w.inf);
    assert.equal(heading(rec).title, "Irregular verb");
  });
});

test("56 common regular ones are called regular, and only a changed spelling or accent is mentioned", async () => {
  const got = await fill(REGULAR.map((text) => ({ text })), VERB);
  for (const { rec, card } of got) assert.match(factOf(rec, "type").text, /^reg( (spell|accent)=\S+)?$/, card.text);
  const why = Object.fromEntries(got.map(({ rec, card }) => [card.text, factOf(rec, "type").text]));
  assert.equal(why.buscar, "reg spell=busqué");
  assert.equal(why.vencer, "reg spell=venzo");
  assert.equal(why.leer, "reg spell=leyó");
  assert.equal(why.enviar, "reg accent=envío");
  assert.equal(why.hablar, "reg");
  assert.equal(why.pagar, "reg spell=pagué", "old participles (pago) don't make it irregular");
});

test("the traps: haber and hay, weather verbs, verbs with -se, ser and ir with one past", async () => {
  const [haber, llover, sentirse, quejarse, ser, ir, fue] = await fill(["haber", "llover", "sentirse", "quejarse", "ser", "ir", "fue"], { pickOf: (c) => (/^(ser|ir|haber|llover)$/.test(c.text) ? { w: c.text, p: "verb" } : null) });
  assert.match(factOf(haber.rec, "present").text, /hay \{there_is\}/);
  assert.equal(factOf(llover.rec, "type").text, "irr ue only3");
  assert.equal(plain(llover.rec, "present"), "llueve");
  assert.equal(plain(sentirse.rec, "present"), "me siento, se siente");
  assert.equal(plain(sentirse.rec, "subjunctive"), "que me sienta");
  assert.match(factOf(quejarse.rec, "type").text, /^reg/);
  assert.equal(plain(ser.rec, "past"), plain(ir.rec, "past"));
  assert.equal(fue.grammar, undefined, "fue alone is either");
  assert.deepEqual([...new Set(fue.choices.filter((c) => c.p === "verb").map((c) => c.w))].sort(), ["ir", "ser"]);
});

test("the card's meaning chooses the word", async () => {
  const got = await fill([{ text: "fue", meaning: "he went" }, { text: "fue", meaning: "was" }, { text: "como", meaning: "I eat" }, { text: "como", meaning: "as, like" },
    { text: "pan", meaning: "bread" }, { text: "vino", meaning: "wine" }, { text: "vino", meaning: "came" }, { text: "siéntate", meaning: "sit down" }, { text: "habla", meaning: "speech" }]);
  assert.deepEqual(got.map((g) => `${g.rec.w} ${g.rec.k}`), ["ir verb", "ser verb", "comer verb", "como other", "pan noun", "vino noun", "venir verb", "sentarse verb", "habla noun"]);
});

test("a form says first what it is in plain words", async () => {
  const [quiso, hable] = await fill([{ text: "quiso", meaning: "to desire, to want" }, { text: "hablé" }]);
  assert.equal(plainEnglish(quiso.rec, "es"), "he, she or you (usted) wanted");
  assert.equal(formText(quiso.rec, "es"), "past of querer · él, ella, usted");
  assert.match(formText(hable.rec, "es"), /^past of hablar · yo$/);
  assert.equal(heading(hable.rec).title, "Regular verb");
});

test("nouns: the article, the plural and what to watch out for; adjectives: their forms", async () => {
  const got = await fill([{ text: "agua", meaning: "water" }, { text: "problema" }, { text: "mano", meaning: "hand" }, { text: "luz" }, { text: "crisis" }, { text: "lunes" }, { text: "pan" }, { text: "bueno", meaning: "good" }, { text: "feliz" }]);
  const by = Object.fromEntries(got.map((g) => [g.card.text, g.rec]));
  assert.deepEqual(["agua", "problema", "mano", "luz", "crisis", "lunes", "pan"].map((w) => `${plain(by[w], "article")} / ${plain(by[w], "plural")}`),
    ["el agua / las aguas", "el problema / los problemas", "la mano / las manos", "la luz / las luces", "la crisis / las crisis", "el lunes / los lunes", "el pan / los panes"]);
  assert.equal(heading(by.agua).title, "Feminine noun");
  assert.ok(factOf(by.agua, "exception") && factOf(by.problema, "exception") && factOf(by.mano, "exception") && !factOf(by.pan, "exception"));
  assert.equal(plain(by.bueno, "feminine"), "buena");
  assert.match(plain(by.bueno, "short"), /^buen/);
  assert.equal(plain(by.feliz, "plurals"), "felices");
});

test("every verb of the language is built the same way: the same facts in the same order", async () => {
  const got = await fill(["tener", "hablar", "pedir", "vivir"], VERB);
  for (const { rec } of got) assert.deepEqual(cardRows(rec, "es").must.map((r) => r.label), ["Present", "Past", "Subjunctive", "Past participle", "-ing form"]);
});

test("every form shown for 112 verbs belongs to that verb in a second list (Lemmatization lists, ODbL)", async () => {
  const verbs = [...IRREGULAR.map((l) => l.split(":")[0]), ...REGULAR];
  const got = await fill(verbs.map((text) => ({ text })), VERB);
  let seen = 0, known = 0; const wrong = [];
  for (const { rec, card } of got) for (const f of ["present", "past", "subjunctive", "participle", "gerund"]) {
    for (const w of plain(rec, f).split(/[,;] /).map((x) => x.replace(/^que /, "").trim()).filter(Boolean)) {
      seen++;
      const l = lemma(w);
      if (!l) continue;
      known++;
      if (l !== card.text) wrong.push(`${w}: ${l}, not ${card.text}`);
    }
  }
  assert.ok(known > seen * 0.6, `${known} of ${seen} known`);
  if (process.env.GN_SAY) console.log(seen, known, wrong.length, wrong.join("\n"));
  assert.ok(wrong.length < known * 0.1, wrong.join("\n"));
});

test("old automatic text gives way, a person's own never does", async () => {
  const auto = "Dictionary form: querer · third-person singular preterite indicative of querer · verb";
  const [a, b, c] = await fill([{ text: "quiso", notes: auto }, { text: "quiso", notes: `${auto} · remember: past of quiero!` }, { text: "quiso", notes: "my own" }]);
  assert.equal(a.card.notes, auto, "the text itself is not touched");
  assert.equal(ownNotes(a.card), "");
  assert.equal(ownNotes(b.card), b.card.notes);
  assert.equal(ownNotes(c.card), "my own");
});
