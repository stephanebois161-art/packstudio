// Planche technique (SVG) du présentoir 12 trous, d'après la mesure de l'image de référence.
// L'image a été redressée (homographie calée sur la grille régulière des 12 trous, trous ronds) ; toutes les cotes
// ci-dessous en sont déduites, ramenées à une largeur A = 110 mm. Seule la longueur du dos (P) n'est pas visible
// entièrement sur l'image : elle est estimée.
import fs from 'fs';

const A = 110; // largeur de la feuille (mm)
const q = A / 6.17; // unité mesurée dans la largeur
const u = q * 0.78; // unité mesurée dans le sens de la feuille (trous ronds)
const tab = (11.24 - 10.83) * u; // languette d'extrémité
const flap = 1.08 * q; // largeur des côtés
const notchA = (11.24 - 5.95) * u; // début du biseau du côté
const fold = (11.24 - 5.45) * u; // pli plancher / plateau
const T = A; // plateau carré
const xT = fold + T;
const P = 90; // dos (estimé)
const xEnd = xT + P;
const pitchX = u, pitchY = q, dia = 0.51 * q;
const slitL = 1.6 * u, slitC = xT; // fentes centrées sur le pli plateau / dos

// Décimale à la française : 20,5
const f = (n) => (Math.round(n * 10) / 10).toString();
const fr = (n) => f(n).replace('.', ',');
const X0 = 45, Y0 = 82;
const VW = X0 + xEnd + 70, VH = 300;
const px = (x) => X0 + x, py = (y) => Y0 + y;
const out = [];
const add = (s) => out.push(s);
const FONT = 'font-family="Inter, \'Segoe UI\', Arial, Helvetica, sans-serif"';
const text = (x, y, s, { size = 4.2, anchor = 'middle', fill = '#222', weight = 400, rotate = 0, italic = false } = {}) =>
  add(`<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}" font-weight="${weight}"${italic ? ' font-style="italic"' : ''} ${FONT}${rotate ? ` transform="rotate(${rotate} ${f(x)} ${f(y)})"` : ''}>${s}</text>`);

function dimH(xa, xb, y, label) {
  const a = px(xa), b = px(xb);
  add(`<g stroke="#555" stroke-width="0.25" fill="none"><path d="M${f(a)} ${f(y - 2)}V${f(y + 2)}M${f(b)} ${f(y - 2)}V${f(y + 2)}M${f(a)} ${f(y)}H${f(b)}"/></g>`);
  add(`<path d="M${f(a)} ${f(y)}l2.4 -0.9v1.8zM${f(b)} ${f(y)}l-2.4 -0.9v1.8z" fill="#555"/>`);
  text((a + b) / 2, y - 1.6, label, { size: 3.4, fill: '#333' });
}
function dimV(x, ya, yb, label, side = 1) {
  const a = py(ya), b = py(yb);
  add(`<g stroke="#555" stroke-width="0.25" fill="none"><path d="M${f(x - 2)} ${f(a)}H${f(x + 2)}M${f(x - 2)} ${f(b)}H${f(x + 2)}M${f(x)} ${f(a)}V${f(b)}"/></g>`);
  add(`<path d="M${f(x)} ${f(a)}l-0.9 2.4h1.8zM${f(x)} ${f(b)}l-0.9 -2.4h1.8z" fill="#555"/>`);
  text(x + 2.8 * side, (a + b) / 2 + 1.2, label, { size: 3.4, fill: '#333', anchor: side > 0 ? 'start' : 'end' });
}
const line = (x1, y1, x2, y2, st) => add(`<path d="M${f(px(x1))} ${f(py(y1))}L${f(px(x2))} ${f(py(y2))}" ${st}/>`);
const CUT = 'stroke="#d31f1f" stroke-width="0.6" fill="none"';
const FOLD = 'stroke="#2b5cff" stroke-width="0.5" stroke-dasharray="3 1.8" fill="none"';
// Repère de pli : pastille numérotée sous le patron
const marker = (x, n) => {
  add(`<circle cx="${f(px(x))}" cy="${f(py(A + 5))}" r="2.6" fill="#fff" stroke="#2b5cff" stroke-width="0.45"/>`);
  text(px(x), py(A + 6.3), String(n), { size: 3.3, weight: 700, fill: '#2b5cff' });
};

