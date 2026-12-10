// Insère buildDrawer (docs/drawer-builder.tpl.js) dans src/dielines.js et l'enregistre (réinstallable sans effet sur les autres modèles).
const fs = require('fs');
const root = __dirname + '/..';
const paths = JSON.parse(fs.readFileSync(`${root}/docs/drawer-source-paths.json`, 'utf8'));
const folds = paths.fold.map((d) => [...d.matchAll(/-?\d+\.?\d*/g)].map((m) => +m[0]));
const tpl = fs.readFileSync(`${root}/docs/drawer-builder.tpl.js`, 'utf8').split('\r\n').join('\n').replace('/*FOLDS*/', () => JSON.stringify(folds));
let raw = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
const crlf = raw.includes('\r\n');
let src = raw.split('\r\n').join('\n');
const marker = "  return { 'boite-pliante': buildBox,";
if (!src.includes(marker)) throw new Error('marker');
const start = src.indexOf('  // ---------- Tiroir à fourreau');
if (start >= 0) {
  const fn = src.indexOf('function buildDrawer(', start);
  const end = src.indexOf('\n  }\n', fn) + '\n  }\n'.length;
  src = src.slice(0, start) + src.slice(end).replace(/^\n/, '');
}
src = src.replace(marker, () => tpl + marker);
if (!src.includes("'tiroir-fourreau': buildDrawer")) src = src.replace("'bac-echancre': buildTray2,", "'bac-echancre': buildTray2, 'tiroir-fourreau': buildDrawer,");
if (!src.includes("'tiroir-fourreau': { front")) src = src.replace(/  'bac-echancre': \{ front:/, () => "  'tiroir-fourreau': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },\n  'bac-echancre': { front:");
fs.writeFileSync(`${root}/src/dielines.js`, crlf ? src.split('\n').join('\r\n') : src);
console.log('ok', (src.match(/function buildDrawer\(/g) || []).length, (src.match(/function buildDivider\(/g) || []).length);
