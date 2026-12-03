// Plan de découpe (SVG) de la boîte à fenêtre (modèle 100242), d'après le PDF source « 展示盒_100242 ».
// Le tracé de coupe et les plis sont ceux du PDF (docs/window-source-paths.json, en mm).
import fs from 'fs';

const src = JSON.parse(fs.readFileSync(new URL('./window-source-paths.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const fr = (n) => f(n).replace('.', ',');
const X0 = 60, Y0 = 70; // origine du patron (coin haut gauche du PDF)
const VW = 640, VH = 620;
const px = (x) => X0 + x, py = (y) => Y0 + y;
const out = [];
const add = (t) => out.push(t);
const FONT = 'font-family="Inter, \'Segoe UI\', Arial, Helvetica, sans-serif"';
const text = (x, y, t, { size = 3.4, anchor = 'middle', fill = '#222', weight = 400, rotate = 0 } = {}) =>
  add(`<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}" font-weight="${weight}" ${FONT}${rotate ? ` transform="rotate(${rotate} ${f(x)} ${f(y)})"` : ''}>${t}</text>`);
const CUT = 'stroke="#d31f1f" stroke-width="0.5" stroke-linejoin="round" stroke-linecap="round"';
const FOLD = 'stroke="#2b5cff" stroke-width="0.45" stroke-dasharray="3 1.8" fill="none"';

function dimH(xa, xb, y, label, size = 3.2) {
  const a = px(xa), b = px(xb);
  add(`<g stroke="#555" stroke-width="0.25" fill="none"><path d="M${f(a)} ${f(y - 2)}V${f(y + 2)}M${f(b)} ${f(y - 2)}V${f(y + 2)}M${f(a)} ${f(y)}H${f(b)}"/></g>`);
  add(`<path d="M${f(a)} ${f(y)}l2.2 -0.8v1.6zM${f(b)} ${f(y)}l-2.2 -0.8v1.6z" fill="#555"/>`);
  text((a + b) / 2, y - 1.5, label, { size, fill: '#333' });
}
function dimV(x, ya, yb, label, side = -1) {
  const a = py(ya), b = py(yb);
  add(`<g stroke="#555" stroke-width="0.25" fill="none"><path d="M${f(x - 2)} ${f(a)}H${f(x + 2)}M${f(x - 2)} ${f(b)}H${f(x + 2)}M${f(x)} ${f(a)}V${f(b)}"/></g>`);
  add(`<path d="M${f(x)} ${f(a)}l-0.8 2.2h1.6zM${f(x)} ${f(b)}l-0.8 -2.2h1.6z" fill="#555"/>`);
  text(x + 2.6 * side, (a + b) / 2 + 1.1, label, { size: 3.2, fill: '#333', anchor: side > 0 ? 'start' : 'end' });
}

add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}">`);
add('<rect width="100%" height="100%" fill="#fff"/>');
add(`<rect x="3" y="3" width="${VW - 6}" height="${VH - 6}" fill="none" stroke="#222" stroke-width="0.5"/>`);
text(20, 17, 'Boîte à fenêtre (modèle 100242) — Plan de découpe (patron à plat)', { size: 6.6, anchor: 'start', weight: 700, fill: '#14213d' });
text(20, 25.5, 'Tracé de coupe et plis repris du fichier source (PDF, modèle 100242) · intérieur 120 × 120 × 200 mm · carton kraft foncé 0,5 mm · unité : mm', { size: 3.4, anchor: 'start', fill: '#555' });
add(`<path d="M20 30H${VW - 20}" stroke="#14213d" stroke-width="0.4"/>`);

// Fonds de zones
const poly = (x0, y0, x1, y1, c) => add(`<path d="M${f(px(x0 + 3))} ${f(py(y0 + 3))}H${f(px(x1 + 3))}V${f(py(y1 + 3))}H${f(px(x0 + 3))}Z" fill="${c}"/>`);
[[16, 136.6], [136.6, 257.2], [257.2, 377.8], [377.8, 497.9]].forEach(([a, b], i) => poly(a, 140.6, b, 341.2, i % 2 ? '#e4e9f7' : '#eef2fc'));
poly(16, 0, 136.6, 140.1, '#fff2e0');
poly(0, 140.6, 16, 341, '#f1f1f1');
const tr = `translate(${f(X0 + 3)} ${f(Y0 + 3)})`;
src.cut.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="#fff" fill-rule="evenodd" fill-opacity="0" ${CUT}/>`));
src.fold.forEach((d) => add(`<path d="${d}" transform="${tr}" ${FOLD}/>`));

// Libellés
const lx = (x) => px(x + 3), ly = (y) => py(y + 3);
text(lx(76.3), ly(240), 'FACE 1 (DOS)', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(lx(196.9), ly(240), 'FACE 2', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(lx(317.5), ly(240), 'FACE 3 (AVANT)', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(lx(437.9), ly(240), 'FACE 4', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(lx(317.5), ly(240) + 5, 'fenêtre', { size: 3.2, fill: '#555' });
text(lx(76.3), ly(80), 'COUVERCLE', { size: 4, weight: 700, fill: '#a35a00' });
text(lx(76.3), ly(8), "LANGUETTE D'INSERTION", { size: 2.6, fill: '#a35a00' });
text(lx(317.5), ly(128), 'rabat · fente de verrouillage', { size: 2.5, fill: '#a35a00' });
text(lx(197), ly(125), 'RABAT', { size: 2.6, fill: '#a35a00' });
text(lx(437.9), ly(125), 'RABAT', { size: 2.6, fill: '#a35a00' });
text(lx(8) - 1, ly(240), 'PATTE DE COLLAGE', { size: 2.9, fill: '#555', rotate: -90 });
['FOND', 'FOND', 'FOND', 'FOND'].forEach((t, i) => text(lx([76.3, 196.9, 317.5, 437.9][i]), ly(376), t, { size: 3, fill: '#2b3a7a' }));

// Cotes
const topY = py(0) - 12;
dimH(16, 136.6, topY, `Face 1 ${fr(120.6)}`);
dimH(136.6, 257.2, topY, `Face 2 ${fr(120.6)}`);
dimH(257.2, 377.8, topY, `Face 3 ${fr(120.6)}`);
dimH(377.8, 497.9, topY, `Face 4 ${fr(120.1)}`);
dimH(0, 16, topY, `${fr(16)}`);
dimH(0, 497.9, topY - 9, `Largeur à plat ${fr(497.9)}`);
const lxx = px(0) - 14;
dimV(lxx, 0, 140.6, `Couvercle ${fr(140.6)}`);
dimV(lxx, 140.6, 341.2, `Corps ${fr(200.6)}`);
dimV(lxx, 341.2, 437.5, `Fond ${fr(96.3)}`);
dimV(px(497.9) + 12, 104.6, 140.6, `Rabat ${fr(36)}`, 1);
dimV(px(497.9) + 12, 173.65, 307.65, `Fenêtre ${fr(134)}`, 1);
dimH(196.9, 438.1, py(341.2) + 77, `Fenêtre ${fr(241.2)}`);

// Légende
const ly2 = py(437.5) + 32;
add(`<rect x="20" y="${f(ly2 - 6)}" width="${VW - 40}" height="14" fill="none" stroke="#bbb" stroke-width="0.3"/>`);
text(23, ly2 + 1.2, 'LÉGENDE', { size: 3.2, anchor: 'start', weight: 700, fill: '#14213d' });
add(`<path d="M52 ${f(ly2)}h14" ${CUT} fill="none"/>`);
text(69, ly2 + 1.2, 'Trait de coupe (couteau)', { size: 3.4, anchor: 'start' });
add(`<path d="M124 ${f(ly2)}h14" ${FOLD}/>`);
text(141, ly2 + 1.2, 'Pli (rainage)', { size: 3.4, anchor: 'start' });

// Notes et caractéristiques
const ny = ly2 + 17;
text(20, ny, 'NOTES', { size: 3.4, anchor: 'start', weight: 700, fill: '#14213d' });
[
  "Tracé de coupe et plis : fichier source du modèle 100242, sans retouche. Le trait de saignée du PDF n'est pas repris.",
  'La fenêtre (rectangle arrondi 241,2 × 134 mm) court sur les faces 2, 3 et 4 : les plis verticaux sont interrompus à son niveau.',
  "Le couvercle est articulé sur la face 1 ; sa languette entre dans la fente du rabat de la face 3.",
  'Fond à rabats en V sur les faces 1 et 3 et rabats trapézoïdaux sur les faces 2 et 4.',
].forEach((t, i) => text(20, ny + 6 + i * 5.6, t, { size: 3.3, anchor: 'start', fill: '#222' }));
const ox = 360;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 3.4, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions intérieures', '120 (L) × 120 (l) × 200 (H) mm'],
  ['Dimensions extérieures', '121 (L) × 121 (l) × 202 (H) mm'],
  ['Dimensions de fabrication', '120,6 (L) × 120,6 (l) × 201,1 (H) mm'],
  ['Matière · épaisseur', 'Kraft foncé · 0,5 mm'],
  ['Surface du patron', '497,9 × 437,5 mm'],
].forEach(([k, v], i) => {
  text(ox, ny + 6 + i * 5.6, k, { size: 3.1, anchor: 'start', fill: '#555' });
  text(ox + 52, ny + 6 + i * 5.6, v, { size: 3.1, anchor: 'start', weight: 700 });
});

// Cartouche
const cy = VH - 24, cw = 150, cxx = VW - 6 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="19" fill="#fff" stroke="#14213d" stroke-width="0.5"/>`);
add(`<path d="M${cxx} ${cy + 9.5}H${cxx + cw}M${cxx + 82} ${cy}V${cy + 19}M${cxx + 112} ${cy + 9.5}V${cy + 19}" stroke="#14213d" stroke-width="0.3"/>`);
text(cxx + 3, cy + 4, 'PRODUIT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 3, cy + 8, 'Boîte à fenêtre', { size: 3.6, anchor: 'start', weight: 700 });
text(cxx + 85, cy + 4, 'DOCUMENT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 85, cy + 8, 'Plan de découpe', { size: 3.6, anchor: 'start', weight: 700 });
text(cxx + 3, cy + 13.5, 'MODÈLE · UNITÉ', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 3, cy + 17.5, '100242 · mm', { size: 3.4, anchor: 'start' });
text(cxx + 85, cy + 13.5, 'INDICE', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 85, cy + 17.5, 'A', { size: 3.4, anchor: 'start' });
text(cxx + 115, cy + 13.5, 'ÉTABLI PAR', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 115, cy + 17.5, 'PackStudio', { size: 3.4, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./boite-fenetre-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/boite-fenetre-plan.svg', import.meta.url), svg);
console.log('ok');
