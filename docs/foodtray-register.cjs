// Enregistre le type « plateau-repas » (catégorie Coffrets) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
const fs = require('fs');
const root = __dirname + '/..';
const edit = (f, fn) => {
  const p = `${root}/${f}`;
  const s = fs.readFileSync(p, 'utf8');
  const nl = s.includes('\r\n');
  const n = (x) => (nl ? x.replace(/\n/g, '\r\n') : x);
  fs.writeFileSync(p, fn(s, n));
};
const rep = (s, a, b) => {
  if (!s.includes(a)) throw new Error('manquant : ' + a.slice(0, 50));
  return s.replace(a, () => b);
};
edit('src/box.js', (s, n) => {
  if (s.includes("'plateau-repas': {")) return s;
  return rep(s, n("  'plateau-alveoles': {\n"), n("  'plateau-repas': {\n    label: 'Plateau alimentaire',\n    dims: { width: 120, depth: 75, height: 35 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'plateau-alveoles': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'plateau-repas'")) return s;
  return s.replace(/^(.*type: 'boite-jeu'.*\r?\n)/m, (x) => x + n("      { type: 'plateau-repas', title: 'Plateau alimentaire en papier', text: 'Plateau alimentaire en papier : une seule feuille, parois inclinées et oreilles d’angle rabattues contre les côtés (120 × 75 × 35 mm).', icon: ICONS.boite },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="plateau-repas"')) return s;
  const re = / *<button aria-pressed="false" data-type="boite-jeu">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="plateau-repas">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 11l10-5 10 5v13l-10 5-10-5zM6 11l10 5 10-5M16 16v13"/></svg>\n              Boîte tiroir\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'plateau-repas': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'plateau-repas': 'plans/plateau-repas-plan.svg',");
  if (!s.includes("'plateau-repas': 8000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'plateau-repas': 8000,");
  return s;
});
console.log('ok');
