// Audit des traits (à coller dans la console du navigateur, après avoir exposé window.__dbg = { box, stage } dans src/editor.js).
// Pour chaque trait, vérifie qu'il reste dans l'emprise des panneaux de la pièce qui le porte (repère local, donc indépendant du pliage).
// Un trait qui dépasse (plus de 4 mm) est attribué à la mauvaise pièce : il flottera dans le vide dès que la pièce bouge.
window.__audit = (tol = 0.04) => {
  const g = window.__dbg.box.group;
  g.updateMatrixWorld(true);
  const out = [];
  g.traverse((node) => {
    if (!node.isGroup) return;
    const panels = node.children.filter((c) => c.isGroup && c.children.some((m) => m.isMesh));
    if (!panels.length) return;
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    panels.forEach((pg) => pg.children.forEach((m) => {
      if (!m.isMesh) return;
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const v = [pos.getX(i) + pg.position.x, pos.getY(i) + pg.position.y, pos.getZ(i) + pg.position.z];
        for (let j = 0; j < 3; j++) { mn[j] = Math.min(mn[j], v[j]); mx[j] = Math.max(mx[j], v[j]); }
      }
    }));
    node.children.forEach((l) => {
      if (!l.isLine) return;
      const pos = l.geometry.attributes.position;
      let ex = 0, ep = null;
      for (let i = 0; i < pos.count; i++) {
        const v = [pos.getX(i) + l.position.x, pos.getZ(i) + l.position.z];
        const e = Math.max(mn[0] - v[0], v[0] - mx[0], mn[2] - v[1], v[1] - mx[2]);
        if (e > ex) { ex = e; ep = v; }
      }
      if (ex > tol) out.push('dépasse de ' + ex.toFixed(3) + ' en ' + ep.map((x) => x.toFixed(2)).join(','));
    });
  });
  return out;
};
