// Plan de découpe (SVG) du présentoir à trois étages 150 × 100 × 300 mm (modèle 175010), d'après le PDF source « 三层产品展示架 ».
// Le tracé de coupe, les plis et la saignée sont ceux du PDF (docs/tiers-source-paths.json, en mm, face imprimée vers le haut) ; les textes sont traduits en français.
// Mise en page commune à tous les plans du site : titre, légende, notes / caractéristiques, cartouche.
import fs from 'fs';

const src = JSON.parse(fs.readFileSync(new URL('./tiers-source-paths.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const X0 = 70, Y0 = 140, S = 1.05;
const SW = 509, SH = 584;
const VW = 1100, VH = 860;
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
text(40, 48, 'Présentoir à trois étages — Plan de découpe (patron à plat)', { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, 'Tracé de coupe, plis et saignée repris du fichier source (PDF, modèle 175010), face imprimée vers le haut · 150 × 100 × 300 mm · carton ondulé E 1,5 mm · unité : mm', { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

const tr = `translate(${X0} ${Y0}) scale(${S})`;
const k = 1 / S;
add(`<rect x="${X0 - 30}" y="${Y0 - 40}" width="${f(SW * S + 60)}" height="${f(SH * S + 70)}" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
src.bleed.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#3fae4a" stroke-width="${f(0.9 * k)}" stroke-linejoin="round"/>`));
src.cut.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#d31f1f" stroke-width="${f(1.1 * k)}" stroke-linejoin="round" stroke-linecap="round"/>`));
src.fold.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#2b5cff" stroke-width="${f(1 * k)}" stroke-dasharray="${f(7 * k)} ${f(4 * k)}"/>`));

// noms des pièces (coordonnées du PDF en mm)
const P = (x, y) => [X0 + x * S, Y0 + y * S];
const lbl = (x, y, t, o = { size: 12, weight: 700, fill: '#14213d' }) => text(...P(x, y), t, o);
lbl(80, 42, 'RABAT DU HAUT', { size: 10, weight: 700, fill: '#14213d' });
lbl(80, 300, 'DOS');
lbl(205, 380, 'FLANC');
lbl(455, 380, 'FLANC');
lbl(330, 177, 'LISERÉ', { size: 9, weight: 700, fill: '#14213d' });
lbl(330, 310, 'LISERÉ', { size: 9, weight: 700, fill: '#14213d' });
lbl(330, 443, 'LISERÉ', { size: 9, weight: 700, fill: '#14213d' });
lbl(330, 243, 'TABLETTE 1', { size: 10, fill: '#555' });
lbl(330, 377, 'TABLETTE 2', { size: 10, fill: '#555' });
lbl(330, 510, 'GRAND RABAT DU FOND', { size: 10, fill: '#555' });
lbl(330, 570, 'LANGUETTE', { size: 8, fill: '#555' });
lbl(205, 495, 'RABAT', { size: 9, fill: '#555' });
lbl(455, 495, 'RABAT', { size: 9, fill: '#555' });
{
  const [x, y] = P(-3, 310);
  add(`<text x="${f(x)}" y="${f(y)}" font-size="9" text-anchor="middle" fill="#14213d" font-weight="700" ${FONT} transform="rotate(-90 ${f(x)} ${f(y)})">PATTE</text>`);
}

// Cotes : largeur du dos, hauteur de la façade
const ax = X0 + 5 * S, bx = X0 + 155 * S, ay = Y0 - 14;
add(`<g stroke="#555" stroke-width="0.8" fill="none"><path d="M${f(ax)} ${f(ay - 6)}V${f(ay + 6)}M${f(bx)} ${f(ay - 6)}V${f(ay + 6)}M${f(ax)} ${f(ay)}H${f(bx)}"/></g>`);
text((ax + bx) / 2, ay - 9, '150 mm', { size: 12, fill: '#333' });
const hx = X0 + 515 * S, hy0 = Y0 + 160 * S, hy1 = Y0 + 460 * S;
add(`<g stroke="#555" stroke-width="0.8" fill="none"><path d="M${f(hx - 6)} ${f(hy0)}H${f(hx + 6)}M${f(hx - 6)} ${f(hy1)}H${f(hx + 6)}M${f(hx)} ${f(hy0)}V${f(hy1)}"/></g>`);
add(`<text x="${f(hx + 16)}" y="${f((hy0 + hy1) / 2)}" font-size="12" text-anchor="middle" fill="#333" ${FONT} transform="rotate(90 ${f(hx + 16)} ${f((hy0 + hy1) / 2)})">300 mm</text>`);

// Colonne de droite : légende, notes, caractéristiques
const cx = 700;
add(`<rect x="${cx - 10}" y="${Y0 - 30}" width="360" height="82" fill="none" stroke="#bbb" stroke-width="0.8"/>`);
text(cx, Y0 - 12, 'LÉGENDE', { size: 11, anchor: 'start', weight: 700, fill: '#14213d' });
add(`<path d="M${cx} ${Y0 + 8}h40" ${CUT} fill="none"/>`);
text(cx + 50, Y0 + 12, 'Trait de coupe', { size: 12, anchor: 'start' });
add(`<path d="M${cx} ${Y0 + 28}h40" ${FOLD}/>`);
text(cx + 50, Y0 + 32, 'Pli (rainage)', { size: 12, anchor: 'start' });
add(`<path d="M${cx + 190} ${Y0 + 8}h40" stroke="#3fae4a" stroke-width="1.2" fill="none"/>`);
text(cx + 238, Y0 + 12, 'Saignée', { size: 12, anchor: 'start' });

const ny = Y0 + 110;
text(cx, ny, 'NOTES', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  'Coupe, plis et saignée : repris du fichier source, sans retouche.',
  'Manchon collé : dos, deux flancs, façade et patte de collage.',
  'Le dos se prolonge par un rabat plié en double pli (180°).',
  'Trois liserés en façade ; deux tablettes pendent sous les deux',
  'premiers, soutenues par des goussets découpés dans les flancs.',
  'Fond : rabats des flancs, grand rabat avant et languette.',
].forEach((t, i) => text(cx, ny + 22 + i * 19, t, { size: 11.5, anchor: 'start' }));

const oy = ny + 170;
text(cx, oy, 'CARACTÉRISTIQUES (source PDF)', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions de fabrication', '150 (L) × 100 (l) × 300 (H) mm'],
  ['Matière', 'Carton ondulé E (3 couches)'],
  ['Épaisseur', '1,5 mm'],
  ['Surface développée', '515 × 574 mm'],
  ['Référence du modèle', '175010'],
].forEach(([a, b], i) => {
  text(cx, oy + 22 + i * 19, a, { size: 11, anchor: 'start', fill: '#555' });
  text(cx + 165, oy + 22 + i * 19, b, { size: 11, anchor: 'start', weight: 700 });
});

// Cartouche
const cw = 440, cy = VH - 70, cxx = VW - 40 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy + 26}H${cxx + cw}M${cxx + 240} ${cy}V${cy + 52}M${cxx + 330} ${cy + 26}V${cy + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 22, 'Présentoir à trois étages', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 248, cy + 11, 'DOCUMENT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 22, 'Plan de découpe', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 8, cy + 37, 'MODÈLE · UNITÉ', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 48, '175010 · mm', { size: 11, anchor: 'start' });
text(cxx + 248, cy + 37, 'INDICE', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 48, 'A', { size: 11, anchor: 'start' });
text(cxx + 338, cy + 37, 'ÉTABLI PAR', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 338, cy + 48, 'PackStudio', { size: 11, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./presentoir-etages-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/presentoir-etages-plan.svg', import.meta.url), svg);
console.log('ok');
