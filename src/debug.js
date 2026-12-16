// Outil de vérification (développement) : chargé seulement avec ?debug=1 (voir editor.js).
//   http://127.0.0.1:5173/editor.html?type=boite-poignee&debug=1&t=0.5&view=3q
//   t    : avancement du pliage (0 = à plat, 1 = monté) ; la caméra et le cadrage sont alors figés
//   view : front | 3q | left | right | back | top | crest (haut de la boîte, gros plan) | corner (angle haut-gauche, gros plan)
//   Le cadrage se calcule d'après la boîte englobante de l'état courant : il convient à n'importe quel type de boîte.
// Console (toutes les fonctions rendent une petite valeur ; le résultat est à lire sur l'écran) :
//   __dbg.go(t, view)                  place le patron à l'avancement t et la caméra sur la vue
//   await __dbg.shot(t, view)          UNE grande vignette (≈ 600 × 460) affichée en haut à gauche : à privilégier pour juger un détail
//   await __dbg.sheet([0, .5, 1], view, { cols: 3 })   planche contact (vignettes 300 × 260) : seulement pour voir l'enchaînement
//   __dbg.clear()                      retire la vignette / planche affichée
//   __dbg.inside(true|false)           colore en rouge la face intérieure du carton (true) ou rétablit les matériaux (false)
//   __dbg.lines()                      nombre de traits visibles
//   __dbg.parts()                      maillages par pièce (part) : pour les cacher / tester un à un
//   __dbg.reset()                      rétablit tout (matériaux, pièces cachées) sans recharger la page
import * as THREE from 'three';

