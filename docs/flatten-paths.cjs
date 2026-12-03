// Aplatit les tracés d'un fichier source (docs/*-source-paths.json) en listes de points (mm) : sous-chemins de coupe et segments de pli.
// Usage : node docs/flatten-paths.cjs docs/window-source-paths.json
const fs = require('fs');
const s = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const r = (n) => Math.round(n * 100) / 100;
const STEPS = +process.env.FLAT_STEPS || 4; // segments par courbe de Bézier
function flat(t) {
  const toks = t.match(/[MLCZ]|-?\d+\.?\d*/g);
  const pts = [];
  let i = 0;
  let cur;
  while (i < toks.length) {
    const c = toks[i++];
    if (c === 'M' || c === 'L') { cur = [+toks[i++], +toks[i++]]; pts.push(cur); }
    else if (c === 'C') {
      const a = [+toks[i++], +toks[i++]], b = [+toks[i++], +toks[i++]], e = [+toks[i++], +toks[i++]];
      for (let k = 1; k <= STEPS; k++) {
        const u = k / STEPS, w = 1 - u;
        pts.push([w * w * w * cur[0] + 3 * w * w * u * a[0] + 3 * w * u * u * b[0] + u * u * u * e[0], w * w * w * cur[1] + 3 * w * w * u * a[1] + 3 * w * u * u * b[1] + u * u * u * e[1]]);
      }
      cur = e;
    }
  }
  return pts.map((p) => [r(p[0]), r(p[1])]);
}
const subs = s.cut.join('').split('M').filter(Boolean).map((t) => 'M' + t);
subs.forEach((t, i) => console.log('CUT' + i + ' = ' + JSON.stringify(flat(t))));
const segs = [];
s.fold.join('').split('M').filter(Boolean).forEach((t) => {
  const p = flat('M' + t);
  segs.push([p[0][0], p[0][1], p[1][0], p[1][1]]);
});
console.log('FOLDS = ' + JSON.stringify(segs));
