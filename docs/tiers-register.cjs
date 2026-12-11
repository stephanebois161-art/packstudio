// Enregistre le type « presentoir-etages » (catégorie Présentoirs) dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'presentoir-etages': {")) return s;
  return rep(s, n("  'bac-pente': {\n"), n("  'presentoir-etages': {\n    label: 'Présentoir à trois étages',\n    dims: { width: 150, depth: 100, height: 300 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'bac-pente': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'presentoir-etages'")) return s;
  return s.replace(/^(.*type: 'bac-pente'.*\r?\n)/m, (x) => x + n("      { type: 'presentoir-etages', title: 'Présentoir à trois étages', text: 'Présentoir de comptoir en carton ondulé : manchon à dos haut à double pli, trois liserés avant, deux tablettes soutenues par des goussets et fond à rabats (150 × 100 × 300 mm, modèle 175010).', icon: ICONS.presentoir },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="presentoir-etages"')) return s;
  const re = / *<button aria-pressed="false" data-type="bac-pente">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="presentoir-etages">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M9 4h14v24H9zM9 12h14M9 20h14"/></svg>\n              Trois étages\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'presentoir-etages': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'presentoir-etages': 'plans/presentoir-etages-plan.svg',");
  if (!s.includes("'presentoir-etages': 5000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'presentoir-etages': 5000,");
  return s;
});
console.log('ok');
