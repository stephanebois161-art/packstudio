// Assemble buildStand (docs/stand-builder.tpl.js + points aplatis du PDF) et l'insère dans src/dielines.js (une seule fois).
const fs = require('fs');
const { execSync } = require('child_process');
const root = __dirname + '/..';
const flat = execSync(`node "${__dirname}/flatten-paths.cjs" "${root}/docs/stand-source-paths.json"`, { encoding: 'utf8', env: { ...process.env, FLAT_STEPS: '8' } });
const get = (name) => flat.split('\n').find((l) => l.startsWith(name + ' = ')).slice(name.length + 3);
let tpl = fs.readFileSync(`${root}/docs/stand-builder.tpl.js`, 'utf8');
['CUT0', 'CUT1', 'CUT2', 'CUT3', 'CUT4', 'CUT5', 'FOLDS'].forEach((n) => (tpl = tpl.replace(`/*${n}*/`, () => get(n))));
let src = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
const nl = src.includes('\r\n');
if (nl) tpl = tpl.replace(/\r?\n/g, '\r\n');
if (src.includes('function buildStand(')) src = src.replace(/  \/\/ -+ Présentoir tube à dossier haut[\s\S]*?\r?\n  }\r?\n\r?\n(?=  return \{ 'boite-pliante')/, '');
const marker = "  return { 'boite-pliante': buildBox,";
if (!src.includes(marker)) throw new Error('marker');
src = src.replace(marker, () => tpl + marker);
if (!src.includes("'presentoir-dossier': buildStand")) src = src.replace("'bac-echancre': buildTray2,", "'bac-echancre': buildTray2, 'presentoir-dossier': buildStand,");
if (!src.includes("'presentoir-dossier': { front")) src = src.replace(/  'bac-echancre': \{ front:/, () => "  'presentoir-dossier': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },\n  'bac-echancre': { front:");
fs.writeFileSync(`${root}/src/dielines.js`, src);
console.log('ok', src.includes('function buildStand('));
