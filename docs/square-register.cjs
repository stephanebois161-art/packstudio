// Enregistre le type « boite-carree » (catégorie Coffrets) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'boite-carree': {")) return s;
  return rep(s, n("  'bac-echancre': {\n"), n("  'boite-carree': {\n    label: 'Boîte postale carrée ouverte',\n    dims: { width: 300, depth: 300, height: 50 },\n    placements: { front: 'Fond et couvercle', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'bac-echancre': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'boite-carree'")) return s;
  return s.replace(/^(.*type: 'boite-couvercle'.*\r?\n)/m, (x) => x + n("      { type: 'boite-carree', title: 'Boîte postale carrée ouverte', text: 'Boîte postale carrée ouverte : fond à quatre parois, paroi arrière doublée, couvercle articulé à languette (300 × 300 × 50 mm).', icon: ICONS.boite },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="boite-carree"')) return s;
  const re = / *<button aria-pressed="false" data-type="bac-echancre">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="boite-carree">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 12h22v14H5zM9 12V7h14v5"/></svg>\n              Boîte à rabat\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'boite-carree': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'boite-carree': 'plans/boite-carree-plan.svg',");
  if (!s.includes("'boite-carree': 8000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'boite-carree': 8000,");
  return s;
});
console.log('ok');
