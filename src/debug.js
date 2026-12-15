// Outil de vérification (développement) : chargé seulement avec ?debug=1 (voir editor.js).
//   http://127.0.0.1:5173/editor.html?type=boite-poignee&debug=1&t=0.5&view=3q
//   t    : avancement du pliage (0 = à plat, 1 = monté) ; la caméra et le cadrage sont alors figés
//   view : front | 3q | left | right | back | top | crest (faîte, gros plan) | corner (angle d'épaule, gros plan)
// Console :
//   __dbg.go(t, view)            place le patron à l'avancement t et la caméra sur la vue
//   __dbg.sheet([0, 0.3, 1], 'front', { cols: 3 })   planche contact (canvas affiché en haut à gauche, retiré avec __dbg.clear())
//   __dbg.lines()                nombre de traits visibles (0 attendu pendant le pliage sur les boîtes sans traits)
//   __dbg.parts()                maillages par pièce (part) : pour cacher / tester une pièce
export function installDebug({ box, stage }) {
  const cam = stage.camera;
  const tg = stage.controls.target;
  const views = {
    front: (h) => [[0.58, h * 0.55, 0.25], [0.58, h * 0.6, 7.5]],
    '3q': (h) => [[0.58, h * 0.55, 0.25], [4.2, h * 0.75, 6.5]],
    left: (h) => [[0.58, h * 0.55, 0.25], [-6.5, h * 0.6, 0.4]],
    right: (h) => [[0.58, h * 0.55, 0.25], [6.5, h * 0.6, 0.4]],
    back: (h) => [[0.58, h * 0.55, 0.25], [1.0, h * 0.6, -7.0]],
    top: (h) => [[0.58, 0, 0.25], [0.58, h * 3, 2.0]],
    crest: (h) => [[0.58, h * 0.96, 0.25], [2.0, h * 1.05, 2.6]],
    corner: (h) => [[0.07, h * 0.84, 0.32], [1.0, h * 0.92, 1.7]],
  };
  const dbg = {
    box,
    stage,
    go(t = 1, view = 'front') {
      stage.controls.autoRotate = false;
      stage.holdView(true);
      stage.controls.minDistance = 0.3;
      box.setFold(t);
      const h = box.sceneHeight();
      const [target, pos] = (views[view] ?? views.front)(h);
      tg.set(...target);
      cam.position.set(...pos);
      cam.lookAt(tg);
      stage.controls.update();
    },
    async sheet(ts = [0, 0.5, 1], view = 'front', { cols = 4, w = 400, h = 500, ratio = 2 } = {}) {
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
        await new Promise((x) => setTimeout(x, 600)); // laisse passer les mises à jour (ombres, traits)
        r.render(stage.scene, cam);
        const c = r.domElement;
        const k = Math.min(w / c.width, h / c.height);
        g.drawImage(c, (i % cols) * w, Math.floor(i / cols) * h, c.width * k, c.height * k);
        g.fillStyle = '#d00';
        g.font = '20px sans-serif';
        g.fillText(`t=${ts[i]}`, (i % cols) * w + 6, Math.floor(i / cols) * h + 22);
      }
      r.setPixelRatio(prev);
      out.id = '__dbg_sheet';
      out.style.cssText = `position:fixed;left:0;top:0;width:${Math.min(out.width, 800)}px;z-index:99999;background:#fff`;
      document.body.appendChild(out);
      return out.toDataURL('image/png').length;
    },
    clear() {
      document.getElementById('__dbg_sheet')?.remove();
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
  };
  window.__dbg = dbg;
  const q = new URLSearchParams(location.search);
  if (q.has('t') || q.has('view')) {
    // laisse l'éditeur finir son démarrage (type, couleurs, cadrage initial) avant de figer la vue
    setTimeout(() => dbg.go(Number(q.get('t') ?? 1), q.get('view') ?? 'front'), 2500);
  }
}
