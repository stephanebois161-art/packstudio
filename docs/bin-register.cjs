// Enregistre le type « bac-pente » dans box.js, catalog.js, editor.html et editor.js (une seule fois).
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
  if (s.includes("'bac-pente': {")) return s;
  return rep(s, n("  'bac-echancre': {\n"), n("  'bac-pente': {\n    label: 'Bac ouvert à flancs inclinés',\n    dims: { width: 202, depth: 312, height: 101 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'bac-echancre': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'bac-pente'")) return s;
  return s.replace(/^(.*type: 'bac-echancre'.*\r?\n)/m, (x) => x + n("      { type: 'bac-pente', title: 'Bac ouvert à flancs inclinés', text: 'Bac de comptoir en carton ondulé : flancs inclinés, parois d’extrémité à double épaisseur et pattes d’angle (modèle 171002).', icon: ICONS.presentoir },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="bac-pente"')) return s;
  const re = / *<button aria-pressed="false" data-type="bac-echancre">[\s\S]*?<\/button>\r?\n/;
  if (!re.test(s)) throw new Error('bouton');
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="bac-pente">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 26V12l10 6h14v8z"/></svg>\n              Bac à flancs\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'bac-pente': 'plans")) s = rep(s, "'bac-echancre': 'plans/bac-echancre-plan.svg',", "'bac-echancre': 'plans/bac-echancre-plan.svg', 'bac-pente': 'plans/bac-pente-plan.svg',");
  if (!s.includes("'bac-pente': 8000")) s = rep(s, "'bac-echancre': 8000,", "'bac-echancre': 8000, 'bac-pente': 8000,");
  return s;
});
console.log('ok');
