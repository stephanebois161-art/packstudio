// Enregistre le type « boite-hexagonale » (catégorie Coffrets) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'boite-hexagonale': {")) return s;
  return rep(s, n("  'coffret-couvercle': {\n"), n("  'boite-hexagonale': {\n    label: 'Boîte hexagonale',\n    dims: { width: 241.2, depth: 208.9, height: 160.6 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'coffret-couvercle': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'boite-hexagonale'")) return s;
  return s.replace(/^(.*type: 'coffret-couvercle'.*\r?\n)/m, (x) => x + n("      { type: 'boite-hexagonale', title: 'Boîte hexagonale', text: 'Boîte hexagonale en carton blanc : six panneaux et patte de collage, quatre rabats d’angle, fond et couvercle hexagonaux à languette (côté 120,6 × hauteur 160,6 mm, modèle 112700).', icon: ICONS.boite },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="boite-hexagonale"')) return s;
  const re = / *<button aria-pressed="false" data-type="coffret-couvercle">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="boite-hexagonale">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M9 8l7-4 7 4v14l-7 4-7-4zM9 8l7 4 7-4M16 12v14"/></svg>\n              Boîte hexagonale\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'boite-hexagonale': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'boite-hexagonale': 'plans/boite-hexagonale-plan.svg',");
  if (!s.includes("'boite-hexagonale': 5000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'boite-hexagonale': 5000,");
  return s;
});
console.log('ok');
