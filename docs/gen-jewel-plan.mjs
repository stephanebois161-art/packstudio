// Plan technique du coffret à bijoux : copie fidèle des sept pages du PDF source « 奢华珠宝礼盒 » (tableau d'informations « 刀版信息 », légende, titre de la pièce, tracés).
// Les tracés (coupe, plis, saignée), les textes et les couleurs viennent du PDF (docs/jewel-pages.json, en points PDF, page de 1341,07 × 1126,77) ; rien n'est redessiné.
// Chaque page est rognée sur son contenu et les sept pages sont disposées en grille de trois colonnes, pour que le plan reste lisible une fois affiché en entier.
import fs from 'fs';

const pages = JSON.parse(fs.readFileSync(new URL('./jewel-pages.json', import.meta.url), 'utf8'));
const PH = 1126.7672, GAP = 20;
const CX0 = 70, CW = 950, TOP = PH - 1100; // zone rognée : x de 70 à 1020, du haut du titre vers le bas du dessin
const COL = { cut: '#3f3d99', fold: '#e8453c', bleed: '#6cc24a', ink: '#222222' };
// traduction française des textes du PDF (chinois / anglais) ; les valeurs numériques restent celles du PDF
const FR = {
  '刀版信息': 'Informations de découpe',
  '内尺寸(Inside dimensions)': 'Dimensions intérieures',
  '外尺寸(Outside dimensions)': 'Dimensions extérieures',
  '制造尺寸(Manufacture dimensions)': 'Dimensions de fabrication',
  '材质(Material)': 'Matière',
  '铜版纸157g': 'Papier couché 157 g',
  '厚度(Thickness)': 'Épaisseur',
  '展开面积(Design area)': 'Surface développée',
  '盒型编号(Model ID)': 'Référence du modèle',
  '出血线': 'Saignée',
  '切割线': 'Coupe',
  '折叠线': 'Pli',
  '内盒面纸': 'Papier de surface · boîte intérieure',
  '内盒灰板': 'Carton gris · boîte intérieure',
  '外盒面纸': 'Papier de surface · boîte extérieure',
  '连接面纸(右)': 'Papier de liaison (droite)',
  '连接面纸(左)': 'Papier de liaison (gauche)',
  '外盒灰板': 'Carton gris · boîte extérieure',
  '外盒底板': 'Fond · boîte extérieure',
};
const fr = (t) => FR[t] || t.split('(W)').join('(l)');
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const FONT = "font-family=\"'Noto Sans CJK SC','Microsoft YaHei','PingFang SC','Segoe UI',Arial,sans-serif\"";
const nums = (d) => [...d.matchAll(/-?\d+\.?\d*/g)].map((m) => +m[0]);
// hauteur utile de chaque page : jusqu'au point le plus bas du dessin
const lowY = (pg) => {
  let m = 1e9;
  [...pg.cut, ...pg.fold, ...pg.bleed].forEach((d) => nums(d).forEach((v, i) => i % 2 === 1 && (m = Math.min(m, v))));
  pg.rects.forEach((r) => (m = Math.min(m, r.y)));
  return m;
};
const cols = 3;
const rows = [];
pages.forEach((pg, i) => {
  const r = Math.floor(i / cols);
  (rows[r] = rows[r] || []).push(pg);
  pg.hc = PH - TOP - (PH - lowY(pg)) > 0 ? lowY(pg) : 0;
});
const crop = (pg) => ({ y0: TOP, h: PH - lowY(pg) - TOP + 24 });
const rowH = rows.map((r) => Math.max(...r.map((pg) => crop(pg).h)));
const cwOf = (pg) => (pg.id === 5 ? 1200 : CW); // la page 5 a un tableau plus large (jusqu'à x = 1256)
const W = Math.max(...rows.map((r) => r.reduce((a, pg) => a + cwOf(pg) + GAP, GAP)));
const H = rowH.reduce((a, b) => a + b, 0) + (rows.length + 1) * GAP;
const out = [];
const add = (t) => out.push(t);
// taille d'affichage explicite (1 px par point PDF) : le navigateur montre le plan en grand, avec défilement, au lieu de le réduire pour tout faire tenir dans la fenêtre
const Z = 1.0;
add(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W * Z)}" height="${Math.round(H * Z)}" viewBox="0 0 ${W} ${H}">`);
add('<rect width="100%" height="100%" fill="#e9ecf3"/>');
let yy = GAP;
rows.forEach((row, r) => {
  let ox = GAP;
  row.forEach((pg) => {
    const { y0, h } = crop(pg);
    // le groupe place la zone rognée de la page en (ox, yy)
    add(`<g transform="translate(${ox - CX0} ${yy - y0})">`);
    add(`<clipPath id="c${pg.id}"><rect x="${CX0}" y="${y0}" width="${cwOf(pg)}" height="${rowH[r]}"/></clipPath>`);
    add(`<rect x="${CX0}" y="${y0}" width="${cwOf(pg)}" height="${rowH[r]}" fill="#fff"/>`);
    add(`<g clip-path="url(#c${pg.id})">`);
    add(`<g transform="matrix(1 0 0 -1 0 ${PH})" fill="none" stroke-linejoin="round" stroke-linecap="round">`);
    pg.border.forEach((d) => add(`<path d="${d}" stroke="#2b2b2b" stroke-width="0.75"/>`));
    ['bleed', 'cut', 'fold'].forEach((k) => pg.legend[k].forEach((d) => add(`<path d="${d}" stroke="${COL[k]}" stroke-width="3.75"/>`)));
    pg.bleed.forEach((d) => add(`<path d="${d}" stroke="${COL.bleed}" stroke-width="1.4173"/>`));
    pg.fold.forEach((d) => add(`<path d="${d}" stroke="${COL.fold}" stroke-width="1.4173"/>`));
    pg.cut.forEach((d) => add(`<path d="${d}" stroke="${COL.cut}" stroke-width="1.4173"/>`));
    pg.rects.forEach((q) => add(`<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" stroke="${COL.cut}" stroke-width="1.4173"/>`));
    add('</g>');
    pg.text.forEach((l) => {
      const big = l.size > 15 && l.s !== '刀版信息'; // titre de la pièce : centré sur l'emplacement d'origine
      const cx = big ? l.x + (l.s.length * l.size) / 2 : l.x;
      add(`<text x="${cx.toFixed(2)}" y="${(PH - l.y).toFixed(2)}" font-size="${l.size}" fill="${COL.ink}" ${big ? 'text-anchor="middle" ' : ''}${FONT}>${esc(fr(l.s))}</text>`);
    });
    add('</g>');
    add('</g>');
    ox += cwOf(pg) + GAP;
  });
  yy += rowH[r] + GAP;
});
add('</svg>');
const svg = out.join('\n');
fs.writeFileSync(new URL('./coffret-bijoux-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/coffret-bijoux-plan.svg', import.meta.url), svg);
console.log('ok', W.toFixed(0), H.toFixed(0), rowH.map((v) => v.toFixed(0)).join(','));
