import{feature as s}from"../prototype.js";export const MAX_CUES=2,cuesOn=()=>s("decision_cues");const n=new Set;export function shownCues(t){return cuesOn()?(t||[]).filter(e=>e&&e.key&&!n.has(e.key)).sort((e,r)=>r.gain-e.gain).slice(0,MAX_CUES):[]}export function settle(t){t&&n.add(t)}export function resetCues(){n.clear()}
//# sourceMappingURL=cue.js.map
