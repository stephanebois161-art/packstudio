// Plan de découpe (SVG) du coffret à bijoux 130 × 100 × 45 mm : copie complète du PDF source « 奢华珠宝礼盒 » (les six tracés du fichier, mm).
// Chaque pièce garde sa coupe, ses plis et sa saignée telles que dans le PDF (docs/jewel-plan-parts.json) ; rien n'est redessiné.
import fs from 'fs';

const parts = JSON.parse(fs.readFileSync(new URL('./jewel-plan-parts.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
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
text(40, 48, 'Coffret à bijoux — Plan de découpe (pièces du fichier source)', { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, 'Copie des tracés du PDF source (coupe, plis, saignée), face imprimée vers le haut · 130 × 100 × 45 mm utiles · unité : mm', { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

// disposition : ligne 1 = grande feuille (pièce 1) + feuille croisée ; ligne 2 = les autres pièces
const S = 0.9;
const place = { 5: [50, 120], 3: [450, 120], 8: [790, 120], 4: [50, 450], 6: [330, 450], 7: [470, 450] };
const label = { 5: 'Pièce 1 · coffret à deux ailes', 3: 'Pièce 2 · plateau à parois doublées', 8: 'Pièce 3 · croix à rabats partagés', 4: 'Pièce 4 · croix simple', 6: 'Pièce 5', 7: 'Pièce 6' };
parts.forEach((p) => {
  const [x0, y0] = place[p.id];
  const tr = `translate(${f(x0)} ${f(y0)}) scale(${S})`;
  add(`<rect x="${f(x0)}" y="${f(y0)}" width="${f(p.w * S)}" height="${f(p.h * S)}" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
  p.bleed.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#3fae4a" stroke-width="0.9" stroke-linejoin="round"/>`));
  p.cut.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" ${CUT}/>`));
  p.fold.forEach((d) => add(`<path d="${d}" transform="${tr}" ${FOLD}/>`));
  text(x0, y0 + p.h * S + 16, p.w < 60 ? `${label[p.id]}` : `${label[p.id]} — ${f(p.w)} × ${f(p.h)} mm`, { size: 11, anchor: 'start', fill: '#333' });
});

// Légende
const lx = 560, ly = 560;
add(`<rect x="${lx - 10}" y="${ly - 20}" width="510" height="34" fill="none" stroke="#bbb" stroke-width="0.8"/>`);
text(lx, ly + 2, 'LÉGENDE', { size: 11, anchor: 'start', weight: 700, fill: '#14213d' });
add(`<path d="M${lx + 80} ${ly}h40" ${CUT} fill="none"/>`);
text(lx + 126, ly + 4, 'Trait de coupe (couteau)', { size: 12, anchor: 'start' });
add(`<path d="M${lx + 290} ${ly}h40" ${FOLD}/>`);
text(lx + 338, ly + 4, 'Pli (rainage)', { size: 12, anchor: 'start' });
add(`<path d="M${lx + 420} ${ly}h40" stroke="#3fae4a" stroke-width="1.2" fill="none"/>`);
text(lx + 466, ly + 4, 'Saignée', { size: 12, anchor: 'start' });
text(lx, 620, 'NOTES', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
['Coupe, plis et saignée : repris du fichier source, sans retouche.', 'Le pliage 3D du site montre la pièce 1 (coffret à deux ailes), comme dans la vidéo.', 'Matière · épaisseur : non précisées dans le fichier.'].forEach((t, i) => text(lx, 642 + i * 20, t, { size: 11.5, anchor: 'start' }));

// Cartouche
const cw = 440, cy = VH - 70, cxx = VW - 40 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy + 26}H${cxx + cw}M${cxx + 240} ${cy}V${cy + 52}M${cxx + 330} ${cy + 26}V${cy + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 22, 'Coffret à bijoux', { size: 12, anchor: 'start', weight: 700 });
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
fs.writeFileSync(new URL('./coffret-bijoux-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/coffret-bijoux-plan.svg', import.meta.url), svg);
console.log('ok');
