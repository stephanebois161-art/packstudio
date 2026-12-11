// Installe le constructeur générique buildSheet (docs/sheet-builder.tpl.js) et le modèle <slug> (docs/<slug>-cfg.json) dans src/dielines.js.
// Usage : node docs/sheet-install.cjs <slug> <NomFonction> <type>   (réinstallable)
const fs = require('fs');
const root = __dirname + '/..';
const [slug, fn, type] = process.argv.slice(2);
const tpl = fs.readFileSync(`${root}/docs/sheet-builder.tpl.js`, 'utf8').split('\r\n').join('\n');
const cfg = fs.readFileSync(`${root}/docs/${slug}-cfg.json`, 'utf8').trim();
const raw = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
const crlf = raw.includes('\r\n');
let src = raw.split('\r\n').join('\n');
const marker = "  return { 'boite-pliante': buildBox,";
if (!src.includes(marker)) throw new Error('marker');
// constructeur générique : remplacé à chaque installation
const g0 = src.indexOf('  // ---------- Constructeur générique « patron PDF');
if (g0 >= 0) {
  const g1 = src.indexOf('function buildSheet(', g0);
  const gend = src.indexOf('\n  }\n', g1) + '\n  }\n'.length;
  src = src.slice(0, g0) + src.slice(gend).replace(/^\n/, '');
}
// modèle : remplacé à chaque installation
const tag = `  // ---------- Modèle ${slug} (patron PDF) ----------`;
const m0 = src.indexOf(tag);
if (m0 >= 0) {
  const m1 = src.indexOf('\n  }\n', src.indexOf(`function ${fn}(`, m0)) + '\n  }\n'.length;
  src = src.slice(0, m0) + src.slice(m1).replace(/^\n/, '');
}
const wrapper = `${tag}\n  const CFG_${fn} = ${cfg};\n  function ${fn}(s, art) {\n    return buildSheet(s, art, CFG_${fn});\n  }\n\n`;
src = src.replace(marker, () => tpl + wrapper + marker);
if (!src.includes(`'${type}': ${fn}`)) src = src.replace("'boite-pliante': buildBox,", () => `'boite-pliante': buildBox, '${type}': ${fn},`);
if (!src.includes(`'${type}': { front`)) src = src.replace(/  'bac-echancre': \{ front:/, () => `  '${type}': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },\n  'bac-echancre': { front:`);
fs.writeFileSync(`${root}/src/dielines.js`, crlf ? src.split('\n').join('\r\n') : src);
console.log('ok', src.split('function buildSheet(').length - 1, src.split(`function ${fn}(`).length - 1);
