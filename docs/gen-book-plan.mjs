// Plan de découpe (SVG) du coffret livre rigide 180,3 × 100,3 × 40,15 mm, d'après les sept pages du PDF source « 书盒奢华盒硬盒 360101 ».
// Les tracés (coupe, plis) viennent du PDF (docs/book-pages.json, en mm), à la même échelle pour les sept pièces ; les titres et caractéristiques sont ceux du PDF, traduits en français.
// Dans le PDF : coupe = trait bleu foncé, pli = trait rouge, saignée = trait vert (papier seulement) ; sur le plan du site : coupe rouge, pli bleu en pointillés, saignée verte (à 1 mm de la coupe, trait de 0,9, comme sur les autres plans).
// Mise en page commune à tous les plans du site : titre, légende, notes / caractéristiques, cartouche.
import fs from 'fs';

const pages = JSON.parse(fs.readFileSync(new URL('./book-pages.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const VW = 1100, VH = 1180;
const S = 1;
const PIECES = {
  2: ['Papier extérieur · couvercle', '241,3 × 321,8 mm · 0,15 mm', 241.3, 321.8],
  7: ['Carton gris · coque du couvercle', '186,3 × 252,8 mm · 2 mm', 186.3, 252.8],
  6: ['Carton gris · boîte intérieure', '260,6 × 180,6 mm · 2 mm', 260.6, 180.6],
  4: ['Papier · boîte intérieure', '413 × 105,5 mm · 0,15 mm', 413, 105.5],
  1: ['Papier intérieur · couvercle', '182,3 × 121,3 mm · 0,15 mm', 182.3, 121.3],
  3: ['Papier · bande de couture', '177 × 59,6 mm · 0,15 mm', 177, 59.6],
  5: ['Papier · boîte int. (intérieur)', '175,3 × 95,3 mm · 0,15 mm', 175.3, 95.3],
};
const ROWS = [[2, 7, 6], [4, 1, 3], [5]];
const BLEED_OFFSET = 1; // mm entre la coupe et la saignée
const BLEED_W = 0.9; // épaisseur du trait de saignée
const out = [];
const defs = [];
const add = (t) => out.push(t);
const FONT = 'font-family="Inter, \'Segoe UI\', Arial, Helvetica, sans-serif"';
const text = (x, y, t, { size = 10, anchor = 'middle', fill = '#222', weight = 400 } = {}) =>
  add(`<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}" font-weight="${weight}" ${FONT}>${t}</text>`);
const CUT = 'stroke="#d31f1f" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"';
const FOLD = 'stroke="#2b5cff" stroke-width="1" stroke-dasharray="7 4" fill="none"';
// contour extérieur de la pièce (premier sous-chemin de la coupe), fermé
const outline = (d) => {
  const first = d.split(/(?=M)/)[0].trim();
  return /Z\s*$/i.test(first) ? first : first + 'Z';
};

add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}">`);
add('<rect width="100%" height="100%" fill="#fff"/>');
add(`<rect x="6" y="6" width="${VW - 12}" height="${VH - 12}" fill="none" stroke="#222" stroke-width="1.2"/>`);
text(40, 48, 'Coffret livre rigide — Plan de découpe (7 pièces à plat)', { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, 'Tracé de coupe et plis repris du fichier source (PDF), même échelle pour les sept pièces · 180,3 × 100,3 × 40,15 mm · unité : mm', { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

const GAP = 22, PAD = 12, LAB = 40;
let y = 108;
ROWS.forEach((row) => {
  const cells = row.map((id) => ({ id, d: pages[id], meta: PIECES[id] }));
  const rowH = Math.max(...cells.map((c) => c.meta[3] * S)) + LAB + PAD * 2;
  let x = 50;
  cells.forEach(({ id, d, meta }) => {
    const w = Math.max(meta[2] * S + PAD * 2, 150);
    add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(rowH)}" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
    text(x + 8, y + 17, meta[0], { size: 11, anchor: 'start', weight: 700, fill: '#14213d' });
    text(x + 8, y + 31, meta[1], { size: 9.5, anchor: 'start', fill: '#555' });
    const tr = `translate(${f(x + PAD)} ${f(y + LAB + PAD)}) scale(${S})`;
    // saignée : anneau vert autour du contour, à BLEED_OFFSET de la coupe (masque : on ne garde que la couronne)
    const o = outline(d.cut[0]);
    defs.push(`<mask id="bm${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}"><rect width="${VW}" height="${VH}" fill="#fff"/><path transform="${tr}" d="${o}" fill="#000" stroke="#000" stroke-width="${f(2 * (BLEED_OFFSET - BLEED_W / 2))}" stroke-linejoin="round"/></mask>`);
    add(`<g mask="url(#bm${id})" fill="none" stroke-linejoin="round"><path transform="${tr}" d="${o}" stroke="#3fae4a" stroke-width="${f(2 * (BLEED_OFFSET + BLEED_W / 2))}"/></g>`);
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
  'Coupe et plis : repris du fichier source, sans retouche. Saignée ajoutée à 1 mm de la coupe.',
  'Coque du couvercle et boîte intérieure : cartons gris de 2 mm, recouverts de papier couché.',
  'Les pièces en papier (couvercle, couture, boîte intérieure) se collent sur les cartons.',
].forEach((t, i) => text(lx, ny + 22 + i * 20, t, { size: 11.5, anchor: 'start' }));
const ox = 600;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions intérieures', '176 (L) × 96 (l) × 38 (H) mm'],
  ['Dimensions extérieures', '186,6 (L) × 106,6 (l) × 46,45 (H) mm'],
  ['Dimensions de fabrication', '180,3 (L) × 100,3 (l) × 40,15 (H) mm'],
  ['Matière · épaisseur', 'Carton gris 2 mm · papier couché 157 g 0,15 mm'],
  ['Référence du modèle', '360101'],
].forEach(([a, b], i) => {
  text(ox, ny + 22 + i * 18, a, { size: 11, anchor: 'start', fill: '#555' });
  text(ox + 175, ny + 22 + i * 18, b, { size: 11, anchor: 'start', weight: 700 });
});

// Cartouche
const cw = 440, cy = VH - 70, cxx = VW - 40 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy + 26}H${cxx + cw}M${cxx + 240} ${cy}V${cy + 52}M${cxx + 330} ${cy + 26}V${cy + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 22, 'Coffret livre rigide', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 248, cy + 11, 'DOCUMENT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 22, 'Plan de découpe', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 8, cy + 37, 'MODÈLE · UNITÉ', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 48, '360101 · mm', { size: 11, anchor: 'start' });
text(cxx + 248, cy + 37, 'INDICE', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 48, 'B', { size: 11, anchor: 'start' });
text(cxx + 338, cy + 37, 'ÉTABLI PAR', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 338, cy + 48, 'PackStudio', { size: 11, anchor: 'start' });
add('</svg>');

// les masques de saignée viennent juste après l'ouverture du svg
out.splice(1, 0, `<defs>${defs.join('')}</defs>`);
const svg = out.join('\n');
fs.writeFileSync(new URL('./book-box-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/coffret-livre-plan.svg', import.meta.url), svg);
console.log('ok', f(ly), f(ny + 22 + 5 * 18));
