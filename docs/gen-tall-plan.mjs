// Plan de découpe (SVG) de la boîte haute (modèle 110430), d'après le PDF source « 管式盒_110430 ».
// Le tracé de coupe et les plis sont ceux du PDF (docs/tall-source-paths.json, en mm).
import fs from 'fs';

const src = JSON.parse(fs.readFileSync(new URL('./tall-source-paths.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const fr = (n) => f(n).replace('.', ',');
const X0 = 70, Y0 = 76; // origine du patron (coin haut gauche, bord libre de la patte de collage / haut du couvercle)
const VW = 520, VH = 640;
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
text(20, 17, 'Boîte haute (modèle 110430) — Plan de découpe (patron à plat)', { size: 6.6, anchor: 'start', weight: 700, fill: '#14213d' });
text(20, 25.5, 'Tracé de coupe et plis repris du fichier source (PDF, modèle 110430) · intérieur 88,4 × 88,4 × 235,9 mm · carton kraft foncé 0,5 mm · unité : mm', { size: 3.4, anchor: 'start', fill: '#555' });
add(`<path d="M20 30H${VW - 20}" stroke="#14213d" stroke-width="0.4"/>`);

// Fonds de zones (panneaux) : colonnes entre les plis verticaux du PDF
const cols = [[16, 105, '#eef2fc'], [105, 194, '#e4e9f7'], [194, 283, '#f4f6fd'], [283, 371.5, '#e4e9f7']];
cols.forEach(([a, b, c]) => add(`<rect x="${f(px(a))}" y="${f(py(108.25))}" width="${f(b - a)}" height="${f(344.75 - 108.25)}" fill="${c}"/>`));
add(`<rect x="${f(px(105.5))}" y="${f(py(0))}" width="88" height="84" fill="#fff2e0"/>`);
add(`<rect x="${f(px(105.5))}" y="${f(py(84))}" width="88" height="24" fill="#ffe9c9"/>`);
add(`<rect x="${f(px(283.5))}" y="${f(py(19.75))}" width="88" height="88" fill="#f7f8fc"/>`);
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
text(px(60.5), py(230), 'FACE 1', { size: 4.6, weight: 700, fill: '#2b3a7a' });
text(px(60.5), py(236), `L = ${fr(88.4)} mm`, { size: 3.2, fill: '#2b3a7a' });
text(px(149.5), py(230), 'FACE 2', { size: 4.6, weight: 700, fill: '#2b3a7a' });
text(px(238.5), py(230), 'FACE 3', { size: 4.6, weight: 700, fill: '#2b3a7a' });
text(px(327.5), py(230), 'FACE 4', { size: 4.6, weight: 700, fill: '#2b3a7a' });
text(px(8) - 1, py(230), 'PATTE DE COLLAGE', { size: 2.9, fill: '#555', rotate: -90 });
text(px(60.5), py(96), 'PETIT RABAT', { size: 2.8, fill: '#2b3a7a' });
text(px(238.5), py(96), 'PETIT RABAT', { size: 2.8, fill: '#2b3a7a' });
text(px(149.5), py(95), 'RABAT À TROU ROND (partie 1 : 24 mm)', { size: 2.2, weight: 700, fill: '#a35a00' });
text(px(149.5), py(76), 'partie 2 : 84 mm, rentre dans la boîte', { size: 2.4, fill: '#a35a00' });
text(px(327.5), py(70), 'COUVERCLE', { size: 3.8, weight: 700, fill: '#2b3a7a' });
text(px(327.5), py(10), "LANGUETTE D'INSERTION", { size: 2.6, fill: '#2b3a7a' });
text(px(60.5), py(375), 'FOND', { size: 2.8, fill: '#2b3a7a' });
text(px(238.5), py(375), 'FOND', { size: 2.8, fill: '#2b3a7a' });
text(px(149.5), py(365), 'FOND', { size: 2.8, fill: '#2b3a7a' });
text(px(327.5), py(365), 'FOND', { size: 2.8, fill: '#2b3a7a' });

// Cotes
const topY = py(0) - 12;
dimH(16, 105, topY, `Face 1 ${fr(89)}`);
dimH(105, 194, topY, `Face 2 ${fr(89)}`);
dimH(194, 283, topY, `Face 3 ${fr(89)}`);
dimH(283, 371.5, topY, `Face 4 ${fr(88.5)}`);
dimH(0, 16, topY, `${fr(16)}`);
dimH(0, 371.5, topY - 9, `Largeur à plat ${fr(371.5)}`);
const lx = px(0) - 14;
dimV(lx, 68.25, 108.25, `Rabat ${fr(40)}`);
dimV(lx, 108.25, 344.75, `Hauteur H = ${fr(236.5)}`);
dimV(lx, 344.75, 407.25, `Fond ${fr(62.5)}`);
dimV(px(371.5) + 12, 1.75, 107.75, `Couvercle + languette ${fr(106)}`, 1);

// Légende
const ly = py(407.25) + 26;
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
  "Tracé de coupe et plis : fichier source du modèle 110430 (boîte haute), sans retouche. Le trait de saignée du PDF n'est pas repris.",
  "Haut : petits rabats arrondis (faces 1 et 3) ; face 2 : rabat en deux parties (24 + 84 mm) à trou rond, rentré dans la boîte.",
  "Face 4 : couvercle de 88 mm et languette d'insertion de 18 mm. Le trou rond est entouré d'un anneau perforé et de 12 petites coupes.",
  "Fond automatique : faces 1 et 3 à V central (plis en diagonale), faces 2 et 4 à grand rabat arrondi.",
].forEach((t, i) => text(20, ny + 6 + i * 5.6, t, { size: 3.3, anchor: 'start', fill: '#222' }));

// Caractéristiques (reprises du PDF) + cartouche
const ox = 280;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 3.4, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions intérieures', '88,4 (L) × 88,4 (l) × 235,9 (H) mm'],
  ['Dimensions extérieures', '89,4 (L) × 89,4 (l) × 237,9 (H) mm'],
  ['Dimensions de fabrication', '89 (L) × 89 (l) × 237 (H) mm'],
  ['Matière · épaisseur', 'Kraft foncé · 0,5 mm'],
  ['Surface du patron', '371,5 × 407,3 mm'],
].forEach(([k, v], i) => {
  text(ox, ny + 6 + i * 5.6, k, { size: 3.1, anchor: 'start', fill: '#555' });
  text(ox + 52, ny + 6 + i * 5.6, v, { size: 3.1, anchor: 'start', weight: 700 });
});
const cy = VH - 24, cw = 150, cxx = VW - 6 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="19" fill="#fff" stroke="#14213d" stroke-width="0.5"/>`);
add(`<path d="M${cxx} ${cy + 9.5}H${cxx + cw}M${cxx + 82} ${cy}V${cy + 19}M${cxx + 112} ${cy + 9.5}V${cy + 19}" stroke="#14213d" stroke-width="0.3"/>`);
text(cxx + 3, cy + 4, 'PRODUIT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 3, cy + 8, 'Boîte haute', { size: 3.6, anchor: 'start', weight: 700 });
text(cxx + 85, cy + 4, 'DOCUMENT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 85, cy + 8, 'Plan de découpe', { size: 3.6, anchor: 'start', weight: 700 });
text(cxx + 3, cy + 13.5, 'MODÈLE · UNITÉ', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 3, cy + 17.5, '110430 · mm', { size: 3.4, anchor: 'start' });
text(cxx + 85, cy + 13.5, 'INDICE', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 85, cy + 17.5, 'A', { size: 3.4, anchor: 'start' });
text(cxx + 115, cy + 13.5, 'ÉTABLI PAR', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 115, cy + 17.5, 'PackStudio', { size: 3.4, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./boite-haute-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/boite-haute-plan.svg', import.meta.url), svg);
console.log('ok');