add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(VW)} ${VH}">`);
add('<rect width="100%" height="100%" fill="#fff"/>');
add(`<rect x="3" y="3" width="${f(VW - 6)}" height="${VH - 6}" fill="none" stroke="#222" stroke-width="0.5"/>`);
text(X0, 17, 'Présentoir de comptoir 12 trous — Plan de découpe (patron à plat)', { size: 6.6, anchor: 'start', weight: 700, fill: '#14213d' });
text(X0, 25.5, `Dimensions relevées sur l'image de référence (corrigée de la perspective, calée sur les trous) · ramenées à une largeur A = ${A} mm · unité : mm`, { size: 3.4, anchor: 'start', fill: '#555' });
add(`<path d="M${X0} 30H${f(VW - 45)}" stroke="#14213d" stroke-width="0.4"/>`);

// Fonds de zones
add(`<rect x="${f(px(0))}" y="${f(py(0))}" width="${f(fold)}" height="${A}" fill="#eef2fc"/>`);
[[0, flap], [A - flap, A]].forEach(([a, b]) => add(`<rect x="${f(px(0))}" y="${f(py(a))}" width="${f(fold)}" height="${f(b - a)}" fill="#e4e9f7"/>`));
add(`<rect x="${f(px(fold))}" y="${f(py(0))}" width="${f(T)}" height="${A}" fill="#f4f6fd"/>`);
add(`<rect x="${f(px(xT))}" y="${f(py(0))}" width="${f(P)}" height="${A}" fill="#fff2e0"/>`);

// Contour de coupe : encoche triangulaire (jambe verticale côté plateau), identique en haut et en bas
const o = [[0, 0], [notchA, 0], [fold, flap], [fold, 0], [xEnd, 0], [xEnd, A], [fold, A], [fold, A - flap], [notchA, A], [0, A]];
add(`<path d="M${o.map(([x, y]) => `${f(px(x))} ${f(py(y))}`).join('L')}Z" fill="none" stroke="#d31f1f" stroke-width="0.6" stroke-linejoin="round"/>`);

// Fentes courtes qui séparent les côtés de la languette d'extrémité
[[0, flap], [A - flap, A]].forEach(([a, b]) => line(tab, a, tab, b, CUT));
// Plis des côtés (le long de la feuille) puis plis transversaux
[flap, A - flap].forEach((y) => line(0, y, fold, y, FOLD));
line(fold, flap, fold, A - flap, FOLD);
line(xT, 0, xT, A, FOLD);
const ap = Math.hypot(flap, fold - notchA), xAp = fold + ap; // jupe : première partie du plateau, longueur = biseau des côtés
line(xAp, 0, xAp, A, FOLD);
const xL = xAp + (notchA - tab); // 2e pli du plateau : 67,9 après le pli de la jupe
line(xL, 0, xL, A, FOLD);

// 12 trous : 4 dans le sens de la feuille, 3 dans la largeur, centrés sur le plateau carré
const cx0 = fold + T / 2;
for (let j = 0; j < 4; j++)
  for (let i = 0; i < 3; i++)
    add(`<circle cx="${f(px(cx0 + (j - 1.5) * pitchX))}" cy="${f(py(A / 2 + (i - 1) * pitchY))}" r="${f(dia / 2)}" fill="#fff" stroke="#d31f1f" stroke-width="0.5"/>`);

// Fentes du dos : sur les lignes des côtés, de part et d'autre du pli plateau / dos
[flap, A - flap].forEach((y) => line(slitC - slitL / 2, y, slitC + slitL / 2, y, CUT));

