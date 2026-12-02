// Plan de découpe (SVG) de la boîte à couvercle arrondi, d'après l'image de référence (silhouette du patron).
// Toutes les cotes sont mesurées en pixels sur l'image (1920 px), puis converties en mm avec la largeur
// d'un grand panneau A = 70 mm (470 px). La patte de collage, coupée par le bord gauche de l'image, est estimée.
import fs from 'fs';

const A = 70;
const s = A / 470; // mm par pixel
const f = (n) => (Math.round(n * 10) / 10).toString();
const fr = (n) => f(n).replace('.', ',');
// Repère du patron : x = (px - 25) · s, y = (py - 585) · s (y = 0 au haut du corps, vers le bas du patron).
const mx = (p) => (p - 25) * s;
const my = (p) => (p - 585) * s;

const X0 = 66, Y0 = 108;
const VW = 305, VH = 340;
const px = (x) => X0 + x, py = (y) => Y0 + y;
const P = ([x, y]) => `${f(px(mx(x)))} ${f(py(my(y)))}`;
const out = [];
const add = (t) => out.push(t);
const FONT = 'font-family="Inter, \'Segoe UI\', Arial, Helvetica, sans-serif"';
const text = (x, y, t, { size = 3.4, anchor = 'middle', fill = '#222', weight = 400, rotate = 0 } = {}) =>
  add(`<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}" font-weight="${weight}" ${FONT}${rotate ? ` transform="rotate(${rotate} ${f(x)} ${f(y)})"` : ''}>${t}</text>`);
const CUT = 'stroke="#d31f1f" stroke-width="0.5" stroke-linejoin="round" stroke-linecap="round"';
const FOLD = 'stroke="#2b5cff" stroke-width="0.45" stroke-dasharray="3 1.8" fill="none"';

// Arc d'un demi-disque ou d'un coin : points en pixels
const arc = (cx, cy, r, a0, a1, n = 10) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

function dimH(xa, xb, y, label, size = 3.2) {
  const a = px(xa), b = px(xb);
  add(`<g stroke="#555" stroke-width="0.25" fill="none"><path d="M${f(a)} ${f(y - 2)}V${f(y + 2)}M${f(b)} ${f(y - 2)}V${f(y + 2)}M${f(a)} ${f(y)}H${f(b)}"/></g>`);
  add(`<path d="M${f(a)} ${f(y)}l2.2 -0.8v1.6zM${f(b)} ${f(y)}l-2.2 -0.8v1.6z" fill="#555"/>`);
  text((a + b) / 2, y - 1.5, label, { size, fill: '#333' });
}
function dimV(x, ya, yb, label, side = -1) {
  const a = py(ya), b = py(yb);
  add(`<g stroke="#555" stroke-width="0.25" fill="none"><path d="M${f(x - 2)} ${f(a)}H${f(x + 2)}M${f(x - 2)} ${f(b)}H${f(x + 2)}M${f(x)} ${f(a)}V${f(b)}"/></g>`);
  add(`<path d="M${f(x)} ${f(a)}l-0.8 2.2h1.6zM${f(x)} ${f(b)}l-0.8 -2.2h1.6z" fill="#555"/>`);
  text(x + 2.6 * side, (a + b) / 2 + 1.1, label, { size: 3.2, fill: '#333', anchor: side > 0 ? 'start' : 'end' });
}

add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}">`);
add('<rect width="100%" height="100%" fill="#fff"/>');
add(`<rect x="3" y="3" width="${VW - 6}" height="${VH - 6}" fill="none" stroke="#222" stroke-width="0.5"/>`);
text(20, 17, 'Boîte à couvercle arrondi — Plan de découpe (patron à plat)', { size: 6.6, anchor: 'start', weight: 700, fill: '#14213d' });
text(20, 25.5, `Dimensions relevées sur l'image de référence (silhouette du patron) · converties avec la largeur de face A = ${A} mm · unité : mm`, { size: 3.4, anchor: 'start', fill: '#555' });
add(`<path d="M20 30H${VW - 20}" stroke="#14213d" stroke-width="0.4"/>`);

// ---- Pièces (en pixels de l'image) ----
const lidTop = 252, crease = 348, lidR = 50;
const lid = [
  [25, 585], [25, lidTop + lidR], ...arc(25 + lidR, lidTop + lidR, lidR, Math.PI, 1.5 * Math.PI, 8),
  ...arc(480 - lidR, lidTop + lidR, lidR, 1.5 * Math.PI, 2 * Math.PI, 8), [480, 340], [485, crease], [490, 585],
];
const notch = arc(252, crease, 50, 0, Math.PI, 14); // encoche semi-circulaire du pouce, sous le pli de la languette
const dustL = [[495, 585], [515, 556], [522, 413], [668, 413], [700, 545], [715, 556], [715, 585]];
const dustR = dustL.map(([x, y]) => [1900 - x, y]);
const dpx = 9.2 / s; // la patte est détachée de la face avant par deux fentes de 9,2 mm ; son pli est au fond des fentes
const lock = [[905, 585 + dpx], [905, 537], ...arc(950, 537, 45, Math.PI, 2 * Math.PI, 10), [995, 585 + dpx]];
const botBack = [[55, 1335], [55, 1490], [65, 1500], [150, 1500], [160, 1490], [160, 1448], [390, 1448], [390, 1490], [400, 1500], [485, 1500], [495, 1490], [495, 1335]];
const botSideL = [[495, 1335], [612, 1448], [612, 1490], [622, 1500], [710, 1500], [720, 1490], [720, 1335]];
const botFront = [[715, 1335], [840, 1448], [840, 1490], [850, 1500], [1050, 1500], [1060, 1490], [1060, 1448], [1185, 1335]];
const botSideR = botSideL.map(([x, y]) => [1900 - x, y]);
const glue = [[25, 585], [-62, 606], [-62, 1296], [25, 1335]];

