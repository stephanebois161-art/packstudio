// Remplace l'attribution manuelle des traits (ownerOf à seuils) par une attribution géométrique : un trait appartient à la pièce
// dont le contour le contient. Ajoute l'aide makeOwner dans src/dielines.js et branche les gabarits (docs/*-builder.tpl.js).
const fs = require('fs');
const root = __dirname + '/..';
let d = fs.readFileSync(`${root}/src/dielines.js`, 'utf8');
const nl = d.includes('\r\n');
const fix = (t) => (nl ? t.replace(/\r?\n/g, '\r\n') : t);
if (!d.includes('const makeOwner =')) {
  const marker = fix('  const Q_FLAT = new THREE.Quaternion();\n');
  if (!d.includes(marker)) throw new Error('marker');
  const helper = fix(`
  // Attribution géométrique des traits : un trait appartient à la pièce dont le contour le contient (à 0,35 mm près ; sur une
  // arête commune, la première pièce déclarée). Évite les seuils écrits à la main, qui laissaient des traits sur la mauvaise pièce.
  const makeOwner = (entries) => {
    const inside = (pts, x, y) => {
      let c = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    const dist = (pts, x, y) => {
      let best = Infinity;
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        const dx = bx - ax;
        const dy = by - ay;
        const u = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0;
        best = Math.min(best, Math.hypot(x - (ax + u * dx), y - (ay + u * dy)));
      }
      return best;
    };
    return (x, y) => {
      let near = null;
      let nd = Infinity;
      for (const e of entries) {
        const dd = inside(e.pts, x, y) ? 0 : dist(e.pts, x, y);
        if (dd <= 0.35) return e.n;
        if (dd < nd) {
          nd = dd;
          near = e.n;
        }
      }
      return near;
    };
  };
`);
  d = d.replace(marker, () => marker + helper);
  fs.writeFileSync(`${root}/src/dielines.js`, d);
}
for (const name of ['divider', 'bin', 'rack', 'stand']) {
  const p = `${root}/docs/${name}-builder.tpl.js`;
  let s = fs.readFileSync(p, 'utf8').split('\r\n').join('\n');
  if (s.includes('makeOwner(polys)')) continue;
  const addRe = /const add = \(n, pts, o = \{\}\) => n\.g\.add\(panel\(P\(n, pts\), (\{[^)]*\}|o)\)\);/;
  const m = s.match(addRe);
  if (!m) throw new Error('add ' + name);
  s = s.replace(addRe, () => `const polys = [];\n    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(panel(P(n, pts), ${m[1]})));`);
  // ownerOf : de sa déclaration à son accolade fermante (4 espaces)
  const a = s.indexOf('    const ownerOf = (x, y) => {');
  const b = s.indexOf('\n    };\n', a);
  if (a < 0 || b < 0) throw new Error('ownerOf ' + name);
  s = s.slice(0, a) + '    const ownerOf = makeOwner(polys); // attribution géométrique : voir makeOwner' + s.slice(b + '\n    };'.length);
  // splitAt : découpe régulière (4 mm), le propriétaire est cherché par morceau
  const sa = s.indexOf('    const splitAt = (pts) => {');
  if (sa >= 0) {
    const sb = s.indexOf('\n    };\n', sa);
    s = s.slice(0, sa) + `    const splitAt = (pts) => {
      const out = [];
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4));
        for (let j = 0; j < n; j++) out.push([x0 + ((x1 - x0) * j) / n, y0 + ((y1 - y0) * j) / n]);
      }
      out.push(pts[pts.length - 1]);
      return out;
    };` + s.slice(sb + '\n    };'.length);
  }
  fs.writeFileSync(p, s);
  console.log('ok', name);
}
