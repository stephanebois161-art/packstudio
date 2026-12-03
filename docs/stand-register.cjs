// Enregistre le type « presentoir-dossier » dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'presentoir-dossier': {")) return s;
  return rep(s, n("  'bac-echancre': {\n"), n("  'presentoir-dossier': {\n    label: 'Présentoir tube à dossier haut',\n    dims: { width: 121, depth: 61, height: 241 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'bac-echancre': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'presentoir-dossier'")) return s;
  return s.replace(/^(.*type: 'bac-echancre'.*\r?\n)/m, (x) => x + n("      { type: 'presentoir-dossier', title: 'Présentoir tube à dossier haut', text: 'Présentoir tube en carton ondulé : dos haut, flancs inclinés, fond à rabats et deux ailes repliées à l’intérieur (modèle 170180).', icon: ICONS.presentoir },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="presentoir-dossier"')) return s;
  const re = / *<button aria-pressed="false" data-type="bac-echancre">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="presentoir-dossier">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 26V6h6v10h14v10z"/></svg>\n              Tube à dossier\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'presentoir-dossier': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'presentoir-dossier': 'plans/presentoir-dossier-plan.svg',");
  if (!s.includes("'presentoir-dossier': 8000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'presentoir-dossier': 8000,");
  return s;
});
console.log('ok');
