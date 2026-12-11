// The files Tamkeen's on-device picture checker uses (prototype "picture_check", web/js/picturecheck.js): a small
// picture-recognition model that tells drawings and ordinary photos from explicit ones, run by TensorFlow.js.
//   node tools/build_picturecheck.mjs
//
// Everything comes from npm, pinned to one version and checked against npm's own checksum (as tools/build_ocr.mjs):
//   - nsfwjs 4.4.0 (MIT, Infinite Red): only its smallest model, MobileNetV2 (224 x 224 pictures, five kinds:
//     Drawing, Hentai, Neutral, Porn, Sexy). nsfwjs ships it as JavaScript files holding the model's layout and its
//     weights as base64 text; here they become model.json and model.bin (2.6 MB of weights instead of 3.5 MB of text).
//     nsfwjs's own code isn't used: web/js/picturecheck.js does the same few steps (pixels / 255, made 224 x 224).
//   - TensorFlow.js 4.22.0 (Apache-2.0, Google): tfjs-core, tfjs-layers (the model is a Keras "layers" model),
//     tfjs-backend-webgl (runs it on the phone's graphics chip) and tfjs-backend-cpu (where there's no WebGL), with
//     seedrandom 3.0.5 (MIT), which the CPU part imports. Their own ready-made browser builds (*.fesm.min.js), put
//     together into one module by esbuild (already one of the phone build's tools, mobile/node_modules).
// The result is web/js/vendor/picturecheck/ (tf.min.js, model.json, model.bin, VERSION.txt). It is loaded only when
// a picture is about to be shown or saved with the prototype on, never when the app starts (the web app fetches it
// then, and keeps it like the rest of its code; the desktop and phone apps carry it).

