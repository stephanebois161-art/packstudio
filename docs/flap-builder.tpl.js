  // ---------- Boîte à couvercle rabattable (Boîte à rabat), 305 × 202 × 62 mm, contours repris du fichier source ----------
  // Un seul patron : le fond (base 202 × 302 mm, parois de 61 mm avec pattes d'angle) et, articulé sur sa paroi droite, le couvercle (dessus 203,5 × 309,5 mm,
  // parois de 62 mm, petit côté à pattes d'angle et encoche pour le doigt). Les grands côtés du fond se relèvent avec leurs pattes d'angle, puis les petits côtés
  // les recouvrent ; le couvercle se plie ensuite sur lui-même et se rabat sur le fond. Le patron 2D reprend les tracés du PDF.
  function buildFlap(s, art) {
    const L = s.width;
    const Wd = s.depth;
    const Ht = s.height;
    const qy = L / 305;
    const qx = Wd / 202;
    const qh = Ht / 62;
    const k = SCENE_SIZE / Math.max(L + 2 * Ht + 40, 3 * Wd);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pattes d'angle : à plat elles touchent le sol, elles ne se décalent d'une couche qu'une fois repliées (voir fold)
    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(panel(P(n, pts), o)));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const layer = (n, ins) => layers.push([n.g.children[n.g.children.length - 1], ins]);
    const cub = (a, b, c, d, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });

    // Fond : base (TB), grands côtés (TLW à gauche, TRW à droite, qui porte le couvercle), petits côtés (TFW, TBW) et pattes d'angle des grands côtés
    // le patron est posé à plat tourné d'un quart de tour : la grande dimension (305 mm) est horizontale, le couvercle en haut
    const rot = new THREE.Group();
    rot.rotation.y = Math.PI / 2;
    content.add(rot);
    const TB = { g: rot, hx: 162, hy: 216.75, sx: qx, sz: qy };
    const TLW = node(TB, 61, 216.75, qh, qy);
    const TRW = node(TB, 263, 216.75, qh, qy);
    const TFW = node(TB, 162, 65.75, qx, qh);
    const TBW = node(TB, 162, 367.75, qx, qh);
    const TCLu = node(TLW, 30, 65.75, qh, qh);
    const TCLd = node(TLW, 30, 367.75, qh, qh);
    const TCRu = node(TRW, 294, 65.75, qh, qh);
    const TCRd = node(TRW, 294, 367.75, qh, qh);
    // Couvercle : dessus (LT) articulé sur TRW, petits côtés (LWu, LWd), grand côté (LRW) à encoche et ses pattes d'angle
    const LT = node(TRW, 325, 216.75, qx, qy);
    const LWu = node(LT, 427, 62, qx, qh);
    const LWd = node(LT, 427, 371.5, qx, qh);
    const LRW = node(LT, 528.5, 216.75, qh, qy);
    const LCRu = node(LRW, 560, 63.5, qh, qh);
    const LCRd = node(LRW, 560, 370, qh, qh);

    add(TB, R(61, 65.75, 263, 367.75), { part: 'front' });
    add(TFW, R(62.5, 3.25, 261.5, 64.25), { part: 'side' });
    add(TBW, R(62.5, 369.25, 261.5, 430.25), { part: 'side' });
    add(TLW, R(0, 65.75, 61, 367.75), { part: 'side' });
    add(TRW, R(263, 65.75, 325, 367.75), { part: 'side' });
    add(TCLu, [[1.5, 64.25], [1.5, 3.25], [56.3, 3.25], [59.5, 64.33]], { part: 'lid' });
    layer(TCLu, 2);
    add(TCLd, [[1.5, 369.25], [1.5, 430.25], [56.3, 430.25], [59.5, 369.17]], { part: 'lid' });
    layer(TCLd, 2);
    add(TCRu, [[264.5, 64.33], [267.7, 3.25], [320.3, 3.25], [323.5, 64.33]], { part: 'lid' });
    layer(TCRu, 2);
    add(TCRd, [[264.5, 369.17], [267.7, 430.25], [320.3, 430.25], [323.5, 369.17]], { part: 'lid' });
    layer(TCRd, 2);

    add(LT, R(325, 62, 528.5, 371.5), { art: has('front'), part: 'lid' });
    add(LWu, R(326.5, 0, 527, 62), { art: has('back'), part: 'lid' });
    add(LWd, R(326.5, 371.5, 527, 433.5), { art: has('front'), part: 'lid' });
    add(LRW, [[528.5, 63.5], [590.5, 63.5], [590.5, 208.75], ...cub([590.5, 208.75], [586.08, 208.75], [582.5, 212.33], [582.5, 216.75]).slice(1), ...cub([582.5, 216.75], [582.5, 221.17], [586.08, 224.75], [590.5, 224.75]).slice(1), [590.5, 370], [528.5, 370]], { art: has('sideR'), part: 'lid' });
    add(LCRu, [[530, 62.08], [533.2, 1], [589, 1], [589, 62], [590.5, 63.5], [528.5, 63.5]], { part: 'lid' });
    layer(LCRu, 2);
    add(LCRd, [[530, 371.42], [533.2, 432.5], [589, 432.5], [589, 371.5], [590.5, 370], [528.5, 370]], { part: 'lid' });
    layer(LCRd, 2);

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
      // grands côtés du fond (avec le couvercle qui les suit), pattes d'angle vers l'intérieur, petits côtés ; puis les parois du couvercle ; enfin le couvercle se rabat
      TLW.g.rotation.z = -step(0.03, 0.16);
      TRW.g.rotation.z = step(0.03, 0.16);
      TCLu.g.rotation.x = step(0.18, 0.28);
      TCRu.g.rotation.x = step(0.18, 0.28);
      TCLd.g.rotation.x = -step(0.18, 0.28);
      TCRd.g.rotation.x = -step(0.18, 0.28);
      TFW.g.rotation.x = step(0.3, 0.42);
      TBW.g.rotation.x = -step(0.3, 0.42);
      LRW.g.rotation.z = step(0.44, 0.54);
      LCRu.g.rotation.x = step(0.56, 0.64);
      LCRd.g.rotation.x = -step(0.56, 0.64);
      LWu.g.rotation.x = step(0.66, 0.74);
      LWd.g.rotation.x = -step(0.66, 0.74);
      layers.forEach(([pg, ins]) => (pg.position.y = ins * 0.006 * phase(t, 0.18, 0.64)));
      LT.g.rotation.z = step(0.78, 0.94);
    }

    // cotes dans le repère tourné : A (largeur) en bas, B (profondeur) à gauche, H (hauteur) en haut
    const yBot = 162 * qx + 40;
    const xLeft = -(216.75 * qy + 40);
    const yTop = -((590.5 - 162) * qx + 40);
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-L / 2, yBot], [L / 2, yBot], L],
      ['B', [xLeft, -Wd / 2], [xLeft, Wd / 2], Wd],
      ['H', [-L / 2, yTop], [-L / 2 + Ht, yTop], Ht],
    ], { pin: true, noFlip: true, lowLift: true });
  }

