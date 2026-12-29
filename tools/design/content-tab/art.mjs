// Made-up covers and video pictures for the Content tab's test data and mock-ups (no real show, channel or person).
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}">${body}</svg>`;
const rect = (x, y, w, h, c, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`;
const circ = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const path = (d, c, extra = "") => `<path d="${d}" fill="${c}" ${extra}/>`;
const line = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const words = (x, y, size, c, t, anchor = "start") => `<text x="${x}" y="${y}" font-family="Georgia, serif" font-weight="700" font-size="${size}" fill="${c}" text-anchor="${anchor}">${t}</text>`;

function house(x, y, w, h, c) {
  let s = rect(x, y, w, h, c) + path(`M${x - 2} ${y}h${w + 4}l-4 -7h${-(w - 4)}z`, "#7a3b2e");
  for (let i = 0; i < 2; i++) s += rect(x + 5 + i * (w / 2 - 1), y + 8, w / 5, h / 4, "#fdf3dc");
  return s;
}
export const ART = {
  "pod-cafe": svg(100, 100, rect(0, 0, 100, 100, "#1f4d3f") + words(10, 25, 15, "#f7e9c8", "Café con") + words(10, 42, 15, "#f7e9c8", "historia")
    + path("M26 58h40v14a16 16 0 0 1-16 16h-8a16 16 0 0 1-16-16z", "#f7e9c8") + line("M66 62h6a7 7 0 0 1 0 14h-7", "#f7e9c8", 4) + rect(20, 90, 54, 3, "#d98f4e", 1.5)),
  "pod-barrio": svg(100, 100, rect(0, 0, 100, 100, "#e8a04c") + circ(76, 48, 13, "#fbe3b0") + rect(8, 56, 24, 44, "#a8452f") + rect(32, 44, 22, 56, "#7f2f2a") + rect(54, 64, 26, 36, "#c25d38")
    + rect(80, 54, 14, 46, "#7f2f2a") + [14, 24, 38, 46, 60, 70].map((x, i) => rect(x, i % 2 ? 70 : 76, 4, 7, "#fbe3b0")).join("") + words(10, 24, 15, "#4a1c18", "Voces del") + words(10, 40, 15, "#4a1c18", "barrio")),
  "pod-calma": svg(100, 100, rect(0, 0, 100, 100, "#23395d") + words(10, 25, 15, "#e6eefb", "Noticias") + words(10, 42, 15, "#e6eefb", "en calma")
    + [60, 72, 84].map((y, i) => line(`M10 ${y}q10 -8 20 0t20 0t20 0t20 0`, ["#7fa8d9", "#a9c6e8", "#e6eefb"][i], 4)).join("")),
  "vid-arepas": svg(160, 90, rect(0, 0, 160, 90, "#e9c38b") + rect(0, 58, 160, 32, "#9b5a35") + `<ellipse cx="84" cy="56" rx="54" ry="19" fill="#2f2a2d"/><ellipse cx="84" cy="53" rx="47" ry="14" fill="#45393c"/>`
    + rect(134, 49, 30, 8, "#2f2a2d", 4) + [[62, 52], [88, 47], [106, 56]].map(([x, y]) => `<ellipse cx="${x}" cy="${y + 3}" rx="15" ry="7" fill="#c98e3e"/><ellipse cx="${x}" cy="${y}" rx="15" ry="7" fill="#f3cf74"/><ellipse cx="${x - 3}" cy="${y - 1}" rx="5" ry="2" fill="#c98e3e"/>`).join("")
    + line("M72 28q-5 -7 0 -13M92 26q-5 -7 0 -13", "#fff6e2", 3)),
  "vid-valpo": svg(160, 90, rect(0, 0, 160, 90, "#9fd3e6") + circ(132, 18, 9, "#fff2c2") + path("M0 48q40 -34 84 -20t76 8v54H0z", "#5e8c61") + house(12, 44, 22, 24, "#e4573d") + house(38, 36, 22, 26, "#f0b429") + house(64, 42, 22, 24, "#3f7fbf")
    + house(90, 38, 20, 26, "#d86fa0") + house(114, 46, 22, 22, "#f5efe0") + house(26, 62, 22, 28, "#2f9c8d") + house(54, 64, 22, 26, "#f5efe0") + house(82, 62, 22, 28, "#e4573d") + rect(108, 72, 52, 18, "#2c6e91")),
  "vid-mar": svg(160, 90, rect(0, 0, 160, 90, "#16324f") + circ(116, 26, 13, "#f5ecd0") + circ(111, 23, 11, "#16324f") + [[20, 14], [44, 24], [72, 12], [140, 50], [92, 32]].map(([x, y]) => circ(x, y, 1.2, "#f5ecd0")).join("")
    + [56, 66, 78].map((y, i) => path(`M0 ${y}q20 -9 40 0t40 0t40 0t40 0v40H0z`, ["#25618a", "#2f7da6", "#5aa9c4"][i])).join("")),
  "vid-mercado": svg(160, 90, rect(0, 0, 160, 90, "#f4e3c4") + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => path(`M${i * 20} 0h20v20a10 10 0 0 1-20 0z`, i % 2 ? "#fdf8ee" : "#cf4a3a")).join("")
    + rect(0, 62, 160, 28, "#8a5a36") + [14, 30, 22].map((x, i) => circ(x, i === 2 ? 48 : 58, 9, "#e2692f")).join("") + [66, 82, 74].map((x, i) => circ(x, i === 2 ? 48 : 58, 9, "#7aa742")).join("") + [118, 134, 126].map((x, i) => circ(x, i === 2 ? 48 : 58, 9, "#c93b46")).join("")),
  "page-tren": svg(160, 90, rect(0, 0, 160, 90, "#cfe3ec") + path("M0 66L34 22l22 26 26-38 34 44 18-20 26 32v24H0z", "#7d93a8") + path("M82 10l-10 15 8 5 6-5 8 4z", "#fff") + path("M34 22l-8 11 7 4 9-6z", "#fff") + rect(0, 66, 160, 24, "#6f8f5a")
    + rect(24, 60, 34, 14, "#c0392b", 3) + rect(60, 60, 34, 14, "#c0392b", 3) + rect(96, 58, 28, 16, "#96281b", 3) + [30, 40, 66, 76, 86].map((x) => rect(x, 63, 6, 5, "#fdf3dc")).join("") + line("M0 77h160", "#3b3b3b", 2)),
  "book-quijote": svg(100, 150, rect(0, 0, 100, 150, "#7b2d26") + rect(6, 6, 88, 138, "none") + `<rect x="7" y="7" width="86" height="136" fill="none" stroke="#e8c88a" stroke-width="1.5"/>` + words(50, 34, 14, "#f3dfb4", "Don Quijote", "middle") + words(50, 50, 9.5, "#f3dfb4", "de la Mancha", "middle")
    + path("M42 126l4-44h12l4 44z", "#f3dfb4") + line("M52 84L30 66M52 84l22 18M52 84L70 62M52 84L34 104", "#f3dfb4", 5) + circ(52, 84, 3, "#7b2d26")),
  "book-platero": svg(100, 150, rect(0, 0, 100, 150, "#dfe7d8") + circ(70, 70, 14, "#f6d98b") + path("M0 112q30 -18 56 -6t44 -4v48H0z", "#7f9b6b") + words(50, 32, 15, "#2f4231", "Platero", "middle") + words(50, 49, 15, "#2f4231", "y yo", "middle")
    + path("M24 96h30l6-16 5-9 2 9 6 6-4 6-7 1-4 9v18h-5v-15H34v15h-5v-15z", "#5b5f66")),
  "reel-tienda": svg(90, 160, rect(0, 0, 90, 160, "#f2b8a0") + rect(0, 104, 90, 56, "#8d3b4a") + rect(8, 22, 74, 5, "#8d3b4a") + rect(8, 56, 74, 5, "#8d3b4a") + [14, 32, 50, 68].map((x, i) => rect(x, 34, 11, 22, ["#2f7da6", "#f0b429", "#4f8f5a", "#c93b46"][i], 2)).join("")
    + circ(45, 82, 12, "#7a4a34") + path("M24 118q0 -24 21 -24t21 24z", "#fdf3dc")),
  "file-medico": svg(160, 90, rect(0, 0, 160, 90, "#dbe6ea") + rect(48, 8, 64, 90, "#fff", 2) + rect(56, 18, 34, 5, "#23395d", 1) + [30, 38, 46, 54].map((y) => rect(56, y, y % 4 ? 44 : 48, 3, "#b7c4cc", 1)).join("") + rect(56, 64, 22, 18, "#e4573d", 2) + rect(65, 67, 4, 12, "#fff") + rect(61, 71, 12, 4, "#fff")),
  "ch-cocina": svg(100, 100, rect(0, 0, 100, 100, "#e4573d") + `<ellipse cx="50" cy="40" rx="28" ry="18" fill="#fff"/>` + rect(32, 44, 36, 26, "#fff", 4) + rect(32, 62, 36, 4, "#e4573d")),
  "ch-ciencia": svg(100, 100, rect(0, 0, 100, 100, "#2c6e91") + circ(50, 50, 9, "#f5ecd0") + `<ellipse cx="50" cy="50" rx="34" ry="13" fill="none" stroke="#f5ecd0" stroke-width="4" transform="rotate(35 50 50)"/><ellipse cx="50" cy="50" rx="34" ry="13" fill="none" stroke="#f5ecd0" stroke-width="4" transform="rotate(-35 50 50)"/>`),
};
/** The picture as a data address, for a page that stands on its own. */
export const art = (key) => `data:image/svg+xml;base64,${Buffer.from(ART[key]).toString("base64")}`;
