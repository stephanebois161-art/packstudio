// Vignettes des pages de catégorie (public/thumbs/<type>.png). À relancer quand la forme d'une boîte change.
// 1. npm run dev (port 5173), puis : node scripts/make-thumbs.cjs
// 2. Dans la console de http://127.0.0.1:5173/categorie.html?cat=boites :
//      eval(await (await fetch('http://127.0.0.1:5199/code')).text())
//    (avant cela, window.__types = ['bac-pente'] pour n'en refaire que quelques-unes).
// Rendu des vignettes : sans ombres portées, avec le contour et les arêtes tracés (la page 3D n'est pas modifiée).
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
      // THREE dans la page de l'éditeur (matériaux des passes « normales » et « profondeur »)
      const w = f.contentWindow;
      const tag = w.document.createElement('script');
      tag.type = 'module';
      tag.textContent = "import * as T from '/@id/three'; window.__T = T;";
      w.document.body.appendChild(tag);
      while (!w.__T) await new Promise((r) => setTimeout(r, 50));
      const T = w.__T;
      // aucune ombre : ni au sol, ni d'une pièce sur l'autre
      st.scene.traverse((o) => {
        if (o.isLight) o.castShadow = false;
        if (o.isMesh && o.material && o.material.isShadowMaterial) o.visible = false;
      });
      const grab = async () => {
        const img = new Image();
        img.src = st.snapshot({ scale: 2, transparent: true });
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        return { c, g, data: g.getImageData(0, 0, c.width, c.height) };
      };
      const color = await grab();
      const lines = [];
      st.scene.traverse((o) => { if ((o.isLine || o.isSprite) && o.visible) { o.visible = false; lines.push(o); } });
      st.scene.overrideMaterial = new T.MeshNormalMaterial({ side: T.DoubleSide });
      const nrm = (await grab()).data.data;
      // 1/distance (linéaire à l'écran sur un plan) codé sur 24 bits
      st.scene.overrideMaterial = new T.ShaderMaterial({
        side: T.DoubleSide,
        vertexShader: 'varying float vZ; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vZ = -p.z; gl_Position = projectionMatrix * p; }',
        fragmentShader: 'varying float vZ; void main(){ float v = clamp(1.0 / vZ, 0.0, 0.999999) * 255.0; float r = floor(v); v = fract(v) * 255.0; float g = floor(v); gl_FragColor = vec4(r / 255.0, g / 255.0, fract(v), 1.0); }',
      });
      const dep = (await grab()).data.data;
      st.scene.overrideMaterial = null;
      lines.forEach((o) => (o.visible = true));
      const { c, g } = color;
      const d = color.data.data;
      const W0 = c.width, H0 = c.height;
      const inv = (i) => (dep[i] + dep[i + 1] / 255 + dep[i + 2] / 65025) / 255;
      const edge = new Uint8Array(W0 * H0);
      for (let y = 1; y < H0 - 1; y++) for (let x = 1; x < W0 - 1; x++) {
        const p = y * W0 + x, i = p * 4;
        if (nrm[i + 3] < 128) continue;
        for (const q of [1, W0]) {
          const a = (p - q) * 4, b = (p + q) * 4;
          const turn = (j) => nrm[j + 3] >= 128 && Math.abs(nrm[i] - nrm[j]) + Math.abs(nrm[i + 1] - nrm[j + 1]) + Math.abs(nrm[i + 2] - nrm[j + 2]) > 30;
          if (nrm[a + 3] < 128 || nrm[b + 3] < 128 || turn(b) || (dep[a + 3] > 127 && dep[b + 3] > 127 && Math.abs(inv(a) + inv(b) - 2 * inv(i)) / inv(i) > 0.004)) edge[p] = 1;
        }
      }
      const ink = document.createElement('canvas');
      ink.width = W0;
      ink.height = H0;
      const ig = ink.getContext('2d');
      ig.fillStyle = '#6b748a';
      for (let p = 0; p < edge.length; p++) if (edge[p]) ig.fillRect(p % W0, (p / W0) | 0, 2, 2);
      g.drawImage(ink, 0, 0);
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
