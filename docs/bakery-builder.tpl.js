  // ---------- Boîte pâtisserie à fenêtre (200 × 150 × 51 mm), contours repris du fichier source ----------
  // Plateau de 200 × 150 mm à parois de 51 mm (côtés doublés, arrière et avant à ailettes d'angle), couvercle à fenêtre articulé sur la paroi arrière, doublé d'un volet
  // et d'une languette qui se loge dans la fente de la paroi avant ; la paroi avant se prolonge par une plaque qui se replie à l'intérieur en présentoir surélevé
  // (24 mm, sur deux pattes latérales et une patte arrière). Le patron 2D reprend les tracés du PDF.
  function buildBakery(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 200;
    const qb = B / 150;
    const qh = H / 51;
    const k = SCENE_SIZE / Math.max(200 * qa + 2 * Math.max(100 * qh, 105 * qb) + 10, 598 * qb + 151 * qh + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pièces repliées à l'intérieur : décalage de couche, appliqué au moment de leur pliage
    const FOLDS = /*FOLDS*/;
    // jonctions sans trait de coupe : plis, pli de la fente de la paroi avant
    const SKIP = [...FOLDS, [178, 549.2, 232, 549.2]];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map(); // groupe de la face de chaque pièce : les traits y sont placés pour suivre son décalage de couche
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const lay = (n, ins, a, b) => layers.push([panelOf.get(n), ins, a, b]);
    const cub = (a, b, c, d, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const mx = (pts) => pts.map(([x, y]) => [409.6 - x, y]).reverse(); // symétrie par rapport à l'axe du plateau (x = 204,8)
    const rrect = (x0, y0, x1, y1, r) => [...cub([x0 + r, y0], [x0 + r * 0.45, y0], [x0, y0 + r * 0.45], [x0, y0 + r], 3), ...cub([x0, y1 - r], [x0, y1 - r * 0.45], [x0 + r * 0.45, y1], [x0 + r, y1], 3), ...cub([x1 - r, y1], [x1 - r * 0.45, y1], [x1, y1 - r * 0.45], [x1, y1 - r], 3), ...cub([x1, y0 + r], [x1, y0 + r * 0.45], [x1 - r * 0.45, y0], [x1 - r, y0], 3)];

    // Pièces : plateau (BS), parois latérales doublées (WL1/WL2, WR1/WR2), paroi arrière (BW) et ailettes (BWL, BWR), couvercle à fenêtre (L1) avec volet (L2) et languette (TB),
    // paroi avant (FW) et ailettes (FWL, FWR), rabat (FL) et plaque présentoir (LN) avec pattes (LNL, LNR, LNT)
    const BS = { g: content, hx: 204.8, hy: 424, sx: qa, sz: qb };
    const WL1 = node(BS, 104.8, 424, qh, qb);
    const WL2 = node(WL1, 54.6, 424, qh, qb);
    const WR1 = node(BS, 304.8, 424, qh, qb);
    const WR2 = node(WR1, 355, 424, qh, qb);
    const BW = node(BS, 204.8, 349, qa, qh);
    const BWL = node(BW, 105.3, 323, qb, qh);
    const BWR = node(BW, 304.3, 323, qb, qh);
    const L1 = node(BW, 204.8, 298, qa, qb);
    const L2 = node(L1, 204.8, 148.5, qa, qb);
    const TB = node(L1, 204.8, 148.5, qa, qb);
    const FW = node(BS, 204.8, 499, qa, qh);
    const FWL = node(FW, 105.3, 525, qb, qh);
    const FWR = node(FW, 304.3, 525, qb, qh);
    const FL = node(FW, 204.8, 549.2, qa, qh);
    const LN = node(FL, 204.8, 575.2, qa, qb);
    const LNL = node(LN, 106.1, 650, qh, qb);
    const LNR = node(LN, 303.5, 650, qh, qb);
    const LNT = node(LN, 204.8, 724.4, qa, qh);

    const bwr = [[304.3, 298.5], [307.8, 299.3], [360.3, 299.3], [378.7, 324.4], [379.6, 324.1], [379.6, 314.3], ...cub([379.6, 314.3], [379.6, 306.02], [386.32, 299.3], [394.6, 299.3]).slice(1), ...cub([394.6, 299.3], [402.89, 299.3], [409.6, 306.02], [409.6, 314.3]).slice(1), [409.6, 338], ...cub([409.6, 338], [409.6, 342.42], [406.02, 346], [401.6, 346]).slice(1), [307.8, 346], [304.53, 348.08], [304.3, 348.5]];
    const fwr = [[304.3, 499.5], [304.53, 499.92], [307.8, 502], [360.3, 502], [378.72, 524.12], [379.6, 523.8], [379.6, 517], ...cub([379.6, 517], [379.6, 508.72], [386.32, 502], [394.6, 502]).slice(1), ...cub([394.6, 502], [402.89, 502], [409.6, 508.72], [409.6, 517]).slice(1), [409.6, 540.7], ...cub([409.6, 540.7], [409.6, 545.12], [406.02, 548.7], [401.6, 548.7]).slice(1), [307.8, 548.7], [304.3, 549.2]];
    const tb = [[179.8, 148.5], [177.8, 147], [181.06, 130], ...cub([181.06, 130], [181.78, 126.22], [185.08, 123.5], [188.92, 123.5], 3).slice(1), [220.69, 123.5], ...cub([220.69, 123.5], [224.53, 123.5], [227.82, 126.22], [228.54, 130], 3).slice(1), [231.8, 147], [229.8, 148.5]];
    // volet : sa fenêtre rejoint l'encoche de la languette
    const l2 = [[105.3, 148.5], [179.8, 148.5], [177.8, 147], [181.06, 130], [183.92, 125.25], [136.8, 125.25], [136.8, 22.25], [272.8, 22.25], [272.8, 125.25], [225.68, 125.25], [228.54, 130], [231.8, 147], [229.8, 148.5], [304.3, 148.5], [303.8, 145.5], [303.8, 0], [105.8, 0], [105.8, 145.5]];

    add(BS, [[104.8, 349], [304.8, 349], [304.8, 499], [104.8, 499]], { part: 'lid' });
    add(WL1, [[104.8, 349], [54.6, 349], [54.6, 499], [104.8, 499]], { art: has('sideL'), part: 'side' });
    add(WL2, [[54.6, 349], [52.1, 349.5], [4.9, 349.5], [4.9, 498.5], [52.1, 498.5], [54.6, 499]], { part: 'lid', inset: 1, lining: true });
    lay(WL2, 1, 0.32, 0.4);
    add(WR1, [[304.8, 349], [355, 349], [355, 499], [304.8, 499]], { art: has('sideR'), part: 'side' });
    add(WR2, mx([[54.6, 349], [52.1, 349.5], [4.9, 349.5], [4.9, 498.5], [52.1, 498.5], [54.6, 499]]), { part: 'lid', inset: 1, lining: true });
    lay(WR2, 1, 0.32, 0.4);
    add(BW, [[105.3, 349], [304.3, 349], [304.3, 298], [105.3, 298]], { art: has('back'), part: 'back' });
    add(BWR, bwr, { part: 'lid', inset: 1, lining: true });
    lay(BWR, 1, 0.03, 0.1);
    add(BWL, mx(bwr), { part: 'lid', inset: 1, lining: true });
    lay(BWL, 1, 0.03, 0.1);
    add(L1, [[105.3, 298], [304.3, 298], [304.3, 148.5], [105.3, 148.5]], { part: 'lid', polyHoles: [P(L1, rrect(138.3, 173.25, 271.3, 273.25, 13))] });
    add(L2, l2, { part: 'lid', inset: 1, lining: true });
    lay(L2, -1, 0.68, 0.76);
    add(TB, tb, { part: 'lid', inset: 1, lining: true });
    lay(TB, -1, 0.9, 0.96);
    add(FW, [[105.3, 499], [304.3, 499], [304.3, 549.2], [105.3, 549.2]], { art: has('front'), part: 'front' });
    add(FWR, fwr, { part: 'lid', inset: 1, lining: true });
    lay(FWR, 1, 0.03, 0.1);
    add(FWL, mx(fwr), { part: 'lid', inset: 1, lining: true });
    lay(FWL, 1, 0.03, 0.1);
    add(FL, [[105.3, 549.2], [304.3, 549.2], [303.5, 549.7], [303.5, 575.2], [106.1, 575.2], [106.1, 549.7]], { part: 'lid', inset: 1, lining: true, polyHoles: [P(FL, [[178.8, 550], [230.8, 550], [230.8, 551.2], [178.8, 551.2]])] });
    lay(FL, -1, 0.56, 0.64);
    add(LN, [[106.1, 575.2], [303.5, 575.2], [303.5, 724.4], [106.1, 724.4]], { part: 'lid', inset: 1, lining: true });
    lay(LN, -1, 0.56, 0.64);
    add(LNR, [[303.5, 575.7], [327.2, 582.05], [327.2, 718.05], [303.5, 724.4]], { part: 'lid', inset: 1, lining: true });
    lay(LNR, -1, 0.42, 0.5);
    add(LNL, mx([[303.5, 575.7], [327.2, 582.05], [327.2, 718.05], [303.5, 724.4]]), { part: 'lid', inset: 1, lining: true });
    lay(LNL, -1, 0.42, 0.5);
    add(LNT, [[106.1, 724.4], [112.45, 748.1], [297.15, 748.1], [303.5, 724.4]], { part: 'lid', inset: 1, lining: true });
    lay(LNT, -1, 0.42, 0.5);
    [WL2, WR2, BWL, BWR, L2, TB, FWL, FWR, FL, LN, LNL, LNR, LNT].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // une fois replié à l'intérieur ou dessous, un rabat n'est plus qu'un bord de papier : ses traits ne se voient plus
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [[BWL, 0.07], [BWR, 0.07], [FWL, 0.07], [FWR, 0.07], [WL2, 0.36], [WR2, 0.36], [LNL, 0.46], [LNR, 0.46], [LNT, 0.46], [FL, 0.6], [LN, 0.6], [L2, 0.72]].forEach(([n, t]) => hideAt(n, t));

    // boîte fermée : fines arêtes grises sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x5d6680, transparent: true, opacity: 0.55 });
    const edges = [];
    const outer = [WL1, WR1, BW, L1, FW];
    polys.filter((p) => outer.includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, 0.0006, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre : 1 ailettes d'angle, 2 paroi arrière, 3 côtés et paroi avant, 4 doublure des côtés, 5 rabat avant et pattes de la plaque, 6 plaque présentoir, 7 volet du couvercle, 8 couvercle et languette
      BWL.g.rotation.z = -step(0.03, 0.1);
      BWR.g.rotation.z = step(0.03, 0.1);
      FWL.g.rotation.z = -step(0.03, 0.1);
      FWR.g.rotation.z = step(0.03, 0.1);
      BW.g.rotation.x = step(0.12, 0.2);
      WL1.g.rotation.z = -step(0.22, 0.3);
      WR1.g.rotation.z = step(0.22, 0.3);
      FW.g.rotation.x = -step(0.22, 0.3);
      WL2.g.rotation.z = -step(0.32, 0.4, Math.PI);
      WR2.g.rotation.z = step(0.32, 0.4, Math.PI);
      
      LNL.g.rotation.z = -step(0.42, 0.5);
      LNR.g.rotation.z = step(0.42, 0.5);
      LNT.g.rotation.x = -step(0.42, 0.5);
      FL.g.rotation.x = -step(0.56, 0.64, Math.PI); // rabat et plaque se replient ensemble : la plaque ne pend jamais
      LN.g.rotation.x = step(0.56, 0.64);
      L2.g.rotation.x = step(0.68, 0.76, Math.PI);
      L1.g.rotation.x = step(0.8, 0.9);
      TB.g.rotation.x = step(0.9, 0.96);
      edges.forEach((l) => (l.visible = t >= 0.98));
      layers.forEach(([pg, ins, a, b]) => (pg.position.y = ins * 0.0025 * phase(t, a, b)));
    }

    // cotes : A (200) sous le patron, B (150) à droite du plateau, H (51) sur la paroi arrière
    const zBot = 324 * Math.max(qb, qh) + 24;
    const xR = A / 2 + 100 * qh + 22;
    const xH = A / 2 + 105 * qb + 22;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xH, -126 * qh], [-xH, -75 * qh], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

