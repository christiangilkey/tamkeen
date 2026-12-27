// Made by tools/game_art/beasts.py build-new from game/art-src-16bit/creatures/new/*: don't edit by hand.
// The creatures' new looks (prototype "creatures_new_art": creatureart.js), by the kind's id. Only what
// its drawing decides: its name, element, body plan (its battle strength) and hue stay in beasts.js. `egg`:
// it has an egg of its own; `wings`: drawn with wings; `young: null`: no new baby yet, the old one is
// shown; the rest is as in beasts.js. Its art is in
// creature/beast/new/<id>/.
export const NEW_LOOKS = {
  cat: { egg: true, wings: false,
    size: [64, 64], box: [4, 4, 59, 57], hover: 0, shirt: true,
    sockets: { hat: [51, 32], face: [53, 37], neck: [45, 43], held: [57, 57], back: [30, 34] },
    anims: {
      cell: [56, 55, -4, -3],
      idle: { frames: 4, ms: [420, 300, 520, 300], at: { hat: [[0, 0], [0, -1], [0, -1], [0, 0]], face: [[0, 0], [0, -1], [0, -1], [0, 0]], neck: [[0, 0], [0, 0], [0, 0], [0, 0]], held: [[0, 0], [0, 0], [0, 0], [0, 0]], back: [[0, 0], [0, -1], [0, -1], [0, 0]] } },
      walk: { frames: 8, ms: [90, 90, 90, 90, 90, 90, 90, 90], at: { hat: [[0, 0], [0, -1], [0, -2], [0, -1], [0, -1], [0, -1], [0, -2], [0, -2]], face: [[0, 0], [0, -1], [0, -2], [0, -1], [0, -1], [0, -1], [0, -2], [0, -2]], neck: [[0, 0], [0, -1], [0, -2], [0, -1], [0, -1], [0, -1], [0, -3], [0, -2]], held: [[0, 0], [-2, 0], [-3, 0], [-2, 0], [0, 0], [-2, 0], [-3, 0], [-2, 0]], back: [[0, 0], [0, -1], [0, -2], [0, -1], [0, -1], [0, -1], [0, -3], [0, -2]] } } },
    young: { size: [64, 64], box: [15, 21, 48, 57], hover: 0, shirt: true,
    sockets: { hat: [39, 32], face: [40, 38], neck: [36, 45], held: [43, 57], back: [30, 45] },
    anims: {
      cell: [34, 38, -15, -20],
      idle: { frames: 4, ms: [420, 300, 520, 300], at: { hat: [[0, 0], [0, -1], [0, -1], [0, 0]], face: [[0, 0], [0, -1], [0, -1], [0, 0]], neck: [[0, 0], [0, -1], [0, -1], [0, 0]], held: [[0, 0], [0, 0], [0, 0], [0, 0]], back: [[0, 0], [0, -1], [0, -1], [0, 0]] } },
      walk: { frames: 6, ms: [120, 120, 120, 120, 120, 120], at: { hat: [[0, 1], [0, 0], [0, 0], [0, 1], [0, 0], [0, 0]], face: [[0, 1], [0, 0], [0, 0], [0, 1], [0, 0], [0, 0]], neck: [[0, 1], [0, 0], [0, 0], [0, 1], [0, 0], [0, 0]], held: [[0, 1], [0, 0], [0, 0], [0, 1], [0, 0], [0, 0]], back: [[0, 1], [0, 0], [0, 0], [0, 1], [0, 0], [0, 0]] } } } } },
  moon_wolf: { egg: false, wings: false,
    size: [64, 64], box: [2, 5, 59, 57], hover: 0, shirt: true,
    sockets: { hat: [47, 9], face: [51, 13], neck: [50, 24], held: [56, 50], back: [33, 30] },
    anims: {
      cell: [59, 54, -2, -4],
      idle: { frames: 4, ms: [420, 300, 520, 300], at: { hat: [[0, 0], [0, -1], [0, -1], [0, 0]], face: [[0, 0], [0, -1], [0, -1], [0, 0]], neck: [[0, 0], [0, -1], [0, -1], [0, 0]], held: [[0, 0], [0, 0], [0, 0], [0, 0]], back: [[0, 0], [0, -1], [0, -1], [0, 0]] } },
      walk: { frames: 8, ms: [90, 90, 90, 90, 90, 90, 90, 90], at: { hat: [[0, 0], [0, 0], [1, 1], [1, 1], [1, 1], [1, 0], [1, 1], [0, 1]], face: [[0, 0], [0, 0], [1, 1], [1, 1], [1, 1], [1, 0], [1, 1], [0, 1]], neck: [[0, 0], [0, 0], [1, 1], [1, 1], [1, 1], [1, 0], [1, 1], [0, 1]], held: [[0, 0], [0, 0], [1, 1], [1, 1], [1, 1], [1, 0], [1, 1], [0, 1]], back: [[0, 0], [0, 0], [1, 1], [1, 1], [1, 1], [1, 0], [1, 1], [0, 1]] } } },
    young: null },
};
