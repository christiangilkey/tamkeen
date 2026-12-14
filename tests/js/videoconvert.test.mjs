// Phone videos converted so computers play them (prototype video_convert, the owner's pick A, 2026-12-10):
// videoconvert.js, videoconvert-core.js, videoconvert-worker.js, and where adding a video uses them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { targetSize, bitrateFor, cantConvert, SHORT_SIDE } from "../../web/js/videoconvert-core.js";
import { fileVideoCodec, keptMessage, convertedName, canTryConvert } from "../../web/js/videoconvert.js";
import { PROTOTYPES } from "../../web/js/prototype.js";

const src = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the picture: the shorter side down to 720, never up, both sides even", () => {
  assert.equal(SHORT_SIDE, 720);
  assert.deepEqual(targetSize(1080, 1920), { width: 720, height: 1280 }); // a phone held upright
  assert.deepEqual(targetSize(3840, 2160), { width: 1280, height: 720 }); // 4K
  assert.deepEqual(targetSize(640, 360), { width: 640, height: 360 });   // already small: kept
  const odd = targetSize(1081, 1921);
  assert.equal(odd.width % 2, 0);
  assert.equal(odd.height % 2, 0);
});

test("the bitrate: 2.5 Mbit/s at 720p (about 95 MB for 5 minutes), less for a smaller picture, never under 0.8", () => {
  assert.equal(bitrateFor(1280, 720), 2_500_000);
  assert.equal(bitrateFor(720, 1280), 2_500_000);
  assert.ok(bitrateFor(640, 360) < 2_500_000);
  assert.equal(bitrateFor(160, 90), 800_000);
  assert.ok(Math.abs((bitrateFor(1280, 720) * 300) / 8 / 1e6 - 94) < 1);
});

test("why it can't: the video unreadable here, no encoder, or the sound would be lost (then the original is kept)", () => {
  const tr = (type, reason) => ({ track: { type }, reason });
  assert.equal(cantConvert({ isValid: true, discardedTracks: [] }), "");
  assert.equal(cantConvert({ isValid: false, discardedTracks: [tr("video", "undecodable_source_codec")] }), "decode");
  assert.equal(cantConvert({ isValid: false, discardedTracks: [tr("video", "no_encodable_target_codec")] }), "encode");
  assert.equal(cantConvert({ isValid: true, discardedTracks: [tr("audio", "no_encodable_target_codec")] }), "sound");
  assert.equal(cantConvert({ isValid: false, discardedTracks: [] }), "encode");
});

test("the file's kind of video, read from the file the learner picked (its index, start or end)", async () => {
  const box = (type, body) => { const b = new Uint8Array(8 + body.length); new DataView(b.buffer).setUint32(0, b.length); b.set([...type].map((c) => c.charCodeAt(0)), 4); b.set(body, 8); return b; };
  const ascii = (s) => [...s].map((c) => c.charCodeAt(0));
  const ftyp = box("ftyp", ascii("isom\0\0\0\0isomavc1")); // (brands that say avc1 even when the video is HEVC)
  const hevcIndex = box("moov", ascii("....trak....stsd....hvc1"));
  const filler = new Uint8Array(200000);
  const atEnd = new Blob([ftyp, box("mdat", filler), hevcIndex]);
  assert.equal(await fileVideoCodec(atEnd), "hevc");
  assert.equal(await fileVideoCodec(new Blob([ftyp, box("moov", ascii("....avc1")), box("mdat", filler)])), "h264");
  assert.equal(await fileVideoCodec(new Blob([ascii("hello")])), "");
  assert.equal(await fileVideoCodec(null), "");
});

test("the converted file's name and what's said when the original is kept", () => {
  assert.equal(convertedName("IMG_0042.MOV"), "IMG_0042.mp4");
  assert.equal(convertedName("lesson.part2.mkv"), "lesson.part2.mp4");
  assert.equal(convertedName(""), "video.mp4");
  assert.equal(keptMessage("cancel"), "");
  for (const code of ["decode", "encode", "sound", "fail"]) {
    const said = keptMessage(code);
    assert.match(said, /HEVC \(H\.265\)/);
    assert.match(said, /Settings > Camera > Formats > Most Compatible/);
    assert.doesNotMatch(said, /H\.264|AAC|WebCodecs/);
  }
  assert.equal(canTryConvert(), typeof VideoEncoder !== "undefined" && typeof VideoDecoder !== "undefined");
});

