  // ---------- Plateau alimentaire en papier (120 × 75 × 35 mm), contours repris du fichier source ----------
  // Une seule feuille : fond 120 × 75 mm, deux parois trapézoïdales (haute et basse) et deux parois latérales ; quatre oreilles d'angle arrondies, articulées sur les parois haute et basse
  // par un pli diagonal, qui se rabattent contre les parois latérales. Les parois sont inclinées vers l'extérieur (le haut est plus large que le fond). Le patron 2D reprend les tracés du PDF.
  function buildFoodTray(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 120;
    const qb = B / 75;
    const qh = H / 35;
    const k = SCENE_SIZE / (190 * Math.max(qa, qb, qh) + 40);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const rotp = (n, u, v) => (n.a ? [u * Math.cos(n.a) - v * Math.sin(n.a), u * Math.sin(n.a) + v * Math.cos(n.a)] : [u, v]);
    const P = (n, pts) => pts.map(([X, Y]) => rotp(n, M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz));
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
      const len = Math.hypot(dx, dz);
      const cx = poly.reduce((t, p) => t + p[0], 0) / poly.length;
      const cy = poly.reduce((t, p) => t + p[1], 0) / poly.length;
      const side = (-(cx - hx) * sx * dz + (cy - hy) * sz * dx) / len;
      return { g, hx, hy, sx, sz, a, sgn: side < 0 ? 1 : -1 };
    };
    const polys = [];
    const FOLDS = /*FOLDS*/;
    const SKIP = FOLDS;
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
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
    const mxx = (pts) => pts.map(([x, y]) => [190 - x, y]).reverse(); // symétrie droite / gauche (x = 95)
    const myy = (pts) => pts.map(([x, y]) => [x, 145 - y]).reverse(); // symétrie haut / bas (y = 72,5)

    // Pièces : fond (FL), parois haute (T) et basse (Bt), gauche (Lf) et droite (Rt), quatre oreilles
    const FL = { g: content, hx: 95, hy: 72.5, sx: qa, sz: qb };
    const Tw = node(FL, 95, 35, qa, qh);
    const Bw = node(FL, 95, 110, qa, qh);
    const Lw = node(FL, 35, 72.5, qh, qb);
    const Rw = node(FL, 155, 72.5, qh, qb);
    const ear = [[35, 35], [26.27, 0], [18.82, 24.31], [18.35, 21.35], ...cub([18.35, 21.35], [18.04, 19.38], [16.96, 17.62], [15.35, 16.45]).slice(1), ...cub([15.35, 16.45], [13.74, 15.28], [11.73, 14.8], [9.77, 15.11]).slice(1), ...cub([9.77, 15.11], [5.68, 15.76], [2.89, 19.6], [3.53, 23.69]).slice(1), [4.47, 29.62]];
    const earPts = { TL: ear, TR: mxx(ear), BL: myy(ear), BR: myy(mxx(ear)) };
    const earTL = nodeD(Tw, 35, 35, 26.27, 0, qa, qh, earPts.TL);
    const earTR = nodeD(Tw, 155, 35, 163.73, 0, qa, qh, earPts.TR);
    const earBL = nodeD(Bw, 35, 110, 26.27, 145, qa, qh, earPts.BL);
    const earBR = nodeD(Bw, 155, 110, 163.73, 145, qa, qh, earPts.BR);

    add(FL, [[35, 35], [155, 35], [155, 110], [35, 110]], { part: 'lid' });
    add(Tw, [[35, 35], [155, 35], [163.73, 0], [26.27, 0]], { art: has('front'), part: 'front' });
    add(Bw, [[35, 110], [155, 110], [163.73, 145], [26.27, 145]], { art: has('back'), part: 'back' });
    add(Lw, [[35, 35], [4.47, 29.62], [0, 28.83], [0, 116.17], [4.47, 115.38], [35, 110]], { art: has('sideL'), part: 'side' });
    const notch = [[190, 63.5], ...cub([190, 63.5], [190, 64.6], [189.1, 65.5], [188, 65.5], 2).slice(1), [184, 65.5], ...cub([184, 65.5], [180.14, 65.5], [177, 68.64], [177, 72.5], 4).slice(1), ...cub([177, 72.5], [177, 76.37], [180.14, 79.5], [184, 79.5], 4).slice(1), [188, 79.5], ...cub([188, 79.5], [189.1, 79.5], [190, 80.4], [190, 81.5], 2).slice(1)];
    add(Rw, [[155, 35], [185.53, 29.62], [190, 28.83], ...notch, [190, 116.17], [185.53, 115.38], [155, 110]], { art: has('sideR'), part: 'side' });
    add(earTL, earPts.TL, { part: 'lid', inset: 1, lining: true });
    add(earTR, earPts.TR, { part: 'lid', inset: 1, lining: true });
    add(earBL, earPts.BL, { part: 'lid', inset: 1, lining: true });
    add(earBR, earPts.BR, { part: 'lid', inset: 1, lining: true });
    [earTL, earTR, earBL, earBR].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [earTL, earTR, earBL, earBR].forEach((n) => hideAt(n, 0.66));

    // plateau fini : fines arêtes claires sur les parois
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x7a8299, transparent: true, opacity: 0.75 });
    const edges = [];
    polys.filter((p) => [Tw, Bw, Lw, Rw].includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.003, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    // inclinaison des parois : les angles des parois haute/basse (alpha) et latérales (beta) sont ceux pour lesquels l'arête oblique de la paroi haute (pli diagonal) et l'arête de coin
    // de la paroi latérale sont parallèles : les quatre coins se referment exactement, sans fente
    const ea = 8.73 * qa;
    const eb = 35 * qh;
    const ec = 30.53 * qh;
    const ed = 5.38 * qb;
    const K1 = ((ea * ed) / (eb * ec)) ** 2;
    const K2 = (ed / ec) ** 2;
    const cosA2 = (K1 + K2) / (1 + K2);
    const wallAngT = Math.acos(Math.sqrt(cosA2));
    const wallAngL = Math.acos(Math.min(1, (ea * ed) / (eb * ec * Math.sqrt(cosA2))));
    const earAng = Math.acos(Math.cos(wallAngT) * Math.cos(wallAngL));
    const EAR_DIR = 1; // sens de la rotation des oreilles : elles viennent se plaquer contre les parois latérales
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre de la vidéo : parois gauche et droite, parois haute et basse (les oreilles partent avec elles), puis les oreilles se rabattent contre les parois latérales
      Lw.g.rotation.z = -step(0.04, 0.2, wallAngL);
      Rw.g.rotation.z = step(0.04, 0.2, wallAngL);
      Tw.g.rotation.x = step(0.24, 0.42, wallAngT);
      Bw.g.rotation.x = -step(0.24, 0.42, wallAngT);
      earTL.g.rotation.x = EAR_DIR * earTL.sgn * step(0.46, 0.64, earAng);
      earTR.g.rotation.x = EAR_DIR * earTR.sgn * step(0.46, 0.64, earAng);
      earBL.g.rotation.x = EAR_DIR * earBL.sgn * step(0.46, 0.64, earAng);
      earBR.g.rotation.x = EAR_DIR * earBR.sgn * step(0.46, 0.64, earAng);
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (120) sous le plateau, B (75) à droite, H (35) à gauche
    const zBot = 73 * Math.max(qb, qh) + 24;
    const xR = 95 * Math.max(qa, qh) + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

