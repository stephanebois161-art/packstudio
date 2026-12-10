// Enregistre le type « tiroir-fourreau » (catégorie Boîtes) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'tiroir-fourreau': {")) return s;
  return rep(s, n("  'plateau-alveoles': {\n"), n("  'tiroir-fourreau': {\n    label: 'Tiroir à fourreau',\n    dims: { width: 200.6, depth: 110.6, height: 51 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'plateau-alveoles': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'tiroir-fourreau'")) return s;
  return s.replace(/^(.*type: 'boite-patisserie'.*\r?\n)/m, (x) => x + n("      { type: 'tiroir-fourreau', title: 'Tiroir à fourreau', text: 'Coffret tiroir à fourreau : tiroir à parois doublées et ailettes d angle, fourreau à quatre faces dans lequel il coulisse (200,6 × 110,6 × 51 mm).', icon: ICONS.boite },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="tiroir-fourreau"')) return s;
  const re = / *<button aria-pressed="false" data-type="boite-patisserie">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="tiroir-fourreau">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 11l10-5 10 5v13l-10 5-10-5zM6 11l10 5 10-5M16 16v13"/></svg>\n              Caisse carrée\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'tiroir-fourreau': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'tiroir-fourreau': 'plans/tiroir-fourreau-plan.svg',");
  if (!s.includes("'tiroir-fourreau': 12000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'tiroir-fourreau': 8000,");
  return s;
});
console.log('ok');