const poly = (pts, fill) => add(`<path d="M${pts.map(P).join('L')}Z" fill="${fill}" ${CUT}/>`);
// Fonds de zones
poly(glue, '#f1f1f1');
poly([[25, 585], [495, 585], [495, 1335], [25, 1335]], '#eef2fc'); // face arrière (couvercle)
poly([[495, 585], [715, 585], [715, 1335], [495, 1335]], '#e4e9f7'); // côté
poly([[715, 585], [905, 585], [905, 585 + dpx], [995, 585 + dpx], [995, 585], [1185, 585], [1185, 1335], [715, 1335]], '#f4f6fd'); // face avant (encoche de la patte)
poly([[1185, 585], [1400, 585], [1400, 1335], [1185, 1335]], '#e4e9f7'); // côté
poly(lid, '#eef2fc');
poly(dustL, '#e4e9f7');
poly(dustR, '#e4e9f7');
add(`<path d="M${lock.map(P).join('L')}Z" fill="#f4f6fd"/>`);
add(`<path d="M${lock.map(P).join('L')}" fill="none" ${CUT}/>`); // contour ouvert : les deux fentes et le tour arrondi
[botBack, botSideL, botFront, botSideR].forEach((b) => poly(b, '#f7f8fc'));
// Encoche du pouce (découpe)
add(`<path d="M${notch.map(P).join('L')}Z" fill="#fff" ${CUT}/>`);

// ---- Plis ----
const fl = (a, b) => add(`<path d="M${P(a)}L${P(b)}" ${FOLD}/>`);
[25, 495, 715, 1185].forEach((x) => fl([x, 585], [x, 1335])); // plis verticaux
fl([25, 585], [490, 585]); // pli du couvercle
fl([25, crease], [200, crease]); fl([305, crease], [485, crease]); // pli de la languette (interrompu par l'encoche)
fl([495, 585], [715, 585]); fl([1185, 585], [1400, 585]); fl([905, 585 + dpx], [995, 585 + dpx]); fl([905, 585], [995, 585]); // 2 plis de la patte : au fond des fentes, puis au niveau du bord haut // rabats latéraux et patte
[[55, 495], [495, 720], [715, 1185], [1180, 1400]].forEach(([a, b]) => fl([a, 1335], [b, 1335])); // fond

