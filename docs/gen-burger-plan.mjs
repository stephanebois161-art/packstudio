// Plan de découpe (SVG) de la boîte hamburger 95,6 × 103,6 × 65,6 mm, d'après le PDF source « 汉堡盒快餐纸质158130 ».
// Le tracé de coupe, les plis et la saignée sont ceux du PDF (docs/burger-source-paths.json, en mm, face imprimée vers le haut).
import fs from 'fs';

const src = JSON.parse(fs.readFileSync(new URL('./burger-source-paths.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const X0 = 130, Y0 = 120, S = 1.6;
const SW = 171.2, SH = 389.2
const VW = 1200, VH = 860;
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
text(40, 48, 'Boîte hamburger à couvercle — Plan de découpe (patron à plat)', { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, 'Tracé de coupe, plis et saignée repris du fichier source (PDF), face imprimée vers le haut · 95,6 × 103,6 × 65,6 mm · unité : mm', { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

const tr = `translate(${X0} ${Y0}) scale(${S})`;
add(`<rect x="${X0}" y="${Y0}" width="${SW*S}" height="${SH*S}" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
// trait de saignée (vert), 5 mm autour de la coupe
src.bleed.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#3fae4a" stroke-width="0.9" stroke-linejoin="round"/>`));
src.cut.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" ${CUT}/>`));
src.fold.forEach((d) => {
  const dots = [...d.matchAll(/M([\d.]+) ([\d.]+)L\1 \2(?=M|$)/g)];
  const lines = d.replace(/M([\d.]+) ([\d.]+)L\1 \2(?=M|$)/g, '');
  if (lines) add(`<path d="${lines}" transform="${tr}" ${FOLD}/>`);
  dots.forEach((m) => add(`<circle cx="${f(+m[1] + X0)}" cy="${f(+m[2] + Y0)}" r="1.4" fill="none" stroke="#d31f1f" stroke-width="0.7"/>`));
});

// Cotes générales
const bx = X0, bxe = X0 + SW * S, by = Y0 + SH * S + 22;
add(`<g stroke="#555" stroke-width="0.8" fill="none"><path d="M${bx} ${by - 6}V${by + 6}M${bxe} ${by - 6}V${by + 6}M${bx} ${by}H${bxe}"/></g>`);
text((bx + bxe) / 2, by + 18, 'Largeur à plat 171 mm', { size: 12, fill: '#333' });
const vx = X0 - 22;
add(`<g stroke="#555" stroke-width="0.8" fill="none"><path d="M${vx - 6} ${Y0}H${vx + 6}M${vx - 6} ${Y0 + SH * S}H${vx + 6}M${vx} ${Y0}V${Y0 + SH * S}"/></g>`);
add(`<text x="${vx - 8}" y="${Y0 + SH * S / 2}" font-size="12" text-anchor="middle" fill="#333" ${FONT} transform="rotate(-90 ${vx - 8} ${Y0 + SH * S / 2})">Hauteur à plat 389 mm</text>`);

// Légende
const lx = 560, ly = 160;
add(`<rect x="${lx - 10}" y="${ly - 20}" width="590" height="34" fill="none" stroke="#bbb" stroke-width="0.8"/>`);
text(lx, ly + 2, 'LÉGENDE', { size: 11, anchor: 'start', weight: 700, fill: '#14213d' });
add(`<path d="M${lx + 90} ${ly}h40" ${CUT} fill="none"/>`);
text(lx + 146, ly + 4, 'Trait de coupe (couteau)', { size: 12, anchor: 'start' });
add(`<path d="M${lx + 310} ${ly}h40" ${FOLD}/>`);
text(lx + 358, ly + 4, 'Pli (rainage)', { size: 12, anchor: 'start' });
add(`<path d="M${lx + 450} ${ly}h40" stroke="#3fae4a" stroke-width="1.2" fill="none"/>`);
text(lx + 498, ly + 4, 'Saignée', { size: 12, anchor: 'start' });

// Notes et caractéristiques
const ny = 260;
text(lx, ny, 'NOTES', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  "Coupe, plis et saignée : repris du fichier source, sans retouche.",
  "Fond : base 95,6 × 103,6 mm, parois de 32,8 mm ; couvercle : dessus 95,6 × 108,6 mm, parois de 32,8 mm.",
  "Les parois avant et arrière ont des plis diagonaux : leurs ailettes de coin se replient contre les côtés.",
  "Les parois penchent vers l’extérieur (environ 14°), la boîte est la plus large au pli du milieu.",
  "Couvercle relié au fond par la paroi arrière ; languette du fond dans la fente de la paroi avant.",
].forEach((t, i) => text(lx, ny + 22 + i * 20, t, { size: 11.5, anchor: 'start' }));
const oy = 420;
text(lx, oy, 'CARACTÉRISTIQUES (source PDF)', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions', '95,6 × 103,6 × 65,6 mm'],
  ['Parois fond · couvercle', '32,8 mm · 32,8 mm'],
  ['Matière · épaisseur', 'non précisées dans le fichier'],
  ['Surface du patron', '171 × 389 mm'],
].forEach(([k, v], i) => {
  text(lx, oy + 22 + i * 20, k, { size: 11, anchor: 'start', fill: '#555' });
  text(lx + 190, oy + 22 + i * 20, v, { size: 11, anchor: 'start', weight: 700 });
});

// Cartouche
const cw = 440, cy = VH - 70, cxx = VW - 40 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy + 26}H${cxx + cw}M${cxx + 240} ${cy}V${cy + 52}M${cxx + 330} ${cy + 26}V${cy + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 22, 'Boîte hamburger', { size: 12, anchor: 'start', weight: 700 });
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
fs.writeFileSync(new URL('./boite-burger-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/boite-burger-plan.svg', import.meta.url), svg);
console.log('ok');