test("out for everyone (released by the owner, 2026-12-14)", () => {
  assert.equal(PROTOTYPES.video_convert.released, true);
  assert.match(PROTOTYPES.video_convert.name, /HEVC/);
});

test("adding a video: HEVC converted first behind the prototype, only the copy uploaded, stopping stops the adding", () => {
  const app = src("../../mobile/src/js/app.js");
  const add = app.slice(app.indexOf("export async function uploadVideo("), app.indexOf("// ---------- exports (share sheet)"));
  assert.match(add, /if \(!audio\) \(\{ file, kept \} = await convertHevc\(file, onProgress, signal\)\);/);
  // (the copy decides the name, type and upload: converted before the extension and the Drive name are worked out)
  assert.ok(add.indexOf("convertHevc(file") < add.indexOf("const ext = audio"));
  assert.ok(add.indexOf("convertHevc(file") < add.indexOf("drive.uploadLarge(driveName, file"));
  assert.match(add, /if \(!feature\("video_convert"\)\) return \{ file, kept: "" \};/);
  assert.match(add, /\(await conv\.fileVideoCodec\(file\)\) !== "hevc"/);
  assert.match(add, /err\.code === "cancel"\) throw Object\.assign\(new Error\("Stopped\. The video wasn't added\."\), \{ cancelled: true \}\)/);
  assert.match(add, /return \{ \.\.\.ep, kept, note:/);
  // The Library: progress with Cancel while converting; the reason when the original was kept.
  const lib = src("../../web/js/pages/library.js");
  assert.match(lib, /<button type="button" class="ghost" id="upload-cancel" hidden>Cancel<\/button>/);
  assert.match(lib, /uploadVideo\(file, paint, \{ signal: stopper\.signal \}\)/);
  assert.match(lib, /t\("Making a copy computers can play: \{0\}%", pct\)/);
  assert.match(lib, /if \(ep\.kept\) keptBox\(ep\.kept\);/); // (a box with OK: a toast shows for a second)
  assert.match(lib, /function keptBox\(text\) \{\n    const m = openModal\(\{ title: t\("Added as it was"\) \}\);/);
  assert.match(lib, /toast\(err\.message, \{ error: !err\.cancelled \}\)/);
});

test("off the page: a worker, the converter loaded only when a video needs it, in the phone and web builds", () => {
  const page = src("../../web/js/videoconvert.js");
  assert.match(page, /new Worker\(new URL\("\.\/videoconvert-worker\.js", import\.meta\.url\), \{ type: "module" \}\)/);
  assert.doesNotMatch(page, /^import .*videoconvert-core/m); // (the page fallback imports it only when needed)
  const app = src("../../mobile/src/js/app.js");
  assert.doesNotMatch(app, /^import .*videoconvert/m);
  const core = src("../../web/js/videoconvert-core.js");
  assert.match(core, /from "\.\/vendor\/mediabunny\/mediabunny\.min\.mjs"/);
  assert.match(core, /fastStart: "in-memory"/); // (the index first: the copy streams from Drive from its start)
  assert.match(core, /codec: "avc"/);
  const build = src("../../mobile/scripts/build-www.mjs");
  for (const f of ["js/videoconvert.js", "js/videoconvert-core.js", "js/videoconvert-worker.js", "js/vendor/mediabunny"]) {
    assert.ok(build.includes(`"${f}"`), f);
  }
});

test("Mediabunny pinned, its licence beside it and in the licences list", () => {
  const pkg = JSON.parse(src("../../mobile/package.json"));
  assert.match(pkg.devDependencies.mediabunny, /^\d+\.\d+\.\d+$/);
  const lib = src("../../web/js/vendor/mediabunny/mediabunny.min.mjs");
  assert.ok(lib.startsWith(`/*! Mediabunny ${pkg.devDependencies.mediabunny} `));
  assert.match(src("../../web/js/vendor/mediabunny/LICENSE"), /Mozilla Public License Version 2\.0/);
  const text = src("../../licenses/mediabunny.txt");
  assert.ok(text.includes(`Mediabunny ${pkg.devDependencies.mediabunny}`));
  assert.match(text, /Source Code Form of the files used is available at https:\/\/www\.npmjs\.com\/package\/mediabunny/);
  assert.match(text, /Mozilla Public License Version 2\.0/);
  assert.ok(JSON.parse(src("../../licenses/index.json")).some((l) => l.file === "mediabunny.txt" && l.license === "MPL 2.0"));
});