import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { gunzipSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const VENDOR = join(root, "web", "js", "vendor", "picturecheck");
const NSFWJS = "4.4.0";
const TFJS = "4.22.0";
const SEEDRANDOM = "3.0.5";
const TF_PARTS = ["tfjs-core", "tfjs-layers", "tfjs-converter", "tfjs-backend-cpu", "tfjs-backend-webgl"];
// Which of nsfwjs's models: "mobilenet_v2" (layers, 2.6 MB) or "mobilenet_v2_mid" (graph, 4.3 MB).
const MODEL = process.env.TK_MODEL || "mobilenet_v2_mid";
const SHARDS = { mobilenet_v2: 1, mobilenet_v2_mid: 2 };

async function tarball(name, version) {
  const meta = await (await fetch(`https://registry.npmjs.org/${name.replace("/", "%2f")}`)).json();
  const v = meta.versions && meta.versions[version];
  if (!v) throw new Error(`${name}@${version} isn't on npm`);
  const res = await fetch(v.dist.tarball);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  const tgz = Buffer.from(await res.arrayBuffer());
  const [algo, want] = v.dist.integrity.split("-");
  if (createHash(algo).update(tgz).digest("base64") !== want) throw new Error(`${name}@${version} arrived damaged`);
  return { files: untar(gunzipSync(tgz)), license: v.license };
}

/** The files in a tar archive: {path: Buffer}. */
function untar(buf) {
  const out = {};
  for (let at = 0; at + 512 <= buf.length;) {
    const head = buf.subarray(at, at + 512);
    if (head.every((b) => b === 0)) break;
    const str = (a, b) => head.subarray(a, b).toString("utf8").replace(/\0.*$/s, "");
    const size = parseInt(str(124, 136).trim() || "0", 8);
    const prefix = str(345, 500);
    const name = (prefix ? `${prefix}/` : "") + str(0, 100);
    const type = String.fromCharCode(head[156] || 48);
    if (type === "0" || type === "\0") out[name] = buf.subarray(at + 512, at + 512 + size);
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return out;
}

/** What one of nsfwjs's model files (a browserify bundle) hands back, run with nothing of Node's around it. */
function bundled(code) {
  const module = { exports: {} };
  runInNewContext(code.toString("utf8"), { module, exports: module.exports }, { timeout: 20000 });
  return module.exports && module.exports.default !== undefined ? module.exports.default : module.exports;
}

const need = (pkg, name, path) => {
  const data = pkg.files[`package/${path}`];
  if (!data) throw new Error(`${name} has no ${path}`);
  return data;
};

mkdirSync(VENDOR, { recursive: true });

// 1. The model (MobileNetV2) from nsfwjs.
const nsfw = await tarball("nsfwjs", NSFWJS);
const json = bundled(need(nsfw, "nsfwjs", `dist/models/${MODEL}/model.min.js`));
const n = SHARDS[MODEL];
const weights64 = Array.from({ length: n }, (_, i) => bundled(need(nsfw, "nsfwjs", `dist/models/${MODEL}/group1-shard${i + 1}of${n}.min.js`)));
if (!json || !json.modelTopology || !Array.isArray(json.weightsManifest)) throw new Error("nsfwjs's MobileNetV2 layout is not what was expected");
if (weights64.some((w) => typeof w !== "string" || !w.length)) throw new Error("nsfwjs's model weights are not what was expected");
const bin = Buffer.concat(weights64.map((w) => Buffer.from(w, "base64")));
const specs = json.weightsManifest.flatMap((g) => g.weights);
const BYTES = { uint8: 1, uint16: 2, float16: 2 };
const want = specs.reduce((n, w) => n + w.shape.reduce((a, b) => a * b, 1) * (w.quantization ? BYTES[w.quantization.dtype] : 4), 0);
if (want !== bin.length) throw new Error(`the weights are ${bin.length} bytes; their list says ${want}`);
const model = {
  format: json.format, generatedBy: json.generatedBy, convertedBy: json.convertedBy,
  modelTopology: json.modelTopology, weightsManifest: [{ paths: ["model.bin"], weights: specs }],
};
writeFileSync(join(VENDOR, "model.json"), JSON.stringify(model));
writeFileSync(join(VENDOR, "model.bin"), bin);

// 2. TensorFlow.js, as one module.
const tmp = mkdtempSync(join(tmpdir(), "tk-picturecheck-"));
try {
  const alias = {};
  for (const part of TF_PARTS) {
    const pkg = await tarball(`@tensorflow/${part}`, TFJS);
    const file = join(tmp, `${part}.fesm.min.js`);
    writeFileSync(file, need(pkg, part, `dist/tf-${part.replace(/^tfjs-/, "")}.fesm.min.js`));
    alias[`@tensorflow/${part}`] = file;
  }
  const seed = await tarball("seedrandom", SEEDRANDOM);
  for (const [path, data] of Object.entries(seed.files)) {
    if (!/^package\/((lib\/)?[\w.]+\.js|package\.json)$/.test(path)) continue;
    mkdirSync(dirname(join(tmp, "seedrandom", path.slice(8))), { recursive: true });
    writeFileSync(join(tmp, "seedrandom", path.slice(8)), data);
  }
  alias.seedrandom = join(tmp, "seedrandom", "index.js");
  const entry = join(tmp, "entry.js");
  writeFileSync(entry, [
    'import * as tf from "@tensorflow/tfjs-core";',
    'import "@tensorflow/tfjs-backend-cpu";',
    'import "@tensorflow/tfjs-backend-webgl";',
    'export { loadLayersModel } from "@tensorflow/tfjs-layers";',
    'export { loadGraphModel } from "@tensorflow/tfjs-converter";',
    "export { tf };",
  ].join("\n"));
  const esbuild = createRequire(join(root, "mobile", "package.json"))("esbuild");
  await esbuild.build({
    entryPoints: [entry], bundle: true, format: "esm", minify: true, target: "es2019", platform: "browser",
    alias, legalComments: "eof", outfile: join(VENDOR, "tf.min.js"), logLevel: "warning",
    // (tfjs-core asks for Node's own modules only when it runs in Node: never here)
    external: ["fs", "path", "crypto", "util", "os", "worker_threads", "perf_hooks", "node-fetch", "string_decoder"],
  });
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

writeFileSync(join(VENDOR, "VERSION.txt"), [
  `nsfwjs ${NSFWJS} (npm, ${nsfw.license}): its ${MODEL} model only, as model.json + model.bin.`,
  `TensorFlow.js ${TFJS} (npm, Apache-2.0): ${TF_PARTS.join(", ")}, with seedrandom ${SEEDRANDOM} (MIT), bundled as tf.min.js.`,
  "Made by tools/build_picturecheck.mjs. Licences: licenses/picturecheck.txt.",
  "",
].join("\n"));
console.log(`Wrote ${VENDOR}: model.bin ${(bin.length / 1e6).toFixed(2)} MB`);
