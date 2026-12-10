  // ---------- Boîte de jeu à couvercle (361 × 261 × 52 mm), contours repris du fichier source ----------
  // Deux pièces identiques dans leur principe : un fond (plateau 361 × 261 mm, quatre parois de 52 mm doublées : liseré, doublure, languette ; ailerons sur les doublures haute et basse ;
  // rabats d'angle) et un couvercle un peu plus grand (375 × 275 × 55 mm) qui vient se retourner par-dessus. Le patron 2D reprend les tracés du PDF (fond et couvercle côte à côte).
  function buildGameBox(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 361;
    const qb = B / 261;
    const qh = H / 52;
    const k = SCENE_SIZE / (1258 * Math.max(qa, qb, qh) + 20);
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

    // Un plateau (fond ou couvercle) : fx0..fx1 × fy0..fy1 = fond, wh = hauteur de paroi ; tous les autres contours se déduisent de ces quatre valeurs et de wh
    const tray = (parent, fx0, fy0, fx1, fy1, wh, ca, cb, ch, arts) => {
      const cx = (fx0 + fx1) / 2;
      const cy = (fy0 + fy1) / 2;
      const wallTop = fy0 - wh;
      const lipTop = wallTop - 5;
      const linTop = lipTop - (wh - 1.5);
      const tabTop = linTop - 15;
      const outer = fx0 - wh;
      const lipX = outer - 5;
      const tabX = lipX - (wh - 1.5);
      const FLn = parent;
      const mxX = (x) => fx0 + fx1 - x;
      const myY = (y) => fy0 + fy1 - y;
      const mxx = (pts) => pts.map(([x, y]) => [mxX(x), y]).reverse();
      const myy = (pts) => pts.map(([x, y]) => [x, myY(y)]).reverse();
      add(FLn, [[fx0, fy0], [fx1, fy0], [fx1, fy1], [fx0, fy1]], { part: 'lid' });

      const topSet = (bottom) => {
        const Y = bottom ? myY : (y) => y;
        const R = (pts) => (bottom ? myy(pts) : pts);
        const wall = node(FLn, cx, Y(fy0), ca, ch);
        const lip = node(wall, cx, Y(wallTop), ca, ch);
        const lin = node(lip, cx, Y(lipTop), ca, ch);
        const tab = node(lin, cx, Y(linTop), ca, ch);
        const wgl = node(lin, fx0 + 1, Y((linTop + lipTop - 1) / 2), ch, ch);
        const wgr = node(lin, fx1 - 1, Y((linTop + lipTop - 1) / 2), ch, ch);
        add(wall, R([[fx0, fy0], [fx1, fy0], [fx1, wallTop], [fx0, wallTop]]), { art: has(bottom ? 'back' : 'front') && arts, part: bottom ? 'back' : 'front' });
        add(lip, R([[fx0, wallTop], [fx0 + 5, lipTop], [fx1 - 5, lipTop], [fx1, wallTop]]), { part: 'lid', inset: 1, lining: true });
        add(lin, R([[fx0 + 5, lipTop], [fx0 + 1, lipTop - 1], [fx0 + 1, linTop], [fx0 + 5, linTop], [fx1 - 5, linTop], [fx1 - 1, linTop], [fx1 - 1, lipTop - 1], [fx1 - 5, lipTop]]), { part: 'lid', inset: 1, lining: true });
        add(tab, R([[fx0 + 5, linTop], [fx0 + 20, tabTop], [fx1 - 20, tabTop], [fx1 - 5, linTop]]), { part: 'lid', inset: 1, lining: true });
        const wing = [[fx0 + 1, lipTop - 1], [fx0 + 1 - wh, lipTop - 1], [fx0 + 1 - wh, linTop], [fx0 + 1, linTop]];
        add(wgl, R(wing), { part: 'lid', inset: 1, lining: true });
        add(wgr, R(mxx(wing)), { part: 'lid', inset: 1, lining: true });
        return { wall, lip, lin, tab, wgl, wgr };
      };
      const sideSet = (right) => {
        const X = right ? mxX : (x) => x;
        const R = (pts) => (right ? mxx(pts) : pts);
        const wall = node(FLn, X(fx0), cy, ch, cb);
        const lip = node(wall, X(outer), cy, ch, cb);
        const lin = node(lip, X(lipX), cy, ch, cb);
        const tab = node(lin, X(tabX), cy, ch, cb);
        const o1 = outer + 1.5;
        const cfx = (o1 + fx0 - 1) / 2;
        const cfT = node(wall, X(cfx), fy0 + 1, ch, ch);
        const cfB = node(wall, X(cfx), fy1 - 1, ch, ch);
        add(wall, R([[fx0, fy0], [fx0 - 1, fy0 + 1], [o1, fy0 + 1], [outer, fy0], [outer, fy1], [o1, fy1 - 1], [fx0 - 1, fy1 - 1], [fx0, fy1]]), { art: has(right ? 'sideR' : 'sideL') && arts, part: 'side' });
        add(lip, R([[outer, fy0], [lipX, fy0 + 5], [lipX, fy1 - 5], [outer, fy1]]), { part: 'lid', inset: 1, lining: true });
        add(lin, R([[lipX, fy0 + 5], [tabX, fy0 + 5], [tabX, fy1 - 5], [lipX, fy1 - 5]]), { part: 'lid', inset: 1, lining: true });
        add(tab, R([[tabX, fy0 + 5], [tabX - 15, fy0 + 20], [tabX - 15, fy1 - 20], [tabX, fy1 - 5]]), { part: 'lid', inset: 1, lining: true });
        const cf = [[o1, fy0 + 1], [o1, wallTop], [fx0 - 3, wallTop], [fx0 - 3, fy0 - 3], [fx0 - 2, fy0 + 0.3], [fx0 - 1, fy0 + 1]];
        add(cfT, R(cf), { part: 'lid', inset: 1, lining: true });
        add(cfB, R(myy(cf)), { part: 'lid', inset: 1, lining: true });
        return { wall, lip, lin, tab, cfT, cfB };
      };
      const Lf = sideSet(false);
      const Rt = sideSet(true);
      const T = topSet(false);
      const Bt = topSet(true);
      return { FL: FLn, Lf, Rt, T, Bt };
    };

    // Fond (plateau de gauche) : fixe ; couvercle (plateau de droite) : porté par un groupe qui le retourne par-dessus le fond
    const FLt = { g: content, hx: 303, hy: 266, sx: qa, sz: qb };
    const bodyT = tray(FLt, 122.5, 135.5, 483.5, 396.5, 52, qa, qb, qh, true);
    const ka = 375 / 361;
    const kb = 275 / 261;
    const kh = 55 / 52;
    const LID = hinge(content, (941.8 - 303) * qa, 0, k);
    const FLl = { g: LID, hx: 941.8, hy: 266, sx: qa * ka, sz: qb * kb };
    const bodyL = tray(FLl, 754.5, 128.5, 1129.5, 403.5, 55, qa * ka, qb * kb, qh * kh, false);
    // le couvercle : un plateau de plus (dessus visible en blanc)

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
    [bodyT, bodyL].forEach((b) => {
      [b.T, b.Bt].forEach((S) => { hideAt(S.wgl, 0.36); hideAt(S.wgr, 0.36); hideAt(S.lip, 0.44); hideAt(S.lin, 0.5); hideAt(S.tab, 0.53); });
      [b.Lf, b.Rt].forEach((S) => { hideAt(S.lip, 0.58); hideAt(S.lin, 0.64); hideAt(S.tab, 0.67); hideAt(S.cfT, 0.3); hideAt(S.cfB, 0.3); });
      [b.T, b.Bt, b.Lf, b.Rt].forEach((S) => Object.values(S).forEach((n) => n && n.g && n !== S.wall && n.g.traverse((o) => o.isMesh && (o.userData.noCast = true))));
    });
    [bodyT, bodyL].forEach((b, i) => {
      [b.T, b.Bt, b.Lf, b.Rt].forEach((S, j) => Object.entries(S).forEach(([key, n]) => n && n.g && (n.g.name = ['t', 'l'][i] + '.' + ['T', 'B', 'L', 'R'][j] + '.' + key)));
    });

    // boîte fermée : fines arêtes sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x7a8299, transparent: true, opacity: 0.75 });
    const edges = [];
    const outerPieces = [bodyL.T.wall, bodyL.Bt.wall, bodyL.Lf.wall, bodyL.Rt.wall]; // seul le couvercle (le fond est dessous) : arêtes peu nombreuses et claires
    polys.filter((p) => outerPieces.includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.003, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    const WING = -0.008;
    const lidBase = (941.8 - 303) * qa * k;
    const yFinal = 55 * qh * k + 0.004; // le couvercle retourné repose sur le fond, ses parois descendent autour
    const liftY = 200 * Math.max(qb, qh) * k; // hauteur de passage pendant le retournement
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre de la vidéo : parois gauche et droite, rabats d'angle ; parois haute et basse, ailerons ; liserés, doublures, languettes (haut et bas, puis côtés) ; le couvercle se retourne sur le fond
      [bodyT, bodyL].forEach((b) => {
        // les rabats d'angle se dressent à plat (vers le haut) avant que les parois latérales ne se lèvent : en les emportant, ils restent du côté intérieur de la boîte pendant tout le mouvement
        [b.Lf, b.Rt].forEach((S) => { S.cfT.g.rotation.x = step(0.02, 0.07); S.cfB.g.rotation.x = -step(0.02, 0.07); });
        b.Lf.wall.g.rotation.z = -step(0.09, 0.18);
        b.Rt.wall.g.rotation.z = step(0.09, 0.18);
        b.T.wall.g.rotation.x = step(0.2, 0.28);
        b.Bt.wall.g.rotation.x = -step(0.2, 0.28);
        [b.T, b.Bt].forEach((S) => { S.wgl.g.rotation.z = step(0.3, 0.35); S.wgr.g.rotation.z = -step(0.3, 0.35); });
        b.T.lip.g.rotation.x = step(0.36, 0.4);
        b.Bt.lip.g.rotation.x = -step(0.36, 0.4);
        b.T.lin.g.rotation.x = step(0.4, 0.46);
        b.Bt.lin.g.rotation.x = -step(0.4, 0.46);
        b.T.tab.g.rotation.x = -step(0.46, 0.49);
        b.Bt.tab.g.rotation.x = step(0.46, 0.49);
        b.Lf.lip.g.rotation.z = -step(0.5, 0.54);
        b.Rt.lip.g.rotation.z = step(0.5, 0.54);
        b.Lf.lin.g.rotation.z = -step(0.54, 0.6);
        b.Rt.lin.g.rotation.z = step(0.54, 0.6);
        b.Lf.tab.g.rotation.z = step(0.6, 0.63);
        b.Rt.tab.g.rotation.z = -step(0.6, 0.63);
      });
      // les ailerons, à plat contre la paroi latérale, sont décalés vers l'intérieur : sinon ils se confondent avec la face extérieure de la paroi (teinte différente aux extrémités)
      [bodyT, bodyL].forEach((b) => [b.T, b.Bt].forEach((S) => { panelOf.get(S.wgl).position.y = WING * phase(t, 0.3, 0.36); panelOf.get(S.wgr).position.y = WING * phase(t, 0.3, 0.36); }));
      // les languettes finissent à plat DESSUS le fond, côté intérieur (leur face est retournée : on les relève pour qu'elles ne passent pas sous le fond)
      [bodyT, bodyL].forEach((b) => { [[b.T, 0.49], [b.Bt, 0.49], [b.Lf, 0.63], [b.Rt, 0.63]].forEach(([S, e]) => { panelOf.get(S.tab).position.y = -4 * 0.0025 * phase(t, e - 0.04, e); }); });
      // le couvercle glisse au-dessus du fond, se retourne et se pose
      const slide = phase(t, 0.68, 0.8);
      const flip = phase(t, 0.8, 0.9);
      const drop = phase(t, 0.9, 0.97);
      LID.position.x = lidBase * (1 - slide);
      LID.position.y = (yFinal + liftY) * slide - liftY * drop;
      LID.rotation.x = Math.PI * flip;
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (361) sous le fond, B (261) à droite, H (52) à gauche
    const zBot = 133 * Math.max(qb, qh) + 40 * Math.max(qb, qh) + 24;
    const xR = 181 * Math.max(qa, qh) + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

