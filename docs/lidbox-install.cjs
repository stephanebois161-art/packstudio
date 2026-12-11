// Insère buildRigid (docs/lidbox-builder.tpl.js) dans src/dielines.js et l'enregistre (réinstallable sans effet sur les autres modèles).
const fs = require('fs');
const root = __dirname + '/..';
const tpl = fs.readFileSync(`${root}/docs/lidbox-builder.tpl.js`, 'utf8').split('\r\n').join('\n');
let raw = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
const crlf = raw.includes('\r\n');
let src = raw.split('\r\n').join('\n');
const marker = "  return { 'boite-pliante': buildBox,";
if (!src.includes(marker)) throw new Error('marker');
const start = src.indexOf('  // ---------- Coffret rigide à couvercle');
if (start >= 0) {
  const fn = src.indexOf('function buildRigid(', start);
  const end = src.indexOf('\n  }\n', fn) + '\n  }\n'.length;
  src = src.slice(0, start) + src.slice(end).replace(/^\n/, '');
}
src = src.replace(marker, () => tpl + marker);
if (!src.includes("'coffret-couvercle': buildRigid")) src = src.replace("'bac-echancre': buildTray2,", "'bac-echancre': buildTray2, 'coffret-couvercle': buildRigid,");
if (!src.includes("'coffret-couvercle': { front")) src = src.replace(/  'bac-echancre': \{ front:/, () => "  'coffret-couvercle': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },\n  'bac-echancre': { front:");
fs.writeFileSync(`${root}/src/dielines.js`, crlf ? src.split('\n').join('\r\n') : src);
console.log('ok', (src.match(/function buildRigid\(/g) || []).length);
