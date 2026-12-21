// Plan de découpe (SVG) du coffret rigide à rabat 254 × 200 × 100 mm, d'après les onze pages du PDF source « 翻盖式豪华硬盒 254×200×100 mm » (modèle 360130).
// Les tracés (coupe, plis) viennent du PDF (docs/rabat-pages.json, en mm), à la même échelle pour les onze pièces ; les titres et caractéristiques sont ceux du PDF, traduits en français.
// Dans le PDF : coupe = trait bleu foncé, pli = trait rouge, saignée = trait vert (papier seulement) ; sur le plan du site : coupe rouge, pli bleu en pointillés, saignée verte (à 1 mm de la coupe, trait de 0,9, comme sur les autres plans).
// Mise en page commune à tous les plans du site : titre, légende, notes / caractéristiques, cartouche.
import fs from 'fs';

const pages = JSON.parse(fs.readFileSync(new URL('./rabat-pages.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const VW = 1600, VH = 1230;
const S = 1;
const PIECES = {
  3: ['Papier central · extérieur', '299,5 × 767,5 mm · 0,15 mm', 299.5, 767.5],
  4: ['Carton gris · plaque articulée', '259,5 × 727,5 mm', 259.5, 727.5],
  11: ['Papier central · intérieur', '255,5 × 723,5 mm · 0,15 mm', 255.5, 723.5],
  1: ['Papier côté droit', '244 × 452 mm · 0,15 mm', 244, 452],
  2: ['Papier côté gauche', '244 × 452 mm · 0,15 mm', 244, 452],
  7: ['Carton gris · plaque', '100 × 200 mm', 100, 200],
  10: ['Carton gris · plaque', '100 × 200 mm', 100, 200],
  5: ['Carton gris · carré', '97 × 97 mm', 97, 97],
  6: ['Carton gris · carré', '97 × 97 mm', 97, 97],
  8: ['Carton gris · carré', '97 × 97 mm', 97, 97],
  9: ['Carton gris · carré', '97 × 97 mm', 97, 97],
};
const ROWS = [[3, 4, 11], [1, 2, 7, 10], [5, 6, 8, 9]];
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
text(40, 48, 'Coffret rigide à rabat — Plan de découpe (11 pièces à plat)', { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, 'Tracé de coupe et plis repris du fichier source (PDF), même échelle pour les onze pièces · 254 × 200 × 100 mm · unité : mm', { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

const GAP = 22, PAD = 12, LAB = 40;
// mise en page serrée : les trois grandes pièces à gauche, les papiers latéraux, les plaques et les carrés à droite (plan plus compact, donc plus grand une fois affiché à la taille de l'écran)
const PLACE = [[3, 50, 108], [4, 396, 108], [11, 702, 108], [1, 1004, 108], [2, 1294, 108], [7, 1004, 646], [10, 1150, 646], [5, 1004, 932], [6, 1147, 932], [8, 1290, 932], [9, 1433, 932]];
let y = 960; // les légendes et notes viennent sous le bloc de gauche
PLACE.forEach(([id, x, y]) => {
  const cells = [{ id, d: pages[id], meta: PIECES[id] }];
  const rowH = cells[0].meta[3] * S + LAB + PAD * 2;
  cells.forEach(({ id, d, meta }) => {
    const w = Math.max(meta[2] * S + PAD * 2, 121);
    add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(rowH)}" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
    text(x + 8, y + 17, meta[0], { size: 11, anchor: 'start', weight: 700, fill: '#14213d' });
    text(x + 8, y + 31, meta[1], { size: 9.5, anchor: 'start', fill: '#555' });
    const tr = `translate(${f(x + PAD)} ${f(y + LAB + PAD)}) scale(${S})`;
    // saignée (pièces en papier seulement, comme dans le PDF) : anneau vert autour du contour, à BLEED_OFFSET de la coupe (masque : on ne garde que la couronne)
    if (d.bleed.length) {
      const o = outline(d.cut[0]);
      defs.push(`<mask id="bm${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}"><rect width="${VW}" height="${VH}" fill="#fff"/><path transform="${tr}" d="${o}" fill="#000" stroke="#000" stroke-width="${f(2 * (BLEED_OFFSET - BLEED_W / 2))}" stroke-linejoin="round"/></mask>`);
      add(`<g mask="url(#bm${id})" fill="none" stroke-linejoin="round"><path transform="${tr}" d="${o}" stroke="#3fae4a" stroke-width="${f(2 * (BLEED_OFFSET + BLEED_W / 2))}"/></g>`);
    }
    d.cut.forEach((p) => add(`<path d="${p}" transform="${tr}" fill="none" stroke="#d31f1f" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"/>`));
    d.fold.forEach((p) => add(`<path d="${p}" transform="${tr}" fill="none" stroke="#2b5cff" stroke-width="1" stroke-dasharray="7 4"/>`));
  });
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
  'Coupe et plis : repris du fichier source, sans retouche. Saignée ajoutée à 1 mm de la coupe (pièces en papier).',
  'Plaque articulée et plaques en carton gris : cartons rigides recouverts de papier couché.',
  'Les pièces en papier (côtés, central extérieur et intérieur) se collent sur les cartons.',
].forEach((t, i) => text(lx, ny + 22 + i * 20, t, { size: 11.5, anchor: 'start' }));
const ox = 760;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions intérieures', '250 (L) × 200 (l) × 100 (H) mm'],
  ['Dimensions extérieures', '258 (L) × 204 (l) × 104 (H) mm'],
  ['Dimensions de fabrication', '254 (L) × 200 (l) × 100 (H) mm'],
  ['Matière · épaisseur', 'Papier couché 157 g · 0,15 mm'],
  ['Surface dépliée', '244 × 452 mm'],
  ['Référence du modèle', '360130'],
].forEach(([a, b], i) => {
  text(ox, ny + 22 + i * 18, a, { size: 11, anchor: 'start', fill: '#555' });
  text(ox + 175, ny + 22 + i * 18, b, { size: 11, anchor: 'start', weight: 700 });
});

// Cartouche
const cw = 440, cy = VH - 70, cxx = VW - 40 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy + 26}H${cxx + cw}M${cxx + 240} ${cy}V${cy + 52}M${cxx + 330} ${cy + 26}V${cy + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 22, 'Coffret rigide à rabat', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 248, cy + 11, 'DOCUMENT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 22, 'Plan de découpe', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 8, cy + 37, 'MODÈLE · UNITÉ', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 48, '360130 · mm', { size: 11, anchor: 'start' });
text(cxx + 248, cy + 37, 'INDICE', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 48, 'B', { size: 11, anchor: 'start' });
text(cxx + 338, cy + 37, 'ÉTABLI PAR', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 338, cy + 48, 'PackStudio', { size: 11, anchor: 'start' });
add('</svg>');

// les masques de saignée viennent juste après l'ouverture du svg
out.splice(1, 0, `<defs>${defs.join('')}</defs>`);
const svg = out.join('\n');
fs.writeFileSync(new URL('./rabat-box-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/coffret-rigide-rabat-plan.svg', import.meta.url), svg);
console.log('ok', f(ly), f(ny + 22 + 6 * 18), 'VH', VH);
