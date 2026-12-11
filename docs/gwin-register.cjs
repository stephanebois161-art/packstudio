// Enregistre le type « boite-pignon-fenetre » (catégorie Coffrets) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'boite-pignon-fenetre': {")) return s;
  return rep(s, n("  'plateau-alveoles': {\n"), n("  'boite-pignon-fenetre': {\n    label: 'Boîte pignon à fenêtre',\n    dims: { width: 300, depth: 150, height: 180 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'plateau-alveoles': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'boite-pignon-fenetre'")) return s;
  return s.replace(/^(.*type: 'coffret-bijoux'.*\r?\n)/m, (x) => x + n("      { type: 'boite-pignon-fenetre', title: 'Boîte pignon à fenêtre et poignée', text: 'Boîte pignon à fenêtre et poignée : quatre faces collées, fond automatique, épaules et poignée sur les grandes faces, fenêtre arrondie (300 × 150 × 180 mm).', icon: ICONS.boite },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="boite-pignon-fenetre"')) return s;
  const re = / *<button aria-pressed="false" data-type="coffret-bijoux">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="boite-pignon-fenetre">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 11l10-5 10 5v13l-10 5-10-5zM6 11l10 5 10-5M16 16v13"/></svg>\n              Boîte tiroir\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'boite-pignon-fenetre': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'boite-pignon-fenetre': 'plans/boite-pignon-fenetre-plan.svg',");
  if (!s.includes("'boite-pignon-fenetre': 8000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'boite-pignon-fenetre': 8000,");
  return s;
});
console.log('ok');
