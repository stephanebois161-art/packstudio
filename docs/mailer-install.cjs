// Insère buildMailer (docs/mailer-builder.tpl.js) dans src/dielines.js et l'enregistre (une seule fois).
const fs = require('fs');
const root = __dirname + '/..';
let tpl = fs.readFileSync(`${root}/docs/mailer-builder.tpl.js`, 'utf8').split('\r\n').join('\n');
let src = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
const nl = src.includes('\r\n');
if (nl) tpl = tpl.replace(/\n/g, '\r\n');
const marker = "  return { 'boite-pliante': buildBox,";
if (!src.includes(marker)) throw new Error('marker');
if (src.includes('function buildMailer(')) {
  const a = src.indexOf('  // ---------- Boîte postale à couvercle');
  const b = src.indexOf('\n  }\n', src.indexOf('function buildMailer(')) + '\n  }\n'.length;
  src = src.slice(0, a) + src.slice(b).replace(/^\r?\n/, '');
}
src = src.replace(marker, () => tpl + marker);
if (!src.includes("'boite-postale': buildMailer")) src = src.replace("'bac-echancre': buildTray2,", "'bac-echancre': buildTray2, 'boite-postale': buildMailer,");
if (!src.includes("'boite-postale': { front")) src = src.replace(/  'bac-echancre': \{ front:/, () => "  'boite-postale': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },\n  'bac-echancre': { front:");
fs.writeFileSync(`${root}/src/dielines.js`, src);
console.log('ok', src.includes('function buildMailer('));
