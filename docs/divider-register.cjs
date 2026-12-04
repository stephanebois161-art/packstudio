// Enregistre le type « presentoir-cloison » dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'presentoir-cloison': {")) return s;
  return rep(s, n("  'bac-echancre': {\n"), n("  'presentoir-cloison': {\n    label: 'Présentoir à cloison centrale',\n    dims: { width: 302, depth: 210, height: 230 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'bac-echancre': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'presentoir-cloison'")) return s;
  return s.replace(/^(.*type: 'bac-echancre'.*\r?\n)/m, (x) => x + n("      { type: 'presentoir-cloison', title: 'Présentoir à cloison centrale', text: 'Présentoir de comptoir en carton ondulé : dos haut, flancs inclinés et cloison centrale à double épaisseur (modèle 170110).', icon: ICONS.presentoir },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="presentoir-cloison"')) return s;
  const re = / *<button aria-pressed="false" data-type="bac-echancre">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="presentoir-cloison">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 26V8l24 6v12zM16 26V12"/></svg>\n              Cloison centrale\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'presentoir-cloison': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'presentoir-cloison': 'plans/presentoir-cloison-plan.svg',");
  if (!s.includes("'presentoir-cloison': 8000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'presentoir-cloison': 8000,");
  return s;
});
console.log('ok');
