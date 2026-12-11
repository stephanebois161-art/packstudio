  // ---------- Boîte évasée à bord festonné, fond automatique (80,6 × 68,6 × 121,1 mm), contours repris du fichier source ----------
  // Tronc de pyramide (haut 80,6 × 68,6 mm, bas = 0,8 fois ces cotes) : quatre parois trapézoïdales articulées en éventail, bord supérieur à cinq ou six festons, patte de collage à gauche de la première paroi,
  // quatre rabats de fond (deux grands, deux courts). Le patron est calculé à partir des cotes (il retombe sur le tracé du PDF à 0,2 mm près) ; les angles de pliage sont ceux du tronc de pyramide.
  function buildFlared(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const RB = 0.8; // rapport fond / haut
    const e1 = (A * (1 - RB)) / 2;
    const e2 = (B * (1 - RB)) / 2;
    const hh = H * 0.9967; // hauteur verticale du tronc de pyramide
    const top = [A, B, A, B];
    const bot = top.map((v) => v * RB);
    const hw = [Math.hypot(hh, e2), Math.hypot(hh, e1), Math.hypot(hh, e2), Math.hypot(hh, e1)];
    const k = SCENE_SIZE / Math.max((A + B) * 2.04 + 40, H * 1.75 + 40);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const stage = new THREE.Group(); // le tube se dresse après avoir été plié à plat, sur place
    content.add(stage);
    const polys = [];
    const FOLDS = [];

    // repère de chaque paroi : feuille = R(ang) · local + O (local : u le long du bord haut, v vers le bas)
    const R2 = (a, [x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    const fr = [{ ang: 0, ox: 0, oy: -hw[0] / 2 }];
    const toSheet = (i, p) => {
      const [x, y] = R2(fr[i].ang, p);
      return [x + fr[i].ox, y + fr[i].oy];
    };
    for (let i = 1; i < 4; i++) {
      const p1 = toSheet(i - 1, [top[i - 1] / 2, 0]);
      const p2 = toSheet(i - 1, [bot[i - 1] / 2, hw[i - 1]]);
      const dl = [(top[i] - bot[i]) / 2, hw[i]];
      const ang = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) - Math.atan2(dl[1], dl[0]);
      const t = R2(ang, [-top[i] / 2, 0]);
      fr[i] = { ang, ox: p1[0] - t[0], oy: p1[1] - t[1] };
    }
    // festons du bord haut : profil relevé sur le PDF (largeur 13,44 mm, hauteur 6 mm)
    const cub = (a, b, c, d, n = 3) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const prof = [
      ...cub([12.74, 6], [12.74, 4.41], [13.45, 2.88], [14.71, 1.76]).slice(0, 3),
      ...cub([14.71, 1.76], [15.97, 0.63], [17.68, 0], [19.46, 0]).slice(0, 3),
      ...cub([19.46, 0], [21.24, 0], [22.95, 0.63], [24.21, 1.76]).slice(0, 3),
      ...cub([24.21, 1.76], [25.47, 2.88], [26.18, 4.41], [26.18, 6]).slice(0, 3),
    ].map(([x, y]) => [(x - 12.74) / 13.44, 6 - y]);
    const scallops = (T) => {
      const n = Math.max(1, Math.round(T / 13.5));
      const w = T / n;
      const out = [];
      for (let j = 0; j < n; j++) prof.forEach(([xn, h]) => out.push([-T / 2 + (j + xn) * w, -h]));
      out.push([T / 2, 0]);
      return out;
    };

    const rotp = (n, u, v) => (n.a ? [u * Math.cos(n.a) - v * Math.sin(n.a), u * Math.sin(n.a) + v * Math.cos(n.a)] : [u, v]);
    const P = (n, pts) => pts.map(([X, Y]) => rotp(n, X - n.ox, Y - n.oy));
    // nœud articulé sur la ligne de pli p1 → p2 (coordonnées de la feuille) ; son repère a l'axe x le long du pli
    const mk = (parent, p1, p2, centroid) => {
      const dx = p2[0] - p1[0];
      const dz = p2[1] - p1[1];
      const len = Math.hypot(dx, dz);
      const a = Math.atan2(-dz, dx);
      const [lx, lz] = rotp(parent, p1[0] - parent.ox, p1[1] - parent.oy);
      const outer = hinge(parent.g, lx, lz, k);
      const al = new THREE.Group();
      al.rotation.y = a - parent.a;
      outer.add(al);
      const g = new THREE.Group();
      al.add(g);
      const side = (-(centroid[0] - p1[0]) * dz + (centroid[1] - p1[1]) * dx) / len;
      return { g, ox: p1[0], oy: p1[1], a, sgn: side < 0 ? 1 : -1, p1, p2 };
    };
    const cen = (pts) => [pts.reduce((t, p) => t + p[0], 0) / pts.length, pts.reduce((t, p) => t + p[1], 0) / pts.length];
    const panelOf = new Map();
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), o);
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };

    // parois W1..W4 (contour en feuille)
    const wallPts = [0, 1, 2, 3].map((i) => [...scallops(top[i]), [bot[i] / 2, hw[i]], [-bot[i] / 2, hw[i]]].map((p) => toSheet(i, p)));
    const W = [];
    W[0] = { g: stage, ox: 0, oy: 0, a: 0 };
    for (let i = 1; i < 4; i++) {
      const p1 = toSheet(i - 1, [top[i - 1] / 2, 0]);
      const p2 = toSheet(i - 1, [bot[i - 1] / 2, hw[i - 1]]);
      W[i] = mk(W[i - 1], p1, p2, cen(wallPts[i]));
      FOLDS.push([p1, p2, W[i]]);
    }
    // patte de collage G (à gauche de W1) et rabats de fond
    const gTL = toSheet(0, [-top[0] / 2, 0]);
    const gBL = toSheet(0, [-bot[0] / 2, hw[0]]);
    const gPts = [gBL, gTL, toSheet(0, [-top[0] / 2 - 12.74, 4.34]), toSheet(0, [-bot[0] / 2 - 13.2, hw[0] - 2.62])];
    const G = mk(W[0], gTL, gBL, cen(gPts));
    FOLDS.push([gTL, gBL, G]);
    const dsh = A * 0.397; // profondeur des rabats courts
    const flapPts = [0, 1, 2, 3].map((i) => {
      const long = i % 2 === 0;
      const d = long ? bot[1] : dsh;
      const wb = long ? bot[i] : bot[i] * 0.857;
      return [[-bot[i] / 2, hw[i]], [bot[i] / 2, hw[i]], [wb / 2, hw[i] + d], [-wb / 2, hw[i] + d]].map((p) => toSheet(i, p));
    });
    const F = [0, 1, 2, 3].map((i) => {
      const n = mk(W[i], flapPts[i][0], flapPts[i][1], cen(flapPts[i]));
      FOLDS.push([flapPts[i][0], flapPts[i][1], n]);
      return n;
    });

    // arêtes du contour qui sont des plis (non tracées comme coupes)
    const skipWall = (i) => {
      const M = wallPts[i].length - 2; // TR = M - 1, puis BR, BL
      return i === 3 ? [M, M + 1] : [M - 1, M, M + 1];
    };
    add(W[0], wallPts[0], { art: has('back'), part: 'back', skipEdges: skipWall(0) });
    add(W[1], wallPts[1], { art: has('sideL'), part: 'side', skipEdges: skipWall(1) });
    add(W[2], wallPts[2], { art: has('front'), part: 'front', skipEdges: skipWall(2) });
    add(W[3], wallPts[3], { art: has('sideR'), part: 'side', skipEdges: skipWall(3) });
    add(G, gPts, { part: 'glue', inset: 1, lining: true, skipEdges: [3] });
    F.forEach((n, i) => add(n, flapPts[i], { part: 'lid', inset: 1, lining: true, skipEdges: [0] }));
    Object.entries({ W1: W[0], W2: W[1], W3: W[2], W4: W[3], G, F1: F[0], F2: F[1], F3: F[2], F4: F[3] }).forEach(([nm, n]) => (n.g.name = 'fl.' + nm));
    [G, ...F].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis, chacun porté par la pièce qui s'articule dessus
    FOLDS.forEach(([a, b, n]) => foldLine(panelOf.get(n) || n.g, P(n, [a])[0], P(n, [b])[0], k));
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    hideAt(G, 0.14);
    F.forEach((n) => hideAt(n, 0.9));
    content.traverse((o) => o.isLine && o.userData.hideAfter === undefined && (o.userData.hideAfter = 0.97));

    // boîte finie : fines arêtes sur les parois
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    polys.filter((p) => W.includes(p.n)).forEach(({ n, pts }) => {
      [-0.0016, 0.0016].forEach((yy) => {
        const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, yy, z * k));
        const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
        l.visible = false;
        (panelOf.get(n) || n.g).add(l);
        edges.push(l);
      });
    });

    // angles : pli entre deux parois voisines = angle entre leurs normales ; rabats = 90° moins l'inclinaison de la paroi
    const phi = Math.acos((e1 * e2) / (hw[0] * hw[1]));
    const tilt = [Math.atan(e2 / hh), Math.atan(e1 / hh), Math.atan(e2 / hh), Math.atan(e1 / hh)];
    const WALL_DIR = 1; // sens des parois qui se relèvent
    const FLAP_DIR = 1; // sens des rabats qui se replient vers l'intérieur
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre de la vidéo : les parois se referment l'une après l'autre autour de la première, la patte se colle, le tube se dresse, puis les rabats du fond
      G.g.rotation.x = WALL_DIR * G.sgn * step(0.02, 0.08, phi);
      W[1].g.rotation.x = WALL_DIR * W[1].sgn * step(0.1, 0.22, phi);
      W[2].g.rotation.x = WALL_DIR * W[2].sgn * step(0.22, 0.34, phi);
      W[3].g.rotation.x = WALL_DIR * W[3].sgn * step(0.34, 0.46, phi);
      stage.rotation.x = step(0.5, 0.6, Math.PI / 2 - tilt[0]);
      F[1].g.rotation.x = FLAP_DIR * F[1].sgn * step(0.64, 0.7, Math.PI / 2 - tilt[1]);
      F[3].g.rotation.x = FLAP_DIR * F[3].sgn * step(0.7, 0.76, Math.PI / 2 - tilt[3]);
      F[2].g.rotation.x = FLAP_DIR * F[2].sgn * step(0.78, 0.86, Math.PI / 2 - tilt[2]);
      F[0].g.rotation.x = FLAP_DIR * F[0].sgn * step(0.88, 0.96, Math.PI / 2 - tilt[0]);
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (haut de la 1re paroi), B (haut de la 2e paroi), H (hauteur de la 1re paroi)
    const yTop = -hw[0] / 2 - 22;
    const b1 = toSheet(1, [-top[1] / 2, 0]);
    const b2 = toSheet(1, [top[1] / 2, 0]);
    const off = (p) => [p[0], p[1] - 22];
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, yTop], [A / 2, yTop], A],
      ['B', off(b1), off(b2), B],
      ['H', [-A / 2 - 34, -hw[0] / 2], [-A / 2 - 34, hw[0] / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

