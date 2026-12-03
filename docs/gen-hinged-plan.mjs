// Plan de découpe (SVG) de la boîte à couvercle articulé (modèle 106016), d'après le PDF source « 管式盒_106016 ».
// Le tracé de coupe et les plis sont ceux du PDF (docs/hinged-source-paths.json, en mm).
import fs from 'fs';

const src = JSON.parse(fs.readFileSync(new URL('./hinged-source-paths.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const fr = (n) => f(n).replace('.', ',');
const X0 = 70, Y0 = 76; // origine du patron (coin haut gauche, bord libre de la patte de collage / haut du couvercle)
const VW = 520, VH = 520;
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
text(20, 17, 'Boîte à couvercle articulé (modèle 106016) — Plan de découpe (patron à plat)', { size: 6.6, anchor: 'start', weight: 700, fill: '#14213d' });
text(20, 25.5, 'Tracé de coupe et plis repris du fichier source (PDF, modèle 106016) · intérieur 120 × 60 × 160 mm · carton kraft foncé 0,5 mm · unité : mm', { size: 3.4, anchor: 'start', fill: '#555' });
add(`<path d="M20 30H${VW - 20}" stroke="#14213d" stroke-width="0.4"/>`);

// Fonds de zones : corps (bleu) et couvercle (ambre), séparés par la ligne de déchirure
const poly = (pts, c) => add(`<path d="M${pts.map(([x, y]) => f(px(x)) + ' ' + f(py(y))).join('L')}Z" fill="${c}"/>`);
poly([[16, 97.85], [136.6, 97.85], [136.6, 235.95], [16, 235.95]], '#eef2fc');
poly([[136.6, 97.85], [197.2, 120.85], [197.2, 235.95], [136.6, 235.95]], '#e4e9f7');
poly([[197.2, 120.85], [317.8, 120.85], [317.8, 235.95], [197.2, 235.95]], '#f4f6fd');
poly([[317.8, 120.85], [377.9, 97.85], [377.9, 235.95], [317.8, 235.95]], '#e4e9f7');
poly([[16, 75.35], [136.6, 75.35], [136.6, 97.85], [16, 97.85]], '#fff2e0');
poly([[136.6, 75.35], [197.2, 75.35], [197.2, 120.85], [136.6, 97.85]], '#ffe9c9');
poly([[197.2, 74.85], [317.8, 74.85], [317.8, 120.85], [197.2, 120.85]], '#fff2e0');
poly([[317.8, 74.85], [377.9, 75.35], [377.9, 97.85], [317.8, 120.85]], '#ffe9c9');
poly([[197.2, 15], [317.8, 15], [317.8, 74.85], [197.2, 74.85]], '#fffaf0');
const tr = `translate(${f(X0)} ${f(Y0)})`;
src.cut.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" ${CUT}/>`));
src.fold.forEach((d) => {
  // Les segments de longueur nulle du PDF sont les points de perforation : on les dessine en petits cercles.
  const dots = [...d.matchAll(/M([\d.]+) ([\d.]+)L\1 \2(?=M|$)/g)];
  const lines = d.replace(/M([\d.]+) ([\d.]+)L\1 \2(?=M|$)/g, '');
  if (lines) add(`<path d="${lines}" transform="${tr}" ${FOLD}/>`);
  dots.forEach((m) => add(`<circle cx="${f(+m[1] + X0)}" cy="${f(+m[2] + Y0)}" r="0.55" fill="none" stroke="#d31f1f" stroke-width="0.3"/>`));
});

// Libellés des zones
text(px(76.3), py(170), 'FACE ARRIÈRE', { size: 4.6, weight: 700, fill: '#2b3a7a' });
text(px(76.3), py(176), `L = ${fr(120.6)} mm`, { size: 3.2, fill: '#2b3a7a' });
text(px(257.5), py(180), 'FACE AVANT', { size: 4.6, weight: 700, fill: '#2b3a7a' });
text(px(166.9), py(190), 'CÔTÉ', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(px(348), py(190), 'CÔTÉ', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(px(8) - 1, py(160), 'PATTE DE COLLAGE', { size: 2.9, fill: '#555', rotate: -90 });
text(px(76.3), py(88), 'COUVERCLE — PAROI ARRIÈRE', { size: 2.6, weight: 700, fill: '#a35a00' });
text(px(257.5), py(100), 'COUVERCLE — PAROI AVANT', { size: 3, weight: 700, fill: '#a35a00' });
text(px(257.5), py(48), 'COUVERCLE — DESSUS', { size: 3.4, weight: 700, fill: '#a35a00' });
text(px(257.5), py(8), "LANGUETTE D'INSERTION", { size: 2.4, fill: '#a35a00' });
text(px(166.9), py(100), 'PAROI LATÉRALE', { size: 2.2, fill: '#a35a00' });
text(px(348), py(100), 'PAROI LATÉRALE', { size: 2.2, fill: '#a35a00' });
text(px(166.9), py(60), 'RABAT ANTI-POUSSIÈRE', { size: 2.2, fill: '#a35a00' });
text(px(348), py(60), 'RABAT ANTI-POUSSIÈRE', { size: 2.2, fill: '#a35a00' });
text(px(257.5), py(118.5), 'ligne de déchirure (perforée)', { size: 2.2, fill: '#c02a2a' });
text(px(76.3), py(106), 'pli plein : charnière du couvercle', { size: 2.2, fill: '#2b3a7a' });
text(px(76.3), py(262), 'FOND', { size: 2.8, fill: '#2b3a7a' });
text(px(257.5), py(262), 'FOND', { size: 2.8, fill: '#2b3a7a' });

// Cotes
const topY = py(0) - 12;
dimH(16, 136.6, topY, `Face arrière ${fr(120.6)}`);
dimH(136.6, 197.2, topY, `Côté ${fr(60.6)}`);
dimH(197.2, 317.8, topY, `Face avant ${fr(120.6)}`);
dimH(317.8, 377.9, topY, `Côté ${fr(60.1)}`);
dimH(0, 16, topY, `${fr(16)}`);
dimH(0, 377.9, topY - 9, `Largeur à plat ${fr(377.9)}`);
const lx = px(0) - 14;
dimV(lx, 75.35, 97.85, `Paroi arrière couvercle ${fr(22.5)}`);
dimV(lx, 97.85, 235.95, `Corps arrière ${fr(138.1)}`);
dimV(lx, 235.95, 284.25, `Fond ${fr(48.3)}`);
dimV(px(377.9) + 12, 74.85, 120.85, `Paroi avant couvercle ${fr(46)}`, 1);
dimV(px(377.9) + 12, 120.85, 235.95, `Corps avant ${fr(115.1)}`, 1);

// Légende
const ly = py(284.25) + 26;
add(`<rect x="20" y="${f(ly - 6)}" width="${VW - 40}" height="14" fill="none" stroke="#bbb" stroke-width="0.3"/>`);
text(23, ly + 1.2, 'LÉGENDE', { size: 3.2, anchor: 'start', weight: 700, fill: '#14213d' });
add(`<path d="M52 ${f(ly)}h14" ${CUT} fill="none"/>`);
text(69, ly + 1.2, 'Trait de coupe (couteau)', { size: 3.4, anchor: 'start' });
add(`<path d="M124 ${f(ly)}h14" ${FOLD}/>`);
text(141, ly + 1.2, 'Pli (rainage)', { size: 3.4, anchor: 'start' });

// Notes et caractéristiques du modèle
const ny = ly + 17;
text(20, ny, 'NOTES', { size: 3.4, anchor: 'start', weight: 700, fill: '#14213d' });
[
  "Tracé de coupe et plis : fichier source du modèle 106016, sans retouche. Le trait de saignée du PDF n'est pas repris.",
  "Une ligne de déchirure perforée (oblique sur les côtés, horizontale à l'arrière) sépare le couvercle du corps.",
  "Le couvercle reste relié à la face arrière par le pli plein : il s'ouvre en pivotant autour de cette charnière.",
  "Dessus du couvercle de 59,85 mm avec languette d'insertion de 15 mm ; rabats anti-poussière sur les côtés ; fond à verrouillage.",
].forEach((t, i) => text(20, ny + 6 + i * 5.6, t, { size: 3.3, anchor: 'start', fill: '#222' }));

// Caractéristiques (reprises du PDF) + cartouche
const ox = 280;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 3.4, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions intérieures', '120 (L) × 60 (l) × 160 (H) mm'],
  ['Dimensions extérieures', '121 (L) × 61 (l) × 161,5 (H) mm'],
  ['Dimensions de fabrication', '120,6 (L) × 60,6 (l) × 161,1 (H) mm'],
  ['Matière · épaisseur', 'Kraft foncé · 0,5 mm'],
  ['Surface du patron', '377,9 × 311,8 mm'],
].forEach(([k, v], i) => {
  text(ox, ny + 6 + i * 5.6, k, { size: 3.1, anchor: 'start', fill: '#555' });
  text(ox + 52, ny + 6 + i * 5.6, v, { size: 3.1, anchor: 'start', weight: 700 });
});
const cy = VH - 24, cw = 150, cxx = VW - 6 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="19" fill="#fff" stroke="#14213d" stroke-width="0.5"/>`);
add(`<path d="M${cxx} ${cy + 9.5}H${cxx + cw}M${cxx + 82} ${cy}V${cy + 19}M${cxx + 112} ${cy + 9.5}V${cy + 19}" stroke="#14213d" stroke-width="0.3"/>`);
text(cxx + 3, cy + 4, 'PRODUIT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 3, cy + 8, 'Boîte à couvercle articulé', { size: 3.6, anchor: 'start', weight: 700 });
text(cxx + 85, cy + 4, 'DOCUMENT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 85, cy + 8, 'Plan de découpe', { size: 3.6, anchor: 'start', weight: 700 });
text(cxx + 3, cy + 13.5, 'MODÈLE · UNITÉ', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 3, cy + 17.5, '106016 · mm', { size: 3.4, anchor: 'start' });
text(cxx + 85, cy + 13.5, 'INDICE', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 85, cy + 17.5, 'A', { size: 3.4, anchor: 'start' });
text(cxx + 115, cy + 13.5, 'ÉTABLI PAR', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 115, cy + 17.5, 'PackStudio', { size: 3.4, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./boite-articulee-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/boite-articulee-plan.svg', import.meta.url), svg);
console.log('ok');
