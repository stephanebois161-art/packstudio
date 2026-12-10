  // ---------- Boîte à biscuits à fenêtre, fermeture à languette (120,6 × 60,6 × 161,1 mm), contours repris du fichier source ----------
  // Étui à quatre faces (120,6 / 60,6 / 120,6 / 60,1 mm, hauteur 161,1 mm) collé par une patte. Face avant à fenêtre arrondie. Fond : deux petits rabats,
  // rabat arrière à encoche, rabat avant à languette. Dessus : deux petits rabats puis grand rabat à languette qui rentre dans la boîte. Le patron 2D reprend les tracés du PDF.
  function buildCookie(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 120.6;
    const qb = B / 60.6;
    const qh = H / 161.1;
    const k = SCENE_SIZE / Math.max((16 + 60.6 + 60.1) * qb + 241.2 * qa + 10, (75 + 46.5) * qb + 161.1 * qh + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pièces repliées à l'intérieur : décalage de couche, appliqué au moment de leur pliage
    const DX = 16 - 377.9; // la face 4 (et ses rabats) est placée à gauche de la face arrière ; la patte de collage passe à droite de l'avant
    const FOLDS = /*FOLDS*/.map((f) => (Math.min(f[0], f[2]) > 318 ? [f[0] + DX, f[1], f[2] + DX, f[3]] : f));
    const SKIP = FOLDS;
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.01 || t > 1.01) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.25; // les plis du PDF sont décalés de 0,2 mm du bord des faces
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map();
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const lay = (n, ins, a, b) => layers.push([panelOf.get(n), ins, a, b]);
    const cub = (a, b, c, d, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const rrect = (x0, y0, x1, y1, r) => [...cub([x0 + r, y0], [x0 + r * 0.45, y0], [x0, y0 + r * 0.45], [x0, y0 + r], 3), ...cub([x0, y1 - r], [x0, y1 - r * 0.45], [x0 + r * 0.45, y1], [x0 + r, y1], 3), ...cub([x1 - r, y1], [x1 - r * 0.45, y1], [x1, y1 - r * 0.45], [x1, y1 - r], 3), ...cub([x1, y0 + r], [x1, y0 + r * 0.45], [x1 - r * 0.45, y0], [x1 - r, y0], 3)];

    // Pièces : face avant à fenêtre (P3, base), faces latérales P2 et P4, face arrière P1, patte de collage G ; dessus : grand rabat (L) et languette (TT), petits rabats T2, T4 ; fond : B1 à B4
    const stage = new THREE.Group(); // l'étui se dresse après avoir été plié à plat, sur place
    content.add(stage);
    stage.rotation.order = 'YXZ'; // la boîte se dresse puis se retourne : la face à fenêtre regarde la caméra
    const P3 = { g: stage, hx: 257.5, hy: 155.55, sx: qa, sz: qh };
    const P2 = node(P3, 197.2, 155.55, qb, qh);
    const P1 = node(P2, 136.6, 155.55, qa, qh);
    const P4 = node(P1, 16, 155.55, qb, qh);
    const G = node(P3, 317.8, 155.55, qb, qh);
    const L = node(P3, 257.5, 74.85, qa, qb);
    const TT = node(L, 257.5, 15, qa, qb);
    const T2 = node(P2, 166.5, 75.35, qb, qb);
    const T4 = node(P4, 348.4 + DX, 75.35, qb, qb);
    const B1 = node(P1, 76.3, 235.75, qa, qb);
    const B2 = node(P2, 166.9, 235.75, qb, qb);
    const B3 = node(P3, 257.5, 235.75, qa, qb);
    const B4 = node(P4, 348 + DX, 235.75, qb, qb);

    const sh = (pts) => pts.map(([x, y]) => [x + DX, y]);
    const t2 = [[136.9, 75.35], [136.9, 69.35], [139.9, 66.35], [144.98, 44.33], ...cub([144.98, 44.33], [145.93, 40.24], [149.56, 37.35], [153.75, 37.35]).slice(1), [192.7, 37.35], [193.7, 71.85], [196.01, 75.22], [196.14, 75.35]];
    const t4 = [[318.87, 75.35], [318.99, 75.22], [321.3, 71.85], [322.3, 37.35], [361.05, 37.35], ...cub([361.05, 37.35], [365.24, 37.35], [368.87, 40.24], [369.82, 44.33]).slice(1), [374.9, 66.35], [377.9, 69.35], [377.9, 75.35]];
    const lid = [[197.2, 74.85], [197.2, 14.25], [197.7, 14.25], [204.7, 14.25], [205.2, 15], [309.8, 15], [310.3, 14.25], [317.3, 14.25], [317.8, 14.25], [317.8, 74.85]];
    const tab = [[205.2, 15], [204.7, 14.25], [197.7, 14.25], [197.7, 8], ...cub([197.7, 8], [197.7, 3.58], [201.28, 0], [205.7, 0]).slice(1), [309.3, 0], ...cub([309.3, 0], [313.72, 0], [317.3, 3.58], [317.3, 8]).slice(1), [317.3, 14.25], [310.3, 14.25], [309.8, 15]];
    const b1 = [[16.4, 235.75], [16.5, 282.25], [42.5, 282.25], ...cub([42.5, 282.25], [44.71, 282.25], [46.5, 280.46], [46.5, 278.25], 3).slice(1), [46.5, 266.25], [106.1, 266.25], [106.1, 278.25], ...cub([106.1, 278.25], [106.1, 280.46], [107.89, 282.25], [110.1, 282.25], 3).slice(1), [136.1, 282.25], [136.2, 235.75]];
    const b2 = [[137, 235.75], [166.9, 266.45], [164.02, 277.21], ...cub([164.02, 277.21], [163.7, 278.42], [163.95, 279.7], [164.71, 280.68], 3).slice(1), ...cub([164.71, 280.68], [165.46, 281.67], [166.64, 282.25], [167.88, 282.25], 3).slice(1), [196.7, 282.25], [196.8, 235.75]];
    const b3 = [[197.6, 235.75], [227.95, 266.25], [227.95, 278.25], ...cub([227.95, 278.25], [227.95, 280.46], [229.74, 282.25], [231.95, 282.25], 3).slice(1), [283.05, 282.25], ...cub([283.05, 282.25], [285.26, 282.25], [287.05, 280.46], [287.05, 278.25], 3).slice(1), [287.05, 266.25], [317.4, 235.75]];
    const b4 = [[318.2, 235.75], [318.3, 282.25], [347.12, 282.25], ...cub([347.12, 282.25], [348.36, 282.25], [349.54, 281.67], [350.29, 280.68], 3).slice(1), ...cub([350.29, 280.68], [351.05, 279.7], [351.31, 278.42], [350.99, 277.21], 3).slice(1), [348.1, 266.45], [377.9, 235.75]];

    add(P3, [[197.2, 74.85], [317.8, 74.85], [317.8, 235.75], [197.2, 235.75]], { art: has('front'), part: 'front', polyHoles: [P(P3, rrect(227.35, 115.13, 287.65, 195.68, 10))] });
    add(P2, [[136.6, 75.35], [197.2, 75.35], [197.2, 235.75], [136.6, 235.75]], { art: has('sideL'), part: 'side' });
    add(P1, [[16, 75.35], [136.6, 75.35], [136.6, 235.75], [16, 235.75]], { art: has('back'), part: 'back' });
    add(P4, sh([[317.8, 75.35], [377.9, 75.35], [377.9, 235.75], [317.8, 235.75]]), { art: has('sideR'), part: 'side' });
    add(G, [[317.8, 75.35], [333.8, 79.64], [333.8, 231.46], [317.8, 235.75]], { part: 'glue', inset: 1, lining: true });
    lay(G, 1, 0.02, 0.1);
    add(L, lid, { part: 'lid' });
    add(TT, tab, { part: 'lid', inset: -1, lining: true }); // la languette entre dans la boîte : décalée vers l'intérieur
    lay(TT, 2, 0.85, 0.92);
    add(T2, t2, { part: 'lid', inset: 1, lining: true });
    lay(T2, 1, 0.65, 0.7);
    add(T4, sh(t4), { part: 'lid', inset: 1, lining: true });
    lay(T4, 1, 0.65, 0.7);
    add(B1, b1, { part: 'lid', inset: 1, lining: true });
    lay(B1, 3, 0.5, 0.56);
    add(B2, b2, { part: 'lid', inset: 1, lining: true });
    lay(B2, 1, 0.43, 0.49);
    add(B3, b3, { part: 'lid', inset: 1, lining: true });
    lay(B3, 4, 0.57, 0.63);
    add(B4, sh(b4), { part: 'lid', inset: 1, lining: true });
    lay(B4, 1, 0.43, 0.49);
    [G, T2, T4, B1, B2, B3, B4, TT].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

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
    [[G, 0.1], [T2, 0.7], [T4, 0.7], [B1, 0.56], [B2, 0.49], [B3, 0.63], [B4, 0.49], [TT, 0.92]].forEach(([n, t]) => hideAt(n, t));

    // boîte fermée : fines arêtes grises sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x5d6680, transparent: true, opacity: 0.55 });
    const edges = [];
    const outer = [P1, P2, P3, P4, L];
    polys.filter((p) => outer.includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, 0.0006, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // faces latérales, face arrière, patte de collage ; l'étui se dresse ; fond : petits rabats, rabat arrière, rabat avant à languette ; dessus : petits rabats, grand rabat, languette
      P2.g.rotation.z = -step(0.02, 0.1);
      G.g.rotation.z = step(0.02, 0.1);
      P1.g.rotation.z = -step(0.1, 0.18);
      P4.g.rotation.z = -step(0.18, 0.26);
      stage.rotation.x = step(0.28, 0.4);
      stage.rotation.y = step(0.28, 0.4, Math.PI);
      stage.position.z = B * k * phase(t, 0.28, 0.4);
      B2.g.rotation.x = B4.g.rotation.x = -step(0.43, 0.49);
      B1.g.rotation.x = -step(0.5, 0.56);
      B3.g.rotation.x = -step(0.57, 0.63);
      T2.g.rotation.x = T4.g.rotation.x = step(0.65, 0.7);
      L.g.rotation.x = step(0.72, 0.84);
      TT.g.rotation.x = step(0.85, 0.92);
      edges.forEach((l) => (l.visible = t >= 0.98));
      layers.forEach(([pg, ins, a, b]) => (pg.position.y = ins * 0.0025 * phase(t, a, b)));
    }

    // cotes : A (120,6) et B (60,6) sous le patron, H (161,1) à droite
    const zBot = 80.4 * qh + 46.5 * qb + 22;
    const xR = A / 2 + 38 * qb;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [-A / 2 - B, zBot], [-A / 2, zBot], B],
      ['H', [xR, -H / 2], [xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

