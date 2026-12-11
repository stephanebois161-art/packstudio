// Plan de découpe (SVG) de la boîte hexagonale 120,6 × 161,6 mm (modèle 112700), d'après le PDF source « 插口盒变化六边形六边形盒子 ».
// Le tracé de coupe, les plis et la saignée sont ceux du PDF (docs/hexbox-source-paths.json, en mm, face imprimée vers le haut) ; les textes sont traduits en français.
// Mise en page commune à tous les plans du site : titre, légende, notes / caractéristiques, cartouche.
import fs from 'fs';

const src = JSON.parse(fs.readFileSync(new URL('./hexbox-source-paths.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const S = 0.95;
const SW = 743.6, SH = 613.9;
const VW = 1100, VH = 1010;
const X0 = (VW - SW * S) / 2, Y0 = 130;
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
text(40, 48, 'Boîte hexagonale — Plan de découpe (patron à plat)', { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, 'Tracé de coupe, plis et saignée repris du fichier source (PDF, modèle 112700), face imprimée vers le haut · côté 120,6 × hauteur 160,6 mm · carton blanc 0,5 mm · unité : mm', { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

const tr = `translate(${f(X0)} ${Y0}) scale(${S})`;
const k = 1 / S;
add(`<rect x="${f(X0 - 30)}" y="${Y0 - 20}" width="${f(SW * S + 60)}" height="${f(SH * S + 40)}" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
src.bleed.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#3fae4a" stroke-width="${f(0.9 * k)}" stroke-linejoin="round"/>`));
src.cut.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#d31f1f" stroke-width="${f(1.1 * k)}" stroke-linejoin="round" stroke-linecap="round"/>`));
src.fold.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#2b5cff" stroke-width="${f(1 * k)}" stroke-dasharray="${f(7 * k)} ${f(4 * k)}"/>`));

// noms des pièces (coordonnées du PDF en mm)
const P = (x, y) => [X0 + x * S, Y0 + y * S];
const lbl = (x, y, t, o = { size: 11, weight: 700, fill: '#14213d' }) => text(...P(x, y), t, o);
lbl(79, 310, 'PANNEAU 1', { size: 10, weight: 700, fill: '#14213d' });
lbl(199.5, 310, 'PANNEAU 2', { size: 10, weight: 700, fill: '#14213d' });
lbl(319.7, 310, 'PANNEAU 3', { size: 10, weight: 700, fill: '#14213d' });
lbl(440.1, 310, 'PANNEAU 4', { size: 10, weight: 700, fill: '#14213d' });
lbl(560.5, 310, 'PANNEAU 5', { size: 10, weight: 700, fill: '#14213d' });
lbl(680.5, 310, 'PANNEAU 6', { size: 10, weight: 700, fill: '#14213d' });
lbl(440.1, 125, 'COUVERCLE HEXAGONAL');
lbl(440.1, 497, 'FOND HEXAGONAL');
lbl(440.1, 10.5, 'LANGUETTE', { size: 8, fill: '#555' });
lbl(440.1, 607, 'LANGUETTE', { size: 8, fill: '#555' });
{
  const [x, y] = P(11, 308);
  add(`<text x="${f(x)}" y="${f(y)}" font-size="8.5" text-anchor="middle" fill="#14213d" font-weight="700" ${FONT} transform="rotate(-90 ${f(x)} ${f(y)})">PATTE</text>`);
}
[199.5, 319.7, 560.5, 680.5].forEach((x) => {
  lbl(x, 200, 'RABAT', { size: 8.5, fill: '#555' });
  lbl(x, 425, 'RABAT', { size: 8.5, fill: '#555' });
});

// Cotes : hauteur du panneau et côté du hexagone
const hx = X0 + 760 * S, hy0 = Y0 + 226.64 * S, hy1 = Y0 + 387.23 * S;
add(`<g stroke="#555" stroke-width="0.8" fill="none"><path d="M${f(hx - 6)} ${f(hy0)}H${f(hx + 6)}M${f(hx - 6)} ${f(hy1)}H${f(hx + 6)}M${f(hx)} ${f(hy0)}V${f(hy1)}"/></g>`);
add(`<text x="${f(hx + 16)}" y="${f((hy0 + hy1) / 2)}" font-size="12" text-anchor="middle" fill="#333" ${FONT} transform="rotate(90 ${f(hx + 16)} ${f((hy0 + hy1) / 2)})">160,6 mm</text>`);
const ax = X0 + 379.8 * S, bx = X0 + 500.4 * S, ay = Y0 - 4;
add(`<g stroke="#555" stroke-width="0.8" fill="none"><path d="M${f(ax)} ${f(ay - 6)}V${f(ay + 6)}M${f(bx)} ${f(ay - 6)}V${f(ay + 6)}M${f(ax)} ${f(ay)}H${f(bx)}"/></g>`);
text((ax + bx) / 2, ay - 9, '120,6 mm', { size: 12, fill: '#333' });

// Légende
const lx = 60, ly = Y0 + SH * S + 50;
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
  'Six panneaux et une patte de collage forment un prisme hexagonal.',
  'Quatre rabats trapézoïdaux en haut et en bas se replient vers l’intérieur.',
  'Couvercle et fond hexagonaux sur le panneau 4, avec languette à glisser.',
].forEach((t, i) => text(lx, ny + 22 + i * 19, t, { size: 11.5, anchor: 'start' }));
const ox = 640;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions intérieures', '120 (L) × 160 (H) mm'],
  ['Dimensions extérieures', '121 (L) × 162 (H) mm'],
  ['Dimensions de fabrication', '120,6 (L) × 161,6 (H) mm'],
  ['Matière · épaisseur', 'Carton blanc · 0,5 mm'],
  ['Surface développée', '737,6 × 607,9 mm'],
  ['Référence du modèle', '112700'],
].forEach(([a, b], i) => {
  text(ox, ny + 22 + i * 18, a, { size: 11, anchor: 'start', fill: '#555' });
  text(ox + 175, ny + 22 + i * 18, b, { size: 11, anchor: 'start', weight: 700 });
});

// Cartouche
const cw = 440, cy = VH - 70, cxx = VW - 40 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy + 26}H${cxx + cw}M${cxx + 240} ${cy}V${cy + 52}M${cxx + 330} ${cy + 26}V${cy + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 22, 'Boîte hexagonale', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 248, cy + 11, 'DOCUMENT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 22, 'Plan de découpe', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 8, cy + 37, 'MODÈLE · UNITÉ', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 48, '112700 · mm', { size: 11, anchor: 'start' });
text(cxx + 248, cy + 37, 'INDICE', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 48, 'A', { size: 11, anchor: 'start' });
text(cxx + 338, cy + 37, 'ÉTABLI PAR', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 338, cy + 48, 'PackStudio', { size: 11, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./boite-hexagonale-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/boite-hexagonale-plan.svg', import.meta.url), svg);
console.log('ok', f(ny + 22 + 6 * 18));
