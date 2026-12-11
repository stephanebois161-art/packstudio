// Enregistre le type « boite-evasee » (catégorie Coffrets) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'boite-evasee': {")) return s;
  return rep(s, n("  'plateau-alveoles': {\n"), n("  'boite-evasee': {\n    label: 'Boîte évasée à bord festonné',\n    dims: { width: 80.6, depth: 68.6, height: 121.1 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'plateau-alveoles': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'boite-evasee'")) return s;
  return s.replace(/^(.*type: 'boite-pignon-fenetre'.*\r?\n)/m, (x) => x + n("      { type: 'boite-evasee', title: 'Boîte évasée à bord festonné', text: 'Boîte évasée à bord festonné : quatre parois trapézoïdales collées par une patte, fond automatique, grande ouverture (80,6 × 68,6 × 121,1 mm).', icon: ICONS.boite },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="boite-evasee"')) return s;
  const re = / *<button aria-pressed="false" data-type="boite-pignon-fenetre">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="boite-evasee">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 6h22l-4 21H9zM5 6l3 3 3-3 3 3 3-3 3 3 3-3 3 3"/></svg>\n              Boîte évasée\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'boite-evasee': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'boite-evasee': 'plans/boite-evasee-plan.svg',");
  if (!s.includes("'boite-evasee': 8000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'boite-evasee': 8000,");
  return s;
});
console.log('ok');
