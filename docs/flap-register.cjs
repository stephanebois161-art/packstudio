// Enregistre le type « boite-rabat » (catégorie Coffrets) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'boite-rabat': {")) return s;
  return rep(s, n("  'bac-echancre': {\n"), n("  'boite-rabat': {\n    label: 'Boîte à couvercle rabattable',\n    dims: { width: 305, depth: 202, height: 62 },\n    placements: { front: 'Couvercle et faces visibles', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'bac-echancre': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'boite-rabat'")) return s;
  return s.replace(/^(.*type: 'coffret'.*\r?\n)/m, (x) => x + n("      { type: 'boite-rabat', title: 'Boîte à couvercle rabattable', text: 'Boîte en carton à couvercle rabattable : fond à pattes d’angle et couvercle articulé sur la paroi (305 × 202 × 62 mm).', icon: ICONS.coffret },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="boite-rabat"')) return s;
  const re = / *<button aria-pressed="false" data-type="bac-echancre">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="boite-rabat">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 12h22v14H5zM9 12V7h14v5"/></svg>\n              Boîte à rabat\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'boite-rabat': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'boite-rabat': 'plans/boite-rabat-plan.svg',");
  if (!s.includes("'boite-rabat': 8000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'boite-rabat': 8000,");
  return s;
});
console.log('ok');
