// Plan de découpe (SVG) du présentoir d'emballage 300 × 200 × 300 mm, d'après le PDF source « 展示盒包装 » (modèle 175310) : une seule pièce, 1000 × 707,5 mm.
// Les tracés (coupe, plis, fentes) viennent du PDF (docs/presentoir-pages.json, en mm) sans retouche ; la saignée est ajoutée à 1 mm de la coupe (trait de 0,9), comme sur les autres plans.
// Dans le PDF : coupe = trait bleu foncé, pli = trait rouge ; sur le plan du site : coupe rouge, pli bleu en pointillés, saignée verte.
import fs from 'fs';

const d = JSON.parse(fs.readFileSync(new URL('./presentoir-pages.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const VW = 1100, VH = 1260;
const S = 1;
const PW = 1000, PH = 707.5;
const BLEED_OFFSET = 1;
const BLEED_W = 0.9;
const out = [];
const defs = [];
const add = (t) => out.push(t);
const FONT = 'font-family="Inter, \'Segoe UI\', Arial, Helvetica, sans-serif"';
const text = (x, y, t, { size = 10, anchor = 'middle', fill = '#222', weight = 400 } = {}) =>
  add(`<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}" font-weight="${weight}" ${FONT}>${t}</text>`);
const CUT = 'stroke="#d31f1f" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"';
const FOLD = 'stroke="#2b5cff" stroke-width="1" stroke-dasharray="7 4" fill="none"';
const outline = (p) => {
  const first = p.split(/(?=M)/)[0].trim();
  return /Z\s*$/i.test(first) ? first : first + 'Z';
};

add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}">`);
add('<rect width="100%" height="100%" fill="#fff"/>');
add(`<rect x="6" y="6" width="${VW - 12}" height="${VH - 12}" fill="none" stroke="#222" stroke-width="1.2"/>`);
text(40, 48, 'Présentoir d’emballage — Plan de découpe (patron à plat)', { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, 'Tracé de coupe, plis et fentes repris du fichier source (PDF), sans retouche · 300 (L) × 200 (l) × 300 (H) mm · carton ondulé E 1,5 mm · unité : mm', { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

const PAD = 24, LAB = 8;
const cx = 50, cy = 108;
const cw = PW * S + PAD * 2 + 40, ch = PH * S + PAD * 2 + 40;
add(`<rect x="${cx}" y="${cy}" width="${f(cw)}" height="${f(ch)}" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
const ox0 = cx + PAD + 20, oy0 = cy + PAD + 20 + LAB;
const tr = `translate(${f(ox0)} ${f(oy0)}) scale(${S})`;
// saignée : anneau vert à BLEED_OFFSET de la coupe
const o = outline(d.cut[0]);
defs.push(`<mask id="bm" maskUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}"><rect width="${VW}" height="${VH}" fill="#fff"/><path transform="${tr}" d="${o}" fill="#000" stroke="#000" stroke-width="${f(2 * (BLEED_OFFSET - BLEED_W / 2))}" stroke-linejoin="round"/></mask>`);
add(`<g mask="url(#bm)" fill="none" stroke-linejoin="round"><path transform="${tr}" d="${o}" stroke="#3fae4a" stroke-width="${f(2 * (BLEED_OFFSET + BLEED_W / 2))}"/></g>`);
// fentes ouvertes et contour : le PDF les range dans un seul tracé ; les petites fentes fermées (deux rectangles 50 × 4 mm du bas) y sont en double, on ne garde qu'un exemplaire de chacune
const cutD = d.cut[0].replace(/M400 603L450 603L450 599L400 599ZM550 603L600 603L600 599L550 599ZM400 603L450 603L450 599L400 599ZM550 603L600 603L600 599L550 599Z$/, 'M400 603L450 603L450 599L400 599ZM550 603L600 603L600 599L550 599Z');
add(`<path d="${cutD}" transform="${tr}" fill="none" stroke="#d31f1f" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"/>`);
d.fold.forEach((p) => add(`<path d="${p}" transform="${tr}" fill="none" stroke="#2b5cff" stroke-width="1" stroke-dasharray="7 4"/>`));

// cotes : A (300) sous la colonne centrale, H (300) à droite, développé complet
const dimY = oy0 + PH * S + 22;
add(`<path d="M${f(ox0)} ${f(dimY)}H${f(ox0 + PW * S)}M${f(ox0)} ${f(dimY - 5)}V${f(dimY + 5)}M${f(ox0 + PW * S)} ${f(dimY - 5)}V${f(dimY + 5)}" stroke="#555" stroke-width="0.9" fill="none"/>`);
text(ox0 + (PW * S) / 2, dimY - 6, '1000 mm', { size: 12, fill: '#333' });
const dimX = ox0 - 18;
add(`<path d="M${f(dimX)} ${f(oy0)}V${f(oy0 + PH * S)}M${f(dimX - 5)} ${f(oy0)}H${f(dimX + 5)}M${f(dimX - 5)} ${f(oy0 + PH * S)}H${f(dimX + 5)}" stroke="#555" stroke-width="0.9" fill="none"/>`);
add(`<text transform="translate(${f(dimX - 6)} ${f(oy0 + (PH * S) / 2)}) rotate(-90)" font-size="12" text-anchor="middle" fill="#333" ${FONT}>707,5 mm</text>`);

// Légende
const lx = 50, ly = cy + ch + 30;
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
  'Coupe, plis et fentes : repris du fichier source, sans retouche. Saignée ajoutée à 1 mm de la coupe.',
  'Le patron se plie en dos haut, flancs et plateau ; les deux fentes de 50 × 4 mm du fond reçoivent les languettes.',
  'La 3D est une approximation générée à partir du patron ; l’ordre exact est celui de la vidéo.',
].forEach((t, i) => text(lx, ny + 22 + i * 20, t, { size: 11.5, anchor: 'start' }));
const ox = 640;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions de fabrication', '300 (L) × 200 (l) × 300 (H) mm'],
  ['Matière · épaisseur', 'Carton ondulé E (3 couches) · 1,5 mm'],
  ['Surface développée', '1000 × 707,5 mm'],
  ['Référence du modèle', '175310'],
].forEach(([a, b], i) => {
  text(ox, ny + 22 + i * 18, a, { size: 11, anchor: 'start', fill: '#555' });
  text(ox + 175, ny + 22 + i * 18, b, { size: 11, anchor: 'start', weight: 700 });
});

// Cartouche
const cw2 = 440, cy2 = VH - 70, cxx = VW - 40 - cw2;
add(`<rect x="${cxx}" y="${cy2}" width="${cw2}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy2 + 26}H${cxx + cw2}M${cxx + 240} ${cy2}V${cy2 + 52}M${cxx + 330} ${cy2 + 26}V${cy2 + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy2 + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy2 + 22, 'Présentoir d’emballage', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 248, cy2 + 11, 'DOCUMENT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy2 + 22, 'Plan de découpe', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 8, cy2 + 37, 'MODÈLE · UNITÉ', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy2 + 48, '175310 · mm', { size: 11, anchor: 'start' });
text(cxx + 248, cy2 + 37, 'INDICE', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy2 + 48, 'B', { size: 11, anchor: 'start' });
text(cxx + 338, cy2 + 37, 'ÉTABLI PAR', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 338, cy2 + 48, 'PackStudio', { size: 11, anchor: 'start' });
add('</svg>');

out.splice(1, 0, `<defs>${defs.join('')}</defs>`);
const svg = out.join('\n');
fs.writeFileSync(new URL('./presentoir-emballage-plan.svg', import.meta.url), svg);
fs.writeFileSync(new URL('../public/plans/boite-presentoir-emballage-plan.svg', import.meta.url), svg);
console.log('ok', f(ly), f(ny + 22 + 4 * 18), 'VH', VH);
