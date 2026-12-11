// Builds web/js/vendor/mediabunny/mediabunny.min.mjs: only the parts of Mediabunny (MPL-2.0, pinned in package.json
// devDependencies) that web/js/videoconvert-core.js uses, to turn a phone's HEVC video into H.264 on the device
// (prototype video_convert, the owner's pick A, 2026-12-10). Run after changing the pinned version:
//   cd mobile && node scripts/vendor-mediabunny.mjs
// The file is unmodified Mediabunny code, bundled and minified; its source is the package named in the banner
// (licenses/mediabunny.txt says where to get it, as MPL-2.0 section 3.2 asks).
import { build } from "esbuild";
import { readFileSync, mkdirSync, copyFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const pkgDir = join(here, "..", "node_modules", "mediabunny");
const { version } = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
const outDir = join(here, "..", "..", "web", "js", "vendor", "mediabunny");
mkdirSync(outDir, { recursive: true });

await build({
  stdin: {
    contents: `export { Input, Output, Conversion, BlobSource, BufferTarget, Mp4OutputFormat, Quality, MP4, QTFF, MATROSKA, WEBM } from "mediabunny";`,
    resolveDir: join(here, ".."),
    loader: "js",
  },
  bundle: true,
  format: "esm",
  minify: true,
  platform: "browser",
  target: ["es2020"],
  legalComments: "none",
  banner: { js: `/*! Mediabunny ${version} (https://github.com/Vanilagy/mediabunny), MPL-2.0: see LICENSE beside this file. Source: https://www.npmjs.com/package/mediabunny/v/${version} */` },
  outfile: join(outDir, "mediabunny.min.mjs"),
});
copyFileSync(join(pkgDir, "LICENSE"), join(outDir, "LICENSE"));
console.log(`mediabunny ${version}: ${statSync(join(outDir, "mediabunny.min.mjs")).size} bytes`);
