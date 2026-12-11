// Plan technique du coffret à bijoux : copie fidèle des sept pages du PDF source « 奢华珠宝礼盒 » (tableau d'informations « 刀版信息 », légende, titre de la pièce, tracés).
// Les tracés (coupe, plis, saignée), les textes et les couleurs viennent du PDF (docs/jewel-pages.json, en points PDF, page de 1341,07 × 1126,77) ; rien n'est redessiné.
import fs from 'fs';

const pages = JSON.parse(fs.readFileSync(new URL('./jewel-pages.json', import.meta.url), 'utf8'));
const PW = 1341.0709, PH = 1126.7672, GAP = 24;
const COL = { cut: '#3f3d99', fold: '#e8453c', bleed: '#6cc24a', ink: '#222222' };
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const FONT = "font-family=\"'Noto Sans CJK SC','Microsoft YaHei','PingFang SC','Segoe UI',Arial,sans-serif\"";
const out = [];
const add = (t) => out.push(t);
add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${pages.length * (PH + GAP) - GAP}">`);
add('<rect width="100%" height="100%" fill="#e9ecf3"/>');
pages.forEach((pg, i) => {
  const oy = i * (PH + GAP);
  add(`<g transform="translate(0 ${oy})">`);
  add(`<rect width="${PW}" height="${PH}" fill="#fff"/>`);
  // tracés : coordonnées PDF (y vers le haut) -> retournement vertical
  add(`<g transform="matrix(1 0 0 -1 0 ${PH})" fill="none" stroke-linejoin="round" stroke-linecap="round">`);
  pg.border.forEach((d) => add(`<path d="${d}" stroke="#2b2b2b" stroke-width="0.75"/>`));
  ['bleed', 'cut', 'fold'].forEach((k) => pg.legend[k].forEach((d) => add(`<path d="${d}" stroke="${COL[k]}" stroke-width="3.75"/>`)));
  pg.bleed.forEach((d) => add(`<path d="${d}" stroke="${COL.bleed}" stroke-width="1.4173"/>`));
  pg.fold.forEach((d) => add(`<path d="${d}" stroke="${COL.fold}" stroke-width="1.4173"/>`));
  pg.cut.forEach((d) => add(`<path d="${d}" stroke="${COL.cut}" stroke-width="1.4173"/>`));
  pg.rects.forEach((r) => add(`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" stroke="${COL.cut}" stroke-width="1.4173"/>`));
  add('</g>');
  pg.text.forEach((l) => add(`<text x="${l.x}" y="${(PH - l.y).toFixed(2)}" font-size="${l.size}" fill="${COL.ink}" ${FONT}>${esc(l.s)}</text>`));
  add('</g>');
});
add('</svg>');
const svg = out.join('\n');
fs.writeFileSync(new URL('./coffret-bijoux-plan.svg', import.meta.url), svg);
fs.mkdirSync(new URL('../public/plans/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../public/plans/coffret-bijoux-plan.svg', import.meta.url), svg);
console.log('ok', svg.length);
