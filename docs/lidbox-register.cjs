// Enregistre le type « coffret-couvercle » (catégorie Coffrets) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'coffret-couvercle': {")) return s;
  return rep(s, n("  'plateau-alveoles': {\n"), n("  'coffret-couvercle': {\n    label: 'Coffret rigide à couvercle',\n    dims: { width: 184, depth: 104, height: 84 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'plateau-alveoles': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'coffret-couvercle'")) return s;
  return s.replace(/^(.*type: 'boite-evasee'.*\r?\n)/m, (x) => x + n("      { type: 'coffret-couvercle', title: 'Coffret rigide à couvercle', text: 'Coffret rigide à couvercle : plateau et col en carton gris recouvert de papier, couvercle qui coiffe le col (184 × 104 × 84 mm).', icon: ICONS.boite },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="coffret-couvercle"')) return s;
  const re = / *<button aria-pressed="false" data-type="boite-evasee">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="coffret-couvercle">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 12h22v4H5zM7 16h18v11H7z"/></svg>\n              Coffret à couvercle\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'coffret-couvercle': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'coffret-couvercle': 'plans/coffret-couvercle-plan.svg',");
  if (!s.includes("'coffret-couvercle': 5000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'coffret-couvercle': 8000,");
  return s;
});
console.log('ok');
