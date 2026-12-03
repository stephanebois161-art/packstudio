// Assemble buildWindow (docs/window-builder.tpl.js + points aplatis du PDF) et l'insère dans src/dielines.js (une seule fois).
const fs = require('fs');
const { execSync } = require('child_process');
const root = __dirname + '/..';
const flat = execSync(`node "${__dirname}/flatten-paths.cjs" "${root}/docs/window-source-paths.json"`, { encoding: 'utf8' });
const get = (name) => flat.split('\n').find((l) => l.startsWith(name + ' = ')).slice(name.length + 3);
let tpl = fs.readFileSync(`${root}/docs/window-builder.tpl.js`, 'utf8');
['CUT0', 'CUT1', 'CUT2', 'FOLDS'].forEach((n) => (tpl = tpl.replace(`/*${n}*/`, get(n))));
let src = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
if (src.includes('function buildWindow(')) src = src.replace(/  \/\/ -+ Boîte à fenêtre latérale[\s\S]*?\n  }\n\n(?=  return \{ 'boite-pliante')/, '');
const marker = "  return { 'boite-pliante': buildBox,";
if (!src.includes(marker)) throw new Error('marker');
src = src.replace(marker, tpl + marker);
src = src.replace("'plateau-alveoles': buildTray,", "'plateau-alveoles': buildTray, 'boite-fenetre': buildWindow,");
if (!src.includes("'boite-fenetre': { front")) src = src.replace("  'plateau-alveoles': { front:", "  'boite-fenetre': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },\n  'plateau-alveoles': { front:");
fs.writeFileSync(`${root}/src/dielines.js`, src);
console.log('ok', src.includes('function buildWindow('));
