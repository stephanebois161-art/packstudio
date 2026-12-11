// Plan de découpe (SVG) générique : tracé de coupe, plis et saignée repris du PDF (docs/<slug>-source-paths.json, en mm, face imprimée vers le haut),
// textes en français (docs/<slug>-meta.json). Mise en page commune à tous les plans du site : titre, légende, notes / caractéristiques, cartouche.
// Usage : node docs/gen-sheet-plan.mjs <slug>
import fs from 'fs';

const slug = process.argv[2];
const src = JSON.parse(fs.readFileSync(new URL(`./${slug}-source-paths.json`, import.meta.url), 'utf8'));
const meta = JSON.parse(fs.readFileSync(new URL(`./${slug}-meta.json`, import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const nums = (d) => [...d.matchAll(/-?\d+\.?\d*/g)].map((m) => +m[0]);
const all = [...src.bleed, ...src.cut].flatMap(nums);
const xs = all.filter((_, i) => i % 2 === 0);
const ys = all.filter((_, i) => i % 2 === 1);
const SW = Math.max(...xs) - Math.min(...xs);
const SH = Math.max(...ys) - Math.min(...ys);
const VW = 1100;
const maxW = 800;
const maxH = 560;
const S = Math.min(maxW / SW, maxH / SH);
const X0 = (VW - SW * S) / 2 - Math.min(...xs) * S;
const Y0 = 130 - Math.min(...ys) * S;
const sheetBottom = 130 + SH * S;
const VH = Math.round(sheetBottom + 330);
const out = [];
const add = (t) => out.push(t);
const FONT = 'font-family="Inter, \'Segoe UI\', Arial, Helvetica, sans-serif"';
const text = (x, y, t, { size = 10, anchor = 'middle', fill = '#222', weight = 400, rot = 0 } = {}) =>
  add(`<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}" font-weight="${weight}" ${FONT}${rot ? ` transform="rotate(${rot} ${f(x)} ${f(y)})"` : ''}>${t}</text>`);
const CUT = 'stroke="#d31f1f" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"';
const FOLD = 'stroke="#2b5cff" stroke-width="1" stroke-dasharray="7 4" fill="none"';

add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}">`);
add('<rect width="100%" height="100%" fill="#fff"/>');
add(`<rect x="6" y="6" width="${VW - 12}" height="${VH - 12}" fill="none" stroke="#222" stroke-width="1.2"/>`);
text(40, 48, `${meta.title} — Plan de découpe (patron à plat)`, { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, meta.sub, { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

const tr = `translate(${f(X0)} ${f(Y0)}) scale(${f(S)})`;
const k = 1 / S;
add(`<rect x="${f((VW - SW * S) / 2 - 30)}" y="${f(110)}" width="${f(SW * S + 60)}" height="${f(SH * S + 40)}" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
src.bleed.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#3fae4a" stroke-width="${f(0.9 * k)}" stroke-linejoin="round"/>`));
src.cut.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#d31f1f" stroke-width="${f(1.1 * k)}" stroke-linejoin="round" stroke-linecap="round"/>`));
src.fold.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" stroke="#2b5cff" stroke-width="${f(1 * k)}" stroke-dasharray="${f(7 * k)} ${f(4 * k)}"/>`));

// noms des pièces (coordonnées du PDF en mm)
(meta.labels || []).forEach(([x, y, t, o]) => text(X0 + x * S, Y0 + y * S, t, { size: 10, weight: 700, fill: '#14213d', ...(o || {}) }));
// cotes : [x0, y0, x1, y1, libellé]
(meta.dims || []).forEach(([x0, y0, x1, y1, label]) => {
  const ax = X0 + x0 * S;
  const ay = Y0 + y0 * S;
  const bx = X0 + x1 * S;
  const by = Y0 + y1 * S;
  const horiz = Math.abs(y1 - y0) < Math.abs(x1 - x0);
  add(`<g stroke="#555" stroke-width="0.8" fill="none"><path d="M${f(ax)} ${f(ay)}L${f(bx)} ${f(by)}${horiz ? `M${f(ax)} ${f(ay - 6)}V${f(ay + 6)}M${f(bx)} ${f(by - 6)}V${f(by + 6)}` : `M${f(ax - 6)} ${f(ay)}H${f(ax + 6)}M${f(bx - 6)} ${f(by)}H${f(bx + 6)}`}"/></g>`);
  if (horiz) text((ax + bx) / 2, ay - 9, label, { size: 12, fill: '#333' });
  else text(ax + 16, (ay + by) / 2, label, { size: 12, fill: '#333', rot: 90 });
});

// Légende
const lx = 60;
const ly = sheetBottom + 70;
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
meta.notes.forEach((t, i) => text(lx, ny + 22 + i * 19, t, { size: 11.5, anchor: 'start' }));
const ox = 640;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
meta.chars.forEach(([a, b], i) => {
  text(ox, ny + 22 + i * 18, a, { size: 11, anchor: 'start', fill: '#555' });
  text(ox + 175, ny + 22 + i * 18, b, { size: 11, anchor: 'start', weight: 700 });
});

// Cartouche
const cw = 440;
const cy = VH - 70;
const cxx = VW - 40 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy + 26}H${cxx + cw}M${cxx + 240} ${cy}V${cy + 52}M${cxx + 330} ${cy + 26}V${cy + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 22, meta.title, { size: 12, anchor: 'start', weight: 700 });
text(cxx + 248, cy + 11, 'DOCUMENT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 22, 'Plan de découpe', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 8, cy + 37, 'MODÈLE · UNITÉ', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 48, `${meta.model} · mm`, { size: 11, anchor: 'start' });
text(cxx + 248, cy + 37, 'INDICE', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 48, 'A', { size: 11, anchor: 'start' });
text(cxx + 338, cy + 37, 'ÉTABLI PAR', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 338, cy + 48, 'PackStudio', { size: 11, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL(`./${slug}-plan.svg`, import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL(`../public/plans/${meta.type}-plan.svg`, import.meta.url), svg);
console.log('ok', f(VH));