// Libellés des zones
const cF = px(tab + (fold - tab) / 2);
text(cF, py(A / 2 + 1.5), 'PLANCHER', { size: 5, weight: 700, fill: '#2b3a7a' });
text(cF, py(A / 2 + 7.5), `L = ${fr(fold - tab)} mm`, { size: 3.4, fill: '#2b3a7a' });
text(cF, py(flap / 2 + 1.2), 'FLANC', { size: 3.4, fill: '#2b3a7a' });
text(cF, py(A - flap / 2 + 1.2), 'FLANC', { size: 3.4, fill: '#2b3a7a' });
text(px((fold + xAp) / 2) + 1.2, py(A / 2), 'JUPE', { size: 3.4, weight: 700, fill: '#2b3a7a', rotate: -90 });
text(px((xAp + xL) / 2), py(A - 8), 'PLATEAU PERCÉ (12 trous)', { size: 4.2, weight: 700, fill: '#2b3a7a' });
text(px((xL + xT) / 2) + 1.2, py(A / 2), 'RABAT', { size: 3.4, weight: 700, fill: '#2b3a7a', rotate: -90 });
text(px(xT + P / 2), py(A / 2 + 1.5), 'DOS', { size: 5, weight: 700, fill: '#a35a00' });
text(px(xT + P / 2), py(A / 2 + 7.5), `P ≈ ${fr(P)} mm (estimé)`, { size: 3.4, fill: '#a35a00' });
text(px(tab / 2) - 0.3, py(A / 2), 'LANGUETTE', { size: 2.6, fill: '#2b3a7a', rotate: -90 });

// Cotes au-dessus
dimH(0, tab, py(-6), fr(tab));
dimH(tab, fold, py(-6), fr(fold - tab));
dimH(fold, xT, py(-6), fr(T));
dimH(xT, xEnd, py(-6), `${fr(P)}*`);
dimH(0, fold, py(-16), `Plancher ${fr(fold)}`);
dimH(fold, xT, py(-16), `Plateau ${fr(T)}`);
dimH(xT, xEnd, py(-16), `Dos ≈ ${fr(P)}`);
dimH(0, xEnd, py(-27), `Longueur totale ≈ ${fr(xEnd)}`);
// Cotes verticales
dimV(px(xEnd) + 9, 0, A, `A = ${A}`);
dimV(px(-7), 0, flap, `${fr(flap)}`, -1);
dimV(px(-7), flap, A - flap, `${fr(A - 2 * flap)}`, -1);
// Détails : jupe, plateau percé, rabat
dimH(fold, xAp, py(A + 15), `Jupe ${fr(ap)}`);
dimH(xAp, xL, py(A + 15), `Plateau percé ${fr(xL - xAp)}`);
dimH(xL, xT, py(A + 15), `Rabat ${fr(xT - xL)}`);
[[fold, 1], [xAp, 2], [xL, 3], [xT, 4]].forEach(([x, n]) => marker(x, n));
const rowY = A / 2 - pitchY;
dimH(cx0 - 1.5 * pitchX, cx0 - 0.5 * pitchX, py(rowY - 7), `${fr(pitchX)}`);
dimV(px(cx0 + 1.5 * pitchX) + 9, A / 2 - pitchY, A / 2, `${fr(pitchY)}`);
text(px(cx0), py(A / 2 + pitchY + dia / 2 + 5.5), `Perçage Ø ${fr(dia)} × 12`, { size: 3.4, fill: '#a01919' });
text(px(notchA - 1), py(flap + 5), `Biseau ${fr(fold - notchA)} × ${fr(flap)}`, { size: 3, anchor: 'end', fill: '#a01919' });
text(px(slitC), py(flap - 3), `Fente ${fr(slitL)}`, { size: 3, fill: '#a01919' });

// Légende
const ly = Y0 + A + 30;
add(`<rect x="${X0}" y="${ly - 6}" width="${f(xEnd)}" height="14" fill="none" stroke="#bbb" stroke-width="0.3"/>`);
text(X0 + 3, ly + 1.2, 'LÉGENDE', { size: 3.2, anchor: 'start', weight: 700, fill: '#14213d' });
add(`<path d="M${X0 + 28} ${ly}h14" ${CUT}/>`);
text(X0 + 45, ly + 1.2, 'Trait de coupe (couteau)', { size: 3.4, anchor: 'start' });
add(`<path d="M${X0 + 100} ${ly}h14" ${FOLD}/>`);
text(X0 + 117, ly + 1.2, 'Pli (rainage)', { size: 3.4, anchor: 'start' });
add(`<circle cx="${X0 + 155}" cy="${ly}" r="2.6" fill="#fff" stroke="#2b5cff" stroke-width="0.45"/>`);
text(X0 + 155, ly + 1.2, '1', { size: 3.3, weight: 700, fill: '#2b5cff' });
text(X0 + 160, ly + 1.2, 'Numéro de pli (voir ordre de montage)', { size: 3.4, anchor: 'start' });

