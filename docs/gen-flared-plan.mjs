// Plan de découpe (SVG) de la boîte évasée à bord festonné 80,6 × 68,6 × 121,1 mm (modèle 110073), d'après le PDF source « 平粘底大开口盒封端自动底 ».
// Le tracé de coupe, les plis et la saignée sont ceux du PDF (docs/flared-source-paths.json, en mm, face imprimée vers le haut) ; les textes sont traduits en français.
// Mise en page commune à tous les plans du site : titre, légende, notes / caractéristiques, cartouche.
import fs from 'fs';

const src = JSON.parse(fs.readFileSync(new URL('./flared-source-paths.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const X0 = 70, Y0 = 130, S = 3;
const SW = 304, SH = 203;
const VW = 1100, VH = 1040;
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
text(40, 48, 'Boîte évasée à bord festonné — Plan de découpe (patron à plat)', { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, 'Tracé de coupe, plis et saignée repris du fichier source (PDF, modèle 110073), face imprimée vers le haut · 80,6 × 68,6 × 121,1 mm · kraft foncé 0,5 mm · unité : mm', { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

const tr = `translate(${X0} ${Y0}) scale(${S})`;
const k = 1 / S;
add(`<rect x="${X0 - 24}" y="${Y0 - 30}" width="${f(SW * S + 48)}" height="${f(SH * S + 60)}" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
src.bleed.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#3fae4a" stroke-width="${f(0.9 * k)}" stroke-linejoin="round"/>`));
src.cut.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#d31f1f" stroke-width="${f(1.1 * k)}" stroke-linejoin="round" stroke-linecap="round"/>`));
src.fold.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#2b5cff" stroke-width="${f(1 * k)}" stroke-dasharray="${f(7 * k)} ${f(4 * k)}"/>`));

// noms des pièces
const lbl = (x, y, t) => text(X0 + x * S, Y0 + y * S, t, { size: 12, weight: 700, fill: '#14213d' });
lbl(53, 70, 'PAROI 1');
lbl(113, 80, 'PAROI 2');
lbl(180, 95, 'PAROI 3');
lbl(247, 118, 'PAROI 4');
text(X0 + 10 * S, Y0 + 65 * S, 'PATTE', { size: 10, weight: 700, fill: '#14213d' });
text(X0 + 53 * S, Y0 + 154 * S, 'RABAT 1', { size: 10, fill: '#555' });
text(X0 + 157 * S, Y0 + 178 * S, 'RABAT 3', { size: 10, fill: '#555' });

// Cotes : largeur du haut de la 1re paroi, hauteur de la 1re paroi
const ax = X0 + 12.74 * S, bx = X0 + 93.34 * S, ay = Y0 - 18;
add(`<g stroke="#555" stroke-width="0.8" fill="none"><path d="M${ax} ${ay - 6}V${ay + 6}M${bx} ${ay - 6}V${ay + 6}M${ax} ${ay}H${bx}"/></g>`);
text((ax + bx) / 2, ay - 8, '80,6 mm', { size: 12, fill: '#333' });
const hx = X0 - 14, hy0 = Y0 + 6 * S, hy1 = Y0 + 127.1 * S;
add(`<g stroke="#555" stroke-width="0.8" fill="none"><path d="M${hx - 6} ${hy0}H${hx + 6}M${hx - 6} ${hy1}H${hx + 6}M${hx} ${hy0}V${hy1}"/></g>`);
add(`<text x="${hx - 8}" y="${(hy0 + hy1) / 2}" font-size="12" text-anchor="middle" fill="#333" ${FONT} transform="rotate(-90 ${hx - 8} ${(hy0 + hy1) / 2})">121,1 mm (hauteur de paroi)</text>`);

// Légende
const lx = 60, ly = 800;
add(`<rect x="${lx - 10}" y="${ly - 20}" width="510" height="34" fill="none" stroke="#bbb" stroke-width="0.8"/>`);
text(lx, ly + 2, 'LÉGENDE', { size: 11, anchor: 'start', weight: 700, fill: '#14213d' });
add(`<path d="M${lx + 80} ${ly}h40" ${CUT} fill="none"/>`);
text(lx + 126, ly + 4, 'Trait de coupe', { size: 12, anchor: 'start' });
add(`<path d="M${lx + 250} ${ly}h40" ${FOLD}/>`);
text(lx + 298, ly + 4, 'Pli (rainage)', { size: 12, anchor: 'start' });
add(`<path d="M${lx + 400} ${ly}h40" stroke="#3fae4a" stroke-width="1.2" fill="none"/>`);
text(lx + 446, ly + 4, 'Saignée', { size: 12, anchor: 'start' });

// Notes et caractéristiques
const ny = 840;
text(lx, ny, 'NOTES', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  'Coupe, plis et saignée : repris du fichier source, sans retouche.',
  'Quatre parois trapézoïdales en éventail, bord haut festonné.',
  'Patte de collage ; fond automatique à quatre rabats.',
].forEach((t, i) => text(lx, ny + 22 + i * 20, t, { size: 11.5, anchor: 'start' }));
const ox = 640;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions intérieures', '80 (L) × 68 (l) × 120 (H) mm'],
  ['Dimensions extérieures', '81 (L) × 69 (l) × 122 (H) mm'],
  ['Dimensions de fabrication', '80,6 (L) × 68,6 (l) × 121,1 (H) mm'],
  ['Matière · épaisseur', 'Kraft foncé · 0,5 mm'],
  ['Surface développée', '303,5 × 203 mm'],
  ['Référence du modèle', '110073'],
].forEach(([a, b], i) => {
  text(ox, ny + 22 + i * 18, a, { size: 11, anchor: 'start', fill: '#555' });
  text(ox + 175, ny + 22 + i * 18, b, { size: 11, anchor: 'start', weight: 700 });
});

// Cartouche
const cw = 440, cy = VH - 70, cxx = VW - 40 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy + 26}H${cxx + cw}M${cxx + 240} ${cy}V${cy + 52}M${cxx + 330} ${cy + 26}V${cy + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 22, 'Boîte évasée à bord festonné', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 248, cy + 11, 'DOCUMENT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 22, 'Plan de découpe', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 8, cy + 37, 'MODÈLE · UNITÉ', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 48, '110073 · mm', { size: 11, anchor: 'start' });
text(cxx + 248, cy + 37, 'INDICE', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 48, 'A', { size: 11, anchor: 'start' });
text(cxx + 338, cy + 37, 'ÉTABLI PAR', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 338, cy + 48, 'PackStudio', { size: 11, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./boite-evasee-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/boite-evasee-plan.svg', import.meta.url), svg);
console.log('ok');
