// Insère buildGableWin (docs/gwin-builder.tpl.js) dans src/dielines.js et l'enregistre (réinstallable sans effet sur les autres modèles).
const fs = require('fs');
const root = __dirname + '/..';
const paths = JSON.parse(fs.readFileSync(`${root}/docs/gwin-source-paths.json`, 'utf8'));
let folds = paths.fold.map((d) => [...d.matchAll(/-?\d+\.?\d*/g)].map((m) => +m[0]));
const tpl = fs.readFileSync(`${root}/docs/gwin-builder.tpl.js`, 'utf8').split('\r\n').join('\n').replace('/*FOLDS*/', () => JSON.stringify(folds));
let raw = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
const crlf = raw.includes('\r\n');
let src = raw.split('\r\n').join('\n');
const marker = "  return { 'boite-pliante': buildBox,";
if (!src.includes(marker)) throw new Error('marker');
const start = src.indexOf('  // ---------- Boîte pignon à fenêtre et poignée');
if (start >= 0) {
  const fn = src.indexOf('function buildGableWin(', start);
  const end = src.indexOf('\n  }\n', fn) + '\n  }\n'.length;
  src = src.slice(0, start) + src.slice(end).replace(/^\n/, '');
}
src = src.replace(marker, () => tpl + marker);
if (!src.includes("'boite-pignon-fenetre': buildGableWin")) src = src.replace("'bac-echancre': buildTray2,", "'bac-echancre': buildTray2, 'boite-pignon-fenetre': buildGableWin,");
if (!src.includes("'boite-pignon-fenetre': { front")) src = src.replace(/  'bac-echancre': \{ front:/, () => "  'boite-pignon-fenetre': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },\n  'bac-echancre': { front:");
fs.writeFileSync(`${root}/src/dielines.js`, crlf ? src.split('\n').join('\r\n') : src);
console.log('ok', (src.match(/function buildGableWin\(/g) || []).length, (src.match(/function buildDivider\(/g) || []).length);