// Notes et ordre de montage
const ny = ly + 17;
text(X0, ny, 'NOTES', { size: 3.4, anchor: 'start', weight: 700, fill: '#14213d' });
const notes = [
  `Cotes relevées sur l'image de référence puis ramenées à A = ${A} mm ; les autres largeurs sont proportionnelles.`,
  '12 trous au centre du plateau : 4 dans le sens de la feuille, 3 dans la largeur ; plateau carré (longueur = largeur).',
  'Biseaux des flancs en triangle rectangle : côté vertical vers le plateau, côté oblique vers le plancher ; haut et bas symétriques.',
  'La languette d\'extrémité (5,7) fait corps avec le flanc : ils se plient ensemble, en un seul pli.',
  '* La longueur du dos P n\'est pas entièrement visible sur l\'image de référence : valeur estimée, à valider sur échantillon.',
];
notes.forEach((s, i) => text(X0, ny + 6 + i * 5.6, s, { size: 3.3, anchor: 'start', fill: i === notes.length - 1 ? '#a01919' : '#222' }));
const ox = X0 + 208;
text(ox, ny, 'ORDRE DE MONTAGE (d\'après la vidéo)', { size: 3.4, anchor: 'start', weight: 700, fill: '#14213d' });
[
  '1. Relever les deux flancs (avec leur languette).',
  '2. Dresser d\'un bloc jupe, plateau, rabat et dos autour du pli 1.',
  '3. Refermer ensemble les plis 2, 3 et 4 : le plateau se',
  '    couche au-dessus du plancher, le dos reste debout.',
].forEach((s, i) => text(ox, ny + 6 + i * 5.6, s, { size: 3.3, anchor: 'start' }));

// Cartouche
const cy = VH - 24, cw = 150, cx = VW - 6 - cw;
add(`<rect x="${f(cx)}" y="${cy}" width="${cw}" height="19" fill="#fff" stroke="#14213d" stroke-width="0.5"/>`);
add(`<path d="M${f(cx)} ${cy + 9.5}H${f(cx + cw)}M${f(cx + 82)} ${cy}V${cy + 19}M${f(cx + 112)} ${cy + 9.5}V${cy + 19}" stroke="#14213d" stroke-width="0.3"/>`);
text(cx + 3, cy + 4, 'PRODUIT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cx + 3, cy + 8, 'Présentoir de comptoir 12 trous', { size: 3.6, anchor: 'start', weight: 700 });
text(cx + 85, cy + 4, 'DOCUMENT', { size: 2.4, anchor: 'start', fill: '#777' });
text(cx + 85, cy + 8, 'Plan de découpe', { size: 3.6, anchor: 'start', weight: 700 });
text(cx + 3, cy + 13.5, 'ÉCHELLE · UNITÉ', { size: 2.4, anchor: 'start', fill: '#777' });
text(cx + 3, cy + 17.5, 'Non contractuelle · mm', { size: 3.4, anchor: 'start' });
text(cx + 85, cy + 13.5, 'INDICE', { size: 2.4, anchor: 'start', fill: '#777' });
text(cx + 85, cy + 17.5, 'A', { size: 3.4, anchor: 'start' });
text(cx + 115, cy + 13.5, 'ÉTABLI PAR', { size: 2.4, anchor: 'start', fill: '#777' });
text(cx + 115, cy + 17.5, 'PackStudio', { size: 3.4, anchor: 'start' });

add('</svg>');
fs.writeFileSync(new URL('./presentoir-12-trous-plan.svg', import.meta.url), out.join('\n'));
// Copie servie par le site (dossier public/) : lien « Plan technique » dans l'éditeur.
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/presentoir-12-trous-plan.svg', import.meta.url), out.join('\n'));
console.log('ok', { tab: f(tab), flap: f(flap), notchA: f(notchA), fold: f(fold), xT: f(xT), xEnd: f(xEnd), pitchX: f(pitchX), pitchY: f(pitchY), dia: f(dia), slitL: f(slitL) });
