const fs=require('fs');const f='src/dielines.js';let s=fs.readFileSync(f,'utf8');
const i0=s.indexOf('function buildJewel(s, art)'); const i1=s.indexOf('// ---------- Boîte pignon à fenêtre et poignée');
let seg=s.slice(i0,i1);
const rep=(x,y)=>{ if(!seg.includes(x)) throw new Error('absent '+x.slice(0,70)); seg=seg.replace(x,y); };
rep("    const THICK_SLABS = false;","    const THICK_SLABS = true; // dalle de 2 mm sous chaque face, du côté INTÉRIEUR : même épaisseur que le coffret intérieur, silhouette extérieure inchangée (une seule arête)");
rep("m.position.set(((xa + xb) / 2 - n.hx) * n.sx * k, -th / 2 - 0.0009, ((ya + yb) / 2 - n.hy) * n.sz * k);","m.position.set(((xa + xb) / 2 - n.hx) * n.sx * k, th / 2 + 0.0009, ((ya + yb) / 2 - n.hy) * n.sz * k);");
rep("      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), slabEdge));\n","");
s=s.slice(0,i0)+seg+s.slice(i1); fs.writeFileSync(f,s);
