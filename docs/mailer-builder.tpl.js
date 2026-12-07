  // ---------- Boîte postale à couvercle (coffret d'expédition), contours repris du fichier source « 翻盖礼品盒_315×202×62 mm » ----------
  // Fond central 315 × 202 mm ; parois avant et arrière de 62 mm avec pattes d'angle ; deux flancs à double épaisseur (dents de verrouillage) ;
  // couvercle de 202 mm articulé sur la paroi arrière, avec rabats latéraux arrondis et languette à petites oreilles qui entre avec elle.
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
    const mir = (pts) => pts.map(([x, y]) => [566 - x, y]).reverse(); // symétrie par rapport à l'axe du fond (x = 283)
    const cub = (a, b, c, d, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });

    // Pièces : fond (fl), parois arrière (BW) et avant (FW) avec leurs pattes d'angle, couvercle (LID) avec languette (TK), oreilles (EarL, EarR) et rabats (DL, DR), flancs (SL1, SR1) et leur double (SL2, SR2)
    const fl = { g: content, hx: 283, hy: 427.5, sx: qL, sz: qW };
    const BW = node(fl, 283, 326.5, qL, qH);
    const BWL = node(BW, 126, 296, qH, qH);
    const BWR = node(BW, 440, 296, qH, qH);
    const LID = node(BW, 283, 265.25, qL, qW);
    const TK = node(LID, 283, 62, qL, qH);
    const EarL = node(TK, 126, 30, qH, qH);
    const EarR = node(TK, 440, 30, qH, qH);
    const DL = node(LID, 127, 163, qH, qW);
    const DR = node(LID, 439, 163, qH, qW);
    const FW = node(fl, 283, 528.5, qL, qH);
    const FWL = node(FW, 126, 560, qH, qH);
    const FWR = node(FW, 440, 560, qH, qH);
    const SL1 = node(fl, 125.5, 427.5, qH, qW);
    const SL2 = node(SL1, 63.5, 427.5, qH, qW);
    const SR1 = node(fl, 440.5, 427.5, qH, qW);
    const SR2 = node(SR1, 502.5, 427.5, qH, qW);

    const dust = [[127, 62], [126.51, 62.7], ...cub([75.37, 81.32], [69.44, 83.47], [65.5, 89.1], [65.5, 95.41]), ...cub([65.5, 231.09], [65.5, 237.39], [69.44, 243.03], [75.37, 245.18]), [126.51, 263.79], [127, 264.5]];
    const earR = [[440, 1], ...cub([440, 1], [469.83, 1], [494, 21.71], [494, 47.25]).slice(1), ...cub([494, 47.25], [494, 54.98], [487.73, 61.25], [480, 61.25]).slice(1), [440, 61.25]];
    const earL = mir(earR);
    const sl2 = [[63.5, 326.5], [62, 327], [2.25, 327], [2.25, 368], [0, 368.5], [0, 406.5], [2.25, 407], [2.25, 448], [0, 448.5], [0, 486.5], [2.25, 487], [2.25, 528], [62, 528], [63.5, 528.5]];
    const slots = [[[125.7, 367.5], [127, 368.5], [127, 406.5], [125.7, 407.5]], [[125.7, 447.5], [127, 448.5], [127, 486.5], [125.7, 487.5]], [[440.3, 367.5], [439, 368.5], [439, 406.5], [440.3, 407.5]], [[440.3, 447.5], [439, 448.5], [439, 486.5], [440.3, 487.5]]];
    const corner = [[126, 265.25], [45, 265.25], [45, 323.5], [123, 323.5], [126, 326]];
    const frontCorner = [[126, 529], [123.5, 531.5], [45.5, 531.5], [45.5, 590], [126, 590]];
    add(fl, R(125.5, 326.5, 440.5, 528.5), { part: 'front', polyHoles: slots.map((h) => P(fl, h)) });
    add(BW, R(126, 265.25, 440, 326), { art: has('back'), part: 'back' });
    add(BWL, corner, { part: 'lid', inset: 1 });
    add(BWR, mir(corner), { part: 'lid', inset: 1 });
    add(LID, R(127, 62, 439, 264.5), { art: has('front'), part: 'lid' });
    add(TK, [[126, 61.25], [126, 1], [127, 0], [439, 0], [440, 1], [440, 61.25]], { part: 'lid', inset: 1 });
    // petites oreilles de la languette : elles se replient à 90° et entrent dans la boîte avec la languette (jamais visibles à l'extérieur)
    add(EarL, earL, { part: 'lid', inset: 1 });
    add(EarR, earR, { part: 'lid', inset: 1 });
    add(DL, dust, { part: 'lid', inset: 1 });
    add(DR, mir(dust), { part: 'lid', inset: 1 });
    add(FW, R(126, 528.5, 440, 590), { art: has('front'), up: '+z', part: 'front' });
    add(FWL, frontCorner, { part: 'lid', inset: 1 });
    add(FWR, mir(frontCorner), { part: 'lid', inset: 1 });
    add(SL1, R(63.5, 326.5, 125.5, 528.5), { art: has('sideL'), up: '-x', part: 'side' });
    add(SL2, sl2, { part: 'lid', inset: -4, lining: true });
    add(SR1, R(440.5, 326.5, 502.5, 528.5), { art: has('sideR'), up: '+x', part: 'side' });
    add(SR2, mir(sl2), { part: 'lid', inset: -4, lining: true });

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const FOLDS = /*FOLDS*/;
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // les plis restent visibles pendant le pliage, puis disparaissent une fois la boîte montée
    content.traverse((o) => o.isLine && o.userData.fold && (o.userData.cutKeep = true));

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // parois avant et arrière, pattes d'angle vers l'intérieur, flancs, double des flancs (180°), puis couvercle, rabats, oreilles et languette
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

    const yDim = -(427.5 * qW + 40);
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-L / 2, yDim], [L / 2, yDim], L],
      ['B', [283 * qL + 40, -Wd / 2], [283 * qL + 40, Wd / 2], Wd],
      ['H', [283 * qL + 80, yDim], [283 * qL + 80 + Ht, yDim], Ht],
    ], { pin: true, noFlip: true, lowLift: true });
  }

