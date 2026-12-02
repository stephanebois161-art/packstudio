// Plan de découpe (SVG) de la boîte tube (modèle 102010), d'après le PDF source « 管式盒_102010 ».
// Le tracé de coupe et les plis sont ceux du PDF (docs/tube-source-paths.json, en mm, décalés de 3 mm par la marge
// du fichier d'origine). Les cotes affichées sont relevées sur ce tracé.
import fs from 'fs';

const src = JSON.parse(fs.readFileSync(new URL('./tube-source-paths.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const fr = (n) => f(n).replace('.', ',');
const X0 = 62, Y0 = 66; // origine du patron (coin haut gauche, bord libre de la patte de collage / haut du couvercle)
const VW = 400, VH = 400;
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
text(20, 17, 'Boîte tube à couvercle (modèle 102010) — Plan de découpe (patron à plat)', { size: 6.6, anchor: 'start', weight: 700, fill: '#14213d' });
text(20, 25.5, 'Tracé de coupe et plis repris du fichier source (PDF, modèle 102010) · intérieur 100 × 40 × 140 mm · carton kraft 0,5 mm · unité : mm', { size: 3.4, anchor: 'start', fill: '#555' });
add(`<path d="M20 30H${VW - 20}" stroke="#14213d" stroke-width="0.4"/>`);

// Fonds de zones (panneaux) : colonnes entre les plis verticaux du PDF
const cols = [[16, 116.6, '#eef2fc'], [116.6, 157.2, '#e4e9f7'], [157.2, 257.8, '#f4f6fd'], [257.8, 297.9, '#e4e9f7']];
cols.forEach(([a, b, c]) => add(`<rect x="${f(px(a))}" y="${f(py(55.35))}" width="${f(b - a)}" height="${f(195.95 - 55.35)}" fill="${c}"/>`));
// Coupe (rouge, plein) et plis (bleu, tireté), tels que dans le PDF (décalage de 3 mm de la marge d'origine retiré)
const tr = `translate(${f(X0 - 3)} ${f(Y0 - 3)})`;
src.cut.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="#f4f6fd" fill-opacity="0.55" ${CUT}/>`));
src.fold.forEach((d) => add(`<path d="${d}" transform="${tr}" ${FOLD}/>`));

// Libellés des zones
text(px(66.3), py(130), 'FACE ARRIÈRE', { size: 4.6, weight: 700, fill: '#2b3a7a' });
text(px(66.3), py(136), `L = ${fr(100.6)} mm`, { size: 3.2, fill: '#2b3a7a' });
text(px(207.5), py(130), 'FACE AVANT', { size: 4.6, weight: 700, fill: '#2b3a7a' });
text(px(207.5), py(136), `L = ${fr(100.6)} mm`, { size: 3.2, fill: '#2b3a7a' });
text(px(136.9), py(130), 'CÔTÉ', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(px(277.9), py(130), 'CÔTÉ', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(px(8) - 1, py(125), 'PATTE DE COLLAGE', { size: 2.9, fill: '#555', rotate: -90 });
text(px(66.3), py(40), 'COUVERCLE', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(px(66.3), py(8), 'LANGUETTE', { size: 3.2, weight: 700, fill: '#2b3a7a' });
text(px(137), py(44), 'RABAT', { size: 2.9, fill: '#2b3a7a' });
text(px(277.5), py(44), 'RABAT', { size: 2.9, fill: '#2b3a7a' });
text(px(66.3), py(212), 'FOND — DOS À TROIS DENTS', { size: 3, fill: '#2b3a7a' });
text(px(207.5), py(212), 'FOND — FACE AVANT À DEUX DENTS', { size: 3, fill: '#2b3a7a' });

// Cotes
const topY = py(0) - 14;
dimH(16, 116.6, topY, `Face arrière ${fr(100.6)}`);
dimH(116.6, 157.2, topY, `Côté ${fr(40.6)}`);
dimH(157.2, 257.8, topY, `Face avant ${fr(100.6)}`);
dimH(257.8, 297.9, topY, `Côté ${fr(40.1)}`);
dimH(0, 16, topY, `${fr(16)}`);
dimH(0, 297.9, topY - 9, `Largeur à plat ${fr(297.9)}`);
const lx = px(0) - 14;
dimV(lx, 0, 15, `Languette ${fr(15)}`);
dimV(lx, 15, 55.35, `Couvercle ${fr(40.35)}`);
dimV(lx, 55.35, 195.95, `Hauteur H = ${fr(140.6)}`);
dimV(lx, 195.95, 228.25, `Fond ${fr(32.3)}`);
dimV(px(297.9) + 12, 27.35, 55.35, `Rabat ${fr(28)}`, 1);
dimH(16.5, 36, py(236.5), `${fr(19.5)}`, 2.8);
dimH(36, 56, py(236.5), `${fr(20)}`, 2.8);
dimH(177.45, 196.95, py(236.5), `${fr(19.5)}`, 2.8);
dimH(196.95, 218.05, py(236.5), `${fr(21.1)}`, 2.8);
dimV(px(36) + 3, 216.25, 228.25, `${fr(12)}`, 1);

// Légende
const ly = py(228.25) + 24;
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
  'Tracé de coupe et plis : fichier source du modèle 102010 (boîte tube), sans retouche. Le trait de saignée du PDF n\'est pas repris.',
  'Couvercle sur la face arrière, avec une languette arrondie qui se glisse dans la face avant ; deux rabats latéraux biseautés.',
  'Fond à verrouillage : dos à trois dents, face avant à deux dents et biseaux, rabats latéraux biseautés à 45°.',
  'Les cotes de fabrication (100,6 × 40,6 × 141,1) tiennent compte de l\'épaisseur du carton (0,5 mm).',
].forEach((t, i) => text(20, ny + 6 + i * 5.6, t, { size: 3.3, anchor: 'start', fill: '#222' }));

// Caractéristiques (reprises du PDF) + cartouche
const ox = 215;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 3.4, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions intérieures', '100 (L) × 40 (l) × 140 (H) mm'],
  ['Dimensions extérieures', '101 (L) × 41 (l) × 142 (H) mm'],
  ['Dimensions de fabrication', '100,6 (L) × 40,6 (l) × 141,1 (H) mm'],
  ['Matière · épaisseur', 'Kraft · 0,5 mm'],
  ['Surface du patron', '297,9 × 228,3 mm'],
].forEach(([k, v], i) => {
  text(ox, ny + 6 + i * 5.6, k, { size: 3.1, anchor: 'start', fill: '#555' });
  text(ox + 52, ny + 6 + i * 5.6, v, { size: 3.1, anchor: 'start', weight: 700 });
});
const cy = VH - 24, cw = 150, cxx = VW - 6 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="19" fill="#fff" stroke="#14213d" stroke-width="0.5"/>`);
add(`<path d="M${cxx} ${cy + 9.5}H${cxx + cw}M${cxx + 82} ${cy}V${cy + 19}M${cxx + 112} ${cy + 9.5}V${cy + 19}" stroke="#14213d" stroke-width="0.3"/>`);
text(cxx + 3, cy + 4, 'PRODUIT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 3, cy + 8, 'Boîte tube à couvercle', { size: 3.6, anchor: 'start', weight: 700 });
text(cxx + 85, cy + 4, 'DOCUMENT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 85, cy + 8, 'Plan de découpe', { size: 3.6, anchor: 'start', weight: 700 });
text(cxx + 3, cy + 13.5, 'MODÈLE · UNITÉ', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 3, cy + 17.5, '102010 · mm', { size: 3.4, anchor: 'start' });
text(cxx + 85, cy + 13.5, 'INDICE', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 85, cy + 17.5, 'A', { size: 3.4, anchor: 'start' });
text(cxx + 115, cy + 13.5, 'ÉTABLI PAR', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 115, cy + 17.5, 'PackStudio', { size: 3.4, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./boite-tube-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/boite-tube-plan.svg', import.meta.url), svg);
console.log('ok');
