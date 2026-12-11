  // ---------- Boîte à rabats croisés (306 × 201 × 61 mm), contours repris du fichier source ----------
  // Fond 201 × 306 mm ; quatre parois de 61 mm ; deux grandes ailes en S (une par côté long) qui se rabattent sur le dessus et s'emboîtent ; un rabat à dents devant et derrière
  // (liseré de 5 mm puis rabat de 58 mm) ; quatre montants d'angle qui se plient contre les parois haute et basse. Le patron 2D reprend les tracés du PDF.
  function buildFlipBox(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 201;
    const qb = B / 306;
    const qh = H / 61;
    const k = SCENE_SIZE / (624 * Math.max(qa, qb, qh) + 40);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const FOLDS = /*FOLDS*/;
    const SKIP = FOLDS;
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map();
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const cub = (a, b, c, d, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const mx = (pts) => pts.map(([x, y]) => [624 - x, y]).reverse(); // symétrie droite / gauche (x = 312)
    const my = (pts) => pts.map(([x, y]) => [x, 563 - y]).reverse(); // symétrie haut / bas (y = 281,5)
    const rot180 = (pts) => pts.map(([x, y]) => [624 - x, 563 - y]); // l'aile droite est l'aile gauche tournée de 180°

    // fond (FL), parois haute (Tw) et basse (Bw), gauche (Lw) et droite (Rw), ailes (WL, WR), montants d'angle, languettes d'aile, rabats haut et bas
    const FL = { g: content, hx: 312, hy: 281.5, sx: qa, sz: qb };
    const Tw = node(FL, 312, 128.5, qa, qh);
    const Bw = node(FL, 312, 434.5, qa, qh);
    const Lw = node(FL, 211.5, 281.5, qh, qb);
    const Rw = node(FL, 412.5, 281.5, qh, qb);
    const WL = node(Lw, 150.5, 281.5, qa, qb);
    const WR = node(Rw, 473.5, 281.5, qa, qb);
    const post = [[151.5, 130], [208.5, 130], [208.5, 31], [151.5, 31]];
    const postTL = node(Lw, 180, 130, qh, qh);
    const postBL = node(Lw, 180, 433, qh, qh);
    const postTR = node(Rw, 444, 130, qh, qh);
    const postBR = node(Rw, 444, 433, qh, qh);
    const lipT = node(Tw, 312, 67.5, qa, qh);
    const flapT = node(lipT, 312, 62.5, qa, qh);
    const lipB = node(Bw, 312, 495.5, qa, qh);
    const flapB = node(lipB, 312, 500.5, qa, qh);
    const tabLT = node(WL, 100, 133.5, qa, qh);
    const tabLB = node(WL, 100, 429.5, qa, qh);
    const tabRT = node(WR, 524, 133.5, qa, qh);
    const tabRB = node(WR, 524, 429.5, qa, qh);

    const wingL = [[150.5, 133.5], [150.5, 429.5], [50, 429.5], ...cub([50, 429.5], [19.79, 417.35], [0, 388.06], [0, 355.5]).slice(1), ...cub([0, 355.5], [0, 322.94], [19.79, 293.65], [50, 281.5]).slice(1), ...cub([50, 281.5], [80.21, 269.35], [100, 240.06], [100, 207.5]).slice(1), ...cub([100, 207.5], [100, 174.94], [80.21, 145.65], [50, 133.5]).slice(1)];
    const tabL = [[50, 133.5], [68.1, 80.58], ...cub([68.1, 80.58], [69.54, 76.63], [73.29, 74], [77.5, 74], 3).slice(1), [123, 74], ...cub([123, 74], [127.21, 74], [130.96, 76.63], [132.4, 80.58], 3).slice(1), [149.56, 132.84], [150.5, 133.5]];
    const flapPts = [[213, 62.5], [213, 3.75], [252, 3.75], [253.5, 0], [289, 0], [292, 3.75], [332, 3.75], [333.5, 0], [369, 0], [372, 3.75], [411, 3.75], [411, 62.5]];
    const lipPts = [[211.5, 67.5], [213, 62.5], [411, 62.5], [412.5, 67.5]];

    // fentes du double verrou : quatre fentes de 40 × 5 mm dans le fond, le long des plis haut et bas (les dents des rabats s'y engagent) ; ce sont des rectangles « re » du PDF
    const slot = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const slots = [slot(252, 128.5, 292, 133.5), slot(332, 128.5, 372, 133.5), slot(252, 429.5, 292, 434.5), slot(332, 429.5, 372, 434.5)];
    add(FL, [[211.5, 128.5], [412.5, 128.5], [412.5, 434.5], [211.5, 434.5]], { part: 'lid', polyHoles: slots.map((q) => P(FL, q)) });
    add(Tw, [[211.5, 128.5], [412.5, 128.5], [412.5, 67.5], [211.5, 67.5]], { art: has('front'), part: 'front' });
    add(Bw, my([[211.5, 128.5], [412.5, 128.5], [412.5, 67.5], [211.5, 67.5]]), { art: has('back'), part: 'back' });
    const wallSide = [[211.5, 128.5], [210, 130], [151.5, 130], [151.5, 132.5], [150.5, 133.5], [150.5, 429.5], [151.5, 430.5], [151.5, 433], [210, 433], [211.5, 434.5]];
    add(Lw, wallSide, { art: has('sideL'), part: 'side' });
    add(Rw, mx(wallSide), { art: has('sideR'), part: 'side' });
    add(postTL, post, { part: 'lid', inset: 1, lining: true });
    add(postBL, my(post), { part: 'lid', inset: 1, lining: true });
    add(postTR, mx(post), { part: 'lid', inset: 1, lining: true });
    add(postBR, mx(my(post)), { part: 'lid', inset: 1, lining: true });
    add(WL, wingL, { part: 'lid', inset: 1, lining: true });
    add(WR, rot180(wingL), { part: 'lid', inset: 1, lining: true });
    add(tabLT, tabL, { part: 'lid', inset: 1, lining: true });
    add(tabLB, my(tabL), { part: 'lid', inset: 1, lining: true });
    add(tabRT, mx(tabL), { part: 'lid', inset: 1, lining: true });
    add(tabRB, mx(my(tabL)), { part: 'lid', inset: 1, lining: true });
    add(lipT, lipPts, { part: 'lid', inset: 1, lining: true });
    add(flapT, flapPts, { part: 'lid', inset: 1, lining: true });
    add(lipB, my(lipPts), { part: 'lid', inset: 1, lining: true });
    add(flapB, my(flapPts), { part: 'lid', inset: 1, lining: true });
    const small = [postTL, postBL, postTR, postBR, WL, WR, tabLT, tabLB, tabRT, tabRB, lipT, flapT, lipB, flapB];
    small.forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [postTL, postBL, postTR, postBR].forEach((n) => hideAt(n, 0.3));
    [tabLT, tabLB, tabRT, tabRB].forEach((n) => hideAt(n, 0.78));

    // boîte fermée : fines arêtes claires sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x7a8299, transparent: true, opacity: 0.75 });
    const edges = [];
    polys.filter((p) => [Tw, Bw, Lw, Rw, WL, WR, flapT, flapB].includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.003, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre du schéma : 1 montants d'angle, 2 parois gauche et droite, 3 parois haute et basse, 4 rabats à dents, 5 languettes des ailes, 6 ailes
      [[postTL, 1], [postTR, 1], [postBL, -1], [postBR, -1]].forEach(([p, sg]) => (p.g.rotation.x = sg * step(0.02, 0.07)));
      Lw.g.rotation.z = -step(0.09, 0.18);
      Rw.g.rotation.z = step(0.09, 0.18);
      Tw.g.rotation.x = step(0.22, 0.3);
      Bw.g.rotation.x = -step(0.22, 0.3);
      // 4 : liseré puis rabat à dents, rabattus à l'intérieur le long des parois haute et basse (les dents entrent dans les fentes du fond)
      lipT.g.rotation.x = step(0.34, 0.38);
      lipB.g.rotation.x = -step(0.34, 0.38);
      flapT.g.rotation.x = step(0.38, 0.46);
      flapB.g.rotation.x = -step(0.38, 0.46);
      // 5 : languettes des ailes, puis 6 : les ailes se rabattent sur le dessus en les emportant (elles descendent le long des parois haute et basse)
      tabLT.g.rotation.x = step(0.5, 0.56);
      tabRT.g.rotation.x = step(0.5, 0.56);
      tabLB.g.rotation.x = -step(0.5, 0.56);
      tabRB.g.rotation.x = -step(0.5, 0.56);
      WL.g.rotation.z = -step(0.6, 0.76);
      WR.g.rotation.z = step(0.6, 0.76);
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (201) sous la boîte, B (306) à droite, H (61) à gauche
    const zBot = 282 * Math.max(qb, qh) + 24;
    const xR = 312 * Math.max(qa, qh) + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

