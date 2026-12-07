  // ---------- Caisse carrée à fond automatique (250 × 250 × 130 mm), contours repris du fichier source ----------
  // Étui à quatre faces (250 / 250 / 250 / 249,5 mm, hauteur 130 mm) collé par une patte. Dessus : deux petits rabats latéraux, puis un grand rabat à languette
  // qui ferme la caisse. Fond : quatre rabats qui s'emboîtent (le rabat arrière à languette se loge dans l'encoche du rabat avant). Le patron 2D reprend les tracés du PDF.
  function buildSqBox(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 250;
    const qb = B / 250;
    const qh = H / 130;
    const k = SCENE_SIZE / Math.max(45 * qb + 500 * qa + 500 * qb + 10, (250 + 147) * qb + 130 * qh + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pièces repliées à l'intérieur : décalage de couche, appliqué au moment de leur pliage
    const FOLDS = /*FOLDS*/;
    // jonctions sans trait de coupe : plis et bord du rabat à languette (les fentes d'extrémité sont des coupes du PDF, ici simplifiées)
    const SKIP = [...FOLDS, [45.5, 24.25, 294.5, 24.25]];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map(); // groupe de la face de chaque pièce : les traits y sont placés pour suivre son décalage de couche
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const lay = (n, ins, a, b) => layers.push([panelOf.get(n), ins, a, b]);
    const cub = (a, b, c, d, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const mx = (pts) => pts.map(([x, y]) => [1340 - x, y]).reverse(); // symétrie par rapport à l'axe du côté 3 (x = 670)

    // Pièces : face 1 (P1, base), patte de collage (G), faces 2, 3, 4 (P2, P3, P4) ; dessus : grand rabat (T1) et sa languette (TT), petits rabats (T2, T4) ; fond : B1 à B4
    const stage = new THREE.Group(); // l'étui se dresse après avoir été plié à plat, sur place
    content.add(stage);
    const P1 = { g: stage, hx: 170, hy: 339.25, sx: qa, sz: qh };
    const G = node(P1, 45, 339.25, qb, qh);
    const P2 = node(P1, 295, 339.25, qb, qh);
    const P3 = node(P2, 545, 339.25, qa, qh);
    const P4 = node(P3, 795, 339.25, qb, qh);
    const T1 = node(P1, 170, 274.25, qa, qb);
    const TT = node(T1, 170, 24.25, qa, qb);
    const T2 = node(P2, 420, 274.75, qb, qb);
    const T4 = node(P4, 920, 274.75, qb, qb);
    const B1 = node(P1, 170, 404.25, qa, qb);
    const B2 = node(P2, 420, 404.25, qb, qb);
    const B3 = node(P3, 670, 404.25, qa, qb);
    const B4 = node(P4, 920, 404.25, qb, qb);

    const t2 = [[296.07, 274.75], [298.5, 271.25], [299.5, 149.75], [488.57, 149.75], ...cub([488.57, 149.75], [504.4, 149.75], [518.14, 160.68], [521.7, 176.1]).slice(1), [541.7, 262.75], [544.7, 265.75], [544.7, 274.75]];
    const b1 = [[45.5, 404.55], [45.5, 551.25], [122, 551.25], ...cub([122, 551.25], [125.31, 551.25], [128, 548.56], [128, 545.25], 3).slice(1), [128, 529.25], [212, 529.25], [212, 545.25], ...cub([212, 545.25], [212, 548.56], [214.69, 551.25], [218, 551.25], 3).slice(1), [294.5, 551.25], [294.5, 404.55]];
    const b2 = [[295.45, 404.25], [420, 487.25], [412.92, 513.7], [413.95, 518.9], [418.71, 521.25], [544.5, 521.25], [544.5, 404.55], [544.6, 404.25]];
    const b3 = [[545.4, 404.25], [628.25, 529.25], [628.25, 545.25], ...cub([628.25, 545.25], [628.25, 548.56], [630.94, 551.25], [634.25, 551.25], 3).slice(1), [705.75, 551.25], ...cub([705.75, 551.25], [709.07, 551.25], [711.75, 548.56], [711.75, 545.25], 3).slice(1), [711.75, 529.25], [794.6, 404.25]];
    const tt = [[45.5, 24.25], [45.5, 13], ...cub([45.5, 13], [45.5, 5.82], [51.32, 0], [58.5, 0], 4).slice(1), [281.5, 0], ...cub([281.5, 0], [288.68, 0], [294.5, 5.82], [294.5, 13], 4).slice(1), [294.5, 24.25]];

    add(P1, [[45, 274.25], [295, 274.25], [295, 404.25], [45, 404.25]], { art: has('front'), part: 'front' });
    add(G, [[45, 274.75], [0, 286.81], [0, 391.99], [45, 404.05]], { part: 'glue', inset: 1, lining: true });
    lay(G, 1, 0.02, 0.07);
    add(P2, [[295, 274.25], [545, 274.25], [545, 404.25], [295, 404.25]], { art: has('sideR'), part: 'side' });
    add(P3, [[545, 274.25], [795, 274.25], [795, 404.25], [545, 404.25]], { art: has('back'), part: 'back' });
    add(P4, [[795, 274.25], [1044.5, 274.25], [1044.5, 404.25], [795, 404.25]], { art: has('sideL'), part: 'side' });
    add(T1, [[45, 274.25], [45, 24.25], [295, 24.25], [295, 274.25]], { part: 'lid' });
    add(TT, tt, { part: 'lid', inset: -1, lining: true }); // la languette entre dans la boîte : décalée vers l'intérieur
    lay(TT, 2, 0.85, 0.92);
    add(T2, t2, { part: 'lid', inset: 1, lining: true });
    lay(T2, 1, 0.65, 0.7);
    add(T4, mx(t2), { part: 'lid', inset: 1, lining: true });
    lay(T4, 1, 0.65, 0.7);
    add(B1, b1, { part: 'lid', inset: 1, lining: true });
    lay(B1, 3, 0.5, 0.56);
    add(B2, b2, { part: 'lid', inset: 1, lining: true });
    lay(B2, 1, 0.43, 0.49);
    add(B3, b3, { part: 'lid', inset: 1, lining: true });
    lay(B3, 4, 0.57, 0.63);
    add(B4, mx(b2), { part: 'lid', inset: 1, lining: true });
    lay(B4, 1, 0.43, 0.49);
    [G, T2, T4, B1, B2, B3, B4, TT].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // une fois replié à l'intérieur ou dessous, un rabat n'est plus qu'un bord de papier : ses traits ne se voient plus
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [[G, 0.1], [T2, 0.68], [T4, 0.68], [B1, 0.53], [B2, 0.46], [B3, 0.6], [B4, 0.46], [TT, 0.9]].forEach(([n, t]) => hideAt(n, t));

    // caisse fermée : fines arêtes grises sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x5d6680, transparent: true, opacity: 0.55 });
    const edges = [];
    const outer = [P1, P2, P3, P4, T1];
    polys.filter((p) => outer.includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, 0.0006, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // 1 patte de collage, faces 2 à 4 ; l'étui se dresse ; fond : petits rabats, rabat avant, rabat arrière à languette ; dessus : petits rabats, grand rabat, languette
      G.g.rotation.z = -step(0.02, 0.07);
      P2.g.rotation.z = step(0.08, 0.14);
      P3.g.rotation.z = step(0.14, 0.2);
      P4.g.rotation.z = step(0.2, 0.26);
      stage.rotation.x = step(0.28, 0.4);
      B2.g.rotation.x = B4.g.rotation.x = -step(0.43, 0.49);
      B1.g.rotation.x = -step(0.5, 0.56);
      B3.g.rotation.x = -step(0.57, 0.63);
      T2.g.rotation.x = T4.g.rotation.x = step(0.65, 0.7);
      T1.g.rotation.x = step(0.72, 0.84);
      TT.g.rotation.x = step(0.85, 0.92);
      edges.forEach((l) => (l.visible = t >= 0.98));
      layers.forEach(([pg, ins, a, b]) => (pg.position.y = ins * 0.0025 * phase(t, a, b)));
    }

    // cotes : A (250) et B (250) sous le patron, H (130) à droite
    const zBot = 212 * qb + 24;
    const xR = A / 2 + B + A + B + 22;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [A / 2, zBot], [A / 2 + B, zBot], B],
      ['H', [xR, -H / 2], [xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

