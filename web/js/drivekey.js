// Tamkeen's Google Drive API key: how a student's (or a class guest's) Tamkeen plays a recording a teacher
// shared with their class (prototype class_start, the owner's decision 47 A). The teacher's copy is shared
// "anyone with the link" (app/classmedia.py), and this key lets Tamkeen fetch it straight from Google Drive into
// its own player, so the blank word boxes follow the line being said. Students never see a Drive link.
//
// The key is public, like the Supabase key in social.js: it goes out inside the app. It is made in Tamkeen's
// Google Cloud project and limited there to the Google Drive API only, so all it can do is read files that are
// already shared by link. The owner pastes it between the quotes below himself (the steps are in the notes
// folder: GOOGLE-CLOUD-STEPS-class-recordings.md). While it is empty, these recordings say they can't play yet.
export const DRIVE_API_KEY = "";

/** Where a student's player fetches a shared recording from, or "" (no key yet, or not a Drive id). */
export function driveMediaUrl(id, key = DRIVE_API_KEY) {
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(String(id ?? "")) || !/^[A-Za-z0-9_-]{20,100}$/.test(String(key ?? ""))) return "";
  return `https://www.googleapis.com/drive/v3/files/${id}?alt=media&key=${key}`;
}
