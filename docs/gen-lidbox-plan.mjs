// Plan de découpe (SVG) du coffret rigide à couvercle 184 × 104 × 84 mm, d'après les huit pages du PDF source « 带盖豪华盒 ».
// Les tracés (coupe, plis, saignée) viennent du PDF (docs/lidbox-pages.json, en mm), à la même échelle pour les huit pièces ; les titres et caractéristiques sont ceux du PDF, traduits en français.
// Mise en page commune à tous les plans du site : titre, légende, notes / caractéristiques, cartouche.
import fs from 'fs';

const pages = JSON.parse(fs.readFileSync(new URL('./lidbox-pages.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const VW = 1100, VH = 1180;
const S = 1;
const PIECES = {
  3: ['Carton gris · plateau', '272 × 192 mm · 2 mm', 272, 192],
  4: ['Papier de recouvrement · plateau', '318,3 × 238,3 mm · 0,15 mm', 318.3, 238.3],
  5: ['Carton gris · couvercle', '244 × 164 mm · 2 mm', 244, 164],
  6: ['Papier de recouvrement · couvercle', '290,3 × 210,3 mm · 0,15 mm', 290.3, 210.3],
  7: ['Carton gris · col (bande 1)', '277,8 × 80 mm · 2 mm', 277.8, 80],
  8: ['Carton gris · col (bande 2)', '277,8 × 80 mm · 2 mm', 277.8, 80],
  9: ['Papier de recouvrement · col (1)', '317,6 × 112,5 mm · 0,15 mm', 317.6, 112.5],
  10: ['Papier de recouvrement · col (2)', '277,3 × 112,5 mm · 0,15 mm', 277.3, 112.5],
};
const ROWS = [[4, 3, 5], [6, 9, 10], [7, 8]];
const out = [];
const add = (t) => out.push(t);
const FONT = 'font-family="Inter, \'Segoe UI\', Arial, Helvetica, sans-serif"';
const text = (x, y, t, { size = 10, anchor = 'middle', fill = '#222', weight = 400 } = {}) =>
  add(`<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}" font-weight="${weight}" ${FONT}>${t}</text>`);
const CUT = 'stroke="#d31f1f" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"';
const FOLD = 'stroke="#2b5cff" stroke-width="1" stroke-dasharray="7 4" fill="none"';

add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}">`);
add('<rect width="100%" height="100%" fill="#fff"/>');
add(`<rect x="6" y="6" width="${VW - 12}" height="${VH - 12}" fill="none" stroke="#222" stroke-width="1.2"/>`);
text(40, 48, 'Coffret rigide à couvercle — Plan de découpe (8 pièces à plat)', { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, 'Tracé de coupe, plis et saignée repris du fichier source (PDF), même échelle pour les huit pièces · 184 × 104 × 84 mm · carton gris 2 mm et papier couché 0,15 mm · unité : mm', { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

const GAP = 22, PAD = 12, LAB = 40;
let y = 108;
ROWS.forEach((row) => {
  const cells = row.map((id) => ({ id, d: pages[id], meta: PIECES[id] }));
  const rowH = Math.max(...cells.map((c) => c.meta[3] * S)) + LAB + PAD * 2;
  let x = 50;
  cells.forEach(({ d, meta }) => {
    const w = Math.max(meta[2] * S + PAD * 2, 150);
    add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(rowH)}" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
    text(x + 8, y + 17, meta[0], { size: 11, anchor: 'start', weight: 700, fill: '#14213d' });
    text(x + 8, y + 31, meta[1], { size: 9.5, anchor: 'start', fill: '#555' });
    const tr = `translate(${f(x + PAD)} ${f(y + LAB + PAD)}) scale(${S})`;
    d.bleed.forEach((p) => add(`<path d="${p}" transform="${tr}" fill="none" stroke="#3fae4a" stroke-width="0.9" stroke-linejoin="round"/>`));
    d.cut.forEach((p) => add(`<path d="${p}" transform="${tr}" fill="none" stroke="#d31f1f" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"/>`));
    d.fold.forEach((p) => add(`<path d="${p}" transform="${tr}" fill="none" stroke="#2b5cff" stroke-width="1" stroke-dasharray="7 4"/>`));
    x += w + GAP;
  });
  y += rowH + GAP;
});

// Légende
const lx = 50, ly = y + 22;
add(`<rect x="${lx - 10}" y="${ly - 20}" width="510" height="34" fill="none" stroke="#bbb" stroke-width="0.8"/>`);
text(lx, ly + 2, 'LÉGENDE', { size: 11, anchor: 'start', weight: 700, fill: '#14213d' });
add(`<path d="M${lx + 80} ${ly}h40" ${CUT} fill="none"/>`);
text(lx + 126, ly + 4, 'Trait de coupe', { size: 12, anchor: 'start' });
add(`<path d="M${lx + 250} ${ly}h40" ${FOLD}/>`);
text(lx + 298, ly + 4, 'Pli (rainage)', { size: 12, anchor: 'start' });
add(`<path d="M${lx + 400} ${ly}h40" stroke="#3fae4a" stroke-width="1.2" fill="none"/>`);
text(lx + 446, ly + 4, 'Saignée', { size: 12, anchor: 'start' });

// Notes et caractéristiques
const ny = ly + 46;
text(lx, ny, 'NOTES', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  'Coupe, plis et saignée : repris du fichier source, sans retouche.',
  'Plateau et couvercle : cartons gris à coins fendus, recouverts de leur papier.',
  'Le col (deux bandes de 80 mm) se glisse dans le plateau ; le couvercle le coiffe.',
].forEach((t, i) => text(lx, ny + 22 + i * 20, t, { size: 11.5, anchor: 'start' }));
const ox = 600;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions intérieures', '175,4 (L) × 95,4 (l) × 80 (H) mm'],
  ['Dimensions extérieures', '184,3 (L) × 104,3 (l) × 84,3 (H) mm'],
  ['Dimensions de fabrication', '184 (L) × 104 (l) × 44 (H) mm'],
  ['Épaisseurs', 'Carton gris 2 mm · papier 0,15 mm'],
].forEach(([a, b], i) => {
  text(ox, ny + 22 + i * 18, a, { size: 11, anchor: 'start', fill: '#555' });
  text(ox + 175, ny + 22 + i * 18, b, { size: 11, anchor: 'start', weight: 700 });
});

// Cartouche
const cw = 440, cy = VH - 70, cxx = VW - 40 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy + 26}H${cxx + cw}M${cxx + 240} ${cy}V${cy + 52}M${cxx + 330} ${cy + 26}V${cy + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 22, 'Coffret rigide à couvercle', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 248, cy + 11, 'DOCUMENT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 22, 'Plan de découpe', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 8, cy + 37, 'MODÈLE · UNITÉ', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 48, 'fichier source · mm', { size: 11, anchor: 'start' });
text(cxx + 248, cy + 37, 'INDICE', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 48, 'A', { size: 11, anchor: 'start' });
text(cxx + 338, cy + 37, 'ÉTABLI PAR', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 338, cy + 48, 'PackStudio', { size: 11, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./coffret-couvercle-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/coffret-couvercle-plan.svg', import.meta.url), svg);
console.log('ok', f(ly), f(ny + 22 + 4 * 18));
