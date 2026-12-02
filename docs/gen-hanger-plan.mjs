// Plan de découpe (SVG) de la boîte à suspendre (modèle 100027), d'après le PDF source « 管式盒_100027 ».
// Le tracé de coupe et les plis sont ceux du PDF (docs/hanger-source-paths.json, en mm).
import fs from 'fs';

const src = JSON.parse(fs.readFileSync(new URL('./hanger-source-paths.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const fr = (n) => f(n).replace('.', ',');
const X0 = 70, Y0 = 76; // origine du patron (coin haut gauche, bord libre de la patte de collage / haut du couvercle)
const VW = 520, VH = 600;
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
text(20, 17, 'Boîte à suspendre (modèle 100027) — Plan de découpe (patron à plat)', { size: 6.6, anchor: 'start', weight: 700, fill: '#14213d' });
text(20, 25.5, 'Tracé de coupe et plis repris du fichier source (PDF, modèle 100027) · intérieur 120 × 60 × 160 mm · carton kraft foncé 0,5 mm · unité : mm', { size: 3.4, anchor: 'start', fill: '#555' });
add(`<path d="M20 30H${VW - 20}" stroke="#14213d" stroke-width="0.4"/>`);

// Fonds de zones (panneaux) : colonnes entre les plis verticaux du PDF
const cols = [[16, 136.6, '#eef2fc'], [136.6, 197.2, '#e4e9f7'], [197.2, 317.8, '#f4f6fd'], [317.8, 377.9, '#e4e9f7']];
cols.forEach(([a, b, c]) => add(`<rect x="${f(px(a))}" y="${f(py(90))}" width="${f(b - a)}" height="${f(250.1 - 90)}" fill="${c}"/>`));
add(`<rect x="${f(px(16))}" y="${f(py(30.65))}" width="${f(120.6)}" height="${f(90 - 30.65)}" fill="#f7f8fc"/>`);
add(`<rect x="${f(px(197.7))}" y="${f(py(50))}" width="${f(119.6)}" height="40" fill="#fff2e0"/>`);
add(`<rect x="${f(px(197.7))}" y="${f(py(10))}" width="${f(119.6)}" height="40" fill="#ffe9c9"/>`);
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
text(px(76.3), py(175), 'FACE AVANT', { size: 4.6, weight: 700, fill: '#2b3a7a' });
text(px(76.3), py(181), `L = ${fr(120.6)} mm`, { size: 3.2, fill: '#2b3a7a' });
text(px(257.5), py(175), 'FACE ARRIÈRE', { size: 4.6, weight: 700, fill: '#2b3a7a' });
text(px(257.5), py(181), `L = ${fr(120.6)} mm`, { size: 3.2, fill: '#2b3a7a' });
text(px(166.9), py(175), 'CÔTÉ', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(px(348), py(175), 'CÔTÉ', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(px(8) - 1, py(170), 'PATTE DE COLLAGE', { size: 2.9, fill: '#555', rotate: -90 });
text(px(76.3), py(62), 'COUVERCLE', { size: 3.8, weight: 700, fill: '#2b3a7a' });
text(px(76.3), py(24), "LANGUETTE D'INSERTION", { size: 2.8, fill: '#2b3a7a' });
text(px(257.5), py(80), 'LANGUETTE DE SUSPENSION (épaisseur 1)', { size: 2.8, weight: 700, fill: '#a35a00' });
text(px(257.5), py(21), 'épaisseur 2 (se plie sur la 1)', { size: 2.8, fill: '#a35a00' });
text(px(257.5), py(5.5), 'bout rentré', { size: 2.2, fill: '#a35a00' });
text(px(166.9), py(70), 'RABAT ANTI-POUSSIÈRE', { size: 2.4, fill: '#2b3a7a' });
text(px(348), py(70), 'RABAT ANTI-POUSSIÈRE', { size: 2.4, fill: '#2b3a7a' });
text(px(257.5), py(300), 'RABAT DE FOND + LANGUETTE', { size: 3, fill: '#2b3a7a' });
text(px(166.9), py(272), 'FOND', { size: 2.8, fill: '#2b3a7a' });
text(px(348), py(272), 'FOND', { size: 2.8, fill: '#2b3a7a' });

// Cotes
const topY = py(0) - 12;
dimH(16, 136.6, topY, `Face avant ${fr(120.6)}`);
dimH(136.6, 197.2, topY, `Côté ${fr(60.6)}`);
dimH(197.2, 317.8, topY, `Face arrière ${fr(120.6)}`);
dimH(317.8, 377.9, topY, `Côté ${fr(60.1)}`);
dimH(0, 16, topY, `${fr(16)}`);
dimH(0, 377.9, topY - 9, `Largeur à plat ${fr(377.9)}`);
const lx = px(0) - 14;
dimV(lx, 15.65, 90, `Couvercle ${fr(74.4)}`);
dimV(lx, 90, 250.1, `Hauteur H = ${fr(160.1)}`);
dimV(lx, 250.1, 325.45, `Fond ${fr(75.4)}`);
dimV(px(377.9) + 12, 0, 90, `Languette susp. ${fr(90)}`, 1);

// Légende
const ly = py(325.45) + 26;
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
  "Tracé de coupe et plis : fichier source du modèle 100027 (boîte à suspendre), sans retouche. Le trait de saignée du PDF n'est pas repris.",
  "Face avant : couvercle de 59 mm et languette d'insertion de 15 mm à coins arrondis ; rabats anti-poussière sur les côtés.",
  "Face arrière : languette de suspension de 2 × 40 mm pliée en deux, fente européenne dans chaque épaisseur, bout de 10 mm rentré.",
  "Fond : grand rabat de la face arrière avec languette de 15 mm, rabats latéraux biseautés.",
].forEach((t, i) => text(20, ny + 6 + i * 5.6, t, { size: 3.3, anchor: 'start', fill: '#222' }));

// Caractéristiques (reprises du PDF) + cartouche
const ox = 280;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 3.4, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions intérieures', '120 (L) × 60 (l) × 160 (H) mm'],
  ['Dimensions extérieures', '121 (L) × 61 (l) × 162 (H) mm'],
  ['Dimensions de fabrication', '120,6 (L) × 60,6 (l) × 161,1 (H) mm'],
  ['Matière · épaisseur', 'Kraft foncé · 0,5 mm'],
  ['Surface du patron', '377,9 × 325,4 mm'],
].forEach(([k, v], i) => {
  text(ox, ny + 6 + i * 5.6, k, { size: 3.1, anchor: 'start', fill: '#555' });
  text(ox + 52, ny + 6 + i * 5.6, v, { size: 3.1, anchor: 'start', weight: 700 });
});
const cy = VH - 24, cw = 150, cxx = VW - 6 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="19" fill="#fff" stroke="#14213d" stroke-width="0.5"/>`);
add(`<path d="M${cxx} ${cy + 9.5}H${cxx + cw}M${cxx + 82} ${cy}V${cy + 19}M${cxx + 112} ${cy + 9.5}V${cy + 19}" stroke="#14213d" stroke-width="0.3"/>`);
text(cxx + 3, cy + 4, 'PRODUIT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 3, cy + 8, 'Boîte à suspendre', { size: 3.6, anchor: 'start', weight: 700 });
text(cxx + 85, cy + 4, 'DOCUMENT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 85, cy + 8, 'Plan de découpe', { size: 3.6, anchor: 'start', weight: 700 });
text(cxx + 3, cy + 13.5, 'MODÈLE · UNITÉ', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 3, cy + 17.5, '100027 · mm', { size: 3.4, anchor: 'start' });
text(cxx + 85, cy + 13.5, 'INDICE', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 85, cy + 17.5, 'A', { size: 3.4, anchor: 'start' });
text(cxx + 115, cy + 13.5, 'ÉTABLI PAR', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 115, cy + 17.5, 'PackStudio', { size: 3.4, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./boite-suspendue-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/boite-suspendue-plan.svg', import.meta.url), svg);
console.log('ok');
