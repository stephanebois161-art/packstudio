  // ---------- Boîte postale carrée ouverte (300 × 300 × 50 mm), contours repris du fichier source ----------
  // Fond 300 × 300 mm, quatre parois de 50 mm ; la paroi arrière est doublée (bande de pli et rabat rentrant), les parois gauche et droite portent
  // des ailettes d'angle qui se replient contre les parois arrière et avant. Le couvercle est articulé sur la paroi avant, ses côtés rentrent dans
  // la boîte et sa languette (à encoche pour le doigt) se glisse à l'arrière. Le patron 2D reprend les tracés du PDF.
  function buildSquare(s, art) {
    const W = s.width;
    const D = s.depth;
    const Ht = s.height;
    const qx = W / 300;
    const qy = D / 300;
    const qh = Ht / 50;
    const k = SCENE_SIZE / Math.max(593 * qy + 218 * qh + 10, 300 * qx + 97 * qh + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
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
    const mx = (pts) => pts.map(([x, y]) => [397 - x, y]).reverse(); // symétrie par rapport à l'axe du patron (x = 198,5)
    const cub = (a, b, c, d, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });

    // Pièces : fond (BS), parois gauche/droite (WL, WR) et leurs ailettes, paroi arrière (WB) avec bande (SP) et rabat (LB), paroi avant (FW), couvercle (LD) avec côtés (LSL, LSR) et languette (LP)
    // le patron est posé à plat tourné d'un demi-tour : le couvercle (avec son encoche) en haut, la paroi arrière doublée en bas
    const rot = new THREE.Group();
    rot.rotation.y = Math.PI;
    content.add(rot);
    const BS = { g: rot, hx: 198.5, hy: 268.5, sx: qx, sz: qy };
    const WL = node(BS, 48.5, 268.5, qh, qy);
    const WR = node(BS, 348.5, 268.5, qh, qy);
    const TFL = node(WL, 24, 120, qh, qx);
    const TFR = node(WR, 373, 120, qh, qx);
    const BFL = node(WL, 24, 417, qh, qx);
    const BFR = node(WR, 373, 417, qh, qx);
    const WB = node(BS, 198.5, 118.5, qx, qh);
    const SP = node(WB, 198.5, 68.5, qx, qh);
    const LB = node(SP, 198.5, 63.5, qx, qh);
    const FW = node(BS, 198.5, 418.5, qx, qh);
    const LD = node(FW, 198.5, 468.5, qx, qy);
    const LSL = node(LD, 50, 616, qh, qy);
    const LSR = node(LD, 347, 616, qh, qy);
    const LP = node(LD, 198.5, 762.5, qx, qh);

    const tfl = [[0, 120], [0, 0], [42.75, 0], [47.75, 68.5], [47.75, 118.5], [48.5, 120]];
    const bfl = [[48.5, 417], [0, 417], [0, 468.5], [47.75, 468.5], [47.75, 418.5]];
    const lsr = [[347, 470], [385.63, 484.06], ...cub([385.63, 484.06], [391.56, 486.22], [395.5, 491.85], [395.5, 498.16]).slice(1), [395.5, 734.35], ...cub([395.5, 734.35], [395.5, 740.65], [391.56, 746.28], [385.63, 748.44]).slice(1), [347, 762.5]];
    const lip = [[50, 762.5], [191, 762.5], ...cub([191, 762.5], [191, 766.64], [194.36, 770], [198.5, 770]).slice(1), ...cub([198.5, 770], [202.64, 770], [206, 766.64], [206, 762.5]).slice(1), [347, 762.5], [332.94, 801.13], ...cub([332.94, 801.13], [330.79, 807.06], [325.15, 811], [318.84, 811]).slice(1), [78.16, 811], ...cub([78.16, 811], [71.85, 811], [66.22, 807.06], [64.06, 801.13]).slice(1)];
    const lb = [[50, 63.5], [50, 15.75], [108.5, 15.75], [110, 12], [165.5, 12], [168.5, 15.75], [228.5, 15.75], [230, 12], [285.5, 12], [288.5, 15.75], [347, 15.75], [347, 63.5]];

    add(BS, [[47.75, 118.5], [349.25, 118.5], [348.5, 120], [348.5, 417], [349.25, 418.5], [47.75, 418.5], [48.5, 417], [48.5, 120]], { art: has('front'), part: 'front' });
    add(WL, [[0, 120], [48.5, 120], [48.5, 417], [0, 417]], { art: has('sideL'), part: 'side' });
    add(WR, mx([[0, 120], [48.5, 120], [48.5, 417], [0, 417]]), { art: has('sideR'), part: 'side' });
    add(WB, [[47.75, 68.5], [349.25, 68.5], [349.25, 118.5], [47.75, 118.5]], { art: has('back'), part: 'back' });
    add(FW, [[47.75, 418.5], [349.25, 418.5], [349.25, 468.5], [47.75, 468.5]], { art: has('front'), part: 'side' });
    add(TFL, tfl, { part: 'lid', inset: 1 });
    add(TFR, mx(tfl), { part: 'lid', inset: 1 });
    add(BFL, bfl, { part: 'lid', inset: 1 });
    add(BFR, mx(bfl), { part: 'lid', inset: 1 });
    add(SP, [[50, 63.5], [347, 63.5], [349.25, 68.5], [47.75, 68.5]], { part: 'back', inset: 1 });
    add(LB, lb, { part: 'lid', inset: 2 });
    add(LD, [[47.75, 468.5], [349.25, 468.5], [347, 470], [347, 762.5], [50, 762.5], [50, 470]], { art: has('front'), part: 'lid' });
    add(LSR, lsr, { part: 'lid', inset: 1 });
    add(LSL, mx(lsr), { part: 'lid', inset: 1 });
    add(LP, lip, { part: 'lid', inset: 1 });

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces (sinon les bords des pièces de base disparaissent sous elles) pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // côtés et ailettes d'angle, parois arrière (bande puis rabat rentrant) et avant, côtés du couvercle, puis le couvercle se rabat avec sa languette
      WL.g.rotation.z = -step(0.03, 0.12);
      WR.g.rotation.z = step(0.03, 0.12);
      TFL.g.rotation.x = TFR.g.rotation.x = step(0.13, 0.22);
      BFL.g.rotation.x = BFR.g.rotation.x = -step(0.13, 0.22);
      WB.g.rotation.x = step(0.24, 0.32);
      FW.g.rotation.x = -step(0.24, 0.32);
      SP.g.rotation.x = step(0.33, 0.4);
      LB.g.rotation.x = step(0.4, 0.47);
      LSL.g.rotation.z = -step(0.49, 0.56);
      LSR.g.rotation.z = step(0.49, 0.56);
      LP.g.rotation.x = -step(0.57, 0.64);
      LD.g.rotation.x = -step(0.66, 0.92);
    }

    // cotes dans le repère tourné : A (300) au-dessus du patron, B (300) à droite, H (50) à gauche
    const xSide = 198.5 * qx + 20;
    const zBot = 543 * qy + 40;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-W / 2, -zBot], [W / 2, -zBot], W],
      ['B', [xSide, -D / 2], [xSide, D / 2], D],
      ['H', [-xSide, -Ht / 2], [-xSide, Ht / 2], Ht],
    ], { pin: true, noFlip: true, lowLift: true });
  }