export function installDebug({ box, stage }) {
  const cam = stage.camera;
  const tg = stage.controls.target;
  const hidden = new Set();
  const stained = new Map(); // maillage → matériau d'origine

  // boîte englobante monde de ce qui se voit (maillages visibles)
  const bounds = () => {
    const b = new THREE.Box3();
    const tmp = new THREE.Box3();
    box.group.updateMatrixWorld(true);
    box.group.traverseVisible((o) => {
      if (!o.isMesh || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      b.union(tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
    });
    return b;
  };

  // direction caméra (depuis le centre), distance relative, et cible : fraction de la boîte englobante (0 = bas, 1 = haut)
  const VIEWS = {
    front: { dir: [0, 0.08, 1], k: 1.8, ty: 0.5 },
    '3q': { dir: [0.55, 0.22, 1], k: 1.9, ty: 0.5 },
    left: { dir: [-1, 0.1, 0.05], k: 1.8, ty: 0.5 },
    right: { dir: [1, 0.1, 0.05], k: 1.8, ty: 0.5 },
    back: { dir: [0.1, 0.1, -1], k: 1.8, ty: 0.5 },
    top: { dir: [0, 1, 0.12], k: 1.6, ty: 0.5 },
    crest: { dir: [0.45, 0.2, 1], k: 1.25, ty: 0.9 }, // haut de la boîte
    corner: { dir: [0.45, 0.18, 1], k: 0.95, ty: 0.86, tx: 0.1 }, // angle haut-gauche
  };

  const dbg = {
    box,
    stage,
    go(t = 1, view = 'front') {
      stage.controls.autoRotate = false;
      stage.holdView(true);
      stage.controls.minDistance = 0.1;
      box.setFold(t);
      const b = bounds();
      const size = b.getSize(new THREE.Vector3());
      const c = b.getCenter(new THREE.Vector3());
      const v = VIEWS[view] ?? VIEWS.front;
      const radius = Math.max(size.x, size.y, size.z) * 0.5 || 1;
      const target = new THREE.Vector3(b.min.x + size.x * (v.tx ?? 0.5), b.min.y + size.y * v.ty, c.z);
      const dist = radius * v.k * 2.2;
      const dir = new THREE.Vector3(...v.dir).normalize();
      tg.copy(target);
      cam.position.copy(target).addScaledVector(dir, dist);
      cam.lookAt(tg);
      stage.controls.update();
    },
    async shot(t = 1, view = 'front', { w = 600, h = 460, ratio = 2 } = {}) {
      dbg.clear();
      dbg.go(t, view);
      await new Promise((x) => setTimeout(x, 700)); // laisse passer les mises à jour (ombres, traits)
      const r = stage.renderer;
      const prev = r.getPixelRatio();
      r.setPixelRatio(ratio);
      r.render(stage.scene, cam);
      const c = r.domElement;
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const g = out.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, w, h);
      const k = Math.min(w / c.width, h / c.height);
      g.drawImage(c, (w - c.width * k) / 2, (h - c.height * k) / 2, c.width * k, c.height * k);
      g.fillStyle = '#d00';
      g.font = '18px sans-serif';
      g.fillText(`t=${t} ${view}`, 8, 20);
      r.setPixelRatio(prev);
      out.id = '__dbg_sheet';
      out.style.cssText = `position:fixed;left:0;top:0;width:${w}px;z-index:99999;background:#fff;outline:1px solid #888`;
      document.body.appendChild(out);
      return 'ok';
    },
    async sheet(ts = [0, 0.5, 1], view = 'front', { cols = 3, w = 300, h = 260, ratio = 2 } = {}) {
      dbg.clear();
      const r = stage.renderer;
      const prev = r.getPixelRatio();
      r.setPixelRatio(ratio);
      const rows = Math.ceil(ts.length / cols);
      const out = document.createElement('canvas');
      out.width = cols * w;
      out.height = rows * h;
      const g = out.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, out.width, out.height);
      for (let i = 0; i < ts.length; i++) {
        dbg.go(ts[i], view);
        await new Promise((x) => setTimeout(x, 600));
        r.render(stage.scene, cam);
        const c = r.domElement;
        const k = Math.min(w / c.width, h / c.height);
        const x0 = (i % cols) * w + (w - c.width * k) / 2;
        const y0 = Math.floor(i / cols) * h + (h - c.height * k) / 2;
        g.drawImage(c, x0, y0, c.width * k, c.height * k);
        g.fillStyle = '#d00';
        g.font = '16px sans-serif';
        g.fillText(`t=${ts[i]}`, (i % cols) * w + 6, Math.floor(i / cols) * h + 18);
      }
      r.setPixelRatio(prev);
      out.id = '__dbg_sheet';
      out.style.cssText = `position:fixed;left:0;top:0;width:${Math.min(out.width, 620)}px;z-index:99999;background:#fff;outline:1px solid #888`;
      document.body.appendChild(out);
      return 'ok';
    },
    clear() {
      document.getElementById('__dbg_sheet')?.remove();
    },
    inside(on = true) {
      box.group.traverse((m) => {
        if (!m.isMesh || !m.material || Array.isArray(m.material)) return;
        if (on && m.material.side === THREE.FrontSide && !stained.has(m)) {
          stained.set(m, m.material);
          const red = m.material.clone();
          red.color.set(0xff0000);
          red.map = null;
          red.emissive?.set(0x000000);
          red.needsUpdate = true;
          m.material = red;
        }
      });
      if (!on) {
        stained.forEach((orig, m) => (m.material = orig));
        stained.clear();
      }
      return `${stained.size} maillages en rouge`;
    },
    lines() {
      let n = 0;
      box.group.traverse((o) => {
        if (!o.isLine) return;
        for (let p = o; p; p = p.parent) if (!p.visible) return;
        n++;
      });
      return n;
    },
    parts() {
      const parts = {};
      box.group.traverse((m) => {
        if (!m.isMesh) return;
        let p = m;
        while (p && !p.userData.part) p = p.parent;
        (parts[p ? p.userData.part : 'sans-nom'] ??= []).push(m);
      });
      return parts;
    },
    hide(name, on = true) {
      (dbg.parts()[name] ?? []).forEach((m) => {
        m.visible = !on;
        on ? hidden.add(m) : hidden.delete(m);
      });
      return `${hidden.size} maillages cachés`;
    },
    reset() {
      dbg.inside(false);
      hidden.forEach((m) => (m.visible = true));
      hidden.clear();
      dbg.clear();
      return 'ok';
    },
  };
  window.__dbg = dbg;
  const q = new URLSearchParams(location.search);
  if (q.has('t') || q.has('view')) {
    // laisse l'éditeur finir son démarrage (type, couleurs, cadrage initial) avant de figer la vue
    setTimeout(() => dbg.go(Number(q.get('t') ?? 1), q.get('view') ?? 'front'), 2500);
  }
}
