  // ---------- Boîte carrée à couvercle (gâteau, cadeau), 102 × 101 × 25 mm, contours repris du fichier source ----------
  // Deux plateaux en croix, à parois doublées : le fond (base 102 × 101 mm, parois de 25 mm) et le couvercle (dessus 107 × 106 mm, parois de 19 mm). Chaque
  // paroi se prolonge par un rabat qui se replie à l'intérieur et par une languette ; les ailettes d'angle arrondies se rabattent contre les côtés.
  // Le couvercle se retourne ensuite et vient coiffer le fond. Le patron 2D reprend les tracés du PDF.
  function buildCake(s, art) {
    const W = s.width;
    const D = s.depth;
    const Ht = s.height;
    const qa = W / 102;
    const qb = D / 101;
    const qh = Ht / 25;
    const k = SCENE_SIZE / Math.max(455 * Math.max(qa, qh), 222 * Math.max(qb, qh) + 40);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pièces repliées à l'intérieur : à plat elles touchent le sol, elles ne se décalent d'une couche qu'une fois repliées
    const FOLDS = /*FOLDS*/;
    // bords des pièces qui sont des plis (donc sans trait de coupe) : un bord est un pli s'il est entièrement porté par un trait de pli du PDF
    const SKIP = [...FOLDS];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(panel(P(n, pts), { ...o, skipEdges: skipOf(pts) })));
    // décalage d'épaisseur (mm × 0,006) vers l'intérieur : négatif pour les pièces retournées de 180° (leur +y regarde la paroi), sinon elles se superposent à la face visible
    const lay = (n, ins) => layers.push([n.g.children[n.g.children.length - 1], ins]);
    const cub = (a, b, c, d, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    // symétries : fond (axes x = 110,5 et y = 110) et couvercle (axes x = 347 et y = 110)
    const mk = (cx) => (pts) => pts.map(([x, y]) => [2 * cx - x, y]).reverse();
    const mkY = (pts) => pts.map(([x, y]) => [x, 220 - y]).reverse();
    const mxT = mk(110.5);
    const mxL = mk(347);
    // coin arrondi de l'ailette (rayon 4) : (x, y) = point de départ sur le bord vertical, signe selon le côté
    const bar = (xh, xo, y0, y1, r = 4) => {
      const s2 = xo < xh ? -1 : 1;
      return [[xh, y0], [xo - s2 * r, y0], ...cub([xo - s2 * r, y0], [xo - s2 * r + s2 * r * 0.45, y0], [xo, y0 + r * 0.45 + 0 * r], [xo, y0 + r]).slice(1), [xo, y1 - r], ...cub([xo, y1 - r], [xo, y1 - r * 0.45 + 0], [xo - s2 * r + s2 * r * 0.45, y1], [xo - s2 * r, y1]).slice(1), [xh, y1]];
    };

    // Pièces d'un plateau : base (b), parois haut/bas/gauche/droite (t, bt, l, r), leurs rabats (f…) et languettes (lp…), ailettes d'angle (c…)
    const org = { g: content, hx: 231, hy: 110, sx: qa, sz: qb };
    const trays = [];
    function tray(cx, o) {
      // o : [x0, x1, y0, y1] de la base ; wh : hauteur des parois ; fh : rabat ; lh : languette haut/bas ; ls : languette gauche/droite
      const [x0, x1, y0, y1] = o.base;
      const wh = o.wh;
      const fh = o.fh;
      const B = node(org, cx, 110, qa, qb);
      const WT = node(B, cx, y0, qa, qh);
      const WB = node(B, cx, y1, qa, qh);
      const WL = node(B, x0, 110, qh, qb);
      const WR = node(B, x1, 110, qh, qb);
      const FT = node(WT, cx, y0 - wh, qa, qh);
      const FB = node(WB, cx, y1 + wh, qa, qh);
      const FL = node(WL, x0 - wh, 110, qh, qb);
      const FR = node(WR, x1 + wh, 110, qh, qb);
      const LT = node(FT, cx, y0 - wh - fh, qa, qh);
      const LBt = node(FB, cx, y1 + wh + fh, qa, qh);
      const LL = node(FL, x0 - wh - fh, 110, qh, qb);
      const LR = node(FR, x1 + wh + fh, 110, qh, qb);
      const cTL = node(WT, x0, y0 - wh / 2, qb, qh);
      const cTR = node(WT, x1, y0 - wh / 2, qb, qh);
      const cBL = node(WB, x0, y1 + wh / 2, qb, qh);
      const cBR = node(WB, x1, y1 + wh / 2, qb, qh);
      const T = { B, WT, WB, WL, WR, FT, FB, FL, FR, LT, LBt, LL, LR, cTL, cTR, cBL, cBR };
      trays.push(T);
      return T;
    }

    // Fond : base 59,5–161,5 × 59,5–160,5 ; parois de 25 mm, rabats de 24,5 mm, languettes de 10 mm
    const tr = tray(110.5, { base: [59.5, 161.5, 59.5, 160.5], wh: 25, fh: 24.5 });
    const trTop = [[59.5, 59.5], [161.5, 59.5], [161.5, 35], [161, 34.5], [60, 34.5], [59.5, 35]];
    const trFlap = [[60, 34.5], [161, 34.5], [161, 10], [160, 10], [61, 10], [60, 10]];
    const trLip = [[61, 10], [160, 10], [157.88, 0], [63.13, 0]];
    const trSideW = [[59.5, 59.5], [59.5, 160.5], [34.5, 160.5], [34.5, 59.5]];
    const trSideF = [[34.5, 59.5], [34.5, 160.5], [10, 160.5], [10, 159.5], [10, 60.5], [10, 59.5]];
    const trSideLip = [[10, 60.5], [10, 159.5], [0, 149.5], [0, 70.5]];
    const trBar = bar(59.5, 25.5, 35, 59.5);
    add(tr.B, [[59.5, 59.5], [161.5, 59.5], [161.5, 160.5], [59.5, 160.5]], { part: 'front' });
    add(tr.WT, trTop, { part: 'side' });
    add(tr.WB, mkY(trTop), { part: 'side' });
    add(tr.WL, trSideW, { part: 'side' });
    add(tr.WR, mxT(trSideW), { part: 'side' });
    add(tr.FT, trFlap, { part: 'lid', inset: 1 });
    lay(tr.FT, -2);
    add(tr.FB, mkY(trFlap), { part: 'lid', inset: 1 });
    lay(tr.FB, -2);
    add(tr.FL, trSideF, { part: 'lid', inset: 1 });
    lay(tr.FL, -2);
    add(tr.FR, mxT(trSideF), { part: 'lid', inset: 1 });
    lay(tr.FR, -2);
    add(tr.LT, trLip, { part: 'lid', inset: 2 });
    lay(tr.LT, -3);
    add(tr.LBt, mkY(trLip), { part: 'lid', inset: 2 });
    lay(tr.LBt, -3);
    add(tr.LL, trSideLip, { part: 'lid', inset: 2 });
    lay(tr.LL, -3);
    add(tr.LR, mxT(trSideLip), { part: 'lid', inset: 2 });
    lay(tr.LR, -3);
    add(tr.cTL, trBar, { part: 'lid', inset: 3 });
    lay(tr.cTL, 3);
    add(tr.cTR, mxT(trBar), { part: 'lid', inset: 3 });
    lay(tr.cTR, 3);
    add(tr.cBL, mkY(trBar), { part: 'lid', inset: 3 });
    lay(tr.cBL, 3);
    add(tr.cBR, mxT(mkY(trBar)), { part: 'lid', inset: 3 });
    lay(tr.cBR, 3);

    // Couvercle : base 293,5–400,5 × 57–163 ; parois de 19 mm, rabats de 18,5 mm, languettes de 15 mm
    const ld = tray(347, { base: [293.5, 400.5, 57, 163], wh: 19, fh: 18.5 });
    const ldTop = [[293.5, 57], [400.5, 57], [400.5, 38.5], [400, 38], [294, 38], [293.5, 38.5]];
    const ldFlap = [[294, 38], [400, 38], [400, 19.5], [399, 19.5], [295, 19.5], [294, 19.5]];
    const ldLip = [[295, 19.5], [399, 19.5], [395.81, 4.5], [298.19, 4.5]];
    const ldSideW = [[293.5, 57], [293.5, 163], [274.5, 163], [274.5, 57]];
    const ldSideF = [[274.5, 57], [274.5, 163], [256, 162], [256, 58]];
    const ldSideLip = [[256, 58], [256, 162], [241, 147], [241, 73]];
    const ldBar = bar(293.5, 258.5, 38.5, 57);
    add(ld.B, [[293.5, 57], [400.5, 57], [400.5, 163], [293.5, 163]], { art: has('front'), part: 'lid' });
    add(ld.WT, ldTop, { art: has('back'), part: 'lid' });
    add(ld.WB, mkY(ldTop), { art: has('front'), part: 'lid' });
    add(ld.WL, ldSideW, { art: has('sideL'), part: 'lid' });
    add(ld.WR, mxL(ldSideW), { art: has('sideR'), part: 'lid' });
    add(ld.FT, ldFlap, { part: 'lid', inset: 1 });
    lay(ld.FT, -2);
    add(ld.FB, mkY(ldFlap), { part: 'lid', inset: 1 });
    lay(ld.FB, -2);
    add(ld.FL, ldSideF, { part: 'lid', inset: 1 });
    lay(ld.FL, -2);
    add(ld.FR, mxL(ldSideF), { part: 'lid', inset: 1 });
    lay(ld.FR, -2);
    add(ld.LT, ldLip, { part: 'lid', inset: 2 });
    lay(ld.LT, -3);
    add(ld.LBt, mkY(ldLip), { part: 'lid', inset: 2 });
    lay(ld.LBt, -3);
    add(ld.LL, ldSideLip, { part: 'lid', inset: 2 });
    lay(ld.LL, -3);
    add(ld.LR, mxL(ldSideLip), { part: 'lid', inset: 2 });
    lay(ld.LR, -3);
    add(ld.cTL, ldBar, { part: 'lid', inset: 3 });
    lay(ld.cTL, 3);
    add(ld.cTR, mxL(ldBar), { part: 'lid', inset: 3 });
    lay(ld.cTR, 3);
    add(ld.cBL, mkY(ldBar), { part: 'lid', inset: 3 });
    lay(ld.cBL, 3);
    add(ld.cBR, mxL(mkY(ldBar)), { part: 'lid', inset: 3 });
    lay(ld.cBR, 3);

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces (sinon les bords des pièces de base disparaissent sous elles) pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // une fois le couvercle posé, les traits du fond (cachés dessous) ne doivent plus transparaître ; ceux du couvercle disparaissent juste après
    trays[0].B.g.traverse((o) => o.isLine && (o.userData.hideAfter = 0.88));
    trays[1].B.g.traverse((o) => o.isLine && (o.userData.hideAfter = 0.95));
    // les pièces repliées à l'intérieur (ailettes, languettes, rabats) : leur contour disparaît dès qu'elles sont en place (on ne le verrait pas sur une vraie boîte), leurs plis restent pendant le mouvement
    [[['cTL', 'cTR', 'cBL', 'cBR'], 0.1], [['LL', 'LR'], 0.25], [['FL', 'FR'], 0.42], [['LT', 'LBt'], 0.49], [['FT', 'FB'], 0.58]].forEach(([keys, tEnd]) =>
      trays.forEach((T) => keys.forEach((key) => T[key].g.children.forEach((c) => 'part' in c.userData && c.children.forEach((o) => o.isLine && !o.userData.fold && (o.userData.hideAfter = tEnd))))));
    // plateaux pliés : les fentes de coupe des coins (entre ailettes et parois) ne se voient plus, seuls les plis du bord restent jusqu'à la fin
    trays.forEach((T) => T.B.g.traverse((o) => o.isLine && !o.userData.fold && (o.userData.hideAfter = Math.min(o.userData.hideAfter ?? 1, 0.6))));

    // boîte fermée : fines arêtes grises sur les bords extérieurs du fond et du couvercle (sinon le tout se lit comme un bloc blanc sans repère : on ne voit ni la jonction ni les arêtes)
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x5d6680, transparent: true, opacity: 0.55 });
    const edges = [];
    const edge = (n, pts) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.002, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      n.g.add(l);
      edges.push(l);
    };
    edge(tr.WT, trTop);
    edge(tr.WB, mkY(trTop));
    edge(tr.WL, trSideW);
    edge(tr.WR, mxT(trSideW));
    edge(ld.B, [[293.5, 57], [400.5, 57], [400.5, 163], [293.5, 163]]);
    edge(ld.WT, ldTop);
    edge(ld.WB, mkY(ldTop));
    edge(ld.WL, ldSideW);
    edge(ld.WR, mxL(ldSideW));

    const lid0 = ld.B.g.position.clone();
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre noté, pour les deux plateaux en même temps : 1 ailettes d'angle ; 2 parois haut et bas ; 3 languettes gauche et droite ;
      // 4 parois gauche et droite ; 5 rabats gauche et droite (à l'intérieur) ; 6 languettes haut et bas ; 7 rabats haut et bas. Puis le couvercle se retourne et vient coiffer le fond.
      // Les languettes se plient dans le sens inverse du rabat : elles restent à l'intérieur de la boîte.
      trays.forEach((T) => {
        T.cTL.g.rotation.z = -step(0.03, 0.1);
        T.cTR.g.rotation.z = step(0.03, 0.1);
        T.cBL.g.rotation.z = -step(0.03, 0.1);
        T.cBR.g.rotation.z = step(0.03, 0.1);
        T.WT.g.rotation.x = step(0.11, 0.18);
        T.WB.g.rotation.x = -step(0.11, 0.18);
        T.LL.g.rotation.z = step(0.19, 0.25);
        T.LR.g.rotation.z = -step(0.19, 0.25);
        T.WL.g.rotation.z = -step(0.26, 0.33);
        T.WR.g.rotation.z = step(0.26, 0.33);
        T.FL.g.rotation.z = -step(0.34, 0.42, Math.PI);
        T.FR.g.rotation.z = step(0.34, 0.42, Math.PI);
        T.LT.g.rotation.x = -step(0.43, 0.49);
        T.LBt.g.rotation.x = step(0.43, 0.49);
        T.FT.g.rotation.x = step(0.5, 0.58, Math.PI);
        T.FB.g.rotation.x = -step(0.5, 0.58, Math.PI);
      });
      edges.forEach((l) => (l.visible = t >= 0.98));
      layers.forEach(([pg, ins]) => (pg.position.y = ins * 0.006 * phase(t, 0.03, 0.58)));
      // le couvercle se retourne, passe au-dessus du fond puis descend sur lui
      const wall = 25 * qh * k;
      const rise = phase(t, 0.64, 0.76) * (wall + 40 * qh * k) - phase(t, 0.91, 0.98) * 40 * qh * k;
      ld.B.g.rotation.x = step(0.64, 0.76, Math.PI);
      ld.B.g.position.set(lid0.x - phase(t, 0.77, 0.9) * 236.5 * qa * k, lid0.y + rise, lid0.z);
    }

    // cotes : A (102) et B (101) autour du fond, H (25) à droite
    const xT = (110.5 - 231) * qa;
    const zBot = 110 * qb + 26;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [xT - W / 2, zBot], [xT + W / 2, zBot], W],
      ['B', [-231 * qa - 14, -D / 2], [-231 * qa - 14, D / 2], D],
      ['H', [231 * qa + 14, -Ht / 2], [231 * qa + 14, Ht / 2], Ht],
    ], { pin: true, noFlip: true, lowLift: true });
  }

