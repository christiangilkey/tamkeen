const f=/[ً-ْٰ]/g;export const bare=r=>String(r||"").replace(f,"");export function chooseWords(r,n,t,{show:c=!1,dialect:u=!1}={}){if(!c||!n||!Array.isArray(n.words)||n.words.length!==r.length||!u&&n.dialect)return r;const a=u?null:new Set(n.guess||[]);return r.map((e,o)=>{const s=n.words[o];return!s||bare(s)!==bare(e)||a&&a.has(t(o))?e:s})}
//# sourceMappingURL=vowelmarks.js.map
