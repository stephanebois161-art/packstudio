// Enregistre le type « porte-bouteilles » dans box.js, catalog.js, editor.html et editor.js (une seule fois).
const fs = require('fs');
const root = __dirname + '/..';
const edit = (f, fn) => {
  const p = `${root}/${f}`;
  let s = fs.readFileSync(p, 'utf8');
  const nl = s.includes('\r\n');
  const n = (x) => (nl ? x.replace(/\n/g, '\r\n') : x);
  fs.writeFileSync(p, fn(s, n));
};
const rep = (s, a, b) => {
  if (!s.includes(a)) throw new Error('manquant : ' + a.slice(0, 50));
  return s.replace(a, () => b);
};
edit('src/box.js', (s, n) => {
  if (s.includes("'porte-bouteilles': {")) return s;
  return rep(s, n("  'bac-echancre': {\n"), n("  'porte-bouteilles': {\n    label: 'Porte-bouteilles à poignée',\n    dims: { width: 202, depth: 101, height: 152 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'bac-echancre': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'porte-bouteilles'")) return s;
  return s.replace(/^(.*type: 'bac-echancre'.*\r?\n)/m, (x) => x + n("      { type: 'porte-bouteilles', title: 'Porte-bouteilles à poignée', text: 'Porte-bouteilles en carton ondulé : manchon collé, poignée à volet double et fond à quatre rabats (modèle 170050).', icon: ICONS.presentoir },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="porte-bouteilles"')) return s;
  const re = / *<button aria-pressed="false" data-type="bac-echancre">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="porte-bouteilles">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M8 26V14h16v12zM12 14V6h8v8"/></svg>\n              Porte-bouteilles\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'porte-bouteilles': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'porte-bouteilles': 'plans/porte-bouteilles-plan.svg',");
  if (!s.includes("'porte-bouteilles': 8000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'porte-bouteilles': 8000,");
  return s;
});
console.log('ok');
