import{OCR_LANGS as s}from"./scanwords.js";export const lessonOcrPair=n=>s[n]&&n!=="en"?`${n}+en`:s[n]?n:"en";export function tidyOcr(n){const t=[];for(const o of String(n||"").replace(/\r\n?/g,`
`).split(`
`)){const e=o.replace(/[ \t ]+/g," ").trim();if(!e){t.length&&t[t.length-1]!==""&&t.push("");continue}/^[\p{P}\p{S}\s]{1,2}$/u.test(e)||t.push(e)}for(;t.length&&t[t.length-1]==="";)t.pop();return t.join(`
`)}export async function ocrPage(n,t){return(await ocrPageLines(n,t)).text}export async function ocrPageLines(n,t){const{downloadOcr:o,ocrStatus:e,readText:a}=await import("./ocr.js"),{ocrLines:p}=await import("./scanwords.js"),i=lessonOcrPair(t),c=await e(i).catch(()=>null);(!c||!c.installed)&&await o(i);const r=await a(n,i,{psm:"3"});return{text:tidyOcr(r&&r.text),lines:p(r)}}
//# sourceMappingURL=lessonocr.js.map
