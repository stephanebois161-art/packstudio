  // ---------- Boîte à insertion (tuck), 35,6 × 25,6 × 121,6 mm, contours repris du fichier source ----------
  // Étui à quatre faces (avant 35,6 / côté 25,6 / arrière 35,6 / côté 25,1 mm) pris dans un seul patron, avec à gauche une bande de 12,8 mm et une
  // contre-paroi de 35,1 mm qui se replient à l'intérieur (cloison à mi-hauteur). Les deux bouts sont fermés par des rabats antipoussière sur les côtés
  // et par un grand rabat à languette (le rabat de la face arrière) qui rentre dans l'étui. Le patron 2D reprend les tracés du PDF.
  function buildEssence(s, art) {
    const W = s.width;
    const D = s.depth;
    const Ht = s.height;
    const qa = W / 35.6;
    const qb = D / 25.6;
    const qh = Ht / 121.6;
    const k = SCENE_SIZE / Math.max(107 * qa + 64 * qb, 121 * qh + 71 * qb + 20);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const FOLDS = /*FOLDS*/;
    // bords des pièces qui sont des plis (donc sans trait de coupe) : un bord est un pli s'il est entièrement porté par un trait de pli du PDF
    const SKIP = [...FOLDS, [120.95, 10, 132.85, 10]];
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
    const cub = (a, b, c, d, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const YB = 191.3;
    const mY = (pts) => pts.map(([x, y]) => [x, YB - y]).reverse(); // symétrie des deux bouts (axe y = 95,65)

    // Pièces : face avant (FA, la base à plat), bande (SB) et contre-paroi (FL) à gauche, côtés (SD1, SD2), face arrière (BK) avec son rabat à languette
    // le patron est posé à plat tourné d'un quart de tour (sens horaire) : le tube est à l'horizontale, la contre-paroi en haut
    const rot = new THREE.Group();
    rot.rotation.y = -Math.PI / 2;
    content.add(rot);
    const FA = { g: rot, hx: 65.7, hy: 95.65, sx: qa, sz: qh };
    const SB = node(FA, 47.9, 95.65, qb, qh);
    const FL = node(SB, 35.1, 95.65, qa, qh);
    const SD1 = node(FA, 83.5, 95.65, qb, qh);
    const BK = node(SD1, 109.1, 95.65, qa, qh);
    const SD2 = node(BK, 144.7, 95.65, qb, qh);
    const D1u = node(SD1, 95.65, 35.35, qb, qb);
    const D1d = node(SD1, 95.65, 155.95, qb, qb);
    const D2u = node(SD2, 157.25, 35.35, qb, qb);
    const D2d = node(SD2, 157.25, 155.95, qb, qb);
    const TKu = node(BK, 126.9, 34.85, qa, qb);
    const LPu = node(TKu, 126.9, 10, qa, qb);
    const TKd = node(BK, 126.9, 156.45, qa, qb);
    const LPd = node(TKd, 126.9, 181.3, qa, qb);

    const dust1 = [[83.8, 35.35], [83.8, 31.35], [85.8, 29.35], [88.16, 19.12], ...cub([88.16, 19.12], [88.26, 18.67], [88.67, 18.35], [89.14, 18.35]).slice(1), [105.6, 18.35], [106.6, 32.85], [107.88, 35.16], [108.03, 35.35]];
    const dust2 = [[145.77, 35.35], [145.92, 35.16], [147.2, 32.85], [148.2, 18.35], [164.46, 18.35], ...cub([164.46, 18.35], [164.93, 18.35], [165.34, 18.67], [165.44, 19.12]).slice(1), [167.8, 29.35], [169.8, 31.35], [169.8, 35.35]];
    const lipU = [[109.1, 10], [109.6, 9.13], [109.6, 5], ...cub([109.6, 5], [109.6, 2.24], [111.84, 0], [114.6, 0]).slice(1), [139.2, 0], ...cub([139.2, 0], [141.96, 0], [144.2, 2.24], [144.2, 5]).slice(1), [144.2, 9.13], [144.7, 10], [132.85, 10], [132.35, 9.5], [121.45, 9.5], [120.95, 10]];
    const flapU = [[109.1, 34.85], [144.7, 34.85], [144.7, 10], [132.85, 10], [120.95, 10], [109.1, 10]];
    const flapD = [[109.1, 156.45], [144.7, 156.45], [144.7, 182.05], [141.2, 182.05], [140.7, 181.3], [113.1, 181.3], [112.6, 182.05], [109.1, 182.05]];
    const lipD = [[113.1, 181.3], [140.7, 181.3], [141.2, 182.05], [144.2, 182.05], [144.2, 186.3], ...cub([144.2, 186.3], [144.2, 189.06], [141.96, 191.3], [139.2, 191.3]).slice(1), [114.6, 191.3], ...cub([114.6, 191.3], [111.84, 191.3], [109.6, 189.06], [109.6, 186.3]).slice(1), [109.6, 182.05], [112.6, 182.05]];

    add(FA, R(47.9, 35.35, 83.5, 155.95), { art: has('front'), part: 'front' });
    add(SB, [[35.1, 38.78], [47.9, 35.35], [47.9, 155.95], [35.1, 152.52]], { part: 'glue', inset: 1 });
    add(FL, [[35.1, 38.78], [7, 38.78], ...cub([7, 38.78], [3.14, 38.78], [0, 41.91], [0, 45.78]).slice(1), [0, 145.52], ...cub([0, 145.52], [0, 149.38], [3.14, 152.52], [7, 152.52]).slice(1), [35.1, 152.52]], { part: 'glue', inset: 2 });
    add(SD1, [[83.5, 35.35], [83.8, 35.35], [108.03, 35.35], [108.45, 35.5], [109.1, 35.35], [109.1, 155.95], [108.45, 155.8], [108.03, 155.95], [83.8, 155.95], [83.5, 155.95]], { art: has('sideL'), part: 'side' });
    add(BK, R(109.1, 34.85, 144.7, 156.45), { art: has('back'), part: 'back' });
    add(SD2, [[144.7, 35.35], [145.35, 35.5], [145.77, 35.35], [169.8, 35.35], [169.8, 155.95], [145.77, 155.95], [145.35, 155.8], [144.7, 155.95]], { art: has('sideR'), part: 'side' });
    add(D1u, dust1, { part: 'dust', inset: 1 });
    add(D1d, mY(dust1), { part: 'dust', inset: 1 });
    add(D2u, dust2, { part: 'dust', inset: 1 });
    add(D2d, mY(dust2), { part: 'dust', inset: 1 });
    add(TKu, flapU, { part: 'lid' });
    add(LPu, lipU, { part: 'lid', inset: 2 });
    add(TKd, flapD, { part: 'lid' });
    add(LPd, lipD, { part: 'lid', inset: 2 });

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // les plis restent visibles pendant le pliage, puis disparaissent une fois la boîte montée
    // plis et traits de coupe sont tracés au-dessus des faces (sinon les bords des pièces de base disparaissent sous elles) pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre noté : 1 bande et 2 contre-paroi (à l'intérieur) ; 3 à 6 les faces se relèvent et forment l'étui ;
      // 7 rabats antipoussière du bas, 8 grand rabat, 9 languette ; puis 10, 11, 12 pour le haut
      SB.g.rotation.z = -step(0.03, 0.1);
      FL.g.rotation.z = -step(0.1, 0.17);
      SD1.g.rotation.z = step(0.19, 0.29);
      BK.g.rotation.z = step(0.29, 0.39);
      SD2.g.rotation.z = step(0.39, 0.49);
      D1d.g.rotation.x = D2d.g.rotation.x = -step(0.51, 0.58);
      TKd.g.rotation.x = -step(0.59, 0.66);
      LPd.g.rotation.x = -step(0.67, 0.73);
      D1u.g.rotation.x = D2u.g.rotation.x = step(0.75, 0.82);
      TKu.g.rotation.x = step(0.83, 0.9);
      LPu.g.rotation.x = step(0.91, 0.98);
    }

    // cotes dans le repère tourné : A (35,6) à gauche et B (25,6) à droite, verticales ; H (121,6) horizontale en dessous
    const xLeft = -(60.8 * qh + 34.85 * qb + 22);
    const xRight = 60.8 * qh + 34.85 * qb + 22;
    const zBot = 53.4 * qa + 50.7 * qb + 20;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [xLeft, -W / 2], [xLeft, W / 2], W],
      ['B', [xRight, W / 2], [xRight, W / 2 + D], D],
      ['H', [-Ht / 2, zBot], [Ht / 2, zBot], Ht],
    ], { pin: true, noFlip: true, lowLift: true });
  }

