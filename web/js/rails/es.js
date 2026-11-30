// Spanish on rails (Conversations v2, Tier 0; rails.js). Written ahead of time and checked, so a conversation works
// offline, with no AI. Lines are [Spanish, meaning in English]; a list of them is picked from at random. {name} is a
// fact chosen for each run (`facts`). Intents: `goal` (the goal it ticks), `after` (goals it waits for), `examples`
// (ways a learner may say it: what the understanding model compares with, and the "another way to say it"), `keys`
// (groups of words, folded: each group needs one of its words; "word=" means that exact word), `reply`.
// Usted throughout: these are service situations in Spain.

/** Ordinary talk, understood in every scenario. */
const common = {
  greet: { examples: [["Hola.", "Hello."], ["Buenos días.", "Good morning."], ["Buenas tardes.", "Good afternoon."], ["Buenas noches.", "Good evening."], ["Hola, ¿qué tal?", "Hi, how are you?"]],
    keys: [["hola", "buenos dias", "buenas"]], reply: [["¡Hola! Dígame.", "Hello! Go ahead."]] },
  thanks: { examples: [["Gracias.", "Thanks."], ["Muchas gracias.", "Thank you very much."], ["Muy amable.", "Very kind."]],
    keys: [["gracias", "amable"]], reply: [["De nada.", "You're welcome."], ["A usted.", "Thank you."]] },
  repeat: { examples: [["¿Puede repetir, por favor?", "Could you repeat, please?"], ["¿Cómo dice?", "Sorry, what did you say?"], ["Más despacio, por favor.", "More slowly, please."], ["Perdón, no le entiendo.", "Sorry, I don't understand you."]],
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

export default { lang: "es", common, say, rules, scenarios: { cafe, taxi, hotel, booking } };
