// A shorter, everyday name for a tile, in the languages whose usual name is one long word that a phone's tile cannot
// hold whole ("Mnemotecnia", "Предложение", "Eselsbrücke": the owner, 2026-12-23, "nothing divides"). Only for the
// tiles of a word's tools (components/wordtools.js: the word opened in Vocab, the back of a review card). Everywhere
// with room (a tool's own heading, Settings, the tiles over a Vocab selection) keeps the full name from the
// dictionaries, which is why these are not in web/i18n: there the one English word has the one translation.
//
// Keyed by the app's language, then by the tile's English name (review/vocabedit.js TOOLS). Only the names that
// divided are here; a language or a name not listed shows its usual name. Already in each language, so never
// translated: the tile is marked translate="no", and tools/i18n/extract.mjs leaves this file out.
//
// MACHINE-MADE: chosen by the assistant, not yet read by a native speaker of any of these languages.
export const TILE_NAMES = {
  ca: { Mnemonic: "Truc" },
  ceb: { Mnemonic: "Timaan", Important: "Una" },
  de: { Mnemonic: "Merkhilfe", Record: "Audio" },
  es: { Mnemonic: "Truco", Important: "Marcar" },
  fr: { Mnemonic: "Astuce" },
  it: { Mnemonic: "Trucco", Important: "Segna" },
  pt: { Mnemonic: "Truque", Important: "Marcar" },
  ru: { Mnemonic: "Память", Sentence: "Пример" },
  tl: { Sentence: "Sentence" },
};

/** The tile's own short name for this English name in this language of the app, or null: the usual name. */
export function tileName(english, language) {
  const names = Object.prototype.hasOwnProperty.call(TILE_NAMES, language) ? TILE_NAMES[language] : null;
  return (names && Object.prototype.hasOwnProperty.call(names, english) && names[english]) || null;
}
