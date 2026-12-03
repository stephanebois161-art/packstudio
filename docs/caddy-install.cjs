// Assemble buildCaddy (docs/caddy-builder.tpl.js + points aplatis du PDF) et l'insère dans src/dielines.js (une seule fois).
const fs = require('fs');
const { execSync } = require('child_process');
const root = __dirname + '/..';
const flat = execSync(`node "${__dirname}/flatten-paths.cjs" "${root}/docs/caddy-source-paths.json"`, { encoding: 'utf8' });
const get = (name) => flat.split('\n').find((l) => l.startsWith(name + ' = ')).slice(name.length + 3);
let tpl = fs.readFileSync(`${root}/docs/caddy-builder.tpl.js`, 'utf8');
['CUT0', 'CUT1', 'CUT2', 'CUT3', 'CUT4', 'FOLDS'].forEach((n) => (tpl = tpl.replace(`/*${n}*/`, get(n))));
let src = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
if (src.includes('function buildCaddy(')) src = src.replace(/  \/\/ -+ Panier à cloisons croisées[\s\S]*?\n  }\n\n(?=  return \{ 'boite-pliante')/, '');
const marker = "  return { 'boite-pliante': buildBox,";
if (!src.includes(marker)) throw new Error('marker');
src = src.replace(marker, tpl + marker);
if (!src.includes("'panier-cloisons': buildCaddy")) src = src.replace("'boite-fenetre': buildWindow,", "'boite-fenetre': buildWindow, 'panier-cloisons': buildCaddy,");
if (!src.includes("'panier-cloisons': { front")) src = src.replace("  'plateau-alveoles': { front:", "  'panier-cloisons': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },\n  'plateau-alveoles': { front:");
fs.writeFileSync(`${root}/src/dielines.js`, src);
console.log('ok', src.includes('function buildCaddy('));
