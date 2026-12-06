// The phone's and web app's side of a teacher sharing their own audio or video file with a class through
// their own Google Drive (prototype class_start; the owner's decisions 44 A "via Google Drive, not Supabase",
// 45 A, 46 A). The computer's is app/classmedia.py, which says the why.
//
// The learner's own files are in Tamkeen's hidden app folder in their Drive, which Google never lets anyone
// share. So a copy goes into "Tamkeen class files" in the teacher's My Drive, opened to anyone with the link
// (not listed or searchable). The class item keeps the copy's id; students are never shown a Drive link. When
// the teacher removes the item, the link sharing is taken back; the copy stays in their Drive.
// Needs Google's drive.file permission (FILES_SCOPE), asked for the first time, as Google Calendar is.

import { GoogleDriveAuth, isNative, isWeb } from "./native.js";
import { AuthError, FILES_SCOPE, myDrive, webPassFor } from "./drive.js";
import { driveFileId } from "./sync.js";
import { settings } from "./store.js";
import { CLASS_MEDIA_FOLDER, classMediaName, driveFileIdOk } from "./classwords.js";

const OWN_FEEDS = new Set(["local:videos", "local:audio"]);

/** A pass that covers sharing in My Drive, or { needs_permission } once Google has been asked. */
async function filesPass() {
  if (!settings.signed_in) throw new AuthError("Sign in with Google first (Settings → Account & sync).");
  if (isWeb) {
    const pass = webPassFor(FILES_SCOPE); // once allowed, the Drive pass covers it too
    if (pass) return pass;
    // Google's page asks (the first time) and comes straight back (app.js finishWebSignIn says to press Add
    // again). The page leaves, so this waits.
    const { goToGoogleSignIn } = await import("./app.js");
    await goToGoogleSignIn({ files: true, then: { files: true } });
    return new Promise(() => {});
  }
  if (!isNative) throw new AuthError("Sharing a recording with a class works in the installed app, on the computer and in the web app.");
  // (Android and iPhone alike: each one's sign-in asks Google for it too, the first time.)
  const r = await GoogleDriveAuth.authorize({ interactive: true, files: true });
  if (r.scopes && !r.scopes.includes(FILES_SCOPE)) throw new AuthError("Sharing in Google Drive wasn't allowed, so the recording can't go to the class.");
  return r.accessToken;
}

const driveFailed = (e) => {
  const text = String((e && e.message) || "");
  if (/has not been used|is disabled|accessNotConfigured|SERVICE_DISABLED/.test(text)) return new Error("The Google Drive API isn't switched on for Tamkeen's Google project yet.");
  return new Error(`Google Drive couldn't share the file. ${text.slice(0, 160)}`);
};

/** Share one of my own recordings (`ep`, a library episode) with a class: { drive, mime }. */
export async function shareEpisode(ep, feedUrl) {
  if (!ep || !OWN_FEEDS.has(feedUrl)) throw new Error("Only your own audio and video files are shared this way.");
  const mime = String(ep.audio_type || "");
  if (!/^(audio|video)\/[A-Za-z0-9.+-]{1,60}$/.test(mime)) throw new Error("Only audio and video files can be shared with a class.");
  const name = String(ep.audio_url || "").startsWith("drive:") ? ep.audio_url.slice("drive:".length) : "";
  if (!name || !ep.remote_audio) throw new Error("This recording hasn't finished uploading to your Google Drive yet.");
  const source = await driveFileId(name);
  if (!source) throw new Error("The recording isn't in your Google Drive yet. Try again after it has synced.");
  const pass = await filesPass();
  const ext = (name.match(/\.[A-Za-z0-9]{1,5}$/) || [""])[0];
  try {
    const folder = await myDrive.folder(pass, CLASS_MEDIA_FOLDER);
    let made;
    try { made = await myDrive.copyInto(pass, source, folder, classMediaName(ep.title, ext)); } catch (e) {
      if (e.status === 401 || e.status === 403) throw e;
      // (Should Drive refuse to copy out of the app folder: down to this device and up again.)
      const { drive } = await import("./drive.js");
      made = await myDrive.uploadInto(pass, folder, classMediaName(ep.title, ext), await drive.downloadBlob(source), mime);
    }
    const id = String((made && made.id) || "");
    if (!driveFileIdOk(id)) throw new Error("Google Drive didn't say where the copy went.");
    await myDrive.shareWithLink(pass, id);
    return { drive: id, mime };
  } catch (e) { throw driveFailed(e); }
}

/** Take back a shared copy's link (the teacher removed its class item). The copy stays in their Drive. */
export async function stopSharing(id) {
  if (!driveFileIdOk(id)) throw new Error("That isn't a shared file.");
  const pass = await filesPass();
  try { await myDrive.stopLink(pass, id); } catch (e) { throw driveFailed(e); }
  return { stopped: true };
}
