  // ---------- Présentoir à trois étages (modèle 175010, PDF source et vidéo) : carton ondulé E, 150 × 100 × 300 mm ----------
  // Manchon collé [patte | dos | flanc | façade | flanc] ; le dos se prolonge par un haut à double pli (rabat de 75 mm replié à 180°).
  // La façade est faite de trois liserés (34 mm) rattachés aux flancs ; sous chacun des deux premiers pend une tablette de 98,5 mm
  // qui se couche vers l'intérieur et que deux goussets triangulaires (découpés dans les flancs) soutiennent par-dessous ; le liseré du bas se prolonge par le fond
  // (rabats des flancs, grand rabat avant et languette qui se glisse contre le dos). Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation.
  function buildTiers(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qx = W / 150;
    const qd = D / 100;
    const qh = H / 300;
    const k = SCENE_SIZE / Math.max(2 * W + 2 * D + 16, H * 1.95);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = -1; // à plat, le patron apparaît inversé gauche-droite par rapport au PDF (vu de l'intérieur, comme dans la vidéo : le dos haut est à droite)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const bz = (p0, c1, c2, p1, n = 5) =>
      Array.from({ length: n }, (_, i) => {
        const t = (i + 1) / n;
        const u = 1 - t;
        return [u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1]];
      });
    const FOLDS = [[5, 85, 155, 85], [5, 80, 155, 80], [155, 100, 155, 459], [5, 459, 5, 160], [255, 160, 255, 196.9], [255, 292.5, 255, 330.4], [255, 426, 255, 460], [254, 459, 156.5, 459], [504, 459, 406, 459], [405, 160, 405, 196.9], [404, 194, 256, 194], [405, 292.5, 405, 330.4], [404, 327.5, 256, 327.5], [405, 426, 405, 460], [405, 460, 255, 460], [403.5, 559, 256.5, 559], [404, 194, 404, 292.5], [256, 292.5, 256, 194], [404, 327.5, 404, 426], [256, 426, 256, 327.5]];
    const near = (p, x0, y0, x1, y1) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const u = Math.max(0, Math.min(1, ((p[0] - x0) * dx + (p[1] - y0) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(p[0] - (x0 + u * dx), p[1] - (y0 + u * dy)) <= 1.6;
    };
    // bords qui sont des plis du PDF : pas de trait de coupe
    const skipOf = (pts) => pts.map((_, i) => i).filter((i) => FOLDS.some(([x0, y0, x1, y1]) => near(pts[i], x0, y0, x1, y1) && near(pts[(i + 1) % pts.length], x0, y0, x1, y1)));
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x8c95a8 });
    const polys = [];
    const edgeLoops = []; // bords nets de la boîte montée : tracés seulement une fois montée (pendant le pliage, ce sont les plis qui marquent ces bords)
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const skip2d = skipOf(pts);
      const skip3d = skip2d;
      // only3dEdges : seuls ces bords sont tracés en 3D (rabat plaqué contre le dos : ses côtés se confondraient avec le flanc)
      const keep3d = o.only3dEdges;
      const skip3dFinal = keep3d ? pts.map((_, i) => i).filter((i) => !keep3d.includes(i)) : skip3d;
      const { only3dEdges, ...po } = o;
      const g = panel(P(n, pts), { skipEdges: skip3dFinal, ...po });
      const c = g.children.find((o2) => o2.isLine && !o2.userData.innerContour);
      if (c) {
        c.material = edgeMat; // bords nets : le carton blanc se confond sinon avec le fond
        if (keep3d && !keep3d.length) c.visible = false; // la patte est cachée derrière le flanc
        // à plat, le trait de coupe doit passer au-dessus de la face (comme les plis) : tracé complet visible en 2D seulement
        const pp = P(n, pts);
        const v = [];
        pts.forEach((_, i) => {
          if (skip2d.includes(i)) return;
          const p0 = pp[i];
          const p1 = pp[(i + 1) % pts.length];
          v.push(new THREE.Vector3(p0[0] * k, -0.0015, p0[1] * k), new THREE.Vector3(p1[0] * k, -0.0015, p1[1] * k));
        });
        const c2 = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(v), edgeMat);
        c2.userData.innerContour = true;
        g.add(c2);
      }
      // bord net sur les deux faces (le carton blanc de face se fond sinon dans le décor)
      if (o.part === 'front') {
        [-0.002, 0.002].forEach((dy) => {
          const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, dy, z * k))), edgeMat);
          loop.userData.only3d = true;
          edgeLoops.push(loop);
          g.add(loop);
        });
      }
      n.g.add(g);
    };
    const mir = (pts) => pts.map(([x, y]) => [x === 155 ? 504 : 660 - x, y]);

    // gousset : triangle à pointe en haut, découpé dans le flanc
    const GU = [[256, 194], [225.21, 283.22], ...bz([225.21, 283.22], [224.47, 285.35], [224.81, 287.72], [226.12, 289.56], 4), ...bz([226.12, 289.56], [227.44, 291.4], [229.56, 292.5], [231.82, 292.5], 4), [256, 292.5]];
    const shiftY = (pts, dy) => pts.map(([x, y]) => [x, y + dy]);
    const gussetPts = (dy) => shiftY([[256, 194], ...GU.slice(1).reverse()], dy);
    const notch = (dy) => shiftY(GU.map(([x, y]) => [x === 256 ? 255 : x, y]), dy);

    // Pièces : dos (racine), patte, haut à double pli, flancs, trois liserés, deux tablettes et leurs goussets, fond
    const bk = { g: content, hx: 80, hy: 459, sx: qx, sz: qh };
    const gl = node(bk, 5, 459, 1, qh);
    const band = node(bk, 80, 85, qx, 0.12); // double pli : le rabat se plaque contre le dos (épaisseur du carton seulement)
    const flap = node(band, 80, 80, qx, qh);
    const sL = node(bk, 155, 459, qd, qh);
    const fSL = node(sL, 155, 459, qd, qd);
    const lipA = node(sL, 255, 194, qx, qh);
    const flA = node(lipA, 255, 194, qx, qd);
    const gAL = node(flA, 256, 194, qd, qd);
    const gAR = node(flA, 404, 194, qd, qd);
    const lipB = node(sL, 255, 327.5, qx, qh);
    const flB = node(lipB, 255, 327.5, qx, qd);
    const gBL = node(flB, 256, 327.5, qd, qd);
    const gBR = node(flB, 404, 327.5, qd, qd);
    const lipC = node(sL, 255, 460, qx, qh);
    const fF = node(lipC, 255, 460, qx, qd);
    const tuck = node(fF, 256.5, 559, qx, 1);
    const sR = node(lipB, 405, 459, qd, qh);
    const fSR = node(sR, 405, 459, qd, qd);

    const sideL = [[155, 100], [227.41, 100], ...bz([227.41, 100], [234.2, 100], [240.15, 104.56], [241.9, 111.12]), [255, 160], ...notch(0), [255, 292.5], [255, 327.5], ...notch(133.5), [255, 426], [255, 459], [155, 459]];
    // le dernier point de chaque encoche est (255, 292.5) / (255, 426) : on l'a déjà dans notch(), on retire le doublon
    const dedupe = (pts) => pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.01);
    const sideLpts = dedupe(sideL);
    const sideRpts = dedupe(mir(sideLpts).reverse());

    add(bk, [[5, 85], [155, 85], [155, 100], [155, 459], [5, 459], [5, 160], [5, 100]], { art: has('back'), part: 'back', only3dEdges: [1, 3] }); // en 3D, le bord libre du dos n'est tracé que là où il dépasse du flanc (comme à gauche)
    add(gl, [[5, 160], [-11, 164.29], [-11, 454.71], [5, 459]], { part: 'glue', inset: 1 });
    add(band, [[5, 80], [155, 80], [155, 85], [5, 85]], { part: 'lid' });
    add(flap, [[5, 5], [155, 5], [155, 80], [5, 80], [5, 20]], { part: 'lid', lining: true, only3dEdges: [0, 1] });
    add(sL, sideLpts, { art: has('sideL'), part: 'side' });
    add(sR, sideRpts, { art: has('sideR'), part: 'side' });
    add(lipA, [[255, 160], [405, 160], [405, 194], [255, 194]], { art: has('front'), part: 'front' });
    add(lipB, [[255, 292.5], [405, 292.5], [405, 327.5], [255, 327.5]], { art: has('front'), part: 'front' });
    add(lipC, [[255, 426], [405, 426], [405, 460], [255, 460]], { art: has('front'), part: 'front' });
    add(flA, [[256, 194], [404, 194], [404, 292.5], [256, 292.5]], { part: 'lid' });
    add(flB, [[256, 327.5], [404, 327.5], [404, 426], [256, 426]], { part: 'lid' });
    add(gAL, gussetPts(0), { part: 'lid' });
    add(gAR, mir(gussetPts(0)), { part: 'lid' });
    add(gBL, gussetPts(133.5), { part: 'lid' });
    add(gBR, mir(gussetPts(133.5)), { part: 'lid' });
    const sideFlap = [[156.5, 459], [252, 459], [252, 519], [180.21, 519], ...bz([180.21, 519], [173.22, 519], [167.16, 514.18], [165.59, 507.38]), [156.5, 468]];
    add(fSL, sideFlap, { part: 'lid', inset: 1 });
    add(fSR, [[406, 459], [504, 459], [504, 468], [494.91, 507.38], ...bz([494.91, 507.38], [493.34, 514.18], [487.28, 519], [480.3, 519]), [408, 519], [408, 462]], { part: 'lid', inset: 1 });
    add(fF, [[255, 460], [405, 460], [405, 559], [255, 559]], { part: 'lid', inset: 2 });
    add(tuck, [[256.5, 559], [403.5, 559], [403.5, 569], ...bz([403.5, 569], [403.5, 574.52], [399.02, 579], [393.5, 579]), [266.5, 579], ...bz([266.5, 579], [260.98, 579], [256.5, 574.52], [256.5, 569])], { part: 'lid', inset: 3 });

    // Coin droit du dos : la partie du bord qui dépasse du flanc (même longueur et même trait que celle du coin gauche).
    // Elle longe l'arête du flanc : le test d'occlusion la masquerait, on la dessine donc sans ce test.
    // coin droit du dos : le bord du dos qui dépasse du flanc est le prolongement exact de l'arête du flanc (même repère, même trait que le contour du flanc)
    const cornerLines = [new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(P(sR, [[504, 100], [504, 85]]).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), edgeMat)];
    cornerLines[0].userData.only3d = true;
    sR.g.add(cornerLines[0]);

    // Patron 2D : plis du PDF, chacun suivant la pièce qui le porte.
    const ownerOf = makeOwner(polys); // attribution géométrique : voir makeOwner
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });

    // Ordre indiqué : 1 patte, 2 flanc côté dos, 3 façade et second flanc, 4 double pli du haut, 5 goussets, 6 tablettes, 7 rabats des flancs, 8 grand rabat, 9 languette.
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      gl.g.rotation.z = step(0, 0.08);
      sL.g.rotation.z = -step(0.08, 0.2);
      [lipA, lipB, lipC].forEach((n) => (n.g.rotation.z = -step(0.2, 0.3)));
      sR.g.rotation.z = -step(0.3, 0.38);
      band.g.rotation.x = step(0.4, 0.45);
      flap.g.rotation.x = step(0.45, 0.5);
      [gAL, gBL].forEach((n) => (n.g.rotation.z = step(0.52, 0.6)));
      [gAR, gBR].forEach((n) => (n.g.rotation.z = -step(0.52, 0.6)));
      flA.g.rotation.x = -step(0.62, 0.72);
      flB.g.rotation.x = -step(0.68, 0.78);
      fSL.g.rotation.x = -step(0.8, 0.86);
      fSR.g.rotation.x = -step(0.8, 0.86);
      fF.g.rotation.x = -step(0.86, 0.93);
      tuck.g.rotation.x = -step(0.93, 0.98);
      edgeLoops.forEach((l) => (l.visible = t >= 0.995));
      cornerLines.forEach((l) => (l.visible = t >= 0.38)); // prolongement de l'arête du flanc : seulement une fois le flanc replié
    }

    const yDim = -(454 * qh + 30);
    const xBk = [75 * qx, -75 * qx];
    const xL = -(75 * qx + 100 * qd + 150 * qx + 99 * qd + 25);
    const result = finish(content, k, fold, Q_GABLE, [
      ['A', [xBk[0], yDim], [xBk[1], yDim], W],
      ['B', [xBk[1], yDim], [xBk[1] - 100 * qd, yDim], D],
      ['H', [xL, -299 * qh], [xL, 1 * qh], H],
    ], { pin: true, noFlip: true, lowLift: true, lift: 0.0045, upright: true, noZoom: true, lineOnFace: true });
    cornerLines.forEach((l) => (l.onBeforeRender = () => {}));
    return result;
  }

