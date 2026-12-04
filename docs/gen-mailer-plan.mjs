// Plan de découpe (SVG) du bac ouvert à flancs inclinés (tracé relevé sur image), d'après le PDF source « 展示盒_170 (relevé sur image) ».
// Le tracé de coupe et les plis sont ceux du PDF (docs/cups-source-paths.json, en mm, face imprimée vers le haut).
import fs from 'fs';

const poly = (pts) => 'M' + pts.map((p) => p.join(' ')).join('L') + 'Z';
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const mir = (pts, cx) => pts.map(([x, y]) => [2 * cx - x, y]).reverse();
const bez = (p0, c, p2, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [(1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * c[0] + u * u * p2[0], (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * c[1] + u * u * p2[1]]; });
const dust = [[0, -264.5], ...bez([-47.3, -248.2], [-65.5, -241.9], [-65.5, -226]), ...bez([-65.5, -100], [-65.5, -83.2], [-47.3, -77.3]), [0, -62]];
const arc = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * (Math.PI / 2); return [-55 * Math.cos(a), -264.5 - 67.3 * Math.sin(a)]; });
const tuck = [[0, -264.5], ...arc, ...arc.slice().reverse().map(([x, y]) => [315 - x, y]), [315, -264.5]];
// coordonnées du patron en mm (origine : coin haut gauche du fond) ; translatées plus bas pour tenir dans le cadre
const src = {
  cut: [
    rect(0, 0, 315, 202), rect(0, -62, 315, 0), rect(-82, -62, 0, 0), rect(315, -62, 397, 0), rect(0, -264.5, 315, -62), tuck,
    dust, mir(dust, 157.5), rect(0, 202, 315, 264), rect(-80, 202, 0, 264), rect(315, 202, 395, 264), rect(-62, 0, 0, 202), rect(315, 0, 377, 202),
    [[-130, 0], [-62, 0], [-62, 202], [-130, 202], [-130, 162], [-134.5, 162], [-134.5, 124], [-130, 124], [-130, 80], [-134.5, 80], [-134.5, 42], [-130, 42]],
    [[377, 0], [445, 0], [445, 42], [449.5, 42], [449.5, 80], [445, 80], [445, 124], [449.5, 124], [449.5, 162], [445, 162], [445, 202], [377, 202]],
  ].map((p) => poly(p.map(([x, y]) => [x + 135, y + 332]))),
  fold: [
    [0, 0, 315, 0], [0, 202, 315, 202], [0, 0, 0, 202], [315, 0, 315, 202], [0, -62, 0, 0], [315, -62, 315, 0], [0, -62, 315, -62], [0, -264.5, 315, -264.5],
    [0, -331.8, 0, -264.5], [315, -331.8, 315, -264.5], [0, -264.5, 0, -62], [315, -264.5, 315, -62], [0, 202, 0, 264], [315, 202, 315, 264], [-62, 0, -62, 202], [377, 0, 377, 202],
  ].map((l) => 'M' + (l[0] + 135) + ' ' + (l[1] + 332) + 'L' + (l[2] + 135) + ' ' + (l[3] + 332)),
};
const f = (n) => (Math.round(n * 10) / 10).toString();
const X0 = 90, Y0 = 112, S = 1.2;
const SW = 585, SH = 596;
const VW = 1500, VH = 900;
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
text(40, 48, 'Boîte postale à couvercle (tracé relevé sur image) — Plan de découpe (patron à plat)', { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, 'Tracé de coupe et plis relevés sur l’image de patron fournie (pas de PDF source), face imprimée vers le haut · fond 315 × 202 × 62 mm · cannelure E 1,5 mm · unité : mm', { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

const tr = `translate(${X0} ${Y0}) scale(${S})`;
add(`<rect x="${X0}" y="${Y0}" width="${SW*S}" height="${SH*S}" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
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
text((bx + bxe) / 2, by + 18, 'Largeur à plat 584 mm', { size: 12, fill: '#333' });
const vx = X0 - 22;
add(`<g stroke="#555" stroke-width="0.8" fill="none"><path d="M${vx - 6} ${Y0}H${vx + 6}M${vx - 6} ${Y0 + SH * S}H${vx + 6}M${vx} ${Y0}V${Y0 + SH * S}"/></g>`);
add(`<text x="${vx - 8}" y="${Y0 + SH * S / 2}" font-size="12" text-anchor="middle" fill="#333" ${FONT} transform="rotate(-90 ${vx - 8} ${Y0 + SH * S / 2})">Hauteur à plat 596 mm</text>`);

// Légende
const lx = 960, ly = 160;
add(`<rect x="${lx - 10}" y="${ly - 20}" width="500" height="34" fill="none" stroke="#bbb" stroke-width="0.8"/>`);
text(lx, ly + 2, 'LÉGENDE', { size: 11, anchor: 'start', weight: 700, fill: '#14213d' });
add(`<path d="M${lx + 90} ${ly}h40" ${CUT} fill="none"/>`);
text(lx + 146, ly + 4, 'Trait de coupe (couteau)', { size: 12, anchor: 'start' });
add(`<path d="M${lx + 310} ${ly}h40" ${FOLD}/>`);
text(lx + 358, ly + 4, 'Pli (rainage)', { size: 12, anchor: 'start' });

// Notes et caractéristiques
const ny = 260;
text(lx, ny, 'NOTES', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  "Tracé relevé sur l'image fournie : 1 px = 1 mm ; cotes à confirmer avec le fichier de découpe d'origine.",
  "Fond central 315 × 202 mm entouré des parois avant et arrière (62 mm, avec pattes d’angle) et de deux flancs à double épaisseur.",
  "Couvercle articulé sur la paroi arrière, avec languette arrondie et deux rabats latéraux.",
  "Les flancs doubles se replient à 180° vers l'intérieur.",
].forEach((t, i) => text(lx, ny + 22 + i * 20, t, { size: 11.5, anchor: 'start' }));
const oy = 420;
text(lx, oy, 'CARACTÉRISTIQUES (source PDF)', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Fond', '315 × 202 mm'],
  ['Parois · couvercle', '62 mm · 202 mm'],
  ['Matière · épaisseur', 'Carton ondulé E (3 couches) · 1,5 mm'],
  ['Surface du patron', '630 × 334 mm'],
].forEach(([k, v], i) => {
  text(lx, oy + 22 + i * 20, k, { size: 11, anchor: 'start', fill: '#555' });
  text(lx + 190, oy + 22 + i * 20, v, { size: 11, anchor: 'start', weight: 700 });
});

// Cartouche
const cw = 440, cy = VH - 70, cxx = VW - 40 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy + 26}H${cxx + cw}M${cxx + 240} ${cy}V${cy + 52}M${cxx + 330} ${cy + 26}V${cy + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 22, 'Boîte postale à couvercle', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 248, cy + 11, 'DOCUMENT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 22, 'Plan de découpe', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 8, cy + 37, 'MODÈLE · UNITÉ', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 48, 'relevé sur image · mm', { size: 11, anchor: 'start' });
text(cxx + 248, cy + 37, 'INDICE', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 48, 'A', { size: 11, anchor: 'start' });
text(cxx + 338, cy + 37, 'ÉTABLI PAR', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 338, cy + 48, 'PackStudio', { size: 11, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./boite-postale-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/boite-postale-plan.svg', import.meta.url), svg);
console.log('ok');
