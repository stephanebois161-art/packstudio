// Enregistre le type « presentoir-ouvert » dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'presentoir-ouvert': {")) return s;
  return rep(s, n("  'porte-gobelets': {\n"), n("  'presentoir-ouvert': {\n    label: 'Présentoir ouvert à plateau',\n    dims: { width: 209, depth: 82, height: 203.5 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'porte-gobelets': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'presentoir-ouvert'")) return s;
  return s.replace(/^(.*type: 'porte-gobelets'.*\r?\n)/m, (x) => x + n("      { type: 'presentoir-ouvert', title: 'Présentoir ouvert à plateau', text: 'Présentoir haut en carton ondulé : dos, côtés et bandeau à arc sous un couvercle à languette, plancher prolongé en plateau à lèvre (modèle 171140).', icon: ICONS.presentoir },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="presentoir-ouvert"')) return s;
  const re = / *<button aria-pressed="false" data-type="porte-gobelets">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="presentoir-ouvert">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M7 4h10v24H7z"/><path d="M17 4h8v6h-8"/><path d="M17 22h10v6H17z"/></svg>\n              Présentoir ouvert\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'presentoir-ouvert': 'plans")) s = rep(s, "'porte-gobelets': 'plans/porte-gobelets-plan.svg',", "'porte-gobelets': 'plans/porte-gobelets-plan.svg', 'presentoir-ouvert': 'plans/presentoir-ouvert-plan.svg',");
  if (!s.includes("'presentoir-ouvert': 8000")) s = rep(s, "'porte-gobelets': 8000,", "'porte-gobelets': 8000, 'presentoir-ouvert': 8000,");
  return s;
});
console.log('ok');
