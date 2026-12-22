// Génère un schéma de contrôle du pliage : chaque pièce du patron est coloriée et étiquetée avec
// son ordre de pliage, l'identifiant de pièce, l'angle (+ = vers le haut du patron, − = inverse) et sa pièce parente.
// Usage : node scripts/fold-spec.cjs <NomDeLaConstante> <sortie.svg>
// ex.   : node scripts/fold-spec.cjs CFG_buildTissueBox docs/fold-spec/boite-tissu.svg
const fs = require('fs');
const [name, out, labelsFile] = process.argv.slice(2);
const labels = labelsFile ? JSON.parse(fs.readFileSync(labelsFile, 'utf8')) : {}; // numéros du schéma de l'utilisateur : {"idPièce": "n° nom"}
const src = fs.readFileSync('src/dielines.js', 'utf8');
const start = src.indexOf('const ' + name + ' = ');
const open = start < 0 ? -1 : src.indexOf('{', start);
const end = open < 0 ? -1 : src.indexOf('};', open);
const m = end < 0 ? null : [null, src.slice(open, end + 1)];
if (!m) { console.error('constante introuvable'); process.exit(1); }
const c = JSON.parse(m[1]);
const faces = c.faces;
const ids = Array.isArray(faces) ? faces.map((_, i) => i) : Object.keys(faces);
const get = (id) => faces[id];
// ordre de pliage : créneaux distincts (a) triés
const slots = [...new Set(c.steps.map((s) => s.a))].sort((x, y) => x - y);
const stepOf = {};
c.steps.forEach((s) => { (stepOf[s.f] = stepOf[s.f] || []).push({ n: slots.indexOf(s.a) + 1, ang: s.ang }); });
const root = c.tree.find((t) => t.parent < 0).f;
const parent = Object.fromEntries(c.tree.map((t) => [t.f, t.parent]));
const xs = [], ys = [];
ids.forEach((id) => get(id).forEach((p) => { xs.push(p[0]); ys.push(p[1]); }));
const x0 = Math.min(...xs) - 20, y0 = Math.min(...ys) - 20, W = Math.max(...xs) - x0 + 20, H = Math.max(...ys) - y0 + 90;
const hue = (n) => (n * 47) % 360;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${W} ${H}" width="${Math.round(W * 1.7)}" height="${Math.round(H * 1.7)}" font-family="Arial">\n<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="#fff"/>\n`;
ids.forEach((id) => {
  const pts = get(id);
  const st = stepOf[id];
  const fill = +id === root ? '#d8d8d8' : st ? `hsl(${hue(st[0].n)},70%,85%)` : '#fff';
  svg += `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${fill}" stroke="#222" stroke-width="0.6"/>\n`;
});
c.tree.forEach((t) => { if (t.hinge) svg += `<line x1="${t.hinge[0][0]}" y1="${t.hinge[0][1]}" x2="${t.hinge[1][0]}" y2="${t.hinge[1][1]}" stroke="#d00" stroke-width="1.2" stroke-dasharray="3 2"/>\n`; });
ids.forEach((id) => {
  const pts = get(id);
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const st = stepOf[id];
  const label = +id === root ? '0 基准板(不动)' : st ? st.map((s) => `步${s.n}${s.ang > 0 ? '+' : ''}${s.ang}°`).join(' ') : '';
  const area = Math.abs(pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + (p[0] * q[1] - q[0] * p[1]); }, 0)) / 2;
  const fs_ = area < 700 ? 4 : 7;
  svg += `<text x="${cx}" y="${cy - fs_ - 1}" font-size="${fs_ * 1.15}" text-anchor="middle" fill="#0033cc" font-weight="bold">${labels[id] || ''}</text><text x="${cx}" y="${cy - 1}" font-size="${fs_ * 0.8}" text-anchor="middle" fill="#555">#${id}</text><text x="${cx}" y="${cy + fs_}" font-size="${fs_ * 0.85}" text-anchor="middle" fill="#a00">${label}</text>\n`;
});
// légende : ordre
let ly = y0 + H - 70;
svg += `<text x="${x0 + 6}" y="${ly}" font-size="8" font-weight="bold">折叠顺序 (红色虚线 = 折痕;角度 + / − 表示折叠方向)</text>\n`;
slots.forEach((a, i) => {
  const fs2 = c.steps.filter((s) => s.a === a).map((s) => '#' + s.f).join(' ');
  svg += `<text x="${x0 + 6 + (i % 4) * (W / 4)}" y="${ly + 11 + Math.floor(i / 4) * 11}" font-size="7">步${i + 1}: ${fs2}</text>\n`;
});
svg += '</svg>\n';
fs.writeFileSync(out, svg);
console.log('écrit', out, slots.length, 'étapes');
