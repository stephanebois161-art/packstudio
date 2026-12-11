// Plan technique de la boîte pignon à fenêtre et poignée : copie fidèle de la page du PDF source « 带窗的山形盒 » (tableau d'informations « 刀版信息 », légende, tracés, cotes).
// Tracés, cotes et couleurs viennent du PDF (docs/gwin-page.json, en points PDF, page de 3042,99 × 2103,80) ; les textes chinois sont traduits en français, les chiffres restent ceux du PDF.
import fs from 'fs';

const pg = JSON.parse(fs.readFileSync(new URL('./gwin-page.json', import.meta.url), 'utf8'));
const PW = 3042.9922, PH = 2103.797;
const CX0 = 60, CW = 2960, TOP = PH - 2080, BOT = 90; // zone rognée (x de 60 à 1810, du haut du titre jusqu'sous la dernière cote)
const H = PH - TOP - BOT;
const COL = { cut: '#3f3d99', fold: '#e8453c', bleed: '#6cc24a', dim: '#7a8a8f', ink: '#222222' };
const FR = {
  '刀版信息': 'Informations de découpe',
  '内尺寸(Inside dimensions)': 'Dimensions intérieures',
  '外尺寸(Outside dimensions)': 'Dimensions extérieures',
  '制造尺寸(Manufacture dimensions)': 'Dimensions de fabrication',
  '材质(Material)': 'Matière',
  '白卡纸': 'Carton blanc',
  '厚度(Thickness)': 'Épaisseur',
  '展开面积(Design area)': 'Surface développée',
  '盒型编号(Model ID)': 'Référence du modèle',
  '出血线': 'Saignée',
  '切割线': 'Coupe',
  '折叠线': 'Pli',
};
const fr = (t) => FR[t] || t.split('(W)').join('(l)');
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const FONT = "font-family=\"'Noto Sans CJK SC','Microsoft YaHei','PingFang SC','Segoe UI',Arial,sans-serif\"";
const out = [];
const add = (t) => out.push(t);
add(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(CW * 0.6)}" height="${Math.round(H * 0.6)}" viewBox="${CX0} ${TOP} ${CW} ${H}">`);
add(`<rect x="${CX0}" y="${TOP}" width="${CW}" height="${H}" fill="#fff"/>`);
add(`<g transform="matrix(1 0 0 -1 0 ${PH})" fill="none" stroke-linejoin="round" stroke-linecap="round">`);
pg.border.forEach((d) => add(`<path d="${d}" stroke="#2b2b2b" stroke-width="0.75"/>`));
['bleed', 'cut', 'fold'].forEach((k) => pg.legend[k].forEach((d) => add(`<path d="${d}" stroke="${COL[k]}" stroke-width="3.75"/>`)));
pg.bleed.forEach((d) => add(`<path d="${d}" stroke="${COL.bleed}" stroke-width="1.4173"/>`));
pg.dim.forEach((d) => add(`<path d="${d}" stroke="${COL.dim}" stroke-width="1.4173"/>`));
pg.fold.forEach((d) => add(`<path d="${d}" stroke="${COL.fold}" stroke-width="1.4173"/>`));
pg.cut.forEach((d) => add(`<path d="${d}" stroke="${COL.cut}" stroke-width="1.4173"/>`));
pg.fills.forEach((p) => add(`<path d="M${p.map(([x, y]) => `${x} ${y}`).join('L')}Z" fill="${COL.dim}" stroke="none"/>`));
add('</g>');
pg.text.forEach((l) => add(`<text x="${l.x}" y="${(PH - l.y).toFixed(2)}" font-size="${l.size}" fill="${COL.ink}" ${FONT}>${esc(fr(l.s))}</text>`));
add('</svg>');
const svg = out.join('\n');
fs.writeFileSync(new URL('./boite-pignon-fenetre-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/boite-pignon-fenetre-plan.svg', import.meta.url), svg);
console.log('ok', CW, Math.round(H));
