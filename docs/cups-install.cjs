// Assemble buildCups (docs/cups-builder.tpl.js + points aplatis du PDF) et l'insère dans src/dielines.js (une seule fois).
const fs = require('fs');
const { execSync } = require('child_process');
const root = __dirname + '/..';
const flat = execSync(`node "${__dirname}/flatten-paths.cjs" "${root}/docs/cups-source-paths.json"`, { encoding: 'utf8' });
const get = (name) => flat.split('\n').find((l) => l.startsWith(name + ' = ')).slice(name.length + 3);
let tpl = fs.readFileSync(`${root}/docs/cups-builder.tpl.js`, 'utf8');
['CUT0', 'CUT1', 'CUT2', 'CUT3', 'CUT4', 'CUT5', 'CUT6', 'CUT7', 'CUT8', 'CUT9', 'FOLDS'].forEach((n) => (tpl = tpl.replace(`/*${n}*/`, () => get(n))));
let src = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
const nl = src.includes('\r\n');
if (nl) tpl = tpl.replace(/\r?\n/g, '\r\n');
if (src.includes('function buildCups(')) src = src.replace(/  \/\/ -+ Porte-gobelets à poignée centrale[\s\S]*?\r?\n  }\r?\n\r?\n(?=  return \{ 'boite-pliante')/, '');
const marker = "  return { 'boite-pliante': buildBox,";
if (!src.includes(marker)) throw new Error('marker');
src = src.replace(marker, () => tpl + marker);
if (!src.includes("'porte-gobelets': buildCups")) src = src.replace("'panier-cloisons': buildCaddy,", "'panier-cloisons': buildCaddy, 'porte-gobelets': buildCups,");
if (!src.includes("'porte-gobelets': { front")) src = src.replace(/  'plateau-alveoles': \{ front:/, () => "  'porte-gobelets': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },\n  'plateau-alveoles': { front:");
fs.writeFileSync(`${root}/src/dielines.js`, src);
console.log('ok', src.includes('function buildCups('));
