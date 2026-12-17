const fs=require('fs');const f='src/dielines.js';let s=fs.readFileSync(f,'utf8');
const i0=s.indexOf('function buildJewel(s, art)'); const i1=s.indexOf('// ---------- Boîte pignon à fenêtre et poignée');
let seg=s.slice(i0,i1);
const rep=(x,y)=>{ if(!seg.includes(x)) throw new Error('absent '+x.slice(0,70)); seg=seg.replace(x,y); };
rep("    const thick = (n, x0, y0, x1, y1, right, bottom) => {","    const slabMats = {}; // même matière que les faces voisines (carton brut à l'intérieur, couleur du produit à l'extérieur) : l'épaisseur se fond avec la face\n    const slabMaterial = (lining) => {\n      const key = lining ? 'raw' : 'color';\n      if (!slabMats[key]) {\n        slabMats[key] = makeMaterial(drawFace(64, 64, { ...s, color: lining ? '#f3f1ec' : s.color }), lining ? (s.finish === 'kraft' ? 'kraft' : 'mat') : s.finish);\n        slabMats[key].side = THREE.FrontSide;\n      }\n      return slabMats[key];\n    };\n    const thick = (n, x0, y0, x1, y1, right, bottom, lining = false) => {");
rep("const m = new THREE.Mesh(new THREE.BoxGeometry(w, th, d), slabMat);","const m = new THREE.Mesh(new THREE.BoxGeometry(w, th, d), slabMaterial(lining));");
rep("thick(lf, 17.1, 66, 85.3, 171.6, right, false);","thick(lf, 17.1, 66, 85.3, 171.6, right, false, true);");
rep("thick(ew, 17.1, 17.1, 85.3, 66, right, bottom);","thick(ew, 17.1, 17.1, 85.3, 66, right, bottom, true);");
s=s.slice(0,i0)+seg+s.slice(i1); fs.writeFileSync(f,s);
