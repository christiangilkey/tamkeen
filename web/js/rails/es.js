// Spanish on rails (Conversations v2, Tier 0; rails.js). Written ahead of time and checked, so a conversation works
// offline, with no AI. Lines are [Spanish, meaning in English]; a list of them is picked from at random. {name} is a
// fact chosen for each run (`facts`). Intents: `goal` (the goal it ticks), `after` (goals it waits for), `examples`
// (ways a learner may say it: what the understanding model compares with, and the "another way to say it"), `keys`
// (groups of words, folded: each group needs one of its words; "word=" means that exact word), `reply`.
// Usted in service situations; tú with colleagues, classmates and friends (Level 1 talk, and the friends of Level 2).

/** Ordinary talk, understood in every scenario. */
const common = {
  greet: { examples: [["Hola.", "Hello."], ["Buenos días.", "Good morning."], ["Buenas tardes.", "Good afternoon."], ["Buenas noches.", "Good evening."], ["Hola, ¿qué tal?", "Hi, how are you?"]],
    keys: [["hola", "buenos dias", "buenas"]], reply: [["¡Hola! Dígame.", "Hello! Go ahead."]] },
  thanks: { examples: [["Gracias.", "Thanks."], ["Muchas gracias.", "Thank you very much."], ["Muy amable.", "Very kind."]],
    keys: [["gracias", "amable"]], reply: [["De nada.", "You're welcome."], ["A usted.", "Thank you."]] },
  repeat: { needKeys: true, examples: [["¿Puede repetir, por favor?", "Could you repeat, please?"], ["¿Cómo dice?", "Sorry, what did you say?"], ["Más despacio, por favor.", "More slowly, please."], ["Perdón, no le entiendo.", "Sorry, I don't understand you."]],
    keys: [["repet", "despacio", "como dice", "no entiendo", "no le entiendo"]] },
  no: { examples: [["No, nada más.", "No, nothing else."], ["No, gracias.", "No, thanks."], ["Nada más, gracias.", "Nothing else, thanks."]],
    keys: [["nada mas", "no gracias"]], reply: [["Muy bien.", "Very well."]] },
  bye: { examples: [["Adiós.", "Goodbye."], ["Hasta luego.", "See you."], ["Gracias, adiós.", "Thanks, bye."]],
    keys: [["adios", "hasta luego", "chao", "hasta pronto"]], reply: [["¡Hasta luego!", "See you!"]] },
};

/** What the other person says when the reply wasn't understood, or wasn't in Spanish. */
const say = {
  not_understood: [["Perdone, no le he entendido bien. ¿Me lo puede decir de otra manera?", "Sorry, I didn't quite understand. Could you say it another way?"],
    ["¿Perdón? No sé si le entiendo.", "Sorry? I'm not sure I understand you."]],
  other_language: [["¿Me lo puede decir en español?", "Could you say it in Spanish?"]],
};

/**
 * Mistakes a rule can be sure of, each with its explanation (shown as written; English for now). Applied in order to
 * the learner's reply; the result is the better version, and only these may mark words as wrong.
 */
const ESTAR = { soy: "estoy", eres: "estás", es: "está", somos: "estamos", sois: "estáis", son: "están" };
const TENER = { estoy: "tengo", "estás": "tienes", estas: "tienes", "está": "tiene", esta: "tiene", estamos: "tenemos", "están": "tienen", estan: "tienen" };
const ACCENT = { donde: "dónde", cuando: "cuándo", como: "cómo", cuanto: "cuánto", cuanta: "cuánta", cuantos: "cuántos", cuantas: "cuántas", que: "qué", quien: "quién", cual: "cuál" };
const rules = [
  { re: /\ba el\b/gi, to: "al", why: "a + el always becomes al." },
  { re: /\bde el\b/gi, to: "del", why: "de + el always becomes del." },
  { re: /\b(la|una) (problema|programa|sistema|tema|idioma|mapa|d[ií]a|clima|planeta)\b/gi, to: (m, a, n) => `${a.toLowerCase() === "la" ? "el" : "un"} ${n}`, why: "These words end in -a but are masculine: el problema, el día, el idioma." },
  { re: /\b(el|un) (\p{L}+)ci[oó]n\b/giu, to: (m, a, s) => `${a.toLowerCase() === "el" ? "la" : "una"} ${s}ción`, why: "Words ending in -ción are feminine: la habitación, la estación." },
  { re: /\b(el|un) (\p{L}+)dad\b/giu, to: (m, a, s) => `${a.toLowerCase() === "el" ? "la" : "una"} ${s}dad`, why: "Words ending in -dad are feminine: la ciudad, la verdad." },
  { re: /\b(la|una) (\p{L}+)aje\b/giu, to: (m, a, s) => `${a.toLowerCase() === "la" ? "el" : "un"} ${s}aje`, why: "Words ending in -aje are masculine: el viaje, el mensaje." },
  { re: /\bla (agua|[aá]guila|hambre|[aá]rea|alma|arma)\b/gi, to: "el $1", why: "A feminine word starting with a stressed a- takes el: el agua, el hambre." },
  { re: /\b(soy|eres|es|somos|sois|son) (cansad[oa]s?|enferm[oa]s?|content[oa]s?|nervios[oa]s?|ocupad[oa]s?|preocupad[oa]s?|enfadad[oa]s?)\b/gi,
    to: (m, v, a) => `${ESTAR[v.toLowerCase()]} ${a}`, why: "For how someone feels right now, use estar: estoy cansado." },
  { re: /\b(estoy|est[aá]s|est[aá]|estamos|est[aá]n) (hambre|sed|fr[ií]o|calor|sue[nñ]o|miedo|prisa)\b/gi,
    to: (m, v, n) => `${TENER[v.toLowerCase()] || "tengo"} ${n}`, why: "Hunger, thirst, cold, heat, sleepiness, fear and hurry use tener: tengo hambre." },
  { re: /\b(soy|es) (\d+) a[nñ]os\b/gi, to: (m, v, n) => `${v.toLowerCase() === "soy" ? "tengo" : "tiene"} ${n} años`, why: "Age uses tener: tengo 30 años." },
  { re: /\byo gusto\b/gi, to: "me gusta", why: "gustar works the other way round: me gusta (it pleases me)." },
  { re: /\bm[aá]s mejor\b/gi, to: "mejor", why: "mejor already means \"better\": no más." },
  { re: /\bmuy mucho\b/gi, to: "mucho", why: "mucho is never used with muy." },
  { re: /\bmi llamo\b/gi, to: "me llamo", why: "me llamo (I call myself): me, not mi." },
  { re: /\bes bien([.!?,]|$)/gi, to: "está bien$1", why: "\"It's fine\" is está bien." },
  { re: /\bla gente (son|est[aá]n|tienen|quieren)\b/gi, to: (m, v) => `la gente ${{ son: "es", "están": "está", estan: "está", tienen: "tiene", quieren: "quiere" }[v.toLowerCase()]}`, why: "gente is singular: la gente es." },
  { re: /\b(mesa|habitaci[oó]n|reserva) (\p{L}+ )?por (dos|tres|cuatro|cinco|seis) personas\b/giu, to: (m, n, x, k) => `${n} ${x || ""}para ${k} personas`, why: "Who something is for takes para: una mesa para dos personas." },
  { re: /¿\s*(donde|cuando|como|cuanto|cuanta|cuantos|cuantas|que|quien|cual)\b/gi, to: (m, w) => `¿${ACCENT[w.toLowerCase()]}`, why: "Question words carry an accent: ¿dónde?, ¿cuánto?, ¿qué?" },
];

