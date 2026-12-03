// Enregistre le type « bac-echancre » dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'bac-echancre': {")) return s;
  return rep(s, n("  'presentoir-ouvert': {\n"), n("  'bac-echancre': {\n    label: 'Bac ouvert à échancrure',\n    dims: { width: 200.6, depth: 150.6, height: 100.8 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'presentoir-ouvert': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'bac-echancre'")) return s;
  return s.replace(/^(.*type: 'presentoir-ouvert'.*\r?\n)/m, (x) => x + n("      { type: 'bac-echancre', title: 'Bac ouvert à échancrure', text: 'Bac de comptoir en kraft : quatre parois dont une à échancrure arrondie, fond à quatre rabats rabattus à l\'intérieur (modèle 171050).', icon: ICONS.presentoir },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="bac-echancre"')) return s;
  const re = / *<button aria-pressed="false" data-type="presentoir-ouvert">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="bac-echancre">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 12h22v14H5z"/><path d="M12 12c0 4 8 4 8 0"/></svg>\n              Bac à échancrure\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'bac-echancre': 'plans")) s = rep(s, "'presentoir-ouvert': 'plans/presentoir-ouvert-plan.svg',", "'presentoir-ouvert': 'plans/presentoir-ouvert-plan.svg', 'bac-echancre': 'plans/bac-echancre-plan.svg',");
  if (!s.includes("'bac-echancre': 8000")) s = rep(s, "'presentoir-ouvert': 8000,", "'presentoir-ouvert': 8000, 'bac-echancre': 8000,");
  return s;
});
console.log('ok');
