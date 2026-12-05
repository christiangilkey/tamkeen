import{formMeaningRepair as d}from"../meanings.js";const t=new Set;export function repairFormMeaning(n,i,a){if(!n||!n.meaning)return;const e=`${n.id??n.uid??n.text}\0${n.meaning}`;t.has(e)||(t.add(e),d(n,i).then(r=>{if(r)try{a(r)}catch(o){console.warn("Putting the card's meaning right failed",o)}},()=>{}))}
//# sourceMappingURL=formrepair.js.map
