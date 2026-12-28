// The drawn pictures of the raid bosses (prototype raid_boss_art; the first: The Forgetting, approved by the owner
// 2026-12-27). The sister of bossart.js, whose bosses are Adventure's: raids are released on their own. artgate.js holds
// every file listed here back until the switch is on, so nobody downloads one for nothing.
export const RAID_ART = {
  forgetting: { dir: "boss/forgetting_cloak/", files: ["cloak", "fall", "heap", "hood", "hand", "point", "fog", "wisp", "page", "wall", "tears"] },
};
export const raidArtFiles = (id = null) => Object.values(id ? { [id]: RAID_ART[id] } : RAID_ART).flatMap((b) => b.files.map((f) => `${b.dir}${f}.png`));
