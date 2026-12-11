  // ---------- Boîte hexagonale à rabats (modèle 112700, PDF source et vidéo) : carton blanc 0,5 mm, côté 120,6 × hauteur 160,6 mm ----------
  // Six panneaux (patte de collage à gauche) forment un prisme hexagonal ; quatre rabats trapézoïdaux en haut et en bas se replient vers l'intérieur,
  // et deux hexagones (couvercle et fond), rattachés au panneau central, ferment la boîte ; chacun a une languette qui se glisse dans le panneau opposé.
  // Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation.
  function buildHexBox(s, art) {
    const W = s.width; // largeur hors tout (2 côtés)
    const Dd = s.depth; // profondeur (distance entre deux côtés parallèles)
    const H = s.height;
    const L = W / 2;
    const qL = L / 120.6;
    const qd = Dd / 208.9;
    const qh = H / 160.6;
    const ws = Math.hypot(L / 2, Dd / 2); // largeur des panneaux obliques
    const qs = ws / 120.6;
    const gam = Math.atan2(Dd, L); // angle de pliage entre un panneau plat et un panneau oblique
    const A1 = gam;
    const A2 = Math.PI - 2 * gam; // entre deux panneaux obliques
    const k = SCENE_SIZE / Math.max(4 * ws + 2 * L + 16, H + 2 * (Dd + 14));
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = -1; // à plat, vu de l'intérieur (face non imprimée vers la caméra) : le patron apparaît inversé gauche-droite par rapport au PDF ; les panneaux se replient vers la caméra
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const FOLDS = [[19, 227.13, 19, 386.73], [139.6, 226.64, 139.6, 387.23], [259.7, 226.89, 259.7, 386.98], [379.8, 226.64, 379.8, 387.23], [500.4, 387.23, 500.4, 226.64], [620.5, 386.98, 620.5, 226.89], [259.45, 226.64, 140.1, 226.64], [379.3, 226.64, 259.95, 226.64], [620.25, 226.64, 500.9, 226.64], [740.6, 226.64, 620.75, 226.64], [140.1, 387.23, 259.45, 387.23], [259.95, 387.23, 379.3, 387.23], [500.9, 387.23, 620.25, 387.23], [620.75, 387.23, 740.6, 387.23], [500.4, 226.64, 379.8, 226.64], [492.4, 18, 387.8, 18], [379.8, 387.23, 500.4, 387.23], [387.8, 595.87, 492.4, 595.87]];
    const near = (p, x0, y0, x1, y1) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const u = Math.max(0, Math.min(1, ((p[0] - x0) * dx + (p[1] - y0) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(p[0] - (x0 + u * dx), p[1] - (y0 + u * dy)) <= 1.6;
    };
    const skipOf = (pts) => pts.map((_, i) => i).filter((i) => FOLDS.some(([x0, y0, x1, y1]) => near(pts[i], x0, y0, x1, y1) && near(pts[(i + 1) % pts.length], x0, y0, x1, y1)));
    const polys = [];
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x8c95a8 });
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const skip = skipOf(pts);
      const g = panel(P(n, pts), { skipEdges: skip, ...o });
      const c = g.children.find((o2) => o2.isLine && !o2.userData.innerContour);
      if (c) {
        c.material = edgeMat;
        // à plat, le trait de coupe passe au-dessus de la face : tracé visible en 2D seulement
        const pp = P(n, pts);
        const v = [];
        pts.forEach((_, i) => {
          if (skip.includes(i)) return;
          const p0 = pp[i];
          const p1 = pp[(i + 1) % pts.length];
          v.push(new THREE.Vector3(p0[0] * k, -0.0015, p0[1] * k), new THREE.Vector3(p1[0] * k, -0.0015, p1[1] * k));
        });
        const c2 = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(v), edgeMat);
        c2.userData.innerContour = true;
        c2.userData.cutKeep = true; // le trait de coupe reste tracé pendant tout le pliage
        g.add(c2);
      }
      n.g.add(g);
    };

    // Panneaux : D (central, racine), puis C, B, A à gauche (A = dos) et E, F à droite ; patte G collée sous F
    const Y0 = 226.64;
    const Y1 = 387.23;
    const D = { g: content, hx: 440.1, hy: Y0, sx: qL, sz: qh };
    const E = node(D, 500.4, Y0, qs, qh);
    const F = node(E, 620.5, Y0, qs, qh);
    const C = node(D, 379.8, Y0, qs, qh);
    const B = node(C, 259.7, Y0, qs, qh);
    const A = node(B, 139.6, Y0, qL, qh);
    const G = node(A, 19, Y0, 1, qh);
    const lidT = node(D, 440.1, Y0, qL, qd);
    const tabT = node(lidT, 440.1, 17.25, qL, 1);
    const lidB = node(D, 440.1, Y1, qL, qd);
    const tabB = node(lidB, 440.1, 596.62, qL, 1);
    const fTB = node(B, 199.5, Y0, qs, qd);
    const fTC = node(C, 319.5, Y0, qs, qd);
    const fTE = node(E, 560.5, Y0, qs, qd);
    const fTF = node(F, 680.5, Y0, qs, qd);
    const fBB = node(B, 199.5, Y1, qs, qd);
    const fBC = node(C, 319.5, Y1, qs, qd);
    const fBE = node(E, 560.5, Y1, qs, qd);
    const fBF = node(F, 680.5, Y1, qs, qd);

    const R = (x0, x1) => [[x0, Y0], [x1, Y0], [x1, Y1], [x0, Y1]];
    add(D, R(379.8, 500.4), { art: has('front'), part: 'front' });
    add(E, R(500.4, 620.5), { art: has('sideR'), part: 'side' });
    add(F, R(620.5, 740.6), { art: has('sideR'), part: 'side' });
    add(C, R(259.7, 379.8), { art: has('sideL'), part: 'side' });
    add(B, R(139.6, 259.7), { art: has('sideL'), part: 'side' });
    add(A, R(19, 139.6), { art: has('back'), part: 'back' });
    add(G, [[19, Y0], [3, 231.42], [3, 382.45], [19, 386.73]], { part: 'glue', inset: 1 });
    add(lidT, [[379.8, Y0], [500.4, Y0], [560.7, 121.69], [500.4, 17.25], [379.8, 17.25], [319.5, 121.69]], { part: 'lid' });
    add(tabT, [[380.3, 17.25], [499.9, 17.25], [499.9, 11], [496, 4], [491.9, 3], [388.3, 3], [384.3, 4], [380.3, 11]], { part: 'lid', inset: 1 });
    add(lidB, [[379.8, Y1], [500.4, Y1], [560.7, 492.18], [500.4, 596.62], [379.8, 596.62], [319.5, 492.18]], { part: 'lid' });
    add(tabB, [[380.3, 596.62], [499.9, 596.62], [499.9, 602.87], [496, 609.87], [491.9, 610.87], [388.3, 610.87], [384.3, 609.87], [380.3, 602.87]], { part: 'lid', inset: 1 });
    const flapT = (x0, x1, a, b) => [[x0, Y0], [x1, Y0], [b, 166.63], [a, 166.63]];
    const flapB = (x0, x1, a, b) => [[x0, Y1], [x1, Y1], [b, 447.23], [a, 447.23]];
    add(fTB, flapT(140.1, 259.45, 174.74, 224.81), { part: 'lid', inset: 1 });
    add(fTC, flapT(259.95, 379.3, 294.59, 344.66), { part: 'lid', inset: 1 });
    add(fTE, flapT(500.9, 620.25, 535.54, 585.61), { part: 'lid', inset: 1 });
    add(fTF, flapT(620.75, 740.6, 655.39, 705.96), { part: 'lid', inset: 1 });
    add(fBB, flapB(140.1, 259.45, 174.74, 224.81), { part: 'lid', inset: 1 });
    add(fBC, flapB(259.95, 379.3, 294.59, 344.66), { part: 'lid', inset: 1 });
    add(fBE, flapB(500.9, 620.25, 535.54, 585.61), { part: 'lid', inset: 1 });
    add(fBF, flapB(620.75, 740.6, 655.39, 705.96), { part: 'lid', inset: 1 });

    // Patron 2D : plis du PDF, chacun suivant la pièce qui le porte.
    const ownerOf = makeOwner(polys); // attribution géométrique : voir makeOwner
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // arêtes de la boîte montée (plis verticaux et charnières du couvercle et du fond) : tracées une fois la boîte montée pour que la forme se lise (pendant le pliage, ce sont les plis qui marquent ces bords)
    const edgeLines = [];
    [[139.6, Y0, 139.6, Y1], [259.7, Y0, 259.7, Y1], [379.8, Y0, 379.8, Y1], [500.4, Y0, 500.4, Y1], [620.5, Y0, 620.5, Y1], [379.8, Y0, 500.4, Y0], [379.8, Y1, 500.4, Y1]].forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P(n, [[x0, y0], [x1, y1]]).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), edgeMat);
      l.userData.only3d = true;
      edgeLines.push(l);
      n.g.add(l);
    });
    // plis : ils restent tracés pendant tout le pliage (et suivent leur pièce)
    content.traverse((o) => o.isLine && o.userData.fold && (o.userData.cutKeep = true));

    // Ordre indiqué : 1-2-3 panneaux C, B, A ; 4 patte ; 5-6 panneaux E, F ; 7 les huit rabats ; 8 fond ; 9 sa languette ; 10 couvercle ; 11 sa languette.
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      C.g.rotation.z = step(0.02, 0.1, A1);
      B.g.rotation.z = step(0.08, 0.16, A2);
      A.g.rotation.z = step(0.14, 0.22, A1);
      G.g.rotation.z = step(0.2, 0.26);
      E.g.rotation.z = -step(0.28, 0.36, A1);
      F.g.rotation.z = -step(0.34, 0.42, A2);
      [fTB, fTC, fTE, fTF].forEach((n) => (n.g.rotation.x = step(0.46, 0.58)));
      [fBB, fBC, fBE, fBF].forEach((n) => (n.g.rotation.x = -step(0.46, 0.58)));
      lidB.g.rotation.x = -step(0.62, 0.72);
      tabB.g.rotation.x = -step(0.72, 0.78);
      lidT.g.rotation.x = step(0.84, 0.94);
      tabT.g.rotation.x = step(0.94, 1);
      edgeLines.forEach((l) => (l.visible = t >= 0.995));
    }

    const yDim = -((Y0 - 3) * qd + 25);
    const xL = L / 2 + 2 * ws + L + 25;
    return finish(content, k, fold, Q_GABLE, [
      ['A', [-L, yDim], [L, yDim], W],
      ['B', [-(L + 25), -(Y0 - 17.25) * qd], [-(L + 25), 0], Dd],
      ['H', [xL, 0], [xL, (Y1 - Y0) * qh], H],
    ], { pin: true, noFlip: true, lowLift: true, lift: 0.0045, upright: true, noZoom: true, lineOnFace: true });
  }

