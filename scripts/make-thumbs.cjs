// Vignettes des pages de catégorie (public/thumbs/<type>.png). À relancer quand la forme d'une boîte change.
// 1. npm run dev (port 5173), puis : node scripts/make-thumbs.cjs
// 2. Dans la console de http://127.0.0.1:5173/categorie.html?cat=boites :
//      eval(await (await fetch('http://127.0.0.1:5199/code')).text())
//    (avant cela, window.__types = ['bac-pente'] pour n'en refaire que quelques-unes).
// Rendu des vignettes : lumière contrastée pour détacher les faces, sans ombres portées ni traits (la page 3D n'est pas modifiée).
const http = require('http');
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'public', 'thumbs');
fs.mkdirSync(dir, { recursive: true });

function browser() {
  return (async () => {
    const { CATEGORIES } = await import('/src/catalog.js');
    const types = window.__types || CATEGORIES.flatMap((c) => c.variants.map((v) => v.type));
    window.__log = [];
    for (const type of types) {
      const f = document.createElement('iframe');
      f.style.cssText = 'position:fixed;left:0;top:0;width:900px;height:900px;z-index:99999;border:0';
      document.body.appendChild(f);
      await new Promise((r) => { f.onload = r; f.src = `/editor.html?type=${type}&debug=1`; });
      while (!f.contentWindow.__dbg) await new Promise((r) => setTimeout(r, 100));
      const st = f.contentWindow.__dbg.stage;
      st.controls.autoRotate = false;
      await new Promise((r) => setTimeout(r, 2200));
      // aucune ombre (ni au sol, ni d'une pièce sur l'autre) et aucun trait : seul le modelé des faces dessine la forme
      st.scene.traverse((o) => {
        if (o.isLight) o.castShadow = false;
        if (o.isLine || o.isSprite || (o.isMesh && o.material && o.material.isShadowMaterial)) o.visible = false;
      });
      st.setContrast(true);
      // éclairage de studio lié à la caméra (haut-gauche) : chaque orientation de face a son propre ton
      let sun;
      st.scene.traverse((o) => { if (o.isDirectionalLight && !sun) sun = o; });
      st.scene.environmentIntensity = 0.34;
      sun.intensity = 2.05;
      st.renderer.toneMappingExposure = 0.9;
      const m = st.camera.matrixWorld.elements;
      const axis = (i, n) => new st.camera.position.constructor(m[i], m[i + 1], m[i + 2]).multiplyScalar(n);
      sun.position.copy(st.controls.target).add(axis(0, -3)).add(axis(4, 5)).add(axis(8, 3));
      sun.target.position.copy(st.controls.target);
      sun.target.updateMatrixWorld();
      const img = new Image();
      img.src = st.snapshot({ scale: 2, transparent: true });
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const out = document.createElement('canvas');
      out.width = 560;
      out.height = 420;
      const o = out.getContext('2d');
      o.imageSmoothingQuality = 'high';
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1, s = Math.min((560 * 0.82) / bw, (420 * 0.82) / bh);
      o.drawImage(c, x0, y0, bw, bh, (560 - bw * s) / 2, (420 - bh * s) / 2, bw * s, bh * s);
      const blob = await new Promise((r) => out.toBlob(r, 'image/png'));
      // « text/plain » : pas de requête préalable CORS
      await fetch('http://127.0.0.1:5199/' + type, { method: 'POST', body: new Blob([blob], { type: 'text/plain' }) });
      f.remove();
      window.__log.push(type);
    }
  })();
}

http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', 'http://127.0.0.1:5173');
  const name = q.url.slice(1);
  if (q.method === 'GET' && name === 'code') return r.end(`(${browser.toString()})()`);
  if (q.method !== 'POST' || q.headers.origin !== 'http://127.0.0.1:5173' || !/^[a-z0-9-]+$/.test(name)) { r.statusCode = 400; return r.end(); }
  const chunks = [];
  q.on('data', (d) => chunks.push(d));
  q.on('end', () => { fs.writeFileSync(path.join(dir, name + '.png'), Buffer.concat(chunks)); r.end('ok'); });
}).listen(5199, '127.0.0.1', () => console.log('prêt : eval(await (await fetch("http://127.0.0.1:5199/code")).text()) dans la console de la page de catégorie'));
