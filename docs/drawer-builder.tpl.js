  // ---------- Tiroir à fourreau (200,6 × 110,6 × 51 mm), contours repris du fichier source ----------
  // Deux pièces : un tiroir (fond 200,6 × 110,6 mm, quatre parois de 50 mm doublées : liseré replié, doublure, languette ; ailettes d'angle) et un fourreau (tube à quatre
  // faces de 112,6 / 53 mm, collé par une patte) dans lequel le tiroir coulisse. Le patron 2D reprend les tracés du PDF (tiroir et fourreau côte à côte).
  function buildDrawer(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 200.6;
    const qb = B / 110.6;
    const qh = H / 51;
    const k = SCENE_SIZE / (677 * Math.max(qa, qb, qh) + 20);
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
    // les quatre diagonales d'angle sont des plis (et non des coupes), de la pointe de l'ailette jusqu'au coin du fond
    const FOLDS = [.../*FOLDS*/, [127, 125.5, 101.75, 100.25], [326.6, 125.5, 351.85, 100.25], [127, 236.1, 101.75, 261.35], [326.6, 236.1, 351.85, 261.35]];
    // diagonales des ailettes d'angle (pointe de l'ailette jusqu'au coin du fond) : plis partagés par les deux triangles
    const SKIP = [...FOLDS, ...[[77.9, 76.6, 127, 125.5]].flatMap(([a, b, c, d]) => [[a, b, c, d], [453.6 - a, b, 453.6 - c, d], [a, 361.6 - b, c, 361.6 - d], [453.6 - a, 361.6 - b, 453.6 - c, 361.6 - d]])];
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
    const cub = (a, b, c, d, n = 3) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const mxx = (pts) => pts.map(([x, y]) => [453.6 - x, y]).reverse(); // symétrie droite / gauche du tiroir (x = 226,8)
    const myy = (pts) => pts.map(([x, y]) => [x, 361.6 - y]).reverse(); // symétrie haut / bas du tiroir (y = 180,8)
    const mx2 = (x) => 453.6 - x;
    const my2 = (y) => 361.6 - y;

    // Tiroir : fond (FL), parois haute (WT) et basse (WB), gauche (WLF) et droite (WRT), ailettes d'angle, puis liseré (LP), doublure (LI), languette (TB), ailerons (WG)
    const FL = { g: content, hx: 226.8, hy: 180.8, sx: qa, sz: qb };
    const polysAll = {};
    const kids = []; // [pièce, signe, angle, début, fin, axe]

    // --- haut / bas (symétriques) ---
    const topSet = (bottom, Lf, Rt) => {
      const Y = bottom ? my2 : (y) => y;
      const R = (pts) => (bottom ? myy(pts) : pts);
      const nm = bottom ? 'B' : 'T';
      const wall = node(FL, 226.8, Y(125.5), qa, qh);
      const lip = node(wall, 226.8, Y(75), qa, qh);
      const lin = node(lip, 226.8, Y(64.5), qa, qh);
      const tab = node(lin, 226.8, Y(15.5), qa, qh);
      const wgl = node(lin, 136, Y(40), qb, qh);
      const wgr = node(lin, 317.6, Y(40), qb, qh);
      // ailette d'angle = deux triangles articulés l'un sur la paroi haute (ou basse), l'autre sur la paroi latérale, réunis par la diagonale
      const cfal = node(wall, 127, Y(100), qh, qh);
      const cfar = node(wall, 326.6, Y(100), qh, qh);
      const cbPts = [[127, 125.5], [76.5, 125.5], [76.5, 78], [77.9, 76.6]];
      // le deuxième triangle est articulé sur la diagonale du premier : le pli reste continu pendant tout le mouvement
      const cfbl = nodeD(cfal, 127, Y(125.5), 77.9, Y(76.6), qh, qh, R(cbPts));
      const cfbr = nodeD(cfar, 326.6, Y(125.5), 375.7, Y(76.6), qh, qh, R(mxx(cbPts)));
      add(wall, R([[127, 125.5], [326.6, 125.5], [326.6, 75], [127, 75]]), { art: has(bottom ? 'back' : 'front'), part: bottom ? 'back' : 'front' });
      add(lip, R([[127, 75], [326.6, 75], [326.6, 64.5], [127, 64.5]]), { part: 'lid', inset: 1, lining: true });
      add(lin, R([[136, 65], [317.6, 65], [317.6, 15.5], [136, 15.5]]), { part: 'lid', inset: 1, lining: true });
      add(tab, R([[136.5, 15], [317.1, 15], [311.64, 0], [141.96, 0]]), { part: 'lid', inset: 1, lining: true });
      const wing = [[136, 65], [127, 64.5], [79.4, 64.5], [75.4, 60.5], [75.4, 25], [78.4, 22], [87.4, 22], [90.4, 25], [90.4, 39.5], [91.35, 39.71], [102, 15.5], [136, 15.5]];
      add(wgl, R(wing), { part: 'lid', inset: 1, lining: true });
      add(wgr, R(mxx(wing)), { part: 'lid', inset: 1, lining: true });
      const cf = [[127, 75], [79.5, 75], [76.5, 78], [76.5, 125.5], [127, 125.5]];
      const ca = [[127, 125.5], [127, 75], [79.5, 75], [77.9, 76.6]]; // les deux triangles partagent exactement la diagonale (aucune fente entre eux)
      const cb = [[127, 125.5], [76.5, 125.5], [76.5, 78], [77.9, 76.6]];
      add(cfal, R(ca), { part: 'lid', inset: -2, lining: true }); // retourné de 180° : décalé vers l'intérieur de la boîte
      add(cfar, R(mxx(ca)), { part: 'lid', inset: -2, lining: true });
      add(cfbl, R(cb), { part: 'lid', inset: 1, lining: true });
      add(cfbr, R(mxx(cb)), { part: 'lid', inset: 1, lining: true });
      return { wall, lip, lin, tab, wgl, wgr, cfal, cfar, cfbl, cfbr, nm };
    };
    // --- gauche / droite (symétriques) ---
    const sideSet = (right) => {
      const X = right ? mx2 : (x) => x;
      const R = (pts) => (right ? mxx(pts) : pts);
      const wall = node(FL, X(126.5), 180.8, qh, qb);
      const lip = node(wall, X(75.5), 180.8, qh, qb);
      const lin = node(lip, X(65.5), 180.8, qh, qb);
      const tab = node(lin, X(15), 180.8, qh, qb);
      add(wall, R([[126.5, 125.5], [76.5, 125.5], [75.5, 125.5], [75.5, 236.1], [76.5, 236.1], [126.5, 236.1]]), { art: has(right ? 'sideR' : 'sideL'), part: 'side' });
      add(lip, R([[75.5, 125.5], [65.5, 136], [65.5, 225.6], [75.5, 236.1]]), { part: 'lid', inset: 1, lining: true });
      add(lin, R([[65.5, 136], [65.5, 225.6], [15, 225.1], [15, 136.5]]), { part: 'lid', inset: 1, lining: true });
      add(tab, R([[15, 136.5], [15, 225.1], [0, 210.1], [0, 151.5]]), { part: 'lid', inset: 1, lining: true });
      return { wall, lip, lin, tab };
    };
    const FLRoot = (add(FL, [[126.5, 125.5], [327.1, 125.5], [327.1, 236.1], [126.5, 236.1]], { part: 'lid' }), FL);
    const Lf = sideSet(false);
    const Rt = sideSet(true);
    const T = topSet(false, Lf, Rt);
    const Bt = topSet(true, Lf, Rt);

    // Fourreau : face large SB (à plat, base), patte SA, face étroite SC, face large SD et patte de collage ST
    const SLV = hinge(content, (575.15 - 226.8) * qa, 0, k);
    const SB = { g: SLV, hx: 575.15, hy: 180.8, sx: qa, sz: qb };
    const SA = node(SB, 575.15, 124.5, qa, qh);
    const SC = node(SB, 575.15, 237.1, qa, qh);
    const SD = node(SC, 575.15, 290.1, qa, qb);
    const ST = node(SD, 575.15, 402.7, qa, qh);
    add(SB, [[473.6, 124.5], [676.7, 124.5], [676.7, 237.1], [473.6, 237.1]], { part: 'lid' });
    add(SA, [[473.6, 124.5], [676.7, 124.5], [676.7, 72], [473.6, 72]], { part: 'back' });
    add(SC, [[473.6, 237.1], [676.7, 237.1], [676.7, 290.1], [473.6, 290.1]], { part: 'side' });
    add(SD, [[473.6, 290.1], [676.7, 290.1], [676.7, 402.7], [473.6, 402.7]], { art: has('front'), part: 'front' });
    add(ST, [[473.6, 402.7], [676.7, 402.7], [672.41, 418.7], [477.89, 418.7]], { part: 'lid', inset: 1, lining: true });

    Object.entries({ T, B: Bt, L: Lf, R: Rt }).forEach(([nm, S]) => Object.entries(S).forEach(([key, n]) => n && n.g && (n.g.name = nm + '.' + key)));
    // fentes de coupe du patron (ailettes d'angle) : traits seuls
    const cutMat2 = new THREE.LineBasicMaterial({ color: 0x12172a, transparent: true, opacity: 0.4 });
    const slit = (n, pts) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k));
      FL.g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(q), cutMat2));
    };
    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // une fois replié à l'intérieur, un rabat n'est plus qu'un bord de papier : ses traits ne se voient plus
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [T, Bt].forEach((S) => { hideAt(S.cfal, 0.12); hideAt(S.cfar, 0.12); hideAt(S.cfbl, 0.12); hideAt(S.cfbr, 0.12); hideAt(S.wgl, 0.31); hideAt(S.wgr, 0.31); hideAt(S.lip, 0.44); hideAt(S.lin, 0.48); hideAt(S.tab, 0.51); });
    [Lf, Rt].forEach((S) => { hideAt(S.lip, 0.58); hideAt(S.lin, 0.65); hideAt(S.tab, 0.7); });
    hideAt(ST, 0.83);
    [T, Bt, Lf, Rt].forEach((S) => Object.values(S).forEach((n) => n && n.g && n !== S.wall && n.g.traverse((o) => o.isMesh && (o.userData.noCast = true))));

    // tiroir et fourreau montés : fines arêtes grises sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x5d6680, transparent: true, opacity: 0.55 });
    const edges = [];
    const outer = [T.wall, Bt.wall, Lf.wall, Rt.wall, SB, SC, SD, SA];
    polys.filter((p) => outer.includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, 0.0006, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    // le tiroir ressort du fourreau de 60 mm
    const slideX = 60 * qa * k;
    const base = (575.15 - 226.8) * qa * k;
    const SIDE_SIGN = -1;
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // tiroir : parois haute et basse, gauche et droite, ailettes d'angle, liserés, doublures, languettes, ailerons ; fourreau : faces, patte ; le fourreau coulisse sur le tiroir
      // ordre de la vidéo : les ailettes d'angle se lèvent en tentes (dès le début), les parois haute et basse se relèvent, les ailerons partent à 90° vers l'extérieur,
      // les parois gauche et droite se relèvent (les ailettes viennent se plaquer contre la paroi haute / basse), puis liserés à l'horizontale, doublures à la verticale, côtés
      T.cfal.g.rotation.z = -step(0.04, 0.2, Math.PI);
      T.cfar.g.rotation.z = step(0.04, 0.2, Math.PI);
      Bt.cfal.g.rotation.z = -step(0.04, 0.2, Math.PI);
      Bt.cfar.g.rotation.z = step(0.04, 0.2, Math.PI);
      [T, Bt].forEach((S) => { S.cfbl.g.rotation.x = S.cfbl.sgn * step(0.04, 0.2, Math.PI); S.cfbr.g.rotation.x = S.cfbr.sgn * step(0.04, 0.2, Math.PI); });
      // les huit pièces (quatre parois, quatre ailettes d'angle) se plient en même temps vers l'intérieur
      T.wall.g.rotation.x = step(0.04, 0.2);
      Bt.wall.g.rotation.x = -step(0.04, 0.2);
      // les ailerons partent à 90° vers l'extérieur, puis continuent de 90° dans le même sens : ils se plaquent à 180° contre la face imprimée de la doublure
      // ailerons (parties 1 et 2) : ils se plient de 90° vers la face imprimée (0,28–0,33) pendant que le liseré est couché à plat vers l'extérieur ; ils restent à 90° : une fois la doublure retournée, ils se retrouvent parallèles à la paroi latérale (partie 2), à ras d'elle, et non contre la doublure (partie 3)
      T.wgl.g.rotation.z = step(0.28, 0.33);
      T.wgr.g.rotation.z = -step(0.28, 0.33);
      Bt.wgl.g.rotation.z = step(0.28, 0.33);
      Bt.wgr.g.rotation.z = -step(0.28, 0.33);
      Lf.wall.g.rotation.z = -step(0.04, 0.2);
      Rt.wall.g.rotation.z = step(0.04, 0.2);
      // liseré haut et bas : couché à plat vers l'extérieur (pic. 1), redressé, puis rabattu vers l'intérieur ; doublure et languette descendent ensuite
      T.lip.g.rotation.x = -step(0.22, 0.27) + step(0.34, 0.4) + step(0.4, 0.45);
      Bt.lip.g.rotation.x = step(0.22, 0.27) - step(0.34, 0.4) - step(0.4, 0.45);
      T.lin.g.rotation.x = step(0.46, 0.5);
      Bt.lin.g.rotation.x = -step(0.46, 0.5);
      T.tab.g.rotation.x = -step(0.5, 0.52);
      Bt.tab.g.rotation.x = step(0.5, 0.52);
      // côtés gauche et droit (vidéo, de 2,2 s à 3,4 s) : le liseré (avec la doublure) se couche vers l'extérieur (2,2 s), se redresse (2,5 s), se rabat par-dessus la boîte (2,9 s)
      // à plat vers l'intérieur (c'est le liseré du bord), puis la doublure descend le long de la paroi, à l'intérieur (3,1 s à 3,4 s) : état final, comme pour le haut et le bas
      Lf.lip.g.rotation.z = step(0.4, 0.44) - step(0.46, 0.52) - step(0.54, 0.6);
      Rt.lip.g.rotation.z = -(step(0.4, 0.44) - step(0.46, 0.52) - step(0.54, 0.6));
      Lf.lin.g.rotation.z = -step(0.62, 0.68);
      Rt.lin.g.rotation.z = step(0.62, 0.68);
      Lf.tab.g.rotation.z = step(0.68, 0.71); // la languette se replie sur le fond (elle ne dépasse plus sous la boîte)
      Rt.tab.g.rotation.z = -step(0.68, 0.71);
      SC.g.rotation.x = -step(0.72, 0.77);
      SA.g.rotation.x = step(0.72, 0.77);
      SD.g.rotation.x = -step(0.77, 0.81);
      ST.g.rotation.x = -step(0.81, 0.85);
      SLV.position.x = base + (slideX - base) * phase(t, 0.88, 0.98);
      SLV.position.y = -0.004 * phase(t, 0.88, 0.98);
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (200,6) sous le tiroir, B (110,6) à droite, H (51) à gauche
    const zBot = 181 * Math.max(qb, qh) + 24;
    const xR = 227 * Math.max(qa, qh) + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

