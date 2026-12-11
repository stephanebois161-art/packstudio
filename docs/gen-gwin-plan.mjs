// Plan de découpe (SVG) de la boîte pignon à fenêtre et poignée 300 × 150 × 180 mm, d'après le PDF source « 带窗的山形盒 ».
// Tracés (coupe, plis, saignée) et cotes sont ceux du PDF (docs/gwin-page.json, en points PDF) ; les textes chinois sont traduits en français, les chiffres restent ceux du PDF.
// Mise en page commune à tous les plans du site : titre, légende, notes / caractéristiques, cartouche.
import fs from 'fs';

const pg = JSON.parse(fs.readFileSync(new URL('./gwin-page.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const VW = 1100, VH = 930;
const XMIN = 94, XMAX = 2958, YMIN = 122, YMAX = 1575; // emprise du dessin dans le PDF (cotes comprises)
const S = 1000 / (XMAX - XMIN);
const X0 = 50, Y0 = 112;
const DH = (YMAX - YMIN) * S;
const tx = X0 - S * XMIN, ty = Y0 + S * YMAX;
const px = (x) => tx + S * x, py = (y) => ty - S * y;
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
text(40, 48, 'Boîte pignon à fenêtre et poignée — Plan de découpe (patron à plat)', { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, 'Tracé de coupe, plis, saignée et cotes repris du fichier source (PDF) · 300 × 150 × 180 mm · carton blanc 0,5 mm · unité : mm', { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

add(`<rect x="${X0 - 6}" y="${Y0 - 6}" width="${f(1000 + 12)}" height="${f(DH + 12)}" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
const k = 1 / S; // épaisseurs de trait exprimées dans le repère du PDF
add(`<g transform="matrix(${S} 0 0 ${-S} ${tx} ${ty})" fill="none" stroke-linejoin="round" stroke-linecap="round">`);
pg.bleed.forEach((d) => add(`<path d="${d}" stroke="#3fae4a" stroke-width="${f(0.9 * k)}"/>`));
pg.cut.forEach((d) => add(`<path d="${d}" stroke="#d31f1f" stroke-width="${f(1.1 * k)}"/>`));
pg.fold.forEach((d) => add(`<path d="${d}" stroke="#2b5cff" stroke-width="${f(1 * k)}" stroke-dasharray="${f(7 * k)} ${f(4 * k)}"/>`));
pg.dim.forEach((d) => add(`<path d="${d}" stroke="#555" stroke-width="${f(0.8 * k)}"/>`));
pg.fills.forEach((p) => add(`<path d="M${p.map(([x, y]) => `${x} ${y}`).join('L')}Z" fill="#555" stroke="none"/>`));
add('</g>');
// cotes principales (textes du PDF, chiffres inchangés)
pg.text.filter((l) => l.y < 400 && /^\d+(\.\d+)? mm$/.test(l.s)).forEach((l) => text(px(l.x) + 20, py(l.y) - 3, l.s, { size: 12, fill: '#333', weight: 700 }));

// Légende
const lx = 50, ly = 668;
add(`<rect x="${lx - 10}" y="${ly - 20}" width="510" height="34" fill="none" stroke="#bbb" stroke-width="0.8"/>`);
text(lx, ly + 2, 'LÉGENDE', { size: 11, anchor: 'start', weight: 700, fill: '#14213d' });
add(`<path d="M${lx + 80} ${ly}h40" ${CUT} fill="none"/>`);
text(lx + 126, ly + 4, 'Trait de coupe', { size: 12, anchor: 'start' });
add(`<path d="M${lx + 250} ${ly}h40" ${FOLD}/>`);
text(lx + 298, ly + 4, 'Pli (rainage)', { size: 12, anchor: 'start' });
add(`<path d="M${lx + 400} ${ly}h40" stroke="#3fae4a" stroke-width="1.2" fill="none"/>`);
text(lx + 446, ly + 4, 'Saignée', { size: 12, anchor: 'start' });

// Notes et caractéristiques
const ny = 712;
text(lx, ny, 'NOTES', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  'Coupe, plis et saignée : repris du fichier source, sans retouche.',
  'Quatre faces de 300 / 150 mm, fenêtre arrondie sur la grande face avant, patte de collage à gauche.',
  'Épaules inclinées, poignée à encoche digitale et pignons à fente sur les petites faces.',
].forEach((t, i) => text(lx, ny + 22 + i * 20, t, { size: 11.5, anchor: 'start' }));
const ox = 560;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions intérieures', '299,4 (L) × 149,4 (l) × 179,4 (H) mm'],
  ['Dimensions extérieures', '300,4 (L) × 150,4 (l) × 180,9 (H) mm'],
  ['Dimensions de fabrication', '300 (L) × 150 (l) × 180 (H) mm'],
  ['Matière · épaisseur', 'Carton blanc · 0,5 mm'],
  ['Surface développée', '944,5 × 446,6 mm'],
  ['Référence du modèle', '112290'],
].forEach(([a, b], i) => {
  text(ox, ny + 22 + i * 18, a, { size: 11, anchor: 'start', fill: '#555' });
  text(ox + 175, ny + 22 + i * 18, b, { size: 11, anchor: 'start', weight: 700 });
});

// Cartouche
const cw = 440, cy = VH - 70, cxx = VW - 40 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy + 26}H${cxx + cw}M${cxx + 240} ${cy}V${cy + 52}M${cxx + 330} ${cy + 26}V${cy + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 22, 'Boîte pignon à fenêtre et poignée', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 248, cy + 11, 'DOCUMENT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 22, 'Plan de découpe', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 8, cy + 37, 'MODÈLE · UNITÉ', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 48, '112290 · mm', { size: 11, anchor: 'start' });
text(cxx + 248, cy + 37, 'INDICE', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 48, 'A', { size: 11, anchor: 'start' });
text(cxx + 338, cy + 37, 'ÉTABLI PAR', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 338, cy + 48, 'PackStudio', { size: 11, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./boite-pignon-fenetre-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/boite-pignon-fenetre-plan.svg', import.meta.url), svg);
console.log('ok', f(DH));
