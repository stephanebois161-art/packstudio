// Enregistre le type « boite-burger » (catégorie Coffrets) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'boite-burger': {")) return s;
  return rep(s, n("  'bac-echancre': {\n"), n("  'boite-burger': {\n    label: 'Boîte hamburger à couvercle',\n    dims: { width: 95.6, depth: 103.6, height: 65.6 },\n    placements: { front: 'Dessus du couvercle', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'bac-echancre': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'boite-burger'")) return s;
  return s.replace(/^(.*type: 'boite-couvercle'.*\r?\n)/m, (x) => x + n("      { type: 'boite-burger', title: 'Boîte hamburger à couvercle', text: 'Boîte à couvercle articulé pour restauration rapide : fond et couvercle à parois et ailettes de coin, languette de verrouillage (95,6 × 103,6 × 65,6 mm).', icon: ICONS.boite },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="boite-burger"')) return s;
  const re = / *<button aria-pressed="false" data-type="bac-echancre">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="boite-burger">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 12h22v14H5zM9 12V7h14v5"/></svg>\n              Boîte à rabat\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'boite-burger': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'boite-burger': 'plans/boite-burger-plan.svg',");
  if (!s.includes("'boite-burger': 8000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'boite-burger': 8000,");
  return s;
});
console.log('ok');
