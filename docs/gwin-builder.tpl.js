  // ---------- Boîte pignon à fenêtre et poignée (300 × 150 × 180 mm), contours repris du fichier source ----------
  // Étui à quatre faces (300 / 150 / 300 / 150 mm, hauteur 180 mm) collé par une patte, fond automatique à quatre rabats. Dessus : deux épaules inclinées avec leur poignée (trou à doigts) sur les grandes faces,
  // deux pignons triangulaires sur les petites faces. Fenêtre arrondie 240 × 120 mm dans la deuxième grande face. Le patron 2D reprend les tracés du PDF.
  function buildGableWin(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 300;
    const qb = B / 150;
    const qh = H / 180;
    const k = SCENE_SIZE / Math.max(944.5 * Math.max(qa, qb) + 10, 446.6 * Math.max(qh, qb) + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const FOLDS = /*FOLDS*/;
    const SKIP = FOLDS;
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.3;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map();
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const cub = (a, b, c, d, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const off = (pts, dx) => pts.map(([x, y]) => [x + dx, y]);

    // faces : P1 (grande, base), P2 (petite), P3 (grande, à fenêtre), P4 (petite), patte de collage G ; dessus : épaules (S1, S3), poignées (H1, H3), pignons (T2, T4) ; fond : B1 à B4
    const stage = new THREE.Group(); // l'étui se dresse après avoir été plié à plat, sur place
    content.add(stage);
    const YC = 251.6;
    const P1 = { g: stage, hx: 195, hy: YC, sx: qa, sz: qh };
    const G = node(P1, 45, YC, qb, qh);
    const P2 = node(P1, 345, YC, qb, qh);
    const P3 = node(P2, 495, YC, qa, qh);
    const P4 = node(P3, 795, YC, qb, qh);
    const S1 = node(P1, 195, 161.6, qa, qb);
    const H1 = node(S1, 195, 75, qa, qb);
    const S3 = node(P3, 645, 161.6, qa, qb);
    const H3 = node(S3, 645, 75, qa, qb);
    const T2 = node(P2, 420, 161.6, qb, qb);
    const T4 = node(P4, 870, 161.6, qb, qb);
    const B1 = node(P1, 195, 341.6, qa, qb);
    const B2 = node(P2, 420, 341.6, qb, qb);
    const B3 = node(P3, 645, 341.6, qa, qb);
    const B4 = node(P4, 870, 341.6, qb, qb);

    // pièces du haut (petites faces : pignons ; grandes faces : épaule puis poignée) ; décalage de 450 mm pour la troisième face
    const shoulder = [[45, 161.6], [70, 75], [320, 75], [344.57, 161.6]];
    const handle = [[70, 75], [70, 28], [96.46, 28.12], [112.56, 0.25], [277, 0.25], [293.53, 28.12], [320, 28], [320, 75], [245, 75], [245, 49], [233, 37], [157, 37], [145, 49], [145, 75]];
    const gable2 = [[345, 161.6], [401.91, 41.67], [438.09, 41.67], [495, 161.6]];
    const slit = (x) => [[x - 1.5, 110.1], [x - 1.5, 56.71], [x + 1.5, 56.71], [x + 1.5, 110.1]];
    const rrect = (x0, y0, x1, y1, r) => [...cub([x0 + r, y0], [x0 + r * 0.45, y0], [x0, y0 + r * 0.45], [x0, y0 + r], 3), ...cub([x0, y1 - r], [x0, y1 - r * 0.45], [x0 + r * 0.45, y1], [x0 + r, y1], 3), ...cub([x1 - r, y1], [x1 - r * 0.45, y1], [x1, y1 - r * 0.45], [x1, y1 - r], 3), ...cub([x1, y0 + r], [x1, y0 + r * 0.45], [x1 - r * 0.45, y0], [x1 - r, y0], 3)];
    const win = rrect(525, 191.6, 765, 311.6, 12);
    const b1 = [[45.5, 341.6], [45.5, 446.6], [112, 446.6], [120, 438.6], [120, 416.6], [270, 416.6], [270, 438.6], [278, 446.6], [344.5, 446.6], [344.5, 341.6]];
    const b2 = [[345.4, 341.6], [420, 416.6], [420, 438.6], [428, 446.6], [494.5, 446.6], [494.5, 341.6]];
    const b3 = [[495.4, 341.6], [570.25, 416.6], [570.25, 438.6], [578.25, 446.6], [711.75, 446.6], [719.75, 438.6], [719.75, 416.6], [794.6, 341.6]];
    const b4 = [[795.5, 341.6], [795.5, 446.6], [862, 446.6], [870, 438.6], [870, 416.6], [944.5, 341.6]];

    add(P1, [[45, 161.6], [345, 161.6], [345, 341.6], [45, 341.6]], { art: has('back'), part: 'back' });
    add(G, [[0, 173.66], [45, 161.6], [45, 341.4], [0, 329.34]], { part: 'glue', inset: 1, lining: true });
    add(P2, [[345, 161.6], [495, 161.6], [495, 341.6], [345, 341.6]], { art: has('sideL'), part: 'side' });
    add(P3, [[495, 161.6], [795, 161.6], [795, 341.6], [495, 341.6]], { art: has('front'), part: 'front', polyHoles: [P(P3, win)] });
    add(P4, [[795, 161.6], [944.5, 161.6], [944.5, 341.6], [795, 341.6]], { art: has('sideR'), part: 'side' });
    add(S1, shoulder, { part: 'lid' });
    add(H1, handle, { part: 'lid' });
    add(S3, off(shoulder, 450), { part: 'lid' });
    add(H3, off(handle, 450), { part: 'lid' });
    add(T2, gable2, { part: 'lid', polyHoles: [P(T2, slit(420))] });
    add(T4, off(gable2, 450), { part: 'lid', polyHoles: [P(T4, slit(870))] });
    add(B1, b1, { part: 'lid', inset: 1, lining: true });
    add(B2, b2, { part: 'lid', inset: 1, lining: true });
    add(B3, b3, { part: 'lid', inset: 1, lining: true });
    add(B4, b4, { part: 'lid', inset: 1, lining: true });
    Object.entries({ P1, P2, P3, P4, G, S1, S3, H1, H3, T2, T4, B1, B2, B3, B4 }).forEach(([nm, n]) => (n.g.name = 'gw.' + nm));
    [G, B1, B2, B3, B4, S1, S3, H1, H3, T2, T4].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [[G, 0.12], [B1, 0.5], [B2, 0.5], [B3, 0.5], [B4, 0.5]].forEach(([n, t]) => hideAt(n, t));
    content.traverse((o) => o.isLine && o.userData.hideAfter === undefined && (o.userData.hideAfter = 0.97)); // plis rouges et traits de coupe disparaissent sur la boîte finie

    // boîte fermée : fines arêtes claires sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    // les poignées, épaules et pignons ont aussi leur contour (blanc sur fond blanc, ils se confondaient avec l'arrière-plan) ; tracé des deux côtés de la feuille
    polys.filter((p) => [P1, P2, P3, P4, S1, S3, H1, H3, T2, T4].includes(p.n)).forEach(({ n, pts }) => {
      [-0.0016, 0.0016].forEach((yy) => {
        const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, yy, z * k));
        const shoulderOnly = n === S1 || n === S3; // arêtes d'extrémité de l'épaule : dans le plan du pignon, elles scintillent à travers
        const l = shoulderOnly ? new THREE.Line(new THREE.BufferGeometry().setFromPoints(q.slice(1, 3)), edgeMat) : new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
        l.visible = false;
        (panelOf.get(n) || n.g).add(l);
        edges.push(l);
      });
    });

    // épaules inclinées de 30° au-dessus de l'horizontale (la longueur de l'épaule, 86,6 mm, donne cos α = 75 / 86,6), poignées verticales
    const sh = Math.PI / 3;
    // pignons : inclinés vers l'intérieur de l'angle pour lequel le bord oblique de l'épaule se pose à plat dans leur plan (le bord de l'épaule rentre de 24,6 mm sur 43,3 mm de hauteur)
    const gab = Math.atan((24.57 * qa) / (43.3 * qb));
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre du schéma : 1 patte de collage, 2 faces (l'étui se forme et se dresse), 5 rabat du fond de la première grande face, 6 rabats des petites faces, 7 rabat de la face à fenêtre, 8 épaules et poignées, 9 pignons
      G.g.rotation.z = -step(0.02, 0.08);
      P2.g.rotation.z = step(0.1, 0.16);
      P3.g.rotation.z = step(0.16, 0.22);
      P4.g.rotation.z = step(0.22, 0.28);
      stage.rotation.x = step(0.3, 0.42);
      B1.g.rotation.x = -step(0.46, 0.52);
      B2.g.rotation.x = B4.g.rotation.x = -step(0.52, 0.58);
      B3.g.rotation.x = -step(0.58, 0.64);
      S1.g.rotation.x = S3.g.rotation.x = step(0.68, 0.78, sh);
      H1.g.rotation.x = H3.g.rotation.x = -step(0.78, 0.86, sh);
      T2.g.rotation.x = T4.g.rotation.x = step(0.88, 0.96, gab);
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (300) sous le patron, B (150) à droite, H (180) à gauche
    const zBot = 202 * Math.max(qh, qb) + 24;
    const xR = 750 * Math.max(qa, qb) + 24;
    const xL = 195 * Math.max(qa, qb) + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xL, -H / 2], [-xL, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