// ------------------------------------------------------------------ the scenarios
const cafe = {
  person: "Camarero",
  factsBy: { "es-419": { price: [["65", "65"], ["78", "78"], ["90", "90"]] } },
  facts: {
    food: [["bocadillos de queso y tarta de chocolate", "cheese sandwiches and chocolate cake"], ["la sopa del día y pan recién hecho", "the soup of the day and fresh bread"],
      ["dos tipos de bollería y macedonia de frutas", "two kinds of pastries and fruit salad"]],
    price: [["6,50", "6.50"], ["7,20", "7.20"], ["8,40", "8.40"]],
  },
  open: [["Buenas tardes. ¿Qué le pongo?", "Good afternoon. What can I get you?"], ["Hola, buenas. ¿Qué va a tomar?", "Hello. What will you have?"]],
  intents: {
    drink: { goal: "g1", examples: [["Un café, por favor.", "A coffee, please."], ["Quiero un café con leche.", "I'd like a coffee with milk."], ["¿Me pone un té?", "Could I have a tea?"],
      ["Para beber, un agua con gas.", "To drink, sparkling water."], ["Una cerveza, gracias.", "A beer, thanks."], ["Me gustaría un zumo de naranja.", "I'd like an orange juice."],
      ["Un cortado, por favor.", "A cortado, please."], ["Quería una coca-cola.", "I'd like a Coke."]],
    keys: [["cafe", "te=", "agua", "zumo", "cerveza", "refresco", "cola", "cortado", "leche", "vino", "infusion", "chocolate caliente"]],
    reply: [["Muy bien, marchando.", "Very good, coming right up."], ["Perfecto, ahora mismo se lo traigo.", "Perfect, I'll bring it right away."]] },
    food: { goal: "g2", examples: [["¿Qué hay para comer?", "What is there to eat?"], ["¿Qué tienen de comer?", "What do you have to eat?"], ["¿Tienen algo de comer?", "Do you have anything to eat?"],
      ["¿Qué me recomienda para comer?", "What do you recommend to eat?"], ["¿Hay bocadillos?", "Are there sandwiches?"], ["¿Qué hay en la carta?", "What's on the menu?"]],
    keys: [["comer", "comida", "carta", "bocadillo", "sandwich", "tapa", "menu", "recomienda"]],
    reply: [["Para comer tenemos {food}.", "To eat we have {food}."]] },
    price: { goal: "g3", examples: [["¿Cuánto es?", "How much is it?"], ["¿Cuánto cuesta todo?", "How much does it all cost?"], ["La cuenta, por favor.", "The bill, please."],
      ["¿Cuánto le debo?", "How much do I owe you?"], ["¿Me cobra, por favor?", "Could I pay, please?"], ["¿Cuánto es en total?", "How much is it in total?"]],
    keys: [["cuanto", "cuenta", "cobra", "precio", "pagar", "debo", "cuesta"]],
    reply: [["Son {price} euros en total.", "That's {price} euros in total."], ["Todo junto, {price} euros.", "All together, {price} euros."]] },
    order_food: { after: ["g2"], examples: [["Pues un bocadillo, por favor.", "Then a sandwich, please."], ["Quiero la sopa.", "I'd like the soup."], ["Para mí, la tarta.", "For me, the cake."],
      ["Póngame un trozo de tarta.", "Give me a piece of cake."]],
    reply: [["¡Buena elección!", "Good choice!"]] },
  },
  nudge: { g1: [["¿Y para beber?", "And to drink?"]], g2: [["¿Algo para comer?", "Anything to eat?"]], g3: [["¿Algo más?", "Anything else?"]] },
  close: [["Aquí tiene. ¡Que aproveche!", "Here you are. Enjoy!"]],
  warmup: { point: "¿Me pone…? · Quería…", meaning: "Polite ways to order in a café: \"Could I have…?\" and \"I'd like…\".",
    examples: [{ text: "¿Me pone un café con leche?", meaning: "Could I have a coffee with milk?" }, { text: "Quería un bocadillo de queso.", meaning: "I'd like a cheese sandwich." }],
    practice: [{ prompt: "Could I have a tea, please?", answer: "¿Me pone un té, por favor?", meaning: "Could I have a tea, please?" },
      { prompt: "I'd like an orange juice.", answer: "Quería un zumo de naranja.", meaning: "I'd like an orange juice." },
      { prompt: "How much is it?", answer: "¿Cuánto es?", meaning: "How much is it?" }] },
  phrases: [["¿Me pone…?", "Could I have…?"], ["¿Me cobra, por favor?", "Could I pay, please?"], ["Para llevar.", "To take away."]],
};

const taxi = {
  person: "Taxista",
  factsBy: { "es-419": { price: [["ciento veinte", "a hundred and twenty"], ["ciento ochenta", "a hundred and eighty"], ["doscientos cincuenta", "two hundred and fifty"]] } },
  facts: { minutes: [["diez", "ten"], ["veinte", "twenty"], ["treinta y cinco", "thirty-five"]], price: [["doce", "twelve"], ["dieciocho", "eighteen"], ["veinticinco", "twenty-five"]] },
  open: [["Buenas. ¿Adónde vamos?", "Hello. Where are we going?"], ["Hola, buenas tardes. ¿Adónde le llevo?", "Hello, good afternoon. Where shall I take you?"]],
  intents: {
    where: { goal: "g1", examples: [["Al hotel Sol, por favor.", "To the Hotel Sol, please."], ["Voy a la calle Mayor, número diez.", "I'm going to Calle Mayor, number ten."],
      ["Lléveme al aeropuerto, por favor.", "Take me to the airport, please."], ["Al centro, por favor.", "To the centre, please."], ["Quiero ir a la plaza de España.", "I want to go to Plaza de España."],
      ["¿Me lleva a esta dirección?", "Can you take me to this address?"]],
    keys: [["calle", "plaza", "hotel", "aeropuerto", "centro", "direccion", "lleve", "lleva", "estacion", "museo", "avenida", "barrio", "voy a", "ir a"]],
    reply: [["Muy bien, vamos para allá.", "Very good, let's go."], ["De acuerdo.", "All right."]] },
    time: { goal: "g2", examples: [["¿Cuánto se tarda?", "How long does it take?"], ["¿Cuánto tiempo tardamos?", "How long will it take us?"], ["¿Está lejos?", "Is it far?"],
      ["¿Cuándo llegamos?", "When do we get there?"], ["¿Tardaremos mucho?", "Will it take long?"], ["¿Cuántos minutos son?", "How many minutes is it?"]],
    keys: [["tard", "tiempo", "lejos", "minuto", "llegamos", "cuando"]],
    reply: [["Unos {minutes} minutos, si no hay tráfico.", "About {minutes} minutes, if there's no traffic."]] },
    price: { goal: "g3", examples: [["¿Cuánto va a costar?", "How much will it cost?"], ["¿Cuánto es más o menos?", "How much is it, roughly?"], ["¿Cuánto cuesta el viaje?", "How much is the ride?"],
      ["¿Cuánto le debo?", "How much do I owe you?"], ["¿Puedo pagar con tarjeta?", "Can I pay by card?"]],
    keys: [["cuesta", "costar", "precio", "cobra", "pagar", "tarifa", "debo", "cuanto es", "cuanto sera", "cuanto va"]],
    reply: [["Unos {price} euros, con taxímetro.", "About {price} euros, on the meter."]] },
  },
  nudge: { g1: [["¿Adónde le llevo?", "Where shall I take you?"]] },
  close: [["Pues nada, ¡vamos!", "Right then, let's go!"]],
  warmup: { point: "¿Cuánto…? · ¿Cuánto se tarda?", meaning: "Asking how much and how long: ¿Cuánto cuesta? (how much does it cost?) and ¿Cuánto se tarda? (how long does it take?).",
    examples: [{ text: "¿Cuánto se tarda al aeropuerto?", meaning: "How long does it take to the airport?" }, { text: "¿Cuánto cuesta el viaje?", meaning: "How much is the ride?" }],
    practice: [{ prompt: "Take me to the station, please.", answer: "Lléveme a la estación, por favor.", meaning: "Take me to the station, please." },
      { prompt: "How long does it take?", answer: "¿Cuánto se tarda?", meaning: "How long does it take?" },
      { prompt: "How much will it cost?", answer: "¿Cuánto va a costar?", meaning: "How much will it cost?" }] },
  phrases: [["Lléveme a…", "Take me to…"], ["¿Puedo pagar con tarjeta?", "Can I pay by card?"], ["Pare aquí, por favor.", "Stop here, please."]],
};

