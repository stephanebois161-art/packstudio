// Enregistre un type (catégorie Coffrets) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
// Usage : node docs/sheet-register.cjs <type> "<Libellé>" "<texte du catalogue>" <largeur> <profondeur> <hauteur> <durée ms> [icône SVG path]
const fs = require('fs');
const root = __dirname + '/..';
const [type, label, text, W, D, H, dur, icon] = process.argv.slice(2);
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
  if (s.includes(`'${type}': {`)) return s;
  return rep(s, n("  'coffret-couvercle': {\n"), n(`  '${type}': {\n    label: '${label}',\n    dims: { width: ${W}, depth: ${D}, height: ${H} },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'coffret-couvercle': {\n`));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes(`type: '${type}'`)) return s;
  return s.replace(/^(.*type: 'coffret-couvercle'.*\r?\n)/m, (x) => x + n(`      { type: '${type}', title: '${label}', text: '${text.replace(/'/g, '’')}', icon: ICONS.coffret },\n`));
});
edit('editor.html', (s, n) => {
  if (s.includes(`data-type="${type}"`)) return s;
  const re = / *<button aria-pressed="false" data-type="coffret-couvercle">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n(`            <button aria-pressed="false" data-type="${type}">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="${icon || 'M5 11l11-5 11 5v11l-11 5-11-5zM5 11l11 5 11-5M16 16v11'}"/></svg>\n              ${label}\n            </button>\n`));
});
edit('src/editor.js', (s) => {
  if (!s.includes(`'${type}': 'plans`)) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", `'bac-echancre': 'plans/bac-echancre-plan.svg', '${type}': 'plans/${type}-plan.svg',`);
  if (!s.includes(`'${type}': ${dur}`)) s = rep(s, "'bac-echancre': 8000,", `'bac-echancre': 8000, '${type}': ${dur},`);
  return s;
});
console.log('ok');
