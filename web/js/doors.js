// Content as doors (prototype "content_doors"; the owner, 2026-12-26, of the mock-ups: "I like the 5 doors idea, B"):
// one Continue on top, then a door for each thing you may want to do, and behind each door the sections Content always
// had. Which section is behind which door is decided here, and nowhere else. No screen code: the tests run it as it is.
// The first screen is components/doorspage.js; what is behind a door is still pages/library.js.

/**
 * The doors, in their order on the first screen. `kinds`: the sections behind it (pages/library.js KINDS), one chip each.
 * `all`: its first chip shows everything in those sections together, as a kind of its own with the door's key
 * (#/library?show=watch). `wide`: the full width. `ways`: the ways of adding offered there (components/addsheet.js).
 * `holds`: what its small line names, when the names of its sections would only say the door's own name again.
 * The first five show at once; the rest are reached by scrolling (the owner: "scrolling down, we'll probably show more").
 */
export const DOORS = [
  { key: "learn", label: "Learn", icon: "learn", kinds: ["courses", "grammar"], wide: true },
  { key: "watch", label: "Watch", icon: "video", kinds: ["youtube", "reels", "videos", "netflix"], all: true, ways: ["youtube", "reels", "netflix", "video"] },
  { key: "listen", label: "Listen", icon: "podcast", kinds: ["podcasts", "audiobooks", "audio"], all: true, ways: ["podcast", "audiobook", "audio"] },
  { key: "read", label: "Read", icon: "book", kinds: ["books", "pages"], all: true, ways: ["book", "page"] },
  { key: "speak", label: "Speak", icon: "speak", kinds: ["conversation"] },
  { key: "class", label: "From your class", icon: "folder", kinds: ["classroom", "dli"], wide: true },
  { key: "files", label: "My files", icon: "list", kinds: ["lessons"], holds: ["videos", "audio"] },
  { key: "saved", label: "Favourites", icon: "heart", kinds: ["favourites"], holds: [] },
];

/** The door a section is behind, or the door whose "All" this is (null: the first screen). */
export const doorOf = (kind) => DOORS.find((d) => d.kinds.includes(kind) || (d.all && d.key === kind)) || null;
/** Is `kind` a door's "All"? */
export const isDoorAll = (kind) => DOORS.some((d) => d.all && d.key === kind);
/** The doors this learner has: those with at least one section `has(kind)` says is there. Somebody with a class (or DLI
 *  material) finds its door first: it is what they open Content for, and further down it would be off a phone's screen. */
export const doorsFor = (has) => DOORS.map((d) => ({ ...d, kinds: d.kinds.filter(has) })).filter((d) => d.kinds.length)
  .sort((a, b) => (b.key === "class") - (a.key === "class"));
/** Where a door opens: everything in it, or its first section. */
export const doorHref = (d) => `#/library?show=${d.all ? d.key : d.kinds[0]}`;

/** Names in a line, joined as the app's language does ("a, b, c"; Arabic with its own comma). */
export function lineOf(names, language = "en") {
  try { return new Intl.ListFormat(language, { type: "unit", style: "short" }).format(names); } catch { return names.join(", "); }
}

/** YouTube's big picture for a small one of its own (the Continue picture is wide); anything else as it is. */
export const bigCover = (src) => String(src || "").replace(/^(https:\/\/i\.ytimg\.com\/vi\/[\w-]+\/)(?:mq|sd)?default\.jpg/, "$1hqdefault.jpg");
