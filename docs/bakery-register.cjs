// Enregistre le type « boite-patisserie » (catégorie Boîtes) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'boite-patisserie': {")) return s;
  return rep(s, n("  'plateau-alveoles': {\n"), n("  'boite-patisserie': {\n    label: 'Boîte pâtisserie',\n    dims: { width: 200, depth: 150, height: 51 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'plateau-alveoles': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'boite-patisserie'")) return s;
  return s.replace(/^(.*type: 'boite-poignee-carree'.*\r?\n)/m, (x) => x + n("      { type: 'boite-patisserie', title: 'Boîte pâtisserie à fenêtre', text: 'Boîte pâtisserie à couvercle à fenêtre : plateau à côtés doublés, couvercle articulé avec volet et languette, présentoir surélevé replié dans la boîte (200 × 150 × 51 mm).', icon: ICONS.boite },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="boite-patisserie"')) return s;
  const re = / *<button aria-pressed="false" data-type="boite-poignee-carree">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="boite-patisserie">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 11l10-5 10 5v13l-10 5-10-5zM6 11l10 5 10-5M16 16v13"/></svg>\n              Caisse carrée\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'boite-patisserie': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'boite-patisserie': 'plans/boite-patisserie-plan.svg',");
  if (!s.includes("'boite-patisserie': 8000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'boite-patisserie': 8000,");
  return s;
});
console.log('ok');
