// Enregistre le type « boite-tiroir » (catégorie Coffrets) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'boite-tiroir': {")) return s;
  return rep(s, n("  'plateau-alveoles': {\n"), n("  'boite-tiroir': {\n    label: 'Boîte tiroir',\n    dims: { width: 201.6, depth: 101.6, height: 50.6 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'plateau-alveoles': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'boite-tiroir'")) return s;
  return s.replace(/^(.*type: 'tiroir-fourreau'.*\r?\n)/m, (x) => x + n("      { type: 'boite-tiroir', title: 'Boîte tiroir à fourreau', text: 'Boîte tiroir à fourreau : tiroir à parois doublées et ailettes d angle, fourreau à quatre faces dans lequel il coulisse (201,6 × 101,6 × 50,6 mm).', icon: ICONS.boite },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="boite-tiroir"')) return s;
  const re = / *<button aria-pressed="false" data-type="tiroir-fourreau">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="boite-tiroir">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 11l10-5 10 5v13l-10 5-10-5zM6 11l10 5 10-5M16 16v13"/></svg>\n              Boîte tiroir\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'boite-tiroir': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'boite-tiroir': 'plans/boite-tiroir-plan.svg',");
  if (!s.includes("'boite-tiroir': 8000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'boite-tiroir': 8000,");
  return s;
});
console.log('ok');
