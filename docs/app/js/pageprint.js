import{dirOf as B,fieldsOf as S}from"./pagelayout.js";const I="#1d4ed8",b=1600,j=595;async function O(i){if(typeof createImageBitmap=="function")return createImageBitmap(i);const d=URL.createObjectURL(i);try{const f=new Image;return f.src=d,await f.decode(),f}finally{URL.revokeObjectURL(d)}}function k(i,d,f){const r=[];for(const c of String(d).split(`
`)){let s="";for(const l of c.split(/\s+/).filter(Boolean)){const t=s?`${s} ${l}`:l;s&&i.measureText(t).width>f?(r.push(s),s=l):s=t}r.push(s)}return r}export async function drawPage(i,d={},f={},r="sans-serif"){const c=b,s=Math.round(b*i.h/i.w),l=document.createElement("canvas");l.width=c,l.height=s;const t=l.getContext("2d");if(t.fillStyle="#fff",t.fillRect(0,0,c,s),i.img){const n=await O(i.img);t.drawImage(n,0,0,c,s),n.close&&n.close()}const h=c/1e3,x=s/1e3;t.textBaseline="middle";for(const n of i.lines||[]){if(n.unsure||!n.t)continue;const p=(n.size||10)*x*.9;t.font=`${p}px ${r}`,t.fillStyle=n.color||"#000";const e=n.dir==="rtl";t.direction=e?"rtl":"ltr",t.textAlign=e?"right":"left";const o=(n.x1-n.x0)*h,a=t.measureText(n.t).width||o,u=Math.max(.6,Math.min(1.5,o/a));t.save(),t.translate((e?n.x1:n.x0)*h,(n.y0+n.y1)/2*x),t.scale(u,1),t.fillText(n.t,0,0),t.restore()}t.fillStyle=I;for(const n of S(i,f)){const p=d[n.id];if(!p)continue;const e=n.x0*h,o=n.x1*h,a=n.y0*x,u=n.y1*x;if(n.kind==="tick"){if(p!=="x")continue;t.font=`${Math.min(o-e,u-a)*.9}px ${r}`,t.direction="ltr",t.textAlign="center",t.fillText("✓",(e+o)/2,(a+u)/2);continue}const m=Math.max(1,n.lines||1),g=(u-a)/m;t.font=`${g*.6}px ${r}`;const y=(B(p)||n.dir)==="rtl";t.direction=y?"rtl":"ltr",t.textAlign=y?"right":"left";const $=4*h,w=k(t,p,Math.max(10,o-e-$*2)),R=w.length>m?(u-a)/w.length:g;w.length>m&&(t.font=`${R*.6}px ${r}`);for(const[P,T]of w.entries())t.fillText(T,y?o-$:e+$,a+R*(P+.62))}return l}const C=i=>new TextEncoder().encode(i);export function pdfOf(i){const d=[],f=[];let r=0;const c=e=>{const o=typeof e=="string"?C(e):e;d.push(o),r+=o.length},s=(e,o)=>{f[e]=r,c(`${e} 0 obj
`);for(const a of[].concat(o))c(a);c(`
endobj
`)};c(`%PDF-1.4
`),c(new Uint8Array([37,226,227,207,211,10]));const l=i.length,t=i.map((e,o)=>`${3+o*3} 0 R`).join(" ");s(1,"<< /Type /Catalog /Pages 2 0 R >>"),s(2,`<< /Type /Pages /Count ${l} /Kids [${t}] >>`);for(const[e,o]of i.entries()){const a=3+e*3,u=j,m=Math.round(j*o.h/o.w*100)/100;s(a,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${u} ${m}] /Resources << /XObject << /Im0 ${a+1} 0 R >> >> /Contents ${a+2} 0 R >>`),s(a+1,[`<< /Type /XObject /Subtype /Image /Width ${o.w} /Height ${o.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${o.jpeg.length} >>
stream
`,o.jpeg,`
endstream`]);const g=`q ${u} 0 0 ${m} 0 0 cm /Im0 Do Q`;s(a+2,`<< /Length ${g.length} >>
stream
${g}
endstream`)}const h=3+l*3,x=r;c(`xref
0 ${h}
0000000000 65535 f 
`);for(let e=1;e<h;e++)c(`${String(f[e]).padStart(10,"0")} 00000 n 
`);c(`trailer
<< /Size ${h} /Root 1 0 R >>
startxref
${x}
%%EOF
`);const n=new Uint8Array(r);let p=0;for(const e of d)n.set(e,p),p+=e.length;return n}export async function printPages(i,{answers:d={},edits:f={},onStep:r=()=>{}}={}){const c=i.filter(t=>t&&t.kind!=="text"&&t.w&&t.h),s=(getComputedStyle(document.documentElement).getPropertyValue("--ar-font")||"").trim()||"sans-serif",l=[];for(const[t,h]of c.entries()){r(t+1,c.length);const x=await drawPage(h,d,f,s),n=await new Promise(p=>x.toBlob(p,"image/jpeg",.85));l.push({w:x.width,h:x.height,jpeg:new Uint8Array(await n.arrayBuffer())}),x.width=0}return new Blob([pdfOf(l)],{type:"application/pdf"})}
//# sourceMappingURL=pageprint.js.map
