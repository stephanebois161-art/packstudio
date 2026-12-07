// Enregistre le type « presentoir-retail » (catégorie Présentoirs) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'presentoir-retail': {")) return s;
  return rep(s, n("  'plateau-alveoles': {\n"), n("  'presentoir-retail': {\n    label: 'Présentoir de comptoir',\n    dims: { width: 311, depth: 207.5, height: 102 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'plateau-alveoles': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'presentoir-retail'")) return s;
  return s.replace(/^(.*type: 'plateau-alveoles'.*\r?\n)/m, (x) => x + n("      { type: 'presentoir-retail', title: 'Présentoir de comptoir à dos haut', text: 'Présentoir ouvert à dos haut doublé, parois latérales en pente à rebord doublé et paroi avant basse (311 × 207,5 × 102 mm).', icon: ICONS.presentoir },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="presentoir-retail"')) return s;
  const re = / *<button aria-pressed="false" data-type="plateau-alveoles">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="presentoir-retail">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M9 5h14v10H9zM5 15h22l-3 11H8z"/></svg>\n              Présentoir de comptoir\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'presentoir-retail': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'presentoir-retail': 'plans/presentoir-retail-plan.svg',");
  if (!s.includes("'presentoir-retail': 8000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'presentoir-retail': 8000,");
  return s;
});
console.log('ok');
