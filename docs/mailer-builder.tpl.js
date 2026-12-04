  // ---------- Boîte postale à couvercle (coffret d'expédition), tracé relevé sur l'image de patron fournie ----------
  // Fond central 240 × 150 mm ; parois avant et arrière de 45 mm ; deux flancs à double épaisseur ; couvercle articulé sur la paroi arrière,
  // avec languette d'enfoncement arrondie et deux rabats latéraux. Pas de PDF source : cotes relevées sur l'image (1 px = 1 mm).
  function buildMailer(s, art) {
    const L = s.width;
    const Wd = s.depth;
    const Ht = s.height;
    const qL = L / 240;
    const qW = Wd / 150;
    const qH = Ht / 45;
    const k = SCENE_SIZE / Math.max(L + 2 * Ht, Wd + 2 * Ht + 20);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(panel(P(n, pts), o)));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

    // Pièces : fond (fl), parois arrière (BW) et avant (FW), couvercle (LID) avec languette (TK) et rabats (DL, DR), flancs (SL1, SR1) et leur double (SL2, SR2)
    const fl = { g: content, hx: 260, hy: 365, sx: qL, sz: qW };
    const BW = node(fl, 260, 290, qL, qH);
    const LID = node(BW, 260, 245, qL, qW);
    const TK = node(LID, 260, 95, qL, qH);
    const DL = node(LID, 140, 165, qH, qW);
    const DR = node(LID, 380, 165, qH, qW);
    const FW = node(fl, 260, 440, qL, qH);
    const SL1 = node(fl, 140, 365, qH, qW);
    const SL2 = node(SL1, 95, 365, qH, qW);
    const SR1 = node(fl, 380, 365, qH, qW);
    const SR2 = node(SR1, 425, 365, qH, qW);

    add(fl, R(140, 290, 380, 440), { part: 'front' });
    add(BW, R(140, 245, 380, 290), { art: has('back'), part: 'back' });
    add(LID, R(140, 95, 380, 245), { art: has('front'), part: 'lid' });
    add(TK, [[150, 95], [150, 70], [166, 49], [354, 49], [370, 70], [370, 95]], { part: 'lid', inset: 1 });
    add(DL, [[140, 102], [112, 102], [95, 118], [95, 212], [112, 228], [140, 228]], { part: 'lid', inset: 1 });
    add(DR, [[380, 102], [408, 102], [425, 118], [425, 212], [408, 228], [380, 228]], { part: 'lid', inset: 1 });
    add(FW, R(140, 440, 380, 485), { art: has('front'), up: '+z', part: 'front' });
    add(SL1, R(95, 290, 140, 440), { art: has('sideL'), up: '-x', part: 'side' });
    add(SL2, R(40, 295, 95, 435), { part: 'lid', inset: -4, lining: true });
    add(SR1, R(380, 290, 425, 440), { art: has('sideR'), up: '+x', part: 'side' });
    add(SR2, R(425, 295, 480, 435), { part: 'lid', inset: -4, lining: true });

    // Patron 2D : les plis, chacun porté par la pièce qui le contient (attribution géométrique).
    const FOLDS = [
      [140, 290, 380, 290], [140, 440, 380, 440], [140, 290, 140, 440], [380, 290, 380, 440],
      [140, 245, 380, 245], [150, 95, 370, 95], [140, 102, 140, 228], [380, 102, 380, 228],
      [95, 290, 95, 440], [425, 290, 425, 440],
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
      // flancs et leur double, parois avant et arrière, puis couvercle, languette et rabats
      SL1.g.rotation.z = -step(0.03, 0.18);
      SR1.g.rotation.z = step(0.03, 0.18);
      SL2.g.rotation.z = -step(0.2, 0.34, Math.PI);
      SR2.g.rotation.z = step(0.2, 0.34, Math.PI);
      BW.g.rotation.x = step(0.36, 0.5);
      FW.g.rotation.x = -step(0.36, 0.5);
      LID.g.rotation.x = step(0.54, 0.7);
      DL.g.rotation.z = -step(0.72, 0.8);
      DR.g.rotation.z = step(0.72, 0.8);
      TK.g.rotation.x = step(0.82, 0.94);
    }

    const yDim = -(365 * qW + 60);
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-L / 2, yDim], [L / 2, yDim], L],
      ['B', [L / 2 + 40 * qH + 60, -Wd / 2], [L / 2 + 40 * qH + 60, Wd / 2], Wd],
      ['H', [L / 2 + 40 * qH + 90, yDim], [L / 2 + 40 * qH + 90 + Ht, yDim], Ht],
    ], { pin: true, noFlip: true, lowLift: true });
  }