const hotel = {
  person: "Recepcionista",
  facts: {
    nights: [["dos", "two"], ["tres", "three"], ["cuatro", "four"]],
    breakfast: [["de seis y media a nueve y media", "from half past six to half past nine"], ["de siete a diez", "from seven to ten"], ["de siete y media a diez y media", "from half past seven to half past ten"]],
    place: [["en el restaurante de la planta baja", "in the restaurant on the ground floor"], ["en la sala del primer piso", "in the room on the first floor"]],
    wifi: [["el nombre del hotel y 2024", "the hotel's name followed by 2024"], ["el número de su habitación dos veces", "your room number twice"], ["la palabra «bienvenido» y 123", "the word 'bienvenido' followed by 123"]],
    out: [["las once", "eleven"], ["las doce", "noon"], ["las diez", "ten"]],
  },
  open: [["Buenas tardes, bienvenido. ¿En qué puedo ayudarle?", "Good afternoon, welcome. How can I help you?"]],
  intents: {
    booking: { goal: "g1", examples: [["Hola, tengo una reserva a nombre de García.", "Hello, I have a booking under the name García."], ["Buenas tardes, tengo una habitación reservada.", "Good afternoon, I have a room booked."],
      ["Me llamo Ana López y tengo una reserva.", "My name is Ana López and I have a booking."], ["Tengo una reserva para esta noche.", "I have a booking for tonight."],
      ["Hice una reserva por internet.", "I made a booking online."], ["Vengo a hacer el check-in.", "I've come to check in."]],
    keys: [["reserv", "check", "a nombre", "me llamo"]],
    reply: [["Sí, aquí está: una habitación individual para {nights} noches. Bienvenido.", "Yes, here it is: a single room for {nights} nights. Welcome."]] },
    breakfast: { goal: "g2", examples: [["¿A qué hora es el desayuno?", "What time is breakfast?"], ["¿Cuándo se sirve el desayuno?", "When is breakfast served?"], ["¿Dónde es el desayuno?", "Where is breakfast?"],
      ["¿El desayuno está incluido?", "Is breakfast included?"], ["¿Hay desayuno?", "Is there breakfast?"]],
    keys: [["desayun"]], reply: [["El desayuno es {breakfast}, {place}.", "Breakfast is {breakfast}, {place}."]] },
    wifi: { goal: "g3", examples: [["¿Cuál es la contraseña del wifi?", "What's the Wi-Fi password?"], ["¿Hay wifi?", "Is there Wi-Fi?"], ["¿Cómo me conecto a internet?", "How do I connect to the internet?"],
      ["¿Me da la clave del wifi?", "Can you give me the Wi-Fi password?"]],
    keys: [["wifi", "wi fi", "contrasena", "clave", "internet", "conect"]], reply: [["Sí, la contraseña es {wifi}.", "Yes, the password is {wifi}."]] },
    checkout: { goal: "g4", examples: [["¿A qué hora tengo que dejar la habitación?", "What time do I have to leave the room?"], ["¿Cuándo es la salida?", "When is check-out?"],
      ["¿Hasta qué hora puedo quedarme el último día?", "Until what time can I stay on the last day?"], ["¿A qué hora es el check-out?", "What time is check-out?"]],
    keys: [["dejar", "salida", "check out", "checkout", "quedarme", "marcharme", "irme", "ultimo dia"]],
    reply: [["El último día tiene que dejar la habitación antes de {out}.", "On the last day you must leave the room before {out}."]] },
  },
  nudge: { g1: [["¿Tiene una reserva?", "Do you have a booking?"]], g2: [["¿Necesita algo más?", "Do you need anything else?"]], g3: [["¿Algo más?", "Anything else?"]], g4: [["¿Alguna pregunta más?", "Any other questions?"]] },
  close: [["Aquí tiene su llave. ¡Que disfrute de su estancia!", "Here's your key. Enjoy your stay!"]],
  warmup: { point: "¿A qué hora…?", meaning: "Asking when something happens: ¿A qué hora…? (at what time…?).",
    examples: [{ text: "¿A qué hora es el desayuno?", meaning: "What time is breakfast?" }, { text: "¿A qué hora tengo que dejar la habitación?", meaning: "What time do I have to leave the room?" }],
    practice: [{ prompt: "I have a booking under the name Smith.", answer: "Tengo una reserva a nombre de Smith.", meaning: "I have a booking under the name Smith." },
      { prompt: "What time is breakfast?", answer: "¿A qué hora es el desayuno?", meaning: "What time is breakfast?" },
      { prompt: "What's the Wi-Fi password?", answer: "¿Cuál es la contraseña del wifi?", meaning: "What's the Wi-Fi password?" }] },
  phrases: [["Tengo una reserva a nombre de…", "I have a booking under the name…"], ["¿Está incluido el desayuno?", "Is breakfast included?"], ["¿Me puede despertar a las siete?", "Can you wake me at seven?"]],
};

