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

const f = (n) => (Math.round(n * 10) / 10).toString();
const X0 = 45, Y0 = 82;
const VW = X0 + xEnd + 70, VH = 290;
const px = (x) => X0 + x, py = (y) => Y0 + y;
const out = [];
const add = (s) => out.push(s);
const FONT = "font-family=\"'Microsoft YaHei','PingFang SC','Noto Sans CJK SC',sans-serif\"";
const text = (x, y, s, { size = 4.2, anchor = 'middle', fill = '#222', weight = 400 } = {}) =>
  add(`<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}" font-weight="${weight}" ${FONT}>${s}</text>`);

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

add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(VW)} ${VH}" width="${f(VW * 4)}" height="${VH * 4}">`);
add('<rect width="100%" height="100%" fill="#fff"/>');
add(`<rect x="3" y="3" width="${f(VW - 6)}" height="${VH - 6}" fill="none" stroke="#222" stroke-width="0.5"/>`);
text(X0, 18, '台式展示架（12孔）— 展开图 / 刀版图', { size: 7, anchor: 'start', weight: 700 });
text(X0, 27, `按参考图透视校正后量得（以孔为基准）· 换算为宽 A=${A} mm · 单位 mm · 背板 P 长度图上看不全，为估算`, { size: 3.6, anchor: 'start', fill: '#555' });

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
const ap = Math.hypot(flap, fold - notchA), xAp = fold + ap; //裙边：托盘前沿折下的一段，长度 = 缺口斜边
line(xAp, 0, xAp, A, FOLD);
const xL = xAp + (notchA - tab); // 2e pli du plateau : 67.9 apres le pli de la jupe
line(xL, 0, xL, A, FOLD);

// 12 trous : 4 dans le sens de la feuille, 3 dans la largeur, centrés sur le plateau carré
const cx0 = fold + T / 2;
for (let j = 0; j < 4; j++)
  for (let i = 0; i < 3; i++)
    add(`<circle cx="${f(px(cx0 + (j - 1.5) * pitchX))}" cy="${f(py(A / 2 + (i - 1) * pitchY))}" r="${f(dia / 2)}" fill="#fff" stroke="#d31f1f" stroke-width="0.5"/>`);

// Fentes du dos : sur les lignes des côtés, de part et d'autre du pli plateau / dos
[flap, A - flap].forEach((y) => line(slitC - slitL / 2, y, slitC + slitL / 2, y, CUT));

// Libellés
text(px(tab + (fold - tab) / 2), py(A / 2 + 1.5), '底板 L', { size: 5, weight: 700, fill: '#2b3a7a' });
text(px(tab + (fold - tab) / 2), py(flap / 2 + 1.2), '侧板', { size: 3.4, fill: '#2b3a7a' });
text(px(tab + (fold - tab) / 2), py(A - flap / 2 + 1.2), '侧板', { size: 3.4, fill: '#2b3a7a' });
text(px(fold + T / 2), py(A - 8), '托盘 T（12孔）', { size: 4.6, weight: 700, fill: '#2b3a7a' });
text(px(xT + P / 2), py(A / 2 + 1.5), '背板 P（估算）', { size: 5, weight: 700, fill: '#a35a00' });
text(px(tab / 2), py(A / 2), '', { size: 3 });

// Cotes au-dessus
dimH(0, tab, py(-6), f(tab));
dimH(tab, fold, py(-6), f(fold - tab));
dimH(fold, xT, py(-6), f(T));
dimH(xT, xEnd, py(-6), `${f(P)}*`);
dimH(0, fold, py(-16), `底板 ${f(fold)}`);
dimH(fold, xT, py(-16), `托盘 ${f(T)}`);
dimH(xT, xEnd, py(-16), `背板 ≈${f(P)}`);
dimH(0, xEnd, py(-27), `总长 ≈${f(xEnd)}`);
// Cotes verticales
dimV(px(xEnd) + 9, 0, A, `A = ${A}`);
dimV(px(-7), 0, flap, `${f(flap)}`, -1);
dimV(px(-7), flap, A - flap, `${f(A - 2 * flap)}`, -1);
// Détails
dimH(fold, xAp, py(A + 10), `裙边 ${f(ap)}`);
const rowY = A / 2 - pitchY;
dimH(cx0 - 1.5 * pitchX, cx0 - 0.5 * pitchX, py(rowY - 7), `${f(pitchX)}`);
dimV(px(cx0 + 1.5 * pitchX) + 9, A / 2 - pitchY, A / 2, `${f(pitchY)}`);
text(px(cx0), py(A / 2 + pitchY + dia / 2 + 5.5), `孔径 Ø${f(dia)}`, { size: 3.4, fill: '#a01919' });
text(px(notchA - 1), py(flap + 5), `缺口 ${f(fold - notchA)} × ${f(flap)}`, { size: 3, anchor: 'end', fill: '#a01919' });
text(px(slitC), py(flap - 3), `插口 ${f(slitL)}`, { size: 3, fill: '#a01919' });

// Légende et notes
const ly = Y0 + A + 24;
add(`<path d="M${X0} ${ly}h14" ${CUT}/>`);
text(X0 + 17, ly + 1.4, '切刀线（裁切）', { size: 3.6, anchor: 'start' });
add(`<path d="M${X0 + 62} ${ly}h14" ${FOLD}/>`);
text(X0 + 79, ly + 1.4, '折线（压痕）', { size: 3.6, anchor: 'start' });
const notes = [
  '图中尺寸由参考图透视校正后按比例量得，换算为宽 A = 110 mm；其他宽度按比例缩放。',
  '12 个孔在托盘正中：沿长度方向 4 个、沿宽度方向 3 个；托盘为正方形（长 = 宽）。',
  '缺口为直角三角形：垂直边在托盘一侧，斜边朝向底板一侧；上下两侧对称。',
  '* 背板 P 在参考图中被裁掉，长度为估算，请以实物为准。',
];
notes.forEach((s, i) => text(X0, ly + 12 + i * 6.2, s, { size: 3.6, anchor: 'start', fill: i === 3 ? '#a01919' : '#222' }));
text(X0 + xEnd, VH - 9, 'PackStudio · 12孔展示架', { size: 3.2, anchor: 'end', fill: '#888' });

add('</svg>');
fs.writeFileSync(new URL('./presentoir-12-trous-plan.svg', import.meta.url), out.join('\n'));
console.log('ok', { tab: f(tab), flap: f(flap), notchA: f(notchA), fold: f(fold), xT: f(xT), xEnd: f(xEnd), pitchX: f(pitchX), pitchY: f(pitchY), dia: f(dia), slitL: f(slitL) });
