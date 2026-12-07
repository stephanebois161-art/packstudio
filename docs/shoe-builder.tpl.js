  // ---------- Boîte à couvercle (chaussures), 302 × 204 × 61 mm, contours repris du fichier source ----------
  // Deux plateaux en croix, tous deux à parois et pattes d'angle : le fond (base 302 × 204 mm, parois de 61 mm) et le couvercle (dessus 308 × 211,5 mm,
  // parois de 62,5 mm). Les petits côtés se relèvent avec leurs pattes d'angle (repliées vers l'intérieur), puis les grands côtés les recouvrent ;
  // enfin le couvercle se retourne et vient coiffer le fond. Le patron 2D reprend les tracés du PDF.
  function buildShoe(s, art) {
    const L = s.width;
    const Wd = s.depth;
    const Ht = s.height;
    const qL = L / 302;
    const qW = Wd / 204;
    const qH = Ht / 61;
    const k = SCENE_SIZE / Math.max(2 * L + 80 * qH, Wd + 2 * Ht + 120);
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

    // Origine commune des deux plateaux : milieu de l'espace qui les sépare
    const org = { g: content, hx: 436, hy: 168, sx: qL, sz: qW };
    // Fond (plateau de gauche) : base, deux grands côtés (TWu, TWd), deux petits côtés (TSL, TSR) et leurs pattes d'angle
    const TB = node(org, 212, 168, qL, qW);
    const TWu = node(TB, 212, 66.25, qL, qH);
    const TWd = node(TB, 212, 270.25, qL, qH);
    const TSL = node(TB, 61, 168, qH, qW);
    const TSR = node(TB, 363, 168, qH, qW);
    const TCLu = node(TSL, 30, 67.25, qH, qH);
    const TCLd = node(TSL, 30, 269.25, qH, qH);
    const TCRu = node(TSR, 394, 67.25, qH, qH);
    const TCRd = node(TSR, 394, 269.25, qH, qH);
    // Couvercle (plateau de droite), de même construction ; son ensemble (LB) se retourne puis vient coiffer le fond
    const LB = node(org, 655.5, 168, qL, qW);
    const LWu = node(LB, 655.5, 62.5, qL, qH);
    const LWd = node(LB, 655.5, 274, qL, qH);
    const LSL = node(LB, 501.5, 168, qH, qW);
    const LSR = node(LB, 809.5, 168, qH, qW);
    const LCLu = node(LSL, 470, 63.5, qH, qH);
    const LCLd = node(LSL, 470, 273, qH, qH);
    const LCRu = node(LSR, 841, 63.5, qH, qH);
    const LCRd = node(LSR, 841, 273, qH, qH);

    add(TB, R(61, 66.25, 363, 270.25), { part: 'front' });
    add(TWu, R(62.5, 5.25, 361.5, 66.25), { part: 'side' });
    add(TWd, R(62.5, 270.25, 361.5, 331.25), { part: 'side' });
    add(TSL, R(0, 67.25, 61, 269.25), { part: 'side' });
    add(TSR, R(363, 67.25, 424, 269.25), { part: 'side' });
    add(TCLu, R(0, 5.25, 59.5, 65.75), { part: 'lid' });
    layer(TCLu, 2);
    add(TCLd, R(0, 270.75, 59.5, 331.25), { part: 'lid' });
    layer(TCLd, 2);
    add(TCRu, R(364.5, 5.25, 424, 65.75), { part: 'lid' });
    layer(TCRu, 2);
    add(TCRd, R(364.5, 270.75, 424, 331.25), { part: 'lid' });
    layer(TCRd, 2);

    add(LB, R(501.5, 62.5, 809.5, 274), { art: has('front'), part: 'lid' });
    add(LWu, R(502.9, 0, 808.1, 62.5), { art: has('back'), part: 'lid' });
    add(LWd, R(502.9, 274, 808.1, 336.5), { art: has('front'), part: 'lid' });
    add(LSL, R(439, 63.5, 501.5, 273), { art: has('sideL'), part: 'lid' });
    add(LSR, R(809.5, 63.5, 872, 273), { art: has('sideR'), part: 'lid' });
    add(LCLu, R(439, 0, 500, 62), { part: 'lid' });
    layer(LCLu, 2);
    add(LCLd, R(439, 274.5, 500, 336.5), { part: 'lid' });
    layer(LCLd, 2);
    add(LCRu, R(811, 0, 872, 62), { part: 'lid' });
    layer(LCRu, 2);
    add(LCRd, R(811, 274.5, 872, 336.5), { part: 'lid' });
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

    const lid0 = LB.g.position.clone();
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // petits côtés (avec leurs pattes d'angle, vers l'intérieur) puis grands côtés qui les recouvrent, pour le fond et le couvercle en même temps
      TSL.g.rotation.z = -step(0.03, 0.18);
      TSR.g.rotation.z = step(0.03, 0.18);
      LSL.g.rotation.z = -step(0.03, 0.18);
      LSR.g.rotation.z = step(0.03, 0.18);
      [TCLu, TCRu, LCLu, LCRu].forEach((n) => (n.g.rotation.x = step(0.2, 0.32)));
      [TCLd, TCRd, LCLd, LCRd].forEach((n) => (n.g.rotation.x = -step(0.2, 0.32)));
      TWu.g.rotation.x = step(0.34, 0.48);
      LWu.g.rotation.x = step(0.34, 0.48);
      TWd.g.rotation.x = -step(0.34, 0.48);
      LWd.g.rotation.x = -step(0.34, 0.48);
      layers.forEach(([pg, ins]) => (pg.position.y = ins * 0.006 * phase(t, 0.2, 0.32)));
      // le couvercle se retourne, se place au-dessus du fond puis descend sur lui
      const wall = 62.5 * qH * k;
      const rise = phase(t, 0.52, 0.66) * (wall + 70 * qH * k) - phase(t, 0.86, 0.98) * 70 * qH * k;
      LB.g.rotation.x = step(0.52, 0.66, Math.PI);
      LB.g.position.set(lid0.x - phase(t, 0.68, 0.84) * 443.5 * qL * k, lid0.y + rise, lid0.z);
    }

    const yDim = -(168 * qW + 40);
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-L / 2 - 218 * qL, yDim], [L / 2 - 218 * qL, yDim], L],
      ['B', [-436 * qL - 40, -Wd / 2], [-436 * qL - 40, Wd / 2], Wd],
      ['H', [436 * qL + 40, yDim], [436 * qL + 40 + Ht, yDim], Ht],
    ], { pin: true, noFlip: true, lowLift: true });
  }

