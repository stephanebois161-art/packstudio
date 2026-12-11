// Insère buildFlared (docs/flared-builder.tpl.js) dans src/dielines.js et l'enregistre (réinstallable sans effet sur les autres modèles).
const fs = require('fs');
const root = __dirname + '/..';
const tpl = fs.readFileSync(`${root}/docs/flared-builder.tpl.js`, 'utf8').split('\r\n').join('\n');
let raw = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
const crlf = raw.includes('\r\n');
let src = raw.split('\r\n').join('\n');
const marker = "  return { 'boite-pliante': buildBox,";
if (!src.includes(marker)) throw new Error('marker');
const start = src.indexOf('  // ---------- Boîte évasée à bord festonné');
if (start >= 0) {
  const fn = src.indexOf('function buildFlared(', start);
  const end = src.indexOf('\n  }\n', fn) + '\n  }\n'.length;
  src = src.slice(0, start) + src.slice(end).replace(/^\n/, '');
}
src = src.replace(marker, () => tpl + marker);
if (!src.includes("'boite-evasee': buildFlared")) src = src.replace("'bac-echancre': buildTray2,", "'bac-echancre': buildTray2, 'boite-evasee': buildFlared,");
if (!src.includes("'boite-evasee': { front")) src = src.replace(/  'bac-echancre': \{ front:/, () => "  'boite-evasee': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },\n  'bac-echancre': { front:");
fs.writeFileSync(`${root}/src/dielines.js`, crlf ? src.split('\n').join('\r\n') : src);
console.log('ok', (src.match(/function buildFlared\(/g) || []).length);
