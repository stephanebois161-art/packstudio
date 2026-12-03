// Enregistre le type « porte-gobelets » dans box.js, catalog.js, editor.html et editor.js (une seule fois).
const fs = require('fs');
const root = __dirname + '/..';
const edit = (f, fn) => {
  const p = `${root}/${f}`;
  let s = fs.readFileSync(p, 'utf8');
  const nl = s.includes('\r\n');
  const n = (x) => (nl ? x.replace(/\n/g, '\r\n') : x);
  s = fn(s, n);
  fs.writeFileSync(p, s);
};
const rep = (s, a, b) => {
  if (!s.includes(a)) throw new Error('manquant : ' + a.slice(0, 50));
  return s.replace(a, () => b);
};
edit('src/box.js', (s, n) => {
  if (s.includes("'porte-gobelets': {")) return s;
  return rep(s, n("  'boite-fenetre': {\n"), n("  'porte-gobelets': {\n    label: 'Porte-gobelets à poignée',\n    dims: { width: 250, depth: 152, height: 62 },\n    placements: { front: 'Face avant', 'front-back': 'Faces avant et arrière', all: 'Toutes les faces visibles' },\n  },\n  'boite-fenetre': {\n"));
});
edit('src/catalog.js', (s, n) => {
  if (s.includes("type: 'porte-gobelets'")) return s;
  return s.replace(/^(.*type: 'panier-cloisons'.*\r?\n)/m, (x) => x + n("      { type: 'porte-gobelets', title: 'Porte-gobelets à poignée', text: 'Porte-gobelets en carton ondulé : dessus à quatre trous, cloison centrale avec poignée, volets formant la cuvette du milieu (modèle 171210).', icon: ICONS.presentoir },\n"));
});
edit('editor.html', (s, n) => {
  if (s.includes('data-type="porte-gobelets"')) return s;
  const re = / *<button aria-pressed="false" data-type="panier-cloisons">[\s\S]*?<\/button>\r?\n/;
  const m = s.match(re);
  return s.replace(re, (x) => x + n('            <button aria-pressed="false" data-type="porte-gobelets">\n              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 17h24v9H4z"/><path d="M11 17V7h10v10"/><circle cx="9" cy="21.5" r="2"/><circle cx="23" cy="21.5" r="2"/></svg>\n              Porte-gobelets\n            </button>\n'));
});
edit('src/editor.js', (s) => {
  if (!s.includes("'porte-gobelets': 'plans")) s = rep(s, "'panier-cloisons': 'plans/panier-cloisons-plan.svg',", "'panier-cloisons': 'plans/panier-cloisons-plan.svg', 'porte-gobelets': 'plans/porte-gobelets-plan.svg',");
  if (!s.includes("'porte-gobelets': 8000")) s = rep(s, "'panier-cloisons': 8000,", "'panier-cloisons': 8000, 'porte-gobelets': 8000,");
  return s;
});
console.log('ok');
