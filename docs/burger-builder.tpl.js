  // ---------- Boîte hamburger à couvercle (restauration rapide), 95,6 × 103,6 × 65,6 mm, contours repris du fichier source ----------
  // Un seul patron : le fond (base 95,6 × 103,6 mm, parois de 32,8 mm) et, relié par la paroi arrière, le couvercle (dessus 95,6 × 108,6 mm, parois de 32,8 mm).
  // Les parois avant et arrière ont des plis diagonaux : leurs ailettes de coin se replient contre les côtés. La languette du fond (avec sa petite
  // languette de verrouillage) se glisse dans la fente de la paroi avant du couvercle. Le patron 2D reprend les tracés du PDF.
  function buildBurger(s, art) {
    const W = s.width;
    const D = s.depth;
    const Ht = s.height;
    const qa = W / 95.6;
    const qd = D / 103.6;
    const qh = Ht / 65.6;
    const k = SCENE_SIZE / Math.max(177 * qh + 212 * qd + 20, 96 * qa + 76 * qh + 20);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const rotp = (n, u, v) => (n.a ? [u * Math.cos(n.a) - v * Math.sin(n.a), u * Math.sin(n.a) + v * Math.cos(n.a)] : [u, v]);
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    // pièce articulée sur un pli diagonal : son repère est tourné pour que l'axe du pli soit l'axe de rotation (rotation.x)
    const nodeD = (parent, hx, hy, tx, ty, sx, sz, poly) => {
      const dx = (tx - hx) * sx;
      const dz = (ty - hy) * sz;
      const a = Math.atan2(-dz, dx);
      const outer = hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k);
      const al = new THREE.Group();
      al.rotation.y = a;
      outer.add(al);
      const g = new THREE.Group();
      al.add(g);
      // côté de l'ailette par rapport au pli : la rotation vers l'intérieur dépend du signe
      const len = Math.hypot(dx, dz);
      const cx = poly.reduce((t, p) => t + p[0], 0) / poly.length;
      const cy = poly.reduce((t, p) => t + p[1], 0) / poly.length;
      const side = (-(cx - hx) * sx * dz + (cy - hy) * sz * dx) / len;
      return { g, hx, hy, sx, sz, a, sgn: side < 0 ? 1 : -1 };
    };
    const P = (n, pts) => pts.map(([X, Y]) => rotp(n, M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz));
    const polys = [];
    const FOLDS = /*FOLDS*/;
    // bords des pièces qui sont des plis (donc sans trait de coupe) : un bord est un pli s'il est entièrement porté par un trait de pli du PDF
    const SKIP = [...FOLDS, [69.6, 33.81, 101.6, 33.81], [70.35, 374.21, 100.85, 374.21]];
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
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const mx = (pts) => pts.map(([x, y]) => [171.2 - x, y]).reverse(); // symétrie par rapport à l'axe du patron (x = 85,6)

    // Pièces : fond (FD), parois gauche/droite (BL, BR), avant (FW) avec languette (T1, T2), arrière (BB) ; couvercle : paroi arrière (LB), dessus (LT), côtés (LL, LR), avant (LF) ; ailettes de coin
    const FD = { g: content, hx: 85.6, hy: 259.81, sx: qa, sz: qd };
    const BL = node(FD, 37.8, 259.81, qh, qd);
    const BR = node(FD, 133.4, 259.81, qh, qd);
    const FW = node(FD, 85.6, 311.61, qa, qh);
    const BB = node(FD, 85.6, 208.01, qa, qh);
    const T1 = node(FW, 85.6, 344.41, qa, qh);
    const T2 = node(T1, 85.6, 374.21, qa, qh);
    const LB = node(BB, 85.6, 175.21, qa, qh);
    const LT = node(LB, 85.6, 142.41, qa, qd);
    const LL = node(LT, 37.8, 88.11, qh, qd);
    const LR = node(LT, 133.4, 88.11, qh, qd);
    const LF = node(LT, 85.6, 33.81, qa, qh);

    const fwP = [[37.8, 311.61], [133.4, 311.61], [141.6, 344.41], [29.6, 344.41]];
    const fer = [[133.4, 311.61], [137.52, 315.73], [166.2, 322.9], [166.2, 331.29], [141.6, 344.41]];
    const bbP = [[37.8, 208.01], [133.4, 208.01], [141.6, 175.21], [29.6, 175.21]];
    const bber = [[133.4, 208.01], [137.52, 203.88], [166.2, 196.72], [166.2, 188.33], [141.6, 175.21]];
    const lbP = [[37.8, 142.41], [133.4, 142.41], [146, 173.42], [141.6, 175.21], [29.6, 175.21], [25.2, 173.42]];
    const lber = [[133.4, 142.41], [137.52, 146.53], [166.2, 153.7], [166.2, 158.67], [146, 173.42]];
    const lfP = [[37.8, 33.81], [133.4, 33.81], [147.14, 0], [24.07, 0]];
    const lfer = [[133.4, 33.81], [147.14, 0], [166.2, 13.92], [166.2, 22.51], [137.52, 29.69]];
    const FEL = nodeD(FW, 37.8, 311.61, 29.6, 344.41, qa, qh, mx(fer));
    const FER = nodeD(FW, 133.4, 311.61, 141.6, 344.41, qa, qh, fer);
    const BEL = nodeD(BB, 37.8, 208.01, 29.6, 175.21, qa, qh, mx(bber));
    const BER = nodeD(BB, 133.4, 208.01, 141.6, 175.21, qa, qh, bber);
    const LEL = nodeD(LB, 37.8, 142.41, 25.2, 173.42, qa, qh, mx(lber));
    const LER = nodeD(LB, 133.4, 142.41, 146, 173.42, qa, qh, lber);
    const FFL = nodeD(LF, 37.8, 33.81, 24.07, 0, qa, qh, mx(lfer));
    const FFR = nodeD(LF, 133.4, 33.81, 147.14, 0, qa, qh, lfer);

    add(FD, R(37.8, 208.01, 133.4, 311.61), { part: 'front' });
    add(FW, fwP, { part: 'side' });
    add(BB, bbP, { art: has('back'), part: 'back' });
    add(BL, [[37.8, 208.01], [5, 199.81], [0, 240.81], [0, 318.56], [5, 319.81], [37.8, 311.61]], { art: has('sideL'), part: 'side' });
    add(BR, mx([[37.8, 208.01], [5, 199.81], [0, 240.81], [0, 318.56], [5, 319.81], [37.8, 311.61]]), { art: has('sideR'), part: 'side' });
    add(T1, [[29.6, 344.41], [141.6, 344.41], [134.15, 374.21], [37.05, 374.21]], { part: 'lid', inset: 1 });
    add(T2, [[37.05, 374.21], [134.15, 374.21], [130.4, 389.21], [40.8, 389.21]], { part: 'lid', inset: 1 });
    add(FEL, mx(fer), { part: 'lid', inset: 1 });
    add(FER, fer, { part: 'lid', inset: 1 });
    add(BEL, mx(bber), { part: 'lid', inset: 1 });
    add(BER, bber, { part: 'lid', inset: 1 });
    add(LB, lbP, { art: has('back'), part: 'lid' });
    add(LT, R(37.8, 33.81, 133.4, 142.41), { art: has('front'), part: 'lid' });
    add(LL, [[37.8, 33.81], [5, 25.61], [0, 26.86], [0, 149.36], [5, 150.61], [37.8, 142.41]], { art: has('sideL'), part: 'lid' });
    add(LR, mx([[37.8, 33.81], [5, 25.61], [0, 26.86], [0, 149.36], [5, 150.61], [37.8, 142.41]]), { art: has('sideR'), part: 'lid' });
    add(LF, lfP, { art: has('front'), part: 'lid' });
    add(LEL, mx(lber), { part: 'lid', inset: 1 });
    add(LER, lber, { part: 'lid', inset: 1 });
    add(FFL, mx(lfer), { part: 'lid', inset: 1 });
    add(FFR, lfer, { part: 'lid', inset: 1 });

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // petites fentes en U du PDF (languette de verrouillage) : traits de coupe seuls
    const slit = (n, pts) => {
      const q = P(n, pts);
      n.g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(q.map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat));
    };
    slit(LT, [[69.6, 33.81], [69.6, 32.31], [70.3, 31.1], [71.1, 30.81], [100.1, 30.81], [100.9, 31.1], [101.6, 32.31], [101.6, 33.81]]);
    slit(T1, [[70.35, 374.21], [70.35, 372.71], [71.05, 371.5], [71.85, 371.21], [99.35, 371.21], [100.15, 371.5], [100.85, 372.71], [100.85, 374.21]]);
    // plis et traits de coupe sont tracés au-dessus des faces (sinon les bords des pièces de base disparaissent sous elles) pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // les parois penchent vers l'extérieur (les plis diagonaux du PDF : 8,2 mm de plus de chaque côté sur 32,8 mm de haut) : large au pli du milieu, comme un pain à hamburger
      const lean = Math.atan(8.2 / 32.8);
      const WA = Math.PI / 2 - lean;
      // parois avant et arrière (le couvercle se dresse avec la paroi arrière), ailettes de coin, côtés ; puis les parois du couvercle, la languette du fond, et le couvercle se rabat
      FW.g.rotation.x = -step(0.03, 0.12, WA);
      BB.g.rotation.x = step(0.03, 0.12, WA);
      LB.g.rotation.x = step(0.03, 0.12, 2 * lean);
      [FEL, FER, BEL, BER].forEach((n) => (n.g.rotation.x = n.sgn * step(0.13, 0.22)));
      BL.g.rotation.z = -step(0.23, 0.32, WA);
      BR.g.rotation.z = step(0.23, 0.32, WA);
      [LEL, LER].forEach((n) => (n.g.rotation.x = n.sgn * step(0.34, 0.42)));
      LL.g.rotation.z = -step(0.34, 0.42, WA);
      LR.g.rotation.z = step(0.34, 0.42, WA);
      LF.g.rotation.x = step(0.43, 0.5, WA);
      [FFL, FFR].forEach((n) => (n.g.rotation.x = n.sgn * step(0.51, 0.58)));
      // la languette sert d'appui au couvercle : la partie 1 se plie de 30° vers l'intérieur de la boîte, la partie 2 est parallèle au sol (π − angle de la paroi − 30°)
      T1.g.rotation.x = -step(0.6, 0.68, Math.PI / 6);
      T2.g.rotation.x = -step(0.68, 0.74, Math.PI - WA - Math.PI / 6);
      LT.g.rotation.x = step(0.76, 0.94, WA);
    }

    // cotes : A (95,6) sous le patron, B (103,6) à gauche, H (65,6) à droite
    const xSide = 47.8 * qa + 37.8 * qh + 22;
    const zBot = 51.8 * qd + 77.6 * qh + 22;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-W / 2, zBot], [W / 2, zBot], W],
      ['B', [-xSide, -D / 2], [-xSide, D / 2], D],
      ['H', [xSide, -Ht / 2], [xSide, Ht / 2], Ht],
    ], { pin: true, noFlip: true, lowLift: true });
  }

