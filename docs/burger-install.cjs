// Insère buildBurger (docs/burger-builder.tpl.js) dans src/dielines.js et l'enregistre (réinstallable sans effet sur les autres modèles).
const fs = require('fs');
const root = __dirname + '/..';
const paths = JSON.parse(fs.readFileSync(`${root}/docs/burger-source-paths.json`, 'utf8'));
const folds = paths.fold.map((d) => [...d.matchAll(/-?\d+\.?\d*/g)].map((m) => +m[0]));
const tpl = fs.readFileSync(`${root}/docs/burger-builder.tpl.js`, 'utf8').split('\r\n').join('\n').replace('/*FOLDS*/', () => JSON.stringify(folds));
let raw = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
const crlf = raw.includes('\r\n');
let src = raw.split('\r\n').join('\n');
const marker = "  return { 'boite-pliante': buildBox,";
if (!src.includes(marker)) throw new Error('marker');
const start = src.indexOf('  // ---------- Boîte hamburger à couvercle');
if (start >= 0) {
  const fn = src.indexOf('function buildBurger(', start);
  const end = src.indexOf('\n  }\n', fn) + '\n  }\n'.length;
  src = src.slice(0, start) + src.slice(end).replace(/^\n/, '');
}
src = src.replace(marker, () => tpl + marker);
if (!src.includes("'boite-burger': buildBurger")) src = src.replace("'bac-echancre': buildTray2,", "'bac-echancre': buildTray2, 'boite-burger': buildBurger,");
if (!src.includes("'boite-burger': { front")) src = src.replace(/  'bac-echancre': \{ front:/, () => "  'boite-burger': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },\n  'bac-echancre': { front:");
fs.writeFileSync(`${root}/src/dielines.js`, crlf ? src.split('\n').join('\r\n') : src);
console.log('ok', (src.match(/function buildBurger\(/g) || []).length, (src.match(/function buildDivider\(/g) || []).length);
