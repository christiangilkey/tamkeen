// The legend behind each creature kind, as a page of a creature book (prototype "creature_legends"; the owner,
// 2026-12-26: "there should be like a little entry, almost like a Pokédex entry, which tells them about the legends
// they come from"). The names themselves are in beastnames.js, and this needs them on: with either prototype off, the
// page is as it was.
//
// Each kind: `lang` (and its `code`, so that its own letters get their own font) and `place` (where the story is told),
// `legend` (3 to 5 short sentences, our own words) and `mine` (one last line that ties the story to the creature on
// screen). All but the code is English for t().
//
// Rules for changing a text: every claim has a source (creature-legends-sources.md in the owner's notes); where tellings
// differ, "one story says"; the first sentence says what the name is and whose
// story it is, woven in, as the Kraisorn's does; no remarks about what is real or made up by us, they spoil a story (Chris,
// 2026-12-31); the creatures' names have a capital letter; no
// gods, prophets, saints or anything still worshipped. `mine` names only what the kind's design is built on, so that a
// redrawn sprite doesn't make it false.
import { uiLanguage } from "../i18n.js";
import { feature } from "../prototype.js";
import { nameStory } from "./beastnames.js";

export const LEGENDS = {
  chick: { lang: "Persian", code: "fa", place: "Persia, today's Iran",
    legend: "The Huma is the luckiest bird in the old stories of Persia. It never lands: it spends its whole life so high up that nobody ever gets a good look at it. If its shadow slides over you, good luck is on its way, and one story says you will even be king. In some tellings it burns to ash every few hundred years, then gets up again as good as new.",
    mine: "Your Huma has the fire from those tellings. Unlike the bird in the stories, it lands for you." },
  fluffball: { lang: "Catalan", code: "ca", place: "The Pyrenees, Catalonia and Andorra",
    legend: "Minairons are the tiny helpers of old Catalan stories, so small that thousands of them fit in one needle case. Open the lid and out they pour, all shouting: what shall we do, what shall we say? You had better have a job ready, because without one they turn on their owner. One story says somebody panicked and told them to pile up every stone around, and that is how parts of the Pyrenees got their great heaps of rock.",
    mine: "Yours has swapped the needle case for headphones, but it still wants something to do." },
  dragon_whelp: { lang: "Asturian", code: "ast", place: "Asturias, northern Spain",
    legend: "The Cuélebre is the winged serpent of Asturias, in the green north of Spain. It lives in caves and springs and guards hidden gold. The older it gets, the thicker its scales grow, until only its throat can be hurt. People who lived near one left food out to keep it calm. One story says that when it grows too old for the land, it flies away to a distant sea and guards the treasure at the bottom.",
    mine: "Yours is still young, so its scales have a lot of growing to do." },
  axolotl: { lang: "Nahuatl", code: "nah", place: "The Valley of Mexico",
    legend: "Axolotls come from the old lakes where Mexico City stands today, and their name is Nahuatl, the language of the Aztecs. Most salamanders grow up and walk out onto land, but an Axolotl keeps its baby gills and stays in the water all its life. It can even grow back a lost leg. Very few are left in the wild, in the canals of Xochimilco.",
    mine: "Those feathery things on its head are gills. It never did grow up." },
  seal: { lang: "Scots", code: "sco", place: "Orkney and Shetland, Scotland",
    legend: "Selkie is an old Scots word for a seal, but in the stories of Orkney and Shetland this is no ordinary seal. On land it can slip off its skin and dance on the sand as a person. One story says a man hid a Selkie's skin, so she had to stay, and she lived with him for years. Then one of the children found it. She ran down to the shore, and a moment later there was only a seal in the waves.",
    mine: "Yours is wearing its seal skin, so it can go back to the sea whenever it likes." },
  jellyfish: { lang: "Japanese", code: "ja", place: "Kumamoto, southern Japan",
    legend: "In the spring of 1846, a light shone in the sea off southern Japan night after night. An official went to look, and up came a creature with long hair and a beak. It said its name was Amabie and foretold six years of good harvests. If sickness came, it said, people should draw its picture and show it around. A printed news sheet spread the story, and in 2020 people in Japan were drawing it again.",
    mine: "Yours has the beak and the glow. Go ahead and draw its picture, just in case." },
  fawn: { lang: "Hindi", code: "hi", place: "Northern India and the Himalayas",
    legend: "Kasturi is the Hindi word for musk, a strong, sweet scent made by the musk deer of the Himalayas. The story is in a famous old verse. A deer smells something wonderful and searches the whole forest for it. It never finds out that the scent was coming from its own body all along.",
    mine: "Yours is that deer. Whatever it is looking for, it probably has already." },
  bunny: { lang: "Chinese", code: "zh", place: "China",
    legend: "Look at the dark patches on a full moon and you may see a hare with long ears. In China it is Yutu, the Jade Rabbit, and poets were already writing about a hare on the moon two thousand years ago. The stories say it works up there all night, making the medicine of long life. When China sent a small rover to the moon in 2013, people voted to name it Yutu.",
    mine: "Yours is the hare of jade, taking a night off from making medicine." },
  forest_deer: { lang: "Arabic", code: "ar", place: "A medieval Arabic book of wonders",
    legend: "The Shadavar comes from a book of wonders, written in Arabic in the 1200s by a scholar named al-Qazwini. Its one horn has forty-two hollow branches. When the wind blows through them they play, so beautifully that other animals come and sit down to listen. Horns like that were given to kings: held one way they sounded cheerful, held the other way so sad that people cried.",
    mine: "That huge horn is hollow, as in the book. Listen when the wind gets up." },
  firefly: { lang: "Tagalog", code: "tl", place: "Luzon, the Philippines",
    legend: "Alitaptap is the Tagalog word for firefly, and in the Philippines they tell how the first ones began. A girl named Alitaptap had a bright star on her forehead. Her father lost his temper when she would not marry, and his sword struck the star. It burst, the pieces flew off into the dark, and they have been glowing there ever since.",
    mine: "The light it carries is its own piece of the star." },
  cat_ferret: { lang: "French", code: "fr", place: "The south of France",
    legend: "In the south of France they tell of the Matagot, a magic cat that makes its owner rich. To get one, you tempt it with a plump chicken and carry it home without looking back, not even once. From then on it must have the first bite of every meal. One story says it goes out at night and comes home at dawn with gold, but forget its dinner and you will be sorry.",
    mine: "Yours has already brought home its first gold coin. Don't forget who gets the first bite." },
  griffin: { lang: "Thai", code: "th", place: "Thailand",
    legend: "Kraisorn is an old Thai name for a lion, but this is no ordinary lion. Thai artists filled Himmapan, a forest of legend in faraway mountains, with wonderfully mixed-up beasts. There are lions with an elephant's head and fish that are half dragon. One of them, the Kraisorn Paksa, has the body of a lion and the head and wings of a bird.",
    mine: "Lion's body, bird's head, bird's wings: yours has all three." },
  pebble: { lang: "French", code: "fr", place: "Tarascon, Provence, France",
    legend: "The Tarasque is the river monster of Provence, in the south of France. Some 800 years ago, people said, it lived in the Rhône. It had a lion's head and a body armoured like a turtle's, and it sank boats and ate the people in them. In the end, the story says, it was calmed and led into town with a belt tied round its neck. The town is called Tarascon to this day, and every summer a giant Tarasque is paraded through its streets.",
    mine: "Yours has the lion's head and the heavy armour. Keep it away from boats." },
  rock_golem: { lang: "German", code: "de", place: "South Tyrol, in the Alps",
    legend: "Laurin is the king of the dwarfs in the old stories of the Alps. He lives in a palace of crystal inside a mountain, with a cloak that makes him invisible and a rose garden with a single thread for a fence. Break the thread and you have to fight him. One story says he lost his garden and cursed it, so that nobody would see the roses by day or by night. He forgot about dawn and dusk, and that is when those mountains still glow pink.",
    mine: "A king of crystal, like his palace. If yours ever vanishes, it has found the cloak." },
  treasure_golem: { lang: "Korean", code: "ko", place: "Korea",
    legend: "The Bulgasari is the iron-eater of Korean legend. More than 600 years ago, one story says, a monk in hiding shaped a little animal out of grains of rice. It ate a needle, then every bit of iron in the house, then the farm tools outside, and with each bite it grew. Swords and arrows could not stop it. Its name is often explained as \"cannot be killed\", yet people also carved it on walls and chimneys to keep bad dreams away.",
    mine: "Yours has clearly been eating gold as well." },
  winged_fox: { lang: "French", code: "fr", place: "France",
    legend: "Renart is the fox in a heap of French tales more than 800 years old, and he can talk his way out of anything. Once he taught a wolf to fish by hanging his tail through a hole in the ice, then left him there until it froze in. The tales were so popular that French swapped its old word for fox, goupil, for his name. Every fox in France is a renard now.",
    mine: "Yours has the look of a fox that just got away with something." },
  cat: { lang: "Russian", code: "ru", place: "Russia",
    legend: "Bayun means something like storyteller. In Russian fairy tales this cat sits on top of a tall pillar and talks, and his voice carries for miles. Whoever listens falls fast asleep, and that is when his iron claws come out. One hero put on three iron caps before he dared to go near. But catch him and you are in luck: his stories can make sick people well.",
    mine: "Sleek, dark and very quiet. If yours starts telling you a story, stay awake." },
  moon_wolf: { lang: "Spanish", code: "es", place: "Central America",
    legend: "The Cadejo is a big shaggy dog that walks the lonely roads of Central America at night. It has the hooves of a goat and shining eyes, and you may hear it behind you on the way home. Many people say there are two of them. The white one keeps travellers safe all the way home; the black one is the one to worry about. Whichever it is, the stories say, don't turn your back on it and don't talk to it.",
    mine: "Yours is the good one: it is here to walk you home." },
};

/** Whether the legends show (they are written for the new names, so those must be on too). */
export const legendsOn = () => feature("creature_legends") && feature("creature_names_new");

/**
 * What a creature kind's page says about its legend, or null (a prototype is off, or an unknown kind):
 * {name, script, scriptNote, say, sayNote, lang, code, place, legend, mine}. The name and its letters are as shown
 * (beastnames.js); the rest is English, for t().
 */
export function legendOf(id, lang = uiLanguage()) {
  if (!legendsOn() || !Object.prototype.hasOwnProperty.call(LEGENDS, id)) return null;
  const { name, script, scriptNote, say, sayNote } = nameStory(id, lang);
  return { name, script, scriptNote, say, sayNote, ...LEGENDS[id] };
}
