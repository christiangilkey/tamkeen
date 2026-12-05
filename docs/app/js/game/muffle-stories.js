import{SCRIPT as s,SCRIPT_LANGS as c}from"./muffle-script.js";export const STORIES={};for(const o of s){const t=o.place==="story"&&/^story(\d+)-(\d+)$/.exec(o.id);if(t)for(const n of c)typeof o[n]!="string"||o.langs&&!o.langs.includes(n)||(((STORIES[n]||=[])[t[1]-1]||=[])[t[2]-1]=o[n])}
//# sourceMappingURL=muffle-stories.js.map