const booking = {
  person: "Recepcionista de noche",
  facts: { offer: [["una habitación en nuestro hotel hermano, a diez minutos, con el taxi pagado", "a room at our sister hotel ten minutes away, with the taxi paid"],
    ["una pequeña habitación del personal esta noche a mitad de precio, y una habitación normal mañana", "a small staff room tonight at half price, and a proper room tomorrow"],
    ["llamar a tres hoteles cercanos por usted", "to phone three nearby hotels for you"]] },
  open: [["Buenas noches. Lo siento, pero no veo ninguna reserva a su nombre.", "Good evening. I'm sorry, but I can't see any booking in your name."]],
  intents: {
    booked: { goal: "g1", examples: [["Hice la reserva ayer por teléfono.", "I made the booking yesterday by phone."], ["Reservé la habitación hace una semana.", "I booked the room a week ago."],
      ["Tengo una reserva, la hice el lunes por internet.", "I have a booking; I made it on Monday online."], ["Llamé hace tres días para reservar.", "I called three days ago to book."],
      ["Reservé por internet la semana pasada.", "I booked online last week."], ["Tengo la confirmación en el móvil.", "I have the confirmation on my phone."], ["Sí, reservé hace un mes.", "Yes, I booked a month ago."]],
    keys: [["reserv", "llame", "confirmacion", "hice"], ["ayer", "hace", "semana", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo", "mes", "dias", "internet", "telefono", "confirmacion", "movil"]],
    reply: [["Ya, pero el sistema no la tiene, y el hotel está completo esta noche. Lo siento, tendrá que buscar otro hotel.", "I see, but the system doesn't have it, and the hotel is full tonight. Sorry, you'll have to look for another hotel."]] },
    refuse: { goal: "g2", after: ["g1"], examples: [["Lo siento, pero eso no es posible. Tengo una reserva.", "I'm sorry, but that isn't possible. I have a booking."],
      ["Entiendo, pero es muy tarde para buscar otro hotel.", "I understand, but it's very late to look for another hotel."], ["Perdone, pero no puedo irme a estas horas.", "Excuse me, but I can't leave at this hour."],
      ["No, por favor, busque una solución.", "No, please, find a solution."], ["Con todo respeto, la reserva es responsabilidad del hotel.", "With all respect, the booking is the hotel's responsibility."],
      ["¿Puedo hablar con el encargado, por favor?", "Can I speak to the manager, please?"], ["¿No tiene ninguna otra habitación?", "Don't you have any other room?"],
      ["No quiero quejarme, pero necesito una habitación esta noche.", "I don't want to complain, but I need a room tonight."]],
    keys: [["no puedo", "no es posible", "tarde", "solucion", "encargado", "responsab", "necesito", "entiendo pero", "lo siento pero", "otra habitacion", "alguna habitacion"]],
    reply: [["Bueno… a ver qué puedo hacer. Le puedo ofrecer {offer}.", "Well… let me see what I can do. I can offer you {offer}."]] },
    accept: { goal: "g3", after: ["g2"], examples: [["Vale, me parece bien.", "OK, that sounds fine."], ["De acuerdo, acepto.", "All right, I accept."], ["Perfecto, muchas gracias.", "Perfect, thank you very much."],
      ["Está bien, si no hay otra opción.", "All right, if there's no other option."], ["Sí, eso me vale.", "Yes, that works for me."], ["Muy bien, lo hacemos así.", "Very good, let's do it that way."]],
    keys: [["vale", "de acuerdo", "acepto", "perfecto", "me parece bien", "esta bien", "me vale"]],
    reply: [["Muy bien. Y otra vez, perdone las molestias.", "Very good. And again, sorry for the trouble."]] },
  },
  nudge: { g1: [["¿Tiene usted alguna confirmación?", "Do you have any confirmation?"]], g3: [["¿Qué le parece?", "What do you think?"]] },
  close: [["Ahora mismo lo organizo. Buenas noches.", "I'll arrange it right now. Good night."]],
  warmup: { point: "Entiendo, pero… · Lo siento, pero…", meaning: "Turning down an answer politely: \"I understand, but…\", \"I'm sorry, but…\".",
    examples: [{ text: "Entiendo, pero tengo una reserva.", meaning: "I understand, but I have a booking." }, { text: "Lo siento, pero no puedo irme a estas horas.", meaning: "I'm sorry, but I can't leave at this hour." }],
    practice: [{ prompt: "I made the booking yesterday by phone.", answer: "Hice la reserva ayer por teléfono.", meaning: "I made the booking yesterday by phone." },
      { prompt: "I understand, but it's very late.", answer: "Entiendo, pero es muy tarde.", meaning: "I understand, but it's very late." },
      { prompt: "Can I speak to the manager?", answer: "¿Puedo hablar con el encargado?", meaning: "Can I speak to the manager?" }] },
  phrases: [["Tengo la confirmación aquí.", "I have the confirmation here."], ["¿Qué solución me puede ofrecer?", "What solution can you offer me?"], ["Entiendo, pero…", "I understand, but…"]],
};

const hello = {
  person: "Vecina",
  facts: {
    name: [["Lucía", "Lucía"], ["Marta", "Marta"], ["Carmen", "Carmen"]],
    from: [["de Madrid", "from Madrid"], ["de un pueblo pequeño del norte", "from a small village in the north"], ["de un pueblo de la costa", "from a town on the coast"]],
    when: [["la semana pasada", "last week"], ["hace dos días", "two days ago"], ["a principios de mes", "at the start of the month"]],
  },
  open: [["¡Hola! Soy la nueva vecina del tercero.", "Hi! I'm the new neighbour on the third floor."], ["Hola, buenos días. Creo que somos vecinos.", "Hello, good morning. I think we're neighbours."]],
  intents: {
    me: { goal: "g1", examples: [["Hola, me llamo Tom.", "Hi, my name is Tom."], ["Encantado, soy Ana.", "Nice to meet you, I'm Ana."], ["Buenos días, yo soy David.", "Good morning, I'm David."],
      ["Hola, mi nombre es Sara.", "Hello, my name is Sara."], ["Mucho gusto, me llamo Pedro.", "Pleased to meet you, my name is Pedro."]],
    keys: [["me llamo", "soy", "mi nombre"]], reply: [["¡Encantada! Yo me llamo {name}.", "Nice to meet you! My name is {name}."]] },
    name: { goal: "g2", examples: [["¿Cómo te llamas?", "What's your name?"], ["¿Cómo se llama usted?", "What's your name? (formal)"], ["¿Y tú, cómo te llamas?", "And you, what's your name?"],
      ["¿Cuál es tu nombre?", "What is your name?"], ["¿Y tú quién eres?", "And who are you?"], ["¿Y usted?", "And you?"]],
    keys: [["como te llamas", "como se llama", "tu nombre", "su nombre", "quien eres"]], reply: [["Me llamo {name}.", "My name is {name}."]] },
    from: { goal: "g3", examples: [["¿De dónde eres?", "Where are you from?"], ["¿De dónde es usted?", "Where are you from? (formal)"], ["¿Eres de aquí?", "Are you from here?"],
      ["¿De qué parte eres?", "What part are you from?"], ["¿Dónde vivías antes?", "Where did you live before?"]],
    keys: [["de donde", "eres de", "es de aqui", "eres de aqui", "de que parte", "vivias antes", "espanol", "naciste", "nacio", "de que pais"]], reply: [["Soy {from}. Me mudé aquí {when}.", "I'm {from}. I moved here {when}."]] },
    bye: { goal: "g4", examples: [["Bueno, encantado. ¡Hasta luego!", "Well, nice to meet you. See you!"], ["Me tengo que ir. ¡Adiós!", "I have to go. Bye!"], ["¡Nos vemos!", "See you!"],
      ["Mucho gusto. ¡Que tengas un buen día!", "Pleased to meet you. Have a good day!"], ["Hasta pronto, vecina.", "See you soon, neighbour."],
      ["Bueno, me voy. Un placer.", "Well, I'm off. A pleasure."], ["Un placer conocerte. ¡Hasta otra!", "A pleasure to meet you. Until next time!"]],
    keys: [["adios", "hasta luego", "hasta pronto", "nos vemos", "buen dia", "me tengo que ir", "me voy", "un placer"]], reply: [["¡Hasta luego! Ya nos veremos por la escalera.", "See you! We'll see each other on the stairs."]] },
  },
  nudge: { g1: [["¿Y tú, cómo te llamas?", "And you, what's your name?"]] },
  close: [["¡Bienvenido al edificio!", "Welcome to the building!"]],
  warmup: { point: "Me llamo… · ¿De dónde eres?", meaning: "Introducing yourself and asking where someone is from.",
    examples: [{ text: "Hola, me llamo Ana. ¿Y tú?", meaning: "Hi, my name is Ana. And you?" }, { text: "¿De dónde eres?", meaning: "Where are you from?" }],
    practice: [{ prompt: "Hi, my name is Tom.", answer: "Hola, me llamo Tom.", meaning: "Hi, my name is Tom." },
      { prompt: "What's your name?", answer: "¿Cómo te llamas?", meaning: "What's your name?" },
      { prompt: "Where are you from?", answer: "¿De dónde eres?", meaning: "Where are you from?" }] },
  phrases: [["Encantado / Encantada.", "Nice to meet you."], ["Soy el nuevo vecino del segundo.", "I'm the new neighbour on the second floor."], ["Ya nos veremos.", "We'll see each other around."]],
};

const market = {
  person: "Frutero",
  factsBy: { "es-419": { price: [["treinta pesos", "thirty pesos"], ["cuarenta pesos", "forty pesos"], ["cincuenta pesos", "fifty pesos"]] } },
  facts: {
    fruit: [["manzanas, naranjas y uvas", "apples, oranges and grapes"], ["plátanos, melocotones e higos", "bananas, peaches and figs"], ["naranjas, dátiles y granadas", "oranges, dates and pomegranates"]],
    price: [["dos euros", "two euros"], ["dos cincuenta", "two fifty"], ["tres euros", "three euros"]],
    close: [["a las dos", "at two"], ["a las cinco", "at five"], ["cuando se pone el sol", "at sunset"]],
  },
  open: [["¡Buenos días! ¿Qué le pongo?", "Good morning! What can I get you?"], ["¡Hola! Hoy tengo {fruit}, muy buenas.", "Hello! Today I have {fruit}, very good ones."]],
  intents: {
    want: { goal: "g1", examples: [["Un kilo de naranjas, por favor.", "A kilo of oranges, please."], ["Quiero manzanas.", "I'd like apples."], ["¿Me pone medio kilo de uvas?", "Could I have half a kilo of grapes?"],
      ["Póngame unos plátanos.", "Give me some bananas."], ["¿Tiene fresas?", "Do you have strawberries?"], ["Quería dos kilos de higos.", "I'd like two kilos of figs."]],
    keys: [["kilo", "manzana", "naranja", "uva", "platano", "melocoton", "higo", "datil", "granada", "fresa", "pera", "fruta", "quiero", "pongame", "me pone"]],
    reply: [["Muy bien, aquí tiene. Hoy tengo {fruit}.", "Very good, here you are. Today I have {fruit}."]] },
    price: { goal: "g2", examples: [["¿Cuánto cuesta el kilo?", "How much is a kilo?"], ["¿A cuánto están?", "How much are they?"], ["¿Cuánto es?", "How much is it?"],
      ["¿Qué precio tienen las naranjas?", "What price are the oranges?"], ["¿Cuánto le debo?", "How much do I owe you?"],
      ["¿A cómo sale el kilo?", "What does a kilo come to?"], ["¿Y eso a cómo está?", "And how much is that?"]],
    keys: [["cuesta", "cuanto", "precio", "debo", "a cuanto", "a como"]], reply: [["Están a {price} el kilo.", "They're {price} a kilo."]] },
    hours: { goal: "g3", examples: [["¿A qué hora cierra?", "What time do you close?"], ["¿Hasta cuándo está abierto?", "Until when are you open?"], ["¿Cuándo cierra el puesto?", "When does the stall close?"],
      ["¿Está abierto esta tarde?", "Are you open this afternoon?"]],
    keys: [["cierra", "abierto", "hasta cuando", "a que hora", "hasta que hora", "horario", "abren", "abre="]], reply: [["Cerramos {close}.", "We close {close}."]] },
  },
  nudge: { g2: [["¿Algo más?", "Anything else?"]], g3: [["¿Algo más?", "Anything else?"]] },
  close: [["¡Gracias, que vaya bien!", "Thanks, all the best!"]],
  warmup: { point: "un kilo de… · ¿A cuánto está?", meaning: "Buying by weight and asking the price at a market.",
    examples: [{ text: "Medio kilo de uvas, por favor.", meaning: "Half a kilo of grapes, please." }, { text: "¿A cuánto están las naranjas?", meaning: "How much are the oranges?" }],
    practice: [{ prompt: "A kilo of apples, please.", answer: "Un kilo de manzanas, por favor.", meaning: "A kilo of apples, please." },
      { prompt: "How much are they?", answer: "¿A cuánto están?", meaning: "How much are they?" },
      { prompt: "What time do you close?", answer: "¿A qué hora cierra?", meaning: "What time do you close?" }] },
  phrases: [["¿Me pone…?", "Could I have…?"], ["¿A cuánto está el kilo?", "How much is a kilo?"], ["Nada más, gracias.", "Nothing else, thanks."]],
};

const train = {
  person: "Taquillera",
  factsBy: { "es-419": { price: [["cuatrocientos pesos", "four hundred pesos"], ["quinientos veinte pesos", "five hundred and twenty pesos"], ["trescientos ochenta pesos", "three hundred and eighty pesos"]] } },
  facts: {
    time: [["a las 14:20", "at 14:20"], ["a las 15:05", "at 15:05"], ["a las 16:45", "at 16:45"]],
    platform: [["andén dos", "platform two"], ["andén cinco", "platform five"], ["andén siete", "platform seven"]],
    price: [["veinticuatro euros", "twenty-four euros"], ["treinta y un euros", "thirty-one euros"], ["dieciocho euros", "eighteen euros"]],
  },
  open: [["Buenas tardes. ¿Adónde quiere ir?", "Good afternoon. Where would you like to go?"], ["Hola, dígame.", "Hello, go ahead."]],
  intents: {
    where: { goal: "g1", examples: [["Quiero ir a Sevilla.", "I want to go to Seville."], ["Un billete para Valencia, por favor.", "A ticket to Valencia, please."], ["Voy a Barcelona hoy.", "I'm going to Barcelona today."],
      ["¿Hay trenes para Toledo?", "Are there trains to Toledo?"], ["Necesito ir a Málaga esta tarde.", "I need to go to Málaga this afternoon."]],
    keys: [["ir a", "voy a", "billete para", "un billete", "viajar a", "trenes para"]], reply: [["Muy bien.", "Very good."]] },
    when: { goal: "g2", examples: [["¿A qué hora sale el próximo tren?", "What time does the next train leave?"], ["¿Cuándo sale?", "When does it leave?"], ["¿Hay un tren pronto?", "Is there a train soon?"],
      ["¿A qué hora es el siguiente?", "What time is the next one?"]],
    keys: [["sale", "proximo", "siguiente", "a que hora", "cuando"]], reply: [["El próximo sale {time}.", "The next one leaves {time}."]] },
    platform: { goal: "g3", examples: [["¿De qué andén sale?", "Which platform does it leave from?"], ["¿Qué andén es?", "Which platform is it?"], ["¿Dónde cojo el tren?", "Where do I catch the train?"],
      ["¿Por qué vía sale?", "Which track does it leave from?"]],
    keys: [["anden", "via=", "donde cojo", "donde tomo", "plataforma", "por donde", "se coge", "se toma"]], reply: [["Sale del {platform}.", "It leaves from {platform}."]] },
    buy: { goal: "g4", examples: [["¿Cuánto cuesta el billete?", "How much is the ticket?"], ["Un billete de ida, por favor. ¿Cuánto es?", "A single ticket, please. How much is it?"], ["Lo compro.", "I'll buy it."],
      ["Uno de ida y vuelta, por favor.", "A return, please."], ["¿Puedo pagar con tarjeta?", "Can I pay by card?"]],
    keys: [["cuesta", "cuanto", "precio", "ida", "compro", "pagar", "tarjeta"]], reply: [["El billete de ida cuesta {price}. Aquí tiene.", "A single ticket costs {price}. Here you are."]] },
  },
  nudge: { g1: [["¿Adónde va?", "Where are you going?"]], g2: [["¿Algo más?", "Anything else?"]], g3: [["¿Algo más?", "Anything else?"]], g4: [["¿Le saco el billete?", "Shall I get you the ticket?"]] },
  close: [["¡Buen viaje!", "Have a good trip!"]],
  warmup: { point: "¿A qué hora sale…? · un billete de ida", meaning: "Asking when a train leaves and buying a single (ida) or return (ida y vuelta) ticket.",
    examples: [{ text: "¿A qué hora sale el próximo tren a Sevilla?", meaning: "What time does the next train to Seville leave?" }, { text: "Un billete de ida y vuelta, por favor.", meaning: "A return ticket, please." }],
    practice: [{ prompt: "A ticket to Valencia, please.", answer: "Un billete para Valencia, por favor.", meaning: "A ticket to Valencia, please." },
      { prompt: "What time does the next train leave?", answer: "¿A qué hora sale el próximo tren?", meaning: "What time does the next train leave?" },
      { prompt: "Which platform does it leave from?", answer: "¿De qué andén sale?", meaning: "Which platform does it leave from?" }] },
  phrases: [["Un billete de ida y vuelta.", "A return ticket."], ["¿Tiene descuento para jóvenes?", "Is there a discount for young people?"], ["¿Es directo?", "Is it direct?"]],
};

const clinic = {
  person: "Recepcionista",
  facts: {
    slot: [["mañana a las nueve y cuarto", "tomorrow at a quarter past nine"], ["pasado mañana a las cuatro y media de la tarde", "the day after tomorrow at half past four in the afternoon"],
      ["esta tarde a las seis menos cuarto", "this afternoon at a quarter to six"]],
    bring: [["el DNI y la tarjeta del seguro", "your ID card and insurance card"], ["el DNI y los medicamentos que tome", "your ID card and any medicine you take"],
      ["la tarjeta del seguro, y venga diez minutos antes", "your insurance card, and come ten minutes early"]],
  },
  open: [["Centro médico, buenos días. ¿En qué puedo ayudarle?", "Medical centre, good morning. How can I help you?"]],
  intents: {
    ill: { goal: "g1", examples: [["Me encuentro mal. Tengo fiebre.", "I feel unwell. I have a fever."], ["Me duele mucho la cabeza.", "I have a bad headache."], ["Tengo tos y dolor de garganta.", "I have a cough and a sore throat."],
      ["Estoy enfermo desde ayer.", "I've been ill since yesterday."], ["Me duele el estómago.", "My stomach hurts."], ["Necesito ver a un médico.", "I need to see a doctor."]],
    keys: [["duele", "dolor", "fiebre", "tos", "enferm", "mal", "medico", "gripe", "mareo", "vomit"]], reply: [["Vaya, lo siento.", "Oh, I'm sorry."]] },
    when: { goal: "g2", examples: [["¿Cuándo puede verme el médico?", "When can the doctor see me?"], ["¿Tiene cita para hoy?", "Do you have an appointment today?"], ["Quería pedir cita.", "I'd like to make an appointment."],
      ["¿Cuál es la primera cita libre?", "What's the first free appointment?"]],
    keys: [["cita", "cuando", "hoy", "hueco", "libre", "verme"]], reply: [["La primera cita libre es {slot}.", "The first free appointment is {slot}."]] },
    bring: { goal: "g3", examples: [["¿Qué tengo que llevar?", "What do I need to bring?"], ["¿Necesito traer algo?", "Do I need to bring anything?"], ["¿Tengo que llevar algún documento?", "Do I have to bring any documents?"]],
    keys: [["llevar", "traer", "document", "necesito algo"]], reply: [["Traiga {bring}.", "Bring {bring}."]] },
    confirm: { goal: "g4", after: ["g2"], examples: [["Entonces, mañana a las nueve y cuarto, ¿verdad?", "So, tomorrow at a quarter past nine, right?"], ["Vale, pasado mañana a las cuatro y media.", "OK, the day after tomorrow at half past four."],
      ["Perfecto, esta tarde a las seis menos cuarto.", "Perfect, this afternoon at a quarter to six."], ["De acuerdo, apuntado: mañana por la mañana.", "All right, noted: tomorrow morning."]],
    keys: [["manana", "pasado", "esta tarde", "quedamos", "entonces"], ["a las", "por la", "verdad", "vale", "perfecto", "de acuerdo", "apuntado"]], reply: [["Eso es. Le esperamos.", "That's right. We'll see you then."]] },
  },
  nudge: { g1: [["¿Qué le pasa?", "What's the matter?"]], g2: [["¿Quiere pedir cita?", "Would you like an appointment?"]], g4: [["¿Le va bien?", "Does that suit you?"]] },
  close: [["¡Que se mejore!", "Get well soon!"]],
  warmup: { point: "me duele… · tengo fiebre", meaning: "Saying what is wrong: me duele (it hurts me) with the body part, tengo with a symptom.",
    examples: [{ text: "Me duele la cabeza.", meaning: "My head hurts." }, { text: "Tengo fiebre desde ayer.", meaning: "I've had a fever since yesterday." }],
    practice: [{ prompt: "I have a sore throat.", answer: "Me duele la garganta.", meaning: "My throat hurts." },
      { prompt: "I'd like to make an appointment.", answer: "Quería pedir cita.", meaning: "I'd like to make an appointment." },
      { prompt: "What do I need to bring?", answer: "¿Qué tengo que llevar?", meaning: "What do I need to bring?" }] },
  phrases: [["Quería pedir cita.", "I'd like to make an appointment."], ["Me encuentro mal.", "I feel unwell."], ["¿Me lo puede repetir?", "Could you repeat that for me?"]],
};

// ----- Level 1: talking about yourself (tú: a colleague, a classmate, a friend) -----
const FAMILY = ["madre", "padre", "mama", "papa", "hermano", "hermana", "hijo", "hija", "mujer", "marido", "esposo", "esposa", "abuel", "primo", "prima",
  "tio=", "tia=", "tios=", "padres", "novio", "novia", "pareja", "sobrin", "suegr", "familia"];
const family = {
  person: "Compañera de trabajo",
  facts: {
    theirs: [["Pues yo tengo dos hermanos mayores y una sobrina de cuatro años que es un terremoto.", "Well, I have two older brothers and a four-year-old niece who's a whirlwind."],
      ["Pues yo tengo una hermana gemela: es veterinaria y vive en otra ciudad.", "Well, I have a twin sister: she's a vet and lives in another city."],
      ["Pues yo vivo con mi pareja y nuestro hijo, que tiene seis años y solo habla de dinosaurios.", "Well, I live with my partner and our son, who's six and only talks about dinosaurs."]],
  },
  open: [["Oye, ¿y tú tienes familia por aquí? Cuéntame un poco.", "Hey, do you have family around here? Tell me a bit."], ["¿Y tu familia? ¿Cómo es?", "And your family? What are they like?"]],
  intents: {
    people: { goal: "g1", examples: [["Tengo una hermana y un hermano.", "I have a sister and a brother."], ["Mi madre se llama Ana y mi padre, Luis.", "My mother is called Ana and my father, Luis."],
      ["Mi hermano es alto y muy simpático.", "My brother is tall and very nice."], ["Estoy casado y tengo dos hijos.", "I'm married and I have two children."],
      ["Mi hermana tiene treinta años y es muy divertida.", "My sister is thirty and she's great fun."], ["Vivo con mi mujer y mi hija pequeña.", "I live with my wife and my little daughter."]],
    keys: [FAMILY], reply: [["¡Qué bien! Parece una familia muy unida.", "How nice! It sounds like a very close family."], ["¡Qué bonito!", "How lovely!"]] },
    job: { goal: "g2", examples: [["Mi hermano es médico.", "My brother is a doctor."], ["Mi madre trabaja en un banco.", "My mother works in a bank."], ["Mi padre ya está jubilado.", "My father has retired now."],
      ["Mi hermana estudia Derecho en la universidad.", "My sister studies law at university."], ["Mi mujer es profesora en un colegio.", "My wife is a teacher at a school."],
      ["Mi hijo trabaja de camarero los fines de semana.", "My son works as a waiter at weekends."], ["La mayor es enfermera.", "The eldest is a nurse."]],
    keys: [[...FAMILY, "mayor", "pequen", "ella", "el=", "la=", "uno=", "una="], ["trabaja", "estudia", "jubilad", "medic", "profesor", "ingenier", "enfermer", "abogad", "cociner", "camarer", "dependient", "empresa", "oficina",
      "hospital", "tienda", "colegio", "universidad", "banco", "fabrica", "se dedica", "es ama de casa", "en paro"]],
    reply: [["¡Qué interesante!", "How interesting!"], ["Anda, ¡qué bien!", "Oh, how nice!"]] },
    ask: { goal: "g3", examples: [["¿Y tú? ¿Tienes hermanos?", "And you? Do you have brothers and sisters?"], ["¿Y tu familia, cómo es?", "And your family, what's it like?"], ["¿Tienes hijos?", "Do you have children?"],
      ["¿Y tú vives con tu familia?", "And do you live with your family?"], ["Háblame de tu familia.", "Tell me about your family."], ["¿Y la tuya?", "And yours?"]],
    keys: [["y tu", "tienes", "tu familia", "la tuya", "vives con", "hablame", "y usted"]], reply: [["{theirs}", "{theirs}"]] },
  },
  nudge: { g1: [["¿Tienes hermanos?", "Do you have brothers and sisters?"]], g2: [["¿Y a qué se dedica tu familia?", "And what does your family do?"]],
    g3: [["Yo también tengo familia aquí, ¿sabes?", "I've got family here too, you know."]] },
  close: [["¡Me encanta! Un día tienes que presentármelos.", "I love it! One day you'll have to introduce them to me."]],
  warmup: { point: "Tengo… · se llama… · es / trabaja en…", meaning: "Talking about your family: tengo (I have), se llama (is called), es + job with no \"a\" (es médico), trabaja en (works in).",
    examples: [{ text: "Tengo un hermano y dos hermanas.", meaning: "I have a brother and two sisters." }, { text: "Mi madre es profesora y trabaja en un colegio.", meaning: "My mother is a teacher and works at a school." }],
    practice: [{ prompt: "I have a brother and a sister.", answer: "Tengo un hermano y una hermana.", meaning: "I have a brother and a sister." },
      { prompt: "My father is a doctor.", answer: "Mi padre es médico.", meaning: "My father is a doctor." },
      { prompt: "And you? Do you have children?", answer: "¿Y tú? ¿Tienes hijos?", meaning: "And you? Do you have children?" }] },
  phrases: [["Somos cuatro en casa.", "There are four of us at home."], ["Nos llevamos muy bien.", "We get on very well."], ["Es la mayor; yo soy el pequeño.", "She's the eldest; I'm the youngest."]],
};

const work = {
  person: "Persona en una fiesta",
  facts: {
    mine: [["Yo soy enfermera en un hospital. Trabajo de noche, tres días a la semana.", "I'm a nurse in a hospital. I work nights, three days a week."],
      ["Yo trabajo en una librería del centro. ¡Me paso el día entre libros!", "I work in a bookshop in the centre. I spend all day among books!"],
      ["Yo estudio Arquitectura y los fines de semana trabajo en un restaurante.", "I study architecture, and at weekends I work in a restaurant."]],
  },
  open: [["Oye, ¿y tú a qué te dedicas?", "So, what do you do?"], ["Y tú, ¿trabajas o estudias?", "And you, do you work or study?"]],
  intents: {
    what: { goal: "g1", examples: [["Soy profesor en un colegio.", "I'm a teacher at a school."], ["Trabajo en una empresa de informática.", "I work for an IT company."],
      ["Estudio Medicina en la universidad.", "I study medicine at university."], ["Trabajo de enfermera en un hospital.", "I work as a nurse in a hospital."],
      ["Soy ingeniero y trabajo en Madrid.", "I'm an engineer and I work in Madrid."], ["Estoy estudiando Economía.", "I'm studying economics."]],
    keys: [["trabajo", "estudio", "estudiando", "trabajando", "soy", "me dedico"]],
    reply: [["¡Anda, qué interesante!", "Oh, how interesting!"], ["¡Qué bien! Seguro que tienes mucho trabajo.", "Great! I bet you're busy."]] },
    day: { goal: "g2", examples: [["Me levanto a las siete y empiezo a trabajar a las nueve.", "I get up at seven and start work at nine."],
      ["Por la mañana tengo clases y por la tarde estudio en la biblioteca.", "In the morning I have classes and in the afternoon I study in the library."],
      ["Llego a la oficina a las ocho y salgo a las cinco.", "I get to the office at eight and leave at five."], ["Normalmente contesto correos y tengo muchas reuniones.", "Usually I answer emails and have lots of meetings."],
      ["Primero veo a los pacientes y después escribo informes.", "First I see the patients and then I write reports."], ["Trabajo de nueve a seis, con una hora para comer.", "I work from nine to six, with an hour for lunch."]],
    keys: [["me levanto", "empiezo", "termino", "llego", "salgo", "a las", "normalmente", "por la manana", "por la tarde", "primero", "despues", "luego", "cada dia",
      "todos los dias", "reunion", "clases", "de nueve", "de ocho", "de siete", "horario"]],
    reply: [["Uf, ¡qué día tan completo!", "Phew, what a full day!"], ["¡Vaya, no paras!", "Wow, you never stop!"]] },
    like: { goal: "g3", examples: [["Me gusta mucho porque aprendo cosas nuevas.", "I like it a lot because I learn new things."], ["Lo que más me gusta son mis compañeros.", "What I like most is my colleagues."],
      ["Me encanta trabajar con niños.", "I love working with children."], ["Me gusta porque es muy interesante.", "I like it because it's very interesting."],
      ["Lo mejor es que tengo un horario flexible.", "The best thing is that I have flexible hours."], ["Disfruto mucho ayudando a la gente.", "I really enjoy helping people."]],
    keys: [["me gusta", "me encanta", "lo mejor", "lo que mas", "disfruto", "interesante", "divertido", "bonito", "me hace feliz"]],
    reply: [["Eso es lo importante: hacer algo que te gusta.", "That's what matters: doing something you like."]] },
    ask: { needKeys: true, examples: [["¿Y tú?", "And you?"], ["¿Y tú a qué te dedicas?", "And what do you do?"], ["¿Tú trabajas o estudias?", "Do you work or study?"], ["¿Y tú qué haces?", "And what do you do?"]],
    keys: [["y tu", "te dedicas", "tu trabajas", "tu estudias", "y usted", "tu que haces"]], reply: [["{mine}", "{mine}"]] },
  },
  nudge: { g1: [["Entonces, ¿a qué te dedicas?", "So, what do you do?"]], g2: [["¿Y cómo es un día normal para ti?", "And what's an ordinary day like for you?"]],
    g3: [["¿Y qué es lo que más te gusta?", "And what do you like most about it?"]] },
  close: [["Me ha encantado hablar contigo. ¡A ver si coincidimos otra vez!", "I've loved talking with you. I hope we bump into each other again!"]],
  warmup: { point: "Soy… · Trabajo en… · Me gusta porque…", meaning: "Saying what you do (soy + the job, with no \"a\": soy ingeniera), where (trabajo en…) and why you like it (me gusta porque…).",
    examples: [{ text: "Soy profesora y trabajo en un colegio.", meaning: "I'm a teacher and I work at a school." }, { text: "Me gusta porque aprendo mucho.", meaning: "I like it because I learn a lot." }],
    practice: [{ prompt: "I'm an engineer.", answer: "Soy ingeniero.", meaning: "I'm an engineer." },
      { prompt: "I work in a bank.", answer: "Trabajo en un banco.", meaning: "I work in a bank." },
      { prompt: "I get up at seven.", answer: "Me levanto a las siete.", meaning: "I get up at seven." }] },
  phrases: [["Me dedico a…", "What I do is…"], ["Trabajo por mi cuenta.", "I'm self-employed."], ["Tengo un horario flexible.", "I have flexible hours."]],
};

const freetime = {
  person: "Compañero de clase",
  facts: {
    mine: [["A mí me encanta la montaña: casi todos los domingos salgo a caminar con unos amigos.", "I love the mountains: almost every Sunday I go walking with some friends."],
      ["Yo toco la guitarra. Practico un poco cada noche, aunque mis vecinos no están muy contentos.", "I play the guitar. I practise a bit every night, though my neighbours aren't very happy."],
      ["A mí me encanta el cine: voy por lo menos una vez a la semana, normalmente sola.", "I love the cinema: I go at least once a week, usually on my own."]],
  },
  open: [["Oye, ¿y qué haces cuando no trabajas?", "So, what do you do when you're not working?"], ["¿Qué te gusta hacer en tu tiempo libre?", "What do you like doing in your free time?"]],
  intents: {
    what: { goal: "g1", examples: [["Me gusta leer y escuchar música.", "I like reading and listening to music."], ["Juego al fútbol.", "I play football."], ["Voy al gimnasio.", "I go to the gym."],
      ["Me encanta cocinar.", "I love cooking."], ["Veo series y salgo con amigos.", "I watch series and go out with friends."], ["Hago yoga y paseo por el parque.", "I do yoga and walk in the park."]],
    keys: [["me gusta", "me encanta", "juego", "voy al", "voy a", "hago", "leo", "leer", "veo", "salgo", "cocin", "nado", "nadar", "corro", "correr", "bailo", "toco", "pinto",
      "musica", "deporte", "futbol", "gimnasio", "yoga", "series", "pelicula", "viajar", "pasear", "paseo", "camino", "caminar", "dibuj", "escrib", "videojuego", "jardin"]],
    reply: [["¡Qué bien! Suena genial.", "Great! That sounds lovely."], ["¡Me encanta!", "I love that!"]] },
    often: { goal: "g2", examples: [["Voy dos veces a la semana con mi hermano.", "I go twice a week with my brother."], ["Juego todos los sábados con unos amigos.", "I play every Saturday with some friends."],
      ["Lo hago casi todos los días, solo.", "I do it almost every day, on my own."], ["Una vez a la semana, con mi pareja.", "Once a week, with my partner."],
      ["Los fines de semana, con mis amigos.", "At weekends, with my friends."], ["Cada mañana, normalmente sola.", "Every morning, usually on my own."]],
    keys: [["vez", "veces", "semana", "al mes", "al dia", "todos los", "todas las", "cada", "fines de semana", "fin de semana", "a menudo", "siempre", "casi nunca", "los lunes", "los martes",
      "los miercoles", "los jueves", "los viernes", "los sabados", "los domingos", "con mi", "con mis", "con amigos", "con unos", "solo", "sola", "a diario"]],
    reply: [["¡Muy bien! Así no te aburres nunca.", "Very good! That way you're never bored."], ["¡Qué constancia!", "You're so dedicated!"]] },
    ask: { goal: "g3", examples: [["¿Y a ti qué te gusta hacer?", "And what do you like doing?"], ["¿Y tú qué haces en tu tiempo libre?", "And what do you do in your free time?"],
      ["¿Tienes algún hobby?", "Do you have a hobby?"], ["¿Y tú? ¿Haces deporte?", "And you? Do you do any sport?"], ["¿Qué haces los fines de semana?", "What do you do at weekends?"]],
    keys: [["y a ti", "y tu", "te gusta", "tu tiempo libre", "haces", "hobby", "aficion"]], reply: [["{mine}", "{mine}"]] },
  },
  nudge: { g1: [["¿Y qué te gusta hacer?", "And what do you like doing?"]], g2: [["¿Y cada cuánto lo haces? ¿Con quién?", "And how often do you do it? Who with?"]],
    g3: [["Yo también tengo mis aficiones, ¿eh?", "I've got my hobbies too, you know!"]] },
  close: [["¡Pues un día podemos quedar y hacerlo juntos!", "Well, one day we could meet up and do it together!"]],
  warmup: { point: "Me gusta + verb · dos veces a la semana", meaning: "Saying what you like doing (me gusta + the verb as it is: me gusta nadar) and how often (una vez / dos veces a la semana).",
    examples: [{ text: "Me gusta mucho leer.", meaning: "I really like reading." }, { text: "Voy al gimnasio dos veces a la semana.", meaning: "I go to the gym twice a week." }],
    practice: [{ prompt: "I like cooking.", answer: "Me gusta cocinar.", meaning: "I like cooking." },
      { prompt: "I play football every Saturday.", answer: "Juego al fútbol todos los sábados.", meaning: "I play football every Saturday." },
      { prompt: "And what do you like doing?", answer: "¿Y a ti qué te gusta hacer?", meaning: "And what do you like doing?" }] },
  phrases: [["Quedo con amigos.", "I meet up with friends."], ["Se me da bien…", "I'm good at…"], ["Estoy enganchado a una serie.", "I'm hooked on a series."]],
};

const trip = {
  person: "Amiga",
  open: [["¡Cuánto tiempo! Me contaron que estuviste de viaje. ¿Adónde fuiste?", "Long time no see! I heard you went away. Where did you go?"]],
  intents: {
    where: { goal: "g1", examples: [["Fui a Italia el verano pasado.", "I went to Italy last summer."], ["Estuve en México en marzo.", "I was in Mexico in March."],
      ["El mes pasado viajé a la playa con mi familia.", "Last month I went to the beach with my family."], ["Fuimos a Londres hace dos semanas.", "We went to London two weeks ago."],
      ["En Navidad fui a ver a mis padres a Francia.", "At Christmas I went to see my parents in France."], ["Pasé una semana en Lisboa en abril.", "I spent a week in Lisbon in April."]],
    keys: [["fui", "fuimos", "estuve", "estuvimos", "viaje", "viajamos", "pase", "pasamos", "visite", "visitamos"],
      ["pasad", "hace", "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre", "verano",
        "invierno", "primavera", "otono", "navidad", "semana santa", "vacaciones", "ayer", "mes", "ano", "puente"]],
    reply: [["¡Qué envidia! Yo nunca he ido.", "I'm so jealous! I've never been."]] },
    did: { goal: "g2", examples: [["Visité museos y comí muy bien.", "I visited museums and ate really well."], ["Fuimos a la playa todos los días.", "We went to the beach every day."],
      ["Paseé mucho por el centro y saqué muchas fotos.", "I walked around the centre a lot and took lots of photos."], ["Hicimos una excursión a la montaña.", "We went on a trip to the mountains."],
      ["Probé la comida típica y conocí a gente muy simpática.", "I tried the local food and met some very nice people."], ["Vimos monumentos y fuimos a un concierto.", "We saw monuments and went to a concert."]],
    keys: [["visite", "visitamos", "comi", "comimos", "pasee", "paseamos", "hice", "hicimos", "vi=", "vimos", "probe", "probamos", "conoci", "conocimos", "nade", "nadamos",
      "saque", "fuimos a", "fui a", "compre", "compramos", "subimos", "subi=", "bebimos", "sali=", "salimos", "bailamos", "descanse", "descansamos", "recorri", "recorrimos"]],
    reply: [["¡Qué bien te lo pasaste!", "What a great time you had!"]] },
    liked: { goal: "g3", examples: [["Lo que más me gustó fue la comida.", "What I liked most was the food."], ["Me encantó la playa.", "I loved the beach."], ["Lo mejor fue la gente.", "The best thing was the people."],
      ["Me gustó mucho el ambiente de la ciudad.", "I really liked the atmosphere of the city."], ["Lo que más me impresionó fueron los paisajes.", "What impressed me most was the scenery."]],
    keys: [["gusto", "encanto", "lo mejor", "impresion", "me quede con", "favorit", "lo que mas"]],
    reply: [["¡Tiene que ser precioso! Me lo apunto para mi próximo viaje.", "It must be beautiful! I'll note it for my next trip."]] },
  },
  nudge: { g1: [["Venga, ¡cuéntame! ¿Adónde fuiste?", "Come on, tell me! Where did you go?"]], g2: [["¿Y qué hiciste allí?", "And what did you do there?"]],
    g3: [["¿Y qué fue lo que más te gustó?", "And what did you like most?"]] },
  close: [["¡Qué viaje tan bonito! Ya me enseñarás las fotos.", "What a lovely trip! You'll have to show me the photos."]],
  warmup: { point: "fui · visité · me gustó", meaning: "Telling about a finished trip in the past: fui (I went), visité (I visited), me gustó (I liked it).",
    examples: [{ text: "Fui a Italia el verano pasado.", meaning: "I went to Italy last summer." }, { text: "Lo que más me gustó fue la comida.", meaning: "What I liked most was the food." }],
    practice: [{ prompt: "I went to Portugal in April.", answer: "Fui a Portugal en abril.", meaning: "I went to Portugal in April." },
      { prompt: "We visited a lot of museums.", answer: "Visitamos muchos museos.", meaning: "We visited a lot of museums." },
      { prompt: "What I liked most was the beach.", answer: "Lo que más me gustó fue la playa.", meaning: "What I liked most was the beach." }] },
  phrases: [["Me lo pasé genial.", "I had a great time."], ["Merece la pena.", "It's worth it."], ["Te lo recomiendo.", "I recommend it."]],
};

const learning = {
  person: "Nuevo amigo",
  open: [["¡Hablas muy bien español! ¿Desde cuándo lo estudias?", "You speak Spanish really well! How long have you been studying it?"]],
  intents: {
    start: { goal: "g1", examples: [["Empecé hace dos años porque mi pareja es española.", "I started two years ago because my partner is Spanish."],
      ["Lo estudio desde el año pasado para mi trabajo.", "I've been studying it since last year for my job."], ["Empecé en el colegio, porque me encantan los idiomas.", "I started at school, because I love languages."],
      ["Hace seis meses, porque quiero viajar por Latinoamérica.", "Six months ago, because I want to travel around Latin America."],
      ["Empecé el año pasado porque tengo amigos que hablan español.", "I started last year because I have friends who speak Spanish."]],
    keys: [["empece", "hace", "desde", "ano pasado", "anos", "meses", "colegio", "instituto", "universidad", "porque", "por mi"]],
    reply: [["¡Qué buena razón!", "What a good reason!"]] },
    hard: { goal: "g2", examples: [["Lo más difícil para mí son los verbos.", "The hardest thing for me is the verbs."], ["Me cuesta mucho entender a la gente cuando habla rápido.", "I find it really hard to understand people when they speak fast."],
      ["El subjuntivo es muy complicado.", "The subjunctive is very complicated."], ["Me cuesta la pronunciación, sobre todo la erre.", "Pronunciation is hard for me, especially the rolled r."],
      ["No entiendo bien cuándo usar ser o estar.", "I don't really understand when to use ser or estar."]],
    keys: [["dificil", "me cuesta", "me cuestan", "complicad", "no entiendo", "lo peor", "problema", "subjuntivo", "verbos", "pronunciacion", "gramatica", "rapido",
      "la erre", "ser o estar", "me lio", "me confundo"]],
    reply: [["Es normal, a todo el mundo le cuesta al principio. ¡Pero lo estás haciendo muy bien!", "That's normal; everyone finds it hard at first. But you're doing really well!"]] },
    want: { goal: "g3", examples: [["Quiero vivir en España algún día.", "I want to live in Spain one day."], ["Me gustaría trabajar con empresas de Latinoamérica.", "I'd like to work with companies in Latin America."],
      ["Quiero leer novelas en español.", "I want to read novels in Spanish."], ["Espero poder hablar con la familia de mi pareja.", "I hope to be able to talk with my partner's family."],
      ["Mi sueño es viajar por todo Sudamérica.", "My dream is to travel all over South America."], ["Lo quiero usar en mi trabajo.", "I want to use it in my job."]],
    keys: [["quiero", "me gustaria", "espero", "mi sueno", "algun dia", "en el futuro", "pienso", "voy a", "quisiera", "usar"]],
    reply: [["¡Seguro que lo consigues!", "I'm sure you'll do it!"]] },
  },
  nudge: { g1: [["¿Y por qué empezaste?", "And why did you start?"]], g2: [["¿Y qué es lo más difícil para ti?", "And what's the hardest thing for you?"]],
    g3: [["¿Y qué quieres hacer con el español?", "And what do you want to do with your Spanish?"]] },
  close: [["Pues ya sabes: si necesitas practicar, ¡aquí me tienes!", "Well, you know: if you need to practise, I'm here!"]],
  warmup: { point: "Empecé hace… · Me cuesta… · Quiero…", meaning: "Saying when you started (empecé hace + the time), what's hard (me cuesta / me cuestan + the thing) and what you want (quiero + verb).",
    examples: [{ text: "Empecé hace dos años.", meaning: "I started two years ago." }, { text: "Me cuestan mucho los verbos.", meaning: "The verbs are very hard for me." }],
    practice: [{ prompt: "I started a year ago.", answer: "Empecé hace un año.", meaning: "I started a year ago." },
      { prompt: "Pronunciation is hard for me.", answer: "Me cuesta la pronunciación.", meaning: "Pronunciation is hard for me." },
      { prompt: "I want to live in Spain.", answer: "Quiero vivir en España.", meaning: "I want to live in Spain." }] },
  phrases: [["Me cuesta mucho…", "I find … very hard."], ["Poco a poco.", "Little by little."], ["Todavía me confundo con…", "I still get mixed up with…"]],
};

/**
 * The language's word lists: words that mean the same here, Spain's and Latin America's (rails.js: a key also matches
 * the other words of its group). Folded when used, so accents don't matter.
 */
const words = [
  ["movil", "celular", "telefono"], ["zumo", "jugo"], ["coche", "carro", "auto"], ["billete", "boleto", "pasaje"],
  ["vale", "ok", "okay", "bueno", "de acuerdo"], ["ordenador", "computadora", "computador"], ["habitacion", "cuarto", "pieza"],
  ["bocadillo", "sandwich", "emparedado", "torta"], ["camarero", "mesero", "mozo"], ["autobus", "bus", "camion", "colectivo", "guagua"],
  ["piso", "apartamento", "departamento"], ["coger", "tomar", "agarrar"], ["platano", "banana", "banano", "guineo"],
  ["melocoton", "durazno"], ["anden", "plataforma", "via"], ["cita", "turno", "consulta"], ["fresa", "frutilla"],
  ["dni", "identificacion", "cedula", "pasaporte"], ["cuenta", "factura"], ["aparcar", "estacionar", "parquear"],
];

/**
 * The scripts are written in Spain's Spanish; Latin America's (the Conversation page's picker, first) comes from these
 * changes to every line said or shown in Spanish (rails.js localize), with prices in pesos (each script's factsBy).
 * Both varieties' words are accepted in what the learner says (`words`).
 */
const variants = {
  "es-419": [
    [/¿Qué le pongo\?/g, "¿Qué le sirvo?"], [/¿Me pone\b/g, "¿Me da"], [/\bme pone\b/gi, "me da"], [/\bPóngame\b/g, "Deme"],
    [/\bzumo\b/gi, "jugo"], [/\bm[oó]vil\b/gi, "celular"], [/\bbilletes?\b/gi, (m) => (m.toLowerCase().endsWith("s") ? "boletos" : "boleto")],
    [/\bbocadillos?\b/gi, (m) => (m.toLowerCase().endsWith("s") ? "sándwiches" : "sándwich")], [/\bcoger\b/gi, "tomar"], [/\bcojo\b/gi, "tomo"],
    [/\bordenador\b/gi, "computadora"], [/\bcoche\b/gi, "carro"], [/\bconducir\b/gi, "manejar"], [/^Vale,/gm, "De acuerdo,"],
    [/\beuros\b/gi, "pesos"], [/macedonia de frutas/gi, "ensalada de frutas"], [/\bbollería/gi, "pan dulce"], [/\btarta\b/gi, "pastel"],
    [/\bmelocotones\b/gi, "duraznos"], [/¡Que aproveche!/g, "¡Buen provecho!"], [/\bmarchando\b/gi, "enseguida"], [/\bDNI\b/g, "identificación"],
    [/\bel encargado\b/gi, "el gerente"], [/\bpedir cita\b/gi, "hacer una cita"],
    // (Level 1 talk)
    [/\bMe lo pasé genial\b/g, "La pasé genial"], [/\bte lo pasaste\b/g, "la pasaste"], [/\bmi mujer\b/gi, "mi esposa"], [/\bmi marido\b/gi, "mi esposo"],
    [/\bQuedo con amigos\b/g, "Me junto con amigos"], [/\bpodemos quedar\b/g, "podemos juntarnos"], [/\bMe ha encantado\b/g, "Me encantó"],
  ],
};

export default { lang: "es", common, say, rules, words, variants, scenarios: { cafe, taxi, hotel, booking, hello, market, train, clinic, family, work, freetime, trip, learning } };