// ---- Libellés ----
const cx = (a, b) => px(mx((a + b) / 2));
text(cx(25, 495), py(my(960)), 'FACE ARRIÈRE', { size: 4.6, weight: 700, fill: '#2b3a7a' });
text(cx(25, 495), py(my(960)) + 6, `A = ${A} mm`, { size: 3.2, fill: '#2b3a7a' });
text(cx(715, 1185), py(my(960)), 'FACE AVANT', { size: 4.6, weight: 700, fill: '#2b3a7a' });
text(cx(715, 1185), py(my(960)) + 6, `A = ${A} mm`, { size: 3.2, fill: '#2b3a7a' });
text(cx(495, 715), py(my(960)), 'CÔTÉ', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(cx(1185, 1400), py(my(960)), 'CÔTÉ', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(cx(-62, 25) - 1, py(my(960)), 'PATTE DE COLLAGE', { size: 2.9, fill: '#555', rotate: -90 });
text(cx(25, 480), py(my(470)), 'COUVERCLE', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(cx(25, 480), py(my(300)), `LANGUETTE ${fr((crease - lidTop) * s)}`, { size: 3.2, weight: 700, fill: '#2b3a7a' });
text(cx(522, 668), py(my(500)), 'RABAT', { size: 2.9, fill: '#2b3a7a' });
text(cx(1232, 1378), py(my(500)), 'RABAT', { size: 2.9, fill: '#2b3a7a' });
text(cx(905, 995), py(my(530)) , 'PATTE', { size: 2.6, fill: '#2b3a7a' });
text(cx(55, 495), py(my(1425)), 'FOND — DOS À DEUX DENTS', { size: 3, fill: '#2b3a7a' });
text(cx(840, 1060), py(my(1425)), 'FOND — FACE AVANT', { size: 3, fill: '#2b3a7a' });

// ---- Cotes ----
const topY = py(my(lidTop)) - 12;
dimH(mx(25), mx(495), topY, `Face arrière ${fr(470 * s)}`);
dimH(mx(495), mx(715), topY, `Côté ${fr(220 * s)}`);
dimH(mx(715), mx(1185), topY, `Face avant ${fr(470 * s)}`);
dimH(mx(1185), mx(1400), topY, `Côté ${fr(215 * s)}`);
dimH(mx(25), mx(1400), topY - 9, `Largeur du corps ${fr(1375 * s)}`);
// verticales à gauche
const lx = px(mx(-62)) - 12;
dimV(lx, my(lidTop), my(585), `Couvercle ${fr((585 - lidTop) * s)}`);
dimV(lx, my(585), my(1335), `Hauteur H = ${fr(750 * s)}`);
dimV(lx, my(1335), my(1500), `Fond ${fr(165 * s)}`);
// détails
dimV(px(mx(1405)) + 14, my(413), my(585), `Rabat ${fr(172 * s)}`, 1);
dimH(mx(905), mx(995), py(my(413)) - 2, `${fr(90 * s)}`, 2.8);
dimV(px(mx(995)) + 5, my(492), my(585), `${fr(93 * s)}`, 1);
dimV(px(mx(905)) - 5, my(585), my(585 + dpx), `Fentes ${fr(9.2)}`, -1);
dimV(px(mx(252)) - 9, my(crease), my(crease) + 50 * s, `R ${fr(50 * s)}`, -1);
dimH(mx(160), mx(390), py(my(1520)), `Entre-dents ${fr(230 * s)} × ${fr(52 * s)}`);

// ---- Légende, notes, ordre de montage ----
const ly = py(my(1500)) + 22;
add(`<rect x="20" y="${f(ly - 6)}" width="${VW - 40}" height="14" fill="none" stroke="#bbb" stroke-width="0.3"/>`);
text(23, ly + 1.2, 'LÉGENDE', { size: 3.2, anchor: 'start', weight: 700, fill: '#14213d' });
add(`<path d="M52 ${f(ly)}h14" ${CUT} fill="none"/>`);
text(69, ly + 1.2, 'Trait de coupe (couteau)', { size: 3.4, anchor: 'start' });
add(`<path d="M124 ${f(ly)}h14" ${FOLD}/>`);
text(141, ly + 1.2, 'Pli (rainage)', { size: 3.4, anchor: 'start' });
const ny = ly + 17;
text(20, ny, 'NOTES', { size: 3.4, anchor: 'start', weight: 700, fill: '#14213d' });
[
  `Cotes relevées sur l'image de référence (1920 px), converties avec A = ${A} mm ; les autres largeurs sont proportionnelles.`,
  'Couvercle à angles arrondis (R 7,4), avec une encoche semi-circulaire pour le pouce sous le pli de la languette.',
  'Petite patte arrondie sur la face avant : découpée par deux fentes (9,2) et deux plis (au fond des fentes, puis au bord haut) ; rabats latéraux en trapèze.',
  'Fond à verrouillage : dos à deux dents, rabats latéraux biseautés à 45°, face avant à biseaux.',
  '* La patte de collage est coupée par le bord de l\'image : sa largeur (≈ 13 mm) est estimée.',
].forEach((t, i) => text(20, ny + 6 + i * 5.6, t, { size: 3.3, anchor: 'start', fill: i === 4 ? '#a01919' : '#222' }));

// Cartouche
const cy = VH - 24, cw = 150, cxx = VW - 6 - cw;
add(`<rect x="${cxx}" y="${cy}" width="${cw}" height="19" fill="#fff" stroke="#14213d" stroke-width="0.5"/>`);
add(`<path d="M${cxx} ${cy + 9.5}H${cxx + cw}M${cxx + 82} ${cy}V${cy + 19}M${cxx + 112} ${cy + 9.5}V${cy + 19}" stroke="#14213d" stroke-width="0.3"/>`);
text(cxx + 3, cy + 4, 'PRODUIT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 3, cy + 8, 'Boîte à couvercle arrondi', { size: 3.6, anchor: 'start', weight: 700 });
text(cxx + 85, cy + 4, 'DOCUMENT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 85, cy + 8, 'Plan de découpe', { size: 3.6, anchor: 'start', weight: 700 });
text(cxx + 3, cy + 13.5, 'ÉCHELLE · UNITÉ', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 3, cy + 17.5, 'Non contractuelle · mm', { size: 3.4, anchor: 'start' });
text(cxx + 85, cy + 13.5, 'INDICE', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 85, cy + 17.5, 'A', { size: 3.4, anchor: 'start' });
text(cxx + 115, cy + 13.5, 'ÉTABLI PAR', { size: 2.4, anchor: 'start', fill: '#777' });
text(cxx + 115, cy + 17.5, 'PackStudio', { size: 3.4, anchor: 'start' });
add('</svg>');

const svg = out.join('\n');
fs.writeFileSync(new URL('./boite-couvercle-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/boite-couvercle-plan.svg', import.meta.url), svg);
console.log('ok');
