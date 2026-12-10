// Insère buildDrawerBox (docs/drawer2-builder.tpl.js) dans src/dielines.js et l'enregistre (réinstallable sans effet sur les autres modèles).
const fs = require('fs');
const root = __dirname + '/..';
const paths = JSON.parse(fs.readFileSync(`${root}/docs/drawer2-source-paths.json`, 'utf8'));
let folds = paths.fold.map((d) => [...d.matchAll(/-?\d+\.?\d*/g)].map((m) => +m[0]));
// plis partiels de la languette (le milieu est perforé) : un seul trait de pli ; les segments de longueur nulle sont ignorés
folds = folds.filter(([x0, y0, x1, y1]) => Math.hypot(x1 - x0, y1 - y0) > 0.5 && !(y0 === y1 && (y0 === 108.6 || y0 === 411.6) && x0 > 100 && x0 < 320) && !(x0 === x1 && (x0 === 15 || x0 === 418) && y0 > 205 && y0 < 315));
folds.push([117.3, 108.6, 315.7, 108.6], [117.3, 411.6, 315.7, 411.6], [15, 211.4, 15, 308.8], [418, 211.4, 418, 308.8]);
const tpl = fs.readFileSync(`${root}/docs/drawer2-builder.tpl.js`, 'utf8').split('\r\n').join('\n').replace('/*FOLDS*/', () => JSON.stringify(folds));
let raw = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
const crlf = raw.includes('\r\n');
let src = raw.split('\r\n').join('\n');
const marker = "  return { 'boite-pliante': buildBox,";
if (!src.includes(marker)) throw new Error('marker');
const start = src.indexOf('  // ---------- Boîte tiroir à fourreau');
if (start >= 0) {
  const fn = src.indexOf('function buildDrawerBox(', start);
  const end = src.indexOf('\n  }\n', fn) + '\n  }\n'.length;
  src = src.slice(0, start) + src.slice(end).replace(/^\n/, '');
}
src = src.replace(marker, () => tpl + marker);
if (!src.includes("'boite-tiroir': buildDrawerBox")) src = src.replace("'bac-echancre': buildTray2,", "'bac-echancre': buildTray2, 'boite-tiroir': buildDrawerBox,");
if (!src.includes("'boite-tiroir': { front")) src = src.replace(/  'bac-echancre': \{ front:/, () => "  'boite-tiroir': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },\n  'bac-echancre': { front:");
fs.writeFileSync(`${root}/src/dielines.js`, crlf ? src.split('\n').join('\r\n') : src);
console.log('ok', (src.match(/function buildDrawerBox\(/g) || []).length, (src.match(/function buildDivider\(/g) || []).length);
