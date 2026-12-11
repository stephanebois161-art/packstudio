  // ---------- Coffret à bijoux à deux ailes (130 × 100 × 45 mm utiles), contours repris du fichier source ----------
  // Une feuille : fond 138,7 × 105,6 mm, deux petites parois (devant et derrière), deux parois latérales de 49 mm ; à l'extrémité de chaque paroi latérale, une aile de 68 mm qui se rabat sur le dessus
  // (les deux ailes se rejoignent au milieu) ; chaque aile a deux parois d'extrémité de 49 mm avec liseré, rabat et languette, et des rabats de bord à gauche (droite). Le patron 2D reprend les tracés du PDF.
  function buildJewel(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 138.7;
    const qb = B / 105.6;
    const qh = H / 48.9;
    const k = SCENE_SIZE / (407.1 * Math.max(qa, qb, qh) + 40);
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
    const panelOf = new Map();
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const mxx = (pts) => pts.map(([x, y]) => [407.1 - x, y]).reverse(); // symétrie droite / gauche (x = 203,55)
    const myy = (pts) => pts.map(([x, y]) => [x, 237.6 - y]).reverse(); // symétrie haut / bas (y = 118,8)

    // fond (FL), petites parois (Tw, Bw), parois latérales (SL, SR), ailes (LL, LR) et, sur chaque aile, parois d'extrémité (EWT, EWB), liserés, rabats, languettes, bords
    const FL = { g: content, hx: 203.55, hy: 118.8, sx: qa, sz: qb };
    const Tw = node(FL, 203.55, 66, qa, qh);
    const Bw = node(FL, 203.55, 171.6, qa, qh);
    add(FL, [[134.2, 66], [272.9, 66], [272.9, 171.6], [134.2, 171.6]], { part: 'lid' });
    add(Tw, [[134.2, 66], [272.9, 66], [272.9, 48.9], [134.2, 48.9]], { art: has('front'), part: 'front' });
    add(Bw, myy([[134.2, 66], [272.9, 66], [272.9, 48.9], [134.2, 48.9]]), { art: has('back'), part: 'back' });

    // épaisseur du carton (2 mm) : une dalle sous chaque grande face (aile, paroi latérale, parois d'extrémité), du côté extérieur de la face, avec ses arêtes
    const slabMat = new THREE.MeshStandardMaterial({ color: 0xf7f6f1, roughness: 0.85 });
    const slabEdge = new THREE.LineBasicMaterial({ color: 0x8b93a8, transparent: true, opacity: 0.8 });
    const thick = (n, x0, y0, x1, y1, right, bottom) => {
      const xa = right ? 407.1 - x1 : x0;
      const xb = right ? 407.1 - x0 : x1;
      const ya = bottom ? 237.6 - y1 : y0;
      const yb = bottom ? 237.6 - y0 : y1;
      const w = (xb - xa) * n.sx * k;
      const d = (yb - ya) * n.sz * k;
      const th = 2 * k;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, th, d), slabMat);
      m.position.set(((xa + xb) / 2 - n.hx) * n.sx * k, -th / 2 - 0.0009, ((ya + yb) / 2 - n.hy) * n.sz * k);
      m.castShadow = true;
      m.receiveShadow = true;
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), slabEdge));
      n.g.add(m);
    };
    const leaf = (right) => {
      const X = right ? (x) => 407.1 - x : (x) => x;
      const R = (pts) => (right ? mxx(pts) : pts);
      const Rb = (pts) => (right ? mxx(myy(pts)) : myy(pts));
      const side = node(FL, X(134.2), 118.8, qh, qb);
      add(side, R([[134.2, 66], [134.2, 171.6], [85.3, 171.6], [85.3, 66]]), { art: has(right ? 'sideR' : 'sideL'), part: 'side' });
      thick(side, 85.3, 66, 134.2, 171.6, right, false);
      const lf = node(side, X(85.3), 118.8, qa, qb);
      add(lf, R([[85.3, 66], [85.3, 171.6], [17.1, 171.6], [17.1, 66]]), { part: 'lid', inset: 1, lining: true });
      thick(lf, 17.1, 66, 85.3, 171.6, right, false);
      // bords gauche (droite) de l'aile : liseré et rabat du milieu
      const lpm = node(lf, X(17.1), 118.8, qa, qb);
      add(lpm, R([[17.1, 66], [17.1, 171.6], [15, 170.28], [15, 67.32]]), { part: 'lid', inset: 1, lining: true });
      const fm = node(lpm, X(15), 118.8, qa, qb);
      add(fm, R([[15, 67.32], [14.1, 68], [0, 68], [0, 169.6], [14.1, 169.6], [15, 170.28]]), { part: 'lid', inset: 1, lining: true });
      // parois d'extrémité haute et basse de l'aile
      const set = (bottom) => {
        const Y = bottom ? (y) => 237.6 - y : (y) => y;
        const RR = bottom ? Rb : R;
        const ew = node(lf, X(51.2), Y(66), qa, qh);
        const lip = node(ew, X(51.2), Y(17.1), qa, qh);
        const flap = node(lip, X(51.2), Y(15.15), qa, qh);
        const tab = node(ew, X(85.3), Y(41.5), qh, qh);
        const lp = node(ew, X(17.1), Y(41.5), qa, qh);
        const corner = node(lp, X(15), Y(41), qa, qh);
        add(ew, RR([[85.3, 66], [17.1, 66], [17.1, 17.1], [85.3, 17.1]]), { part: 'lid', inset: 1, lining: true });
        thick(ew, 17.1, 17.1, 85.3, 66, right, bottom);
        add(lip, RR([[17.1, 17.1], [85.3, 17.1], [84.3, 15.15], [17.1, 15.15]]), { part: 'lid', inset: 1, lining: true });
        add(flap, RR([[17.1, 15.15], [84.61, 15.15], [84.3, 14.5], [84.3, 0], [28.59, 0], [17.1, 11.49]]), { part: 'lid', inset: 1, lining: true });
        add(tab, RR([[85.3, 17.1], [100.3, 21.12], [100.3, 61.35], [86.54, 65.03], [85.3, 66]]), { part: 'lid', inset: 1, lining: true });
        add(lp, RR([[17.1, 17.1], [17.1, 66], [15, 64.67], [15, 17.1]]), { part: 'lid', inset: 1, lining: true });
        add(corner, RR([[15, 17.1], [15, 64.67], [14.1, 64], [0, 64], [0, 28.59], [11.49, 17.1]]), { part: 'lid', inset: 1, lining: true });
        return { ew, lip, flap, tab, lp, corner };
      };
      return { side, lf, lpm, fm, T: set(false), B: set(true) };
    };
    const LL = leaf(false);
    const LR = leaf(true);

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    const small = [];
    [LL, LR].forEach((L) => {
      small.push(L.lpm, L.fm);
      [L.T, L.B].forEach((S) => small.push(S.lip, S.flap, S.tab, S.lp, S.corner));
    });
    small.forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    small.forEach((n) => hideAt(n, 0.58));

    // coffret fermé : fines arêtes claires sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x7a8299, transparent: true, opacity: 0.75 });
    const edges = [];
    polys.filter((p) => [Tw, Bw, LL.side, LR.side, LL.lf, LR.lf, LL.T.ew, LL.B.ew, LR.T.ew, LR.B.ew].includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.003, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    // coffret intérieur (pages « 内盒 » du PDF : 130 × 100 × 45 mm, carton gris de 2 mm) posé au centre du fond : on le voit au départ ; il disparaît sous les ailes à la fin
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xf7f6f1, roughness: 0.85 });
    const slab = (w, h, d, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w * k, h * k, d * k), innerMat);
      m.position.set(x * k, 0.0075 + (y + h / 2) * k, z * k);
      m.castShadow = true;
      m.receiveShadow = true;
      content.add(m);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0x8b93a8, transparent: true, opacity: 0.8 }));
      m.add(e); // arêtes du coffret intérieur : le contour des parois reste net
    };
    {
      const iw = 130 * qa;
      const id = 100 * qb;
      const ih = 45 * qh;
      const th = 2;
      slab(iw, th, id, 0, 0, 0);
      slab(iw, ih, th, 0, 0, -(id - th) / 2);
      slab(iw, ih, th, 0, 0, (id - th) / 2);
      slab(th, ih, id - 2 * th, -(iw - th) / 2, 0, 0);
      slab(th, ih, id - 2 * th, (iw - th) / 2, 0, 0);
    }
    // Départ de la vidéo : le coffret est déjà monté (parois, parois d'extrémité, liserés, rabats, languettes et bords en place) et les deux ailes sont ouvertes,
    // debout à côté du coffret ; elles s'ouvrent vers l'extérieur, puis se rabattent sur le dessus et se rejoignent au milieu.
    const Q = Math.PI / 2;
    Tw.g.rotation.x = Q;
    Bw.g.rotation.x = -Q;
    [[LL, -1], [LR, 1]].forEach(([L, sg]) => {
      L.T.ew.g.rotation.x = Q;
      L.B.ew.g.rotation.x = -Q;
      L.T.lip.g.rotation.x = Q;
      L.B.lip.g.rotation.x = -Q;
      L.T.flap.g.rotation.x = Q;
      L.B.flap.g.rotation.x = -Q;
      L.T.tab.g.rotation.z = -sg * Q;
      L.B.tab.g.rotation.z = -sg * Q;
      L.lpm.g.rotation.z = sg * Q;
      L.fm.g.rotation.z = sg * Q;
      L.T.lp.g.rotation.z = sg * Q;
      L.B.lp.g.rotation.z = sg * Q;
      L.T.corner.g.rotation.z = sg * Q;
      L.B.corner.g.rotation.z = sg * Q;
    });
    // le coffret monté n'a plus de traits de pli ni de coupe apparents (comme dans la vidéo)
    content.traverse((o) => o.isLine && (o.userData.hideAfter = -1));
    function fold(t) {
      // départ (image 1 de la vidéo) : la paroi latérale est à plat vers l'extérieur et chaque aile, avec ses parois d'extrémité, se dresse au bout comme une boîte ouverte ;
      // les deux ailes basculent d'abord un peu vers l'extérieur, puis se relèvent avec la paroi latérale, passent au-dessus du coffret et se rejoignent au milieu (image 2)
      const open = phase(t, 0.02, 0.3);
      const close = phase(t, 0.4, 0.95);
      [[LL, -1], [LR, 1]].forEach(([L, sg]) => {
        L.side.g.rotation.z = sg * Q * close;
        L.lf.g.rotation.z = sg * Q * (1 - 0.67 * open + 0.67 * close); // les ailes s'inclinent d'environ 60° vers l'extérieur (vidéo, 0 à 2 s), puis reviennent
      });
      // les petites parois du fond (17 mm) sont cachées par le coffret intérieur au départ et par les parois d'extrémité des ailes à la fin : on ne les montre pas
      Tw.g.visible = false;
      Bw.g.visible = false;
      edges.forEach((l) => (l.visible = true));
    }

    // cotes : A (138,7) sous le coffret, B (105,6) à droite, H (48,9) à gauche
    const zBot = 120 * Math.max(qb, qh) + 24;
    const xR = 205 * Math.max(qa, qh) + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

