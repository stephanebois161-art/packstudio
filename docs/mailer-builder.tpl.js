  // ---------- Boîte postale à couvercle (coffret d'expédition), tracé relevé sur le patron fourni (cotes : fond 315 × 202 mm, parois 62 mm) ----------
  // Fond central ; parois avant et arrière avec pattes d'angle ; deux flancs à double épaisseur (dents de verrouillage) ; couvercle de 202 mm articulé
  // sur la paroi arrière, avec languette arrondie d'enfoncement et deux rabats latéraux. Les contours sont relevés sur l'image (1,1 px par mm).
  function buildMailer(s, art) {
    const L = s.width;
    const Wd = s.depth;
    const Ht = s.height;
    const qL = L / 315;
    const qW = Wd / 202;
    const qH = Ht / 62;
    const k = SCENE_SIZE / Math.max(L + 2 * Ht + 280 * qH, Wd + 2 * Ht + 200);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(panel(P(n, pts), o)));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const mir = (pts, cx) => pts.map(([x, y]) => [2 * cx - x, y]).reverse();

    // Pièces : fond (fl), parois arrière (BW) et avant (FW) avec leurs pattes d'angle, couvercle (LID) avec languette (TK) et rabats (DL, DR), flancs (SL1, SR1) et leur double (SL2, SR2)
    const fl = { g: content, hx: 157.5, hy: 101, sx: qL, sz: qW };
    const BW = node(fl, 157.5, 0, qL, qH);
    const BWL = node(BW, 0, -31, qH, qH);
    const BWR = node(BW, 315, -31, qH, qH);
    const LID = node(BW, 157.5, -62, qL, qW);
    const TK = node(LID, 157.5, -264.5, qL, qH);
    const EarL = node(TK, 0, -298, qH, qH);
    const EarR = node(TK, 315, -298, qH, qH);
    const DL = node(LID, 0, -163, qH, qW);
    const DR = node(LID, 315, -163, qH, qW);
    const FW = node(fl, 157.5, 202, qL, qH);
    const FWL = node(FW, 0, 233, qH, qH);
    const FWR = node(FW, 315, 233, qH, qH);
    const SL1 = node(fl, 0, 101, qH, qW);
    const SL2 = node(SL1, -62, 101, qH, qW);
    const SR1 = node(fl, 315, 101, qH, qW);
    const SR2 = node(SR1, 377, 101, qH, qW);

    const slot = (x0, y0, x1, y1) => R(x0, y0, x1, y1);
    const bez = (p0, c, p2, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [(1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * c[0] + u * u * p2[0], (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * c[1] + u * u * p2[1]]; });
    const dust = [[0, -264.5], ...bez([-47.3, -248.2], [-65.5, -241.9], [-65.5, -226]), ...bez([-65.5, -100], [-65.5, -83.2], [-47.3, -77.3]), [0, -62]];
    // épaules arrondies de la languette : quart d'ellipse de chaque côté (55 mm de large, 67 mm de haut)
    const arc = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * (Math.PI / 2); return [-55 * Math.cos(a), -264.5 - 67.3 * Math.sin(a)]; });
    const earL = [[0, -264.5], ...arc];
    const earR = [[315, -264.5], ...arc.map(([x, y]) => [315 - x, y]).reverse()];
    add(fl, R(0, 0, 315, 202), { part: 'front', polyHoles: [slot(2, 44, 6.5, 80), slot(2, 124, 6.5, 160), slot(308.5, 44, 313, 80), slot(308.5, 124, 313, 160)].map((h) => P(fl, h)) });
    add(BW, R(0, -62, 315, 0), { art: has('back'), part: 'back' });
    add(BWL, R(-82, -62, 0, 0), { part: 'lid', inset: 1 });
    add(BWR, R(315, -62, 397, 0), { part: 'lid', inset: 1 });
    add(LID, R(0, -264.5, 315, -62), { art: has('front'), part: 'lid' });
    add(TK, R(0, -331.8, 315, -264.5), { part: 'lid', inset: 1 });
    // petites oreilles de la languette : elles se replient à 90° et entrent dans la boîte avec la languette (jamais visibles à l'extérieur)
    add(EarL, earL, { part: 'lid', inset: 1 });
    add(EarR, earR, { part: 'lid', inset: 1 });
    add(DL, dust, { part: 'lid', inset: 1 });
    add(DR, mir(dust, 157.5), { part: 'lid', inset: 1 });
    add(FW, R(0, 202, 315, 264), { art: has('front'), up: '+z', part: 'front' });
    add(FWL, R(-80, 202, 0, 264), { part: 'lid', inset: 1 });
    add(FWR, R(315, 202, 395, 264), { part: 'lid', inset: 1 });
    add(SL1, R(-62, 0, 0, 202), { art: has('sideL'), up: '-x', part: 'side' });
    add(SL2, [[-130, 0], [-62, 0], [-62, 202], [-130, 202], [-130, 162], [-134.5, 162], [-134.5, 124], [-130, 124], [-130, 80], [-134.5, 80], [-134.5, 42], [-130, 42]], { part: 'lid', inset: -4, lining: true });
    add(SR1, R(315, 0, 377, 202), { art: has('sideR'), up: '+x', part: 'side' });
    add(SR2, [[377, 0], [445, 0], [445, 42], [449.5, 42], [449.5, 80], [445, 80], [445, 124], [449.5, 124], [449.5, 162], [445, 162], [445, 202], [377, 202]], { part: 'lid', inset: -4, lining: true });

    // Patron 2D : les plis, chacun porté par la pièce qui le contient (attribution géométrique).
    const FOLDS = [
      [0, 0, 315, 0], [0, 202, 315, 202], [0, 0, 0, 202], [315, 0, 315, 202],
      [0, -62, 0, 0], [315, -62, 315, 0], [0, -62, 315, -62], [0, -264.5, 315, -264.5],
      [0, -331.8, 0, -264.5], [315, -331.8, 315, -264.5], [0, -264.5, 0, -62], [315, -264.5, 315, -62],
      [0, 202, 0, 264], [315, 202, 315, 264], [-62, 0, -62, 202], [377, 0, 377, 202],
    ];
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // les plis restent visibles pendant le pliage, puis disparaissent une fois la boîte montée
    content.traverse((o) => o.isLine && o.userData.fold && (o.userData.cutKeep = true));

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // parois avant et arrière, pattes d'angle vers l'intérieur, flancs, double des flancs (180°), puis couvercle, rabats et languette
      BW.g.rotation.x = step(0.03, 0.16);
      FW.g.rotation.x = -step(0.03, 0.16);
      BWL.g.rotation.z = -step(0.18, 0.28);
      BWR.g.rotation.z = step(0.18, 0.28);
      FWL.g.rotation.z = -step(0.18, 0.28);
      FWR.g.rotation.z = step(0.18, 0.28);
      SL1.g.rotation.z = -step(0.3, 0.42);
      SR1.g.rotation.z = step(0.3, 0.42);
      SL2.g.rotation.z = -step(0.44, 0.56, Math.PI);
      SR2.g.rotation.z = step(0.44, 0.56, Math.PI);
      LID.g.rotation.x = step(0.58, 0.74);
      DL.g.rotation.z = -step(0.76, 0.84);
      DR.g.rotation.z = step(0.76, 0.84);
      EarL.g.rotation.z = -step(0.78, 0.86);
      EarR.g.rotation.z = step(0.78, 0.86);
      TK.g.rotation.x = step(0.88, 0.98);
    }

    const yDim = -(332 * qH + 40);
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-L / 2, yDim], [L / 2, yDim], L],
      ['B', [L / 2 + 180 * qH, -Wd / 2], [L / 2 + 180 * qH, Wd / 2], Wd],
      ['H', [L / 2 + 210 * qH, yDim], [L / 2 + 210 * qH + Ht, yDim], Ht],
    ], { pin: true, noFlip: true, lowLift: true });
  }

