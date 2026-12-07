// Run with: node --test tests/js/
// "Share → Tamkeen" on a reel in the Instagram app, in the Android app (prototype reel_share; the owner chose B on
// 2026-12-07: "add shared Tamkeen to the Android app too"). Android lists Tamkeen in the Share menu through an entry
// in AndroidManifest.xml that is off as installed and switched on only while the prototype is on (ShareTargetPlugin);
// MainActivity turns the shared text into a tamkeen://share?text=… link, which the page reads (web/js/applink.js
// parseShareLink, mobile/src/js/app.js openSharedText) and adds like a pasted link (web-import.js addSharedReel).
// The Java can only run on a phone, so its pieces are checked in its source.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseShareLink, parseTamkeenLink } from "../../web/js/applink.js";
import { firstAddress } from "../../mobile/src/js/share-target.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const JAVA = "mobile/android/app/src/main/java/io/github/christiangilkey/arabicpodcaststudio";
const has = (text, part, why) => assert.ok(text.includes(part), why || part);

test("a tamkeen://share link gives back the shared text; other links don't", () => {
  // As Android's Uri.Builder writes it (spaces and the reel's own ? and = encoded).
  const link = "tamkeen://share?text=Watch%20this%20https%3A%2F%2Fwww.instagram.com%2Freel%2FDew9_sTTskx%2F%3Figsh%3DMWQ1ZGUxMzBkMA%3D%3D";
  const text = parseShareLink(link);
  assert.equal(text, "Watch this https://www.instagram.com/reel/Dew9_sTTskx/?igsh=MWQ1ZGUxMzBkMA==");
  assert.equal(firstAddress(text), "https://www.instagram.com/reel/Dew9_sTTskx/?igsh=MWQ1ZGUxMzBkMA==");
  assert.equal(parseShareLink("tamkeen://share"), "", "nothing in it: no reel, said so");
  assert.equal(parseShareLink("tamkeen://watch?v=dQw4w9WgXcQ"), null);
  assert.equal(parseShareLink("https://share.example/?text=x"), null);
  assert.equal(parseShareLink("not a link"), null);
  assert.equal(parseShareLink(`tamkeen://share?text=${"a".repeat(5000)}`).length, 2000);
  assert.equal(parseTamkeenLink(link), null, "a share link is not a video link");
});

test("the Share menu entry is off as installed, takes shared text, and opens the app's one window", () => {
  const m = read("mobile/android/app/src/main/AndroidManifest.xml");
  const alias = /<activity-alias[\s\S]*?<\/activity-alias>/.exec(m);
  assert.ok(alias, "an activity-alias");
  for (const part of ['android:name=".ShareReel"', 'android:targetActivity=".MainActivity"', 'android:enabled="false"',
    'android:exported="true"', '<action android:name="android.intent.action.SEND" />',
    '<category android:name="android.intent.category.DEFAULT" />', '<data android:mimeType="text/plain" />']) has(alias[0], part);
  assert.ok(m.indexOf("</activity>") < m.indexOf("<activity-alias"), "declared after the activity it opens");
  has(m, 'android:launchMode="singleTask"', "a share while the app is open reaches the open app (onNewIntent)");
});

test("MainActivity hands shared text on as a tamkeen://share link, at start and while open", () => {
  const main = read(`${JAVA}/MainActivity.java`);
  has(main, "registerPlugin(ShareTargetPlugin.class);");
  const before = main.indexOf("setIntent(ShareTargetPlugin.asLink(getIntent()));");
  assert.ok(before > 0 && before < main.indexOf("super.onCreate(savedInstanceState);"), "before the bridge reads the launch link");
  has(main, "super.onNewIntent(ShareTargetPlugin.asLink(intent));");
  const plugin = read(`${JAVA}/ShareTargetPlugin.java`);
  has(plugin, '@CapacitorPlugin(name = "ShareTarget")');
  has(plugin, 'MainActivity.class.getPackage().getName() + ".ShareReel"', "the manifest's entry");
  has(plugin, "on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DEFAULT", "off is the manifest's off");
  has(plugin, "if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return intent;", "anything else untouched");
  has(plugin, 'link.setAction(Intent.ACTION_VIEW);', "Capacitor's App plugin passes on VIEW links only");
  has(plugin, '.scheme("tamkeen").authority("share")');
});

test("the page switches the entry with the prototype and adds a shared reel like a pasted link, once", () => {
  const app = read("mobile/src/js/app.js");
  has(read("mobile/src/js/native.js"), 'export const ShareTarget = isNative && !isIOS ? registerPlugin("ShareTarget") : null;', "Android only");
  has(app, 'ShareTarget.setEnabled({ enabled: feature("reel_share") })');
  has(app, "syncShareTarget(); });\n    syncShareTarget();", "on return to the app, and at start");
  has(app, "if (shared !== null) { await openSharedText(shared); return; }");
  const fn = /async function openSharedText\(text\) \{[\s\S]*?\n\}/.exec(app)[0];
  has(fn, 'if (!feature("reel_share")) return;');
  has(fn, "if (Date.now() - Number(sessionStorage.getItem(seen) || 0) < 60000) return;", "Android hands a starting link over twice");
  has(fn, "await addSharedReel(code);");
  has(fn, "What was shared isn't a reel.");
  has(read("mobile/src/js/web-import.js"), "export async function addSharedReel(code) {");
  has(read("mobile/src/js/web-import.js"), 'api("/reels/saved/send", { method: "POST", body: { codes: [code] } })', "the pasted link's own path");
});
