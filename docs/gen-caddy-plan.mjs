// Plan de découpe (SVG) du panier à poignée centrale (modèle 120221), d'après le PDF source « 无侧翼盒_120221 ».
// Le tracé de coupe et les plis sont ceux du PDF (docs/caddy-source-paths.json, en mm, face imprimée vers le haut).
import fs from 'fs';

const src = JSON.parse(fs.readFileSync(new URL('./caddy-source-paths.json', import.meta.url), 'utf8'));
const f = (n) => (Math.round(n * 10) / 10).toString();
const X0 = 75, Y0 = 120;
const VW = 1400, VH = 860;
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
text(40, 48, 'Panier à poignée centrale (modèle 120221) — Plan de découpe (patron à plat)', { size: 22, anchor: 'start', weight: 700, fill: '#14213d' });
text(40, 76, 'Tracé de coupe et plis repris du fichier source (PDF, modèle 120221), face imprimée vers le haut · intérieur 300 × 300 × 100 mm · cannelure E 1,5 mm · unité : mm', { size: 12, anchor: 'start', fill: '#555' });
add(`<path d="M40 90H${VW - 40}" stroke="#14213d" stroke-width="1"/>`);

const tr = `translate(${X0} ${Y0})`;
add(`<rect x="${X0}" y="${Y0}" width="1244" height="449.5" fill="#f6f8fd" stroke="#bbb" stroke-width="0.6" stroke-dasharray="4 4"/>`);
src.cut.forEach((d) => add(`<path d="${d}" transform="${tr}" fill="none" ${CUT}/>`));
src.fold.forEach((d) => {
  const dots = [...d.matchAll(/M([\d.]+) ([\d.]+)L\1 \2(?=M|$)/g)];
  const lines = d.replace(/M([\d.]+) ([\d.]+)L\1 \2(?=M|$)/g, '');
  if (lines) add(`<path d="${lines}" transform="${tr}" ${FOLD}/>`);
  dots.filter((m) => !(+m[1] === 740.5 && Math.abs(+m[2] - 500.75) < 0.01)).forEach((m) => add(`<circle cx="${f(+m[1] + X0)}" cy="${f(+m[2] + Y0)}" r="1.4" fill="none" stroke="#d31f1f" stroke-width="0.7"/>`));
});

// Cotes générales
const bx = X0, bxe = X0 + 1244, by = Y0 + 449.5 + 22;
add(`<g stroke="#555" stroke-width="0.8" fill="none"><path d="M${bx} ${by - 6}V${by + 6}M${bxe} ${by - 6}V${by + 6}M${bx} ${by}H${bxe}"/></g>`);
text((bx + bxe) / 2, by - 6, 'Largeur à plat 1 244 mm', { size: 12, fill: '#333' });
const vx = X0 - 22;
add(`<g stroke="#555" stroke-width="0.8" fill="none"><path d="M${vx - 6} ${Y0}H${vx + 6}M${vx - 6} ${Y0 + 449.5}H${vx + 6}M${vx} ${Y0}V${Y0 + 449.5}"/></g>`);
add(`<text x="${vx - 8}" y="${Y0 + 225}" font-size="12" text-anchor="middle" fill="#333" ${FONT} transform="rotate(-90 ${vx - 8} ${Y0 + 225})">Hauteur à plat 449,5 mm</text>`);

// Légende
const ly = Y0 + 449.5 + 62;
add(`<rect x="40" y="${ly - 16}" width="${VW - 80}" height="30" fill="none" stroke="#bbb" stroke-width="0.8"/>`);
text(50, ly + 3, 'LÉGENDE', { size: 11, anchor: 'start', weight: 700, fill: '#14213d' });
add(`<path d="M140 ${ly}h40" ${CUT} fill="none"/>`);
text(188, ly + 4, 'Trait de coupe (couteau)', { size: 12, anchor: 'start' });
add(`<path d="M360 ${ly}h40" ${FOLD}/>`);
text(408, ly + 4, 'Pli (rainage)', { size: 12, anchor: 'start' });

// Notes et caractéristiques
const ny = ly + 44;
text(40, ny, 'NOTES', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  "Tracé de coupe et plis : fichier source du modèle 120221, sans retouche. Le trait de saignée du PDF n'est pas repris.",
  "Une seule bande : quatre parois de 100 mm, avec sous chacune deux panneaux séparés par des doubles plis (fond puis cloison).",
  "Les parois A et C portent la grande cloison à poignée ovale, B et D la petite cloison : leurs fentes s'emboîtent en croix (4 compartiments).",
].forEach((t, i) => text(40, ny + 20 + i * 18, t, { size: 11.5, anchor: 'start' }));
const ox = 760;
text(ox, ny, 'CARACTÉRISTIQUES (source PDF)', { size: 12, anchor: 'start', weight: 700, fill: '#14213d' });
[
  ['Dimensions intérieures', '300 (L) × 300 (l) × 100 (H) mm'],
  ['Dimensions extérieures', '300 (L) × 300 (l) × 100 (H) mm'],
  ['Matière · épaisseur', 'Carton ondulé E (3 couches) · 1,5 mm'],
  ['Surface du patron', '1 244 × 449,5 mm'],
].forEach(([k, v], i) => {
  text(ox, ny + 20 + i * 18, k, { size: 11, anchor: 'start', fill: '#555' });
  text(ox + 190, ny + 20 + i * 18, v, { size: 11, anchor: 'start', weight: 700 });
});

// Cartouche
const cw = 440, cy = VH - 70, cxx = VW - 40 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="52" fill="#fff" stroke="#14213d" stroke-width="1.2"/>`);
add(`<path d="M${cxx} ${cy + 26}H${cxx + cw}M${cxx + 240} ${cy}V${cy + 52}M${cxx + 330} ${cy + 26}V${cy + 52}" stroke="#14213d" stroke-width="0.8"/>`);
text(cxx + 8, cy + 11, 'PRODUIT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 22, 'Panier à poignée centrale', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 248, cy + 11, 'DOCUMENT', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 22, 'Plan de découpe', { size: 12, anchor: 'start', weight: 700 });
text(cxx + 8, cy + 37, 'MODÈLE · UNITÉ', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 8, cy + 48, '120221 · mm', { size: 11, anchor: 'start' });
text(cxx + 248, cy + 37, 'INDICE', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 248, cy + 48, 'A', { size: 11, anchor: 'start' });
text(cxx + 338, cy + 37, 'ÉTABLI PAR', { size: 7.5, anchor: 'start', fill: '#777' });
text(cxx + 338, cy + 48, 'PackStudio', { size: 11, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./panier-cloisons-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/panier-cloisons-plan.svg', import.meta.url), svg);
console.log('ok');
