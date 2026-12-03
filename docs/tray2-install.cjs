// Assemble buildTray2 (docs/tray2-builder.tpl.js + points aplatis du PDF) et l'insère dans src/dielines.js (une seule fois).
const fs = require('fs');
const { execSync } = require('child_process');
const root = __dirname + '/..';
const flat = execSync(`node "${__dirname}/flatten-paths.cjs" "${root}/docs/tray2-source-paths.json"`, { encoding: 'utf8', env: { ...process.env, FLAT_STEPS: '16' } });
const get = (name) => flat.split('\n').find((l) => l.startsWith(name + ' = ')).slice(name.length + 3);
let tpl = fs.readFileSync(`${root}/docs/tray2-builder.tpl.js`, 'utf8');
['CUT0', 'FOLDS'].forEach((n) => (tpl = tpl.replace(`/*${n}*/`, () => get(n))));
let src = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
const nl = src.includes('\r\n');
if (nl) tpl = tpl.replace(/\r?\n/g, '\r\n');
if (src.includes('function buildTray2(')) src = src.replace(/  \/\/ -+ Bac ouvert à échancrure[\s\S]*?\r?\n  }\r?\n\r?\n(?=  return \{ 'boite-pliante')/, '');
const marker = "  return { 'boite-pliante': buildBox,";
if (!src.includes(marker)) throw new Error('marker');
src = src.replace(marker, () => tpl + marker);
if (!src.includes("'bac-echancre': buildTray2")) src = src.replace("'presentoir-ouvert': buildCorner,", "'presentoir-ouvert': buildCorner, 'bac-echancre': buildTray2,");
if (!src.includes("'bac-echancre': { front")) src = src.replace(/  'presentoir-ouvert': \{ front:/, () => "  'bac-echancre': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },\n  'presentoir-ouvert': { front:");
fs.writeFileSync(`${root}/src/dielines.js`, src);
console.log('ok', src.includes('function buildTray2('));
