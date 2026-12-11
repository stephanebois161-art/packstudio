// Plan de découpe (SVG) du coffret à bijoux 130 × 100 × 45 mm, d'après les sept pages du PDF source « 奢华珠宝礼盒 ».
// Les tracés (coupe, plis, saignée, fentes) viennent du PDF (docs/jewel-pages.json, en points PDF), à une échelle commune pour les sept pièces ;
// les titres et caractéristiques sont ceux du PDF, traduits en français. Mise en page commune à tous les plans du site : titre, légende, notes / caractéristiques, cartouche.
import fs from 'fs';

const pages = JSON.parse(fs.readFileSync(new URL('./jewel-pages.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const VW = 1100, VH = 1020;
const S = 0.34;
const nums = (d) => [...d.matchAll(/-?\d+\.?\d*/g)].map((m) => +m[0]);
const bbox = (pg) => {
  let a = [1e9, 1e9, -1e9, -1e9];
  [...pg.cut, ...pg.fold, ...pg.bleed].forEach((d) => {
    const n = nums(d);
    for (let k = 0; k + 1 < n.length; k += 2) a = [Math.min(a[0], n[k]), Math.min(a[1], n[k + 1]), Math.max(a[2], n[k]), Math.max(a[3], n[k + 1])];
  });
  pg.rects.forEach((r) => (a = [Math.min(a[0], r.x), Math.min(a[1], r.y), Math.max(a[2], r.x + r.w), Math.max(a[3], r.y + r.h)]));
  return a;
};
// ids des pages du PDF : 3 papier intérieur, 4 carton gris intérieur, 5 papier extérieur, 6 / 7 papiers de liaison, 8 carton gris extérieur, 9 fond extérieur
const PIECES = {
  5: ['Papier de surface · boîte extérieure', '407,1 × 237,6 mm'],
  3: ['Papier de surface · boîte intérieure', '256,5 × 226,5 mm'],
  6: ['Papier de liaison (droite)', '33,4 × 105,6 mm'],
  7: ['Papier de liaison (gauche)', '33,4 × 105,6 mm'],
  8: ['Carton gris · boîte extérieure', '232,2 × 240,5 mm'],
  4: ['Carton gris · boîte intérieure', '220 × 190 mm'],
  9: ['Fond · boîte extérieure', '131,4 × 105,1 mm'],
};
const ROWS = [[5, 3, 6, 7], [8, 4, 9]];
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
text(40, 48, 'Coffret à bijoux — Plan de découpe (7 pièces à plat)', { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, 'Tracé de coupe, plis et saignée repris du fichier source (PDF), même échelle pour les sept pièces · 130 × 100 × 45 mm · papier couché 157 g · unité : mm', { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

const GAP = 22, PAD = 12, LAB = 40;
let y = 108;
ROWS.forEach((row) => {
  const cells = row.map((id) => {
    const pg = pages.find((p) => p.id === id);
    return { id, pg, bb: bbox(pg) };
  });
  const rowH = Math.max(...cells.map((c) => (c.bb[3] - c.bb[1]) * S)) + LAB + PAD * 2;
  let x = 50;
  cells.forEach(({ pg, bb }) => {
    const w = (bb[2] - bb[0]) * S + PAD * 2;
    const h = (bb[3] - bb[1]) * S;
    const tx = x + PAD - bb[0] * S;
    const ty = y + LAB + PAD + bb[3] * S;
    const title = PIECES[pg.id];
    add(`<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(w, 120))}" height="${f(rowH)}" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
    text(x + 8, y + 17, title[0], { size: 10.5, anchor: 'start', weight: 700, fill: '#14213d' });
    text(x + 8, y + 31, title[1], { size: 9.5, anchor: 'start', fill: '#555' });
    const k = 1 / S;
    add(`<g transform="matrix(${S} 0 0 ${-S} ${f(tx)} ${f(ty)})" fill="none" stroke-linejoin="round" stroke-linecap="round">`);
    pg.bleed.forEach((d) => add(`<path d="${d}" stroke="#3fae4a" stroke-width="${f(0.9 * k)}"/>`));
    pg.cut.forEach((d) => add(`<path d="${d}" stroke="#d31f1f" stroke-width="${f(1.1 * k)}"/>`));
    pg.rects.forEach((q) => add(`<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" stroke="#d31f1f" stroke-width="${f(1.1 * k)}"/>`));
    pg.fold.forEach((d) => add(`<path d="${d}" stroke="#2b5cff" stroke-width="${f(1 * k)}" stroke-dasharray="${f(7 * k)} ${f(4 * k)}"/>`));
    add('</g>');
    x += Math.max(w, 120) + GAP;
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
  'Coffret en deux parties : boîte extérieure et boîte intérieure.',
  'Papier, carton gris et fond pour l’extérieur ; papier et carton gris pour l’intérieur.',
].forEach((t, i) => text(lx, ny + 22 + i * 20, t, { size: 11.5, anchor: 'start' }));
const ox = 560;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions intérieures', '126 (L) × 96 (l) × 43 (H) mm'],
  ['Dimensions extérieures', '134,3 (L) × 104,3 (l) × 49,3 (H) mm'],
  ['Dimensions de fabrication', '130 (L) × 100 (l) × 45 (H) mm'],
  ['Matière · épaisseur', 'Papier couché 157 g · 0,15 mm'],
  ['Référence du modèle', '36208001'],
].forEach(([a, b], i) => {
  text(ox, ny + 22 + i * 18, a, { size: 11, anchor: 'start', fill: '#555' });
  text(ox + 175, ny + 22 + i * 18, b, { size: 11, anchor: 'start', weight: 700 });
});

// Cartouche
const cw = 440, cy = VH - 70, cxx = VW - 40 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy + 26}H${cxx + cw}M${cxx + 240} ${cy}V${cy + 52}M${cxx + 330} ${cy + 26}V${cy + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 22, 'Coffret à bijoux', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 248, cy + 11, 'DOCUMENT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 22, 'Plan de découpe', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 8, cy + 37, 'MODÈLE · UNITÉ', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 48, '36208001 · mm', { size: 11, anchor: 'start' });
text(cxx + 248, cy + 37, 'INDICE', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 48, 'A', { size: 11, anchor: 'start' });
text(cxx + 338, cy + 37, 'ÉTABLI PAR', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 338, cy + 48, 'PackStudio', { size: 11, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./coffret-bijoux-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/coffret-bijoux-plan.svg', import.meta.url), svg);
console.log('ok', f(ly), f(ny + 22 + 5 * 18));
