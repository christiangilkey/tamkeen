export const folderShows=(o,t)=>!o.language||o.language===t;export function folderLanguageOf(o,t){const s=new Map;for(const e of t||[]){if(e.deleted||!(e.folders||[]).includes(o))continue;const n=e.language||"ar";s.set(n,(s.get(n)||0)+1)}const a=[...s].sort((e,n)=>n[1]-e[1]||(e[0]<n[0]?-1:1))[0];return a?a[0]:""}
//# sourceMappingURL=folderlang.js.map
