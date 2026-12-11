  // ---------- Boîte tiroir à fourreau (201,6 × 101,6 × 50,6 mm), contours repris du fichier source ----------
  // Deux pièces : un tiroir (fond 201,6 × 101,6 mm, quatre parois de 50 mm doublées : doublure et languette ; ailettes d'angle) et un fourreau (tube à quatre
  // faces de 103,6 / 52 mm, collé par une patte) dans lequel le tiroir coulisse. Le patron 2D reprend les tracés du PDF (tiroir et fourreau côte à côte).
  function buildDrawerBox(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 201.6;
    const qb = B / 101.6;
    const qh = H / 50.6;
    const k = SCENE_SIZE / (657 * Math.max(qa, qb, qh) + 20);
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
    // les quatre diagonales d'angle sont des plis (et non des coupes), de la pointe de l'ailette jusqu'au coin du fond
    const SKIP = [...FOLDS, [115.7, 209.3, 82.47, 176.06], [317.3, 209.3, 350.53, 176.06], [115.7, 310.9, 82.47, 344.13], [317.3, 310.9, 350.53, 344.13]];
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
    const mxx = (pts) => pts.map(([x, y]) => [433 - x, y]).reverse(); // symétrie droite / gauche du tiroir (x = 216,5)
    const myy = (pts) => pts.map(([x, y]) => [x, 520.2 - y]).reverse(); // symétrie haut / bas du tiroir (y = 260,1)
    const mx2 = (x) => 433 - x;
    const my2 = (y) => 520.2 - y;

    // Tiroir : fond (FL), parois haute (WT) et basse (WB), gauche (WLF) et droite (WRT), ailettes d'angle, puis doublure (LI) et languette (TB)
    const FL = { g: content, hx: 216.5, hy: 260.1, sx: qa, sz: qb };

    // --- haut / bas (symétriques) ---
    const topSet = (bottom) => {
      const Y = bottom ? my2 : (y) => y;
      const R = (pts) => (bottom ? myy(pts) : pts);
      const nm = bottom ? 'B' : 'T';
      const wall = node(FL, 216.5, Y(209.3), qa, qh);
      const lin = node(wall, 216.5, Y(158.7), qa, qh);
      const tab = node(lin, 216.5, Y(108.6), qa, qh);
      // ailette d'angle = deux triangles articulés l'un sur la paroi haute (ou basse), l'autre sur la paroi latérale, réunis par la diagonale
      const cfal = node(wall, 115.7, Y(184.25), qh, qh);
      const cfar = node(wall, 317.3, Y(184.25), qh, qh);
      const cbPts = [[115.7, 209.3], [82.47, 176.06], [73.14, 176.06], [71.17, 177.72], [65.6, 209.3]];
      // le deuxième triangle est articulé sur la diagonale du premier : le pli reste continu pendant tout le mouvement
      const cfbl = nodeD(cfal, 115.7, Y(209.3), 82.47, Y(176.06), qh, qh, R(cbPts));
      const cfbr = nodeD(cfar, 317.3, Y(209.3), 350.53, Y(176.06), qh, qh, R(mxx(cbPts)));
      add(wall, R([[115.7, 209.3], [317.3, 209.3], [317.3, 159.2], [317, 158.7], [116, 158.7], [115.7, 159.2]]), { art: has(bottom ? 'back' : 'front'), part: bottom ? 'back' : 'front' });
      add(lin, R([[116, 158.7], [317, 158.7], [317, 134.6], [315.7, 134.3], [315.7, 108.6], [117.3, 108.6], [117.3, 134.3], [116, 134.6]]), { part: 'lid', inset: 1, lining: true });
      add(tab, R([[117.3, 108.6], [117.3, 107.3], [132.3, 101.84], [132.3, 93.6], [300.7, 93.6], [300.7, 101.84], [315.7, 107.3], [315.7, 108.6]]), { part: 'lid', inset: 1, lining: true });
      const ca = [[115.7, 209.3], [115.7, 159.2], [84.12, 164.77], [82.47, 166.74], [82.47, 176.06]]; // les deux triangles partagent exactement la diagonale (aucune fente entre eux)
      add(cfal, R(ca), { part: 'lid', inset: -2, lining: true }); // retourné de 180° : décalé vers l'intérieur de la boîte
      add(cfar, R(mxx(ca)), { part: 'lid', inset: -2, lining: true });
      add(cfbl, R(cbPts), { part: 'lid', inset: 1, lining: true });
      add(cfbr, R(mxx(cbPts)), { part: 'lid', inset: 1, lining: true });
      return { wall, lin, tab, cfal, cfar, cfbl, cfbr, nm };
    };
    // --- gauche / droite (symétriques) ---
    const sideSet = (right) => {
      const X = right ? mx2 : (x) => x;
      const R = (pts) => (right ? mxx(pts) : pts);
      const wall = node(FL, X(115.7), 260.1, qh, qb);
      const lin = node(wall, X(65.1), 260.1, qh, qb);
      const tab = node(lin, X(15), 260.1, qh, qb);
      add(wall, R([[115.7, 209.3], [65.6, 209.3], [65.6, 210.1], [65.1, 210.6], [65.1, 309.6], [65.6, 310.1], [65.6, 310.9], [115.7, 310.9]]), { art: has(right ? 'sideR' : 'sideL'), part: 'side' });
      add(lin, R([[65.1, 210.6], [39.1, 210.6], [38.8, 209.6], [15, 209.6], [15, 310.6], [38.8, 310.6], [39.1, 309.6], [65.1, 309.6]]), { part: 'lid', inset: 1, lining: true });
      add(tab, R([[15, 211.4], [0, 216.86], [0, 303.34], [15, 308.8]]), { part: 'lid', inset: 1, lining: true });
      return { wall, lin, tab };
    };
    const FLRoot = (add(FL, [[115.7, 209.3], [317.3, 209.3], [317.3, 310.9], [115.7, 310.9]], { part: 'lid' }), FL);
    const Lf = sideSet(false);
    const Rt = sideSet(true);
    const T = topSet(false);
    const Bt = topSet(true);

    // Fourreau : face large SB (à plat, base), patte SA, face étroite SC, face large SD et patte de collage ST
    const SLV = hinge(content, (554.8 - 216.5) * qa, 0, k);
    const SB = { g: SLV, hx: 554.8, hy: 103.9, sx: qa, sz: qb };
    const SA = node(SB, 554.8, 52.1, qa, qh);
    const SC = node(SB, 554.8, 155.7, qa, qh);
    const SD = node(SC, 554.8, 208.3, qa, qb);
    const ST = node(SD, 554.8, 311.9, qa, qh);
    add(SB, [[453, 52.1], [656.6, 52.1], [656.6, 155.7], [453, 155.7]], { part: 'lid' });
    add(SA, [[453, 52.1], [656.6, 52.1], [656.6, 0], [453, 0]], { part: 'back' });
    add(SC, [[453, 155.7], [656.6, 155.7], [656.6, 208.3], [453, 208.3]], { part: 'side' });
    add(SD, [[453, 208.3], [656.6, 208.3], [656.6, 311.9], [453, 311.9]], { art: has('front'), part: 'front' });
    add(ST, [[453, 311.9], [656.6, 311.9], [652.31, 327.9], [457.28, 327.9]], { part: 'lid', inset: 1, lining: true });

    // le fourreau ne reçoit pas l'ombre du tiroir qui se trouve juste derrière ses faces (sinon une partie de la face paraît plus sombre)
    SLV.traverse((o) => { if (o.isMesh) o.receiveShadow = false; });
    Object.entries({ T, B: Bt, L: Lf, R: Rt }).forEach(([nm, S]) => Object.entries(S).forEach(([key, n]) => n && n.g && (n.g.name = nm + '.' + key)));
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
    [T, Bt].forEach((S) => { hideAt(S.cfal, 0.12); hideAt(S.cfar, 0.12); hideAt(S.cfbl, 0.12); hideAt(S.cfbr, 0.12); hideAt(S.lin, 0.58); hideAt(S.tab, 0.6); });
    [Lf, Rt].forEach((S) => { hideAt(S.lin, 0.38); hideAt(S.tab, 0.4); });
    hideAt(ST, 0.74);
    [T, Bt, Lf, Rt].forEach((S) => Object.values(S).forEach((n) => n && n.g && n !== S.wall && n.g.traverse((o) => o.isMesh && (o.userData.noCast = true))));

    // tiroir et fourreau montés : fines arêtes grises sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    const outer = [T.wall, Bt.wall, Lf.wall, Rt.wall, SB, SC, SD, SA]; // arêtes aussi à l’intérieur du tiroir (doublures, fond) pour lire sa profondeur
    // chaque arête est tracée des deux côtés de la face (au-dessus et en dessous) : aucune arête de coin ne reste cachée derrière sa propre face ;
    // le bord de l'extrémité ouverte du fourreau (face du dessus, côté droit) n'est pas tracé
    polys.filter((p) => outer.includes(p.n)).forEach(({ n, pts }) => {
      const isSleeve = [SB, SA, SC, SD].includes(n);
      const off = 0.003;
      [-off].forEach((yy) => {
        const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, yy, z * k));
        const segs = [];
        q.forEach((p0, i) => { if (!([SB, SA, SC, SD].includes(n) && i === 1)) segs.push(p0, q[(i + 1) % q.length]); });
        const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs), edgeMat);
        l.name = 'edge.' + ['SB', 'SA', 'SC', 'SD'].filter((_, j) => n === [SB, SA, SC, SD][j]).join();
        l.visible = false;
        l.userData.drawerEdge = !isSleeve;
        (panelOf.get(n) || n.g).add(l);
        edges.push(l);
      });
    });

    // le tiroir ressort du fourreau de 40 mm
    const slideX = 40 * qa * k;
    const base = (554.8 - 216.5) * qa * k;
    let cornerLine = null;
    // arête verticale du coin avant gauche du tiroir : posée à 1 mm en dehors du coin, elle reste visible quel que soit le zoom
    {
      const cx = (115.7 - 216.5) * qa * k - 0.003;
      const cz = 50.8 * qb * k + 0.005;
      const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(cx, 0.0067, cz), new THREE.Vector3(cx, 50.6 * qh * k + 0.0048, cz)]), edgeMat);
      l.visible = false;
      content.add(l);
      edges.push(l);
      cornerLine = l;
    }
    // les arêtes du tiroir recouvertes par le fourreau sont coupées une fois pour toutes (état final) : la profondeur de l'écran ne les laisse plus percer quand on dézoome
    const slideEnd = slideX - 101.8 * qa * k; // extrémité gauche du fourreau, dans le repère du patron
    let clipped = false;
    const clipDrawerEdges = () => {
      content.updateMatrixWorld(true);
      let yLo = Infinity;
      let yHi = -Infinity;
      const inv = new THREE.Matrix4().copy(content.matrixWorld).invert();
      edges.filter((l) => l.userData.drawerEdge).forEach((l) => {
        const m = new THREE.Matrix4().multiplyMatrices(inv, l.matrixWorld);
        const mi = new THREE.Matrix4().copy(m).invert();
        const pos = l.geometry.attributes.position;
        const out = [];
        for (let i = 0; i + 1 < pos.count; i += 2) {
          let a = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m);
          let b = new THREE.Vector3().fromBufferAttribute(pos, i + 1).applyMatrix4(m);
          const cornerX = (115.7 - 216.5) * qa * k;
          const cornerZ = 50.8 * qb * k;
          // les arêtes verticales du coin avant gauche sont remplacées par le trait unique tracé plus haut (pas de double trait)
          if (Math.abs(a.y - b.y) > 0.05 && Math.hypot(a.x - cornerX, a.z - cornerZ) < 0.01 && Math.hypot(b.x - cornerX, b.z - cornerZ) < 0.01) {
            yLo = Math.min(yLo, a.y, b.y);
            yHi = Math.max(yHi, a.y, b.y);
            continue;
          }
          if (a.x > b.x) [a, b] = [b, a];
          if (a.x >= slideEnd) continue;
          if (b.x > slideEnd) b = a.clone().lerp(b, (slideEnd - a.x) / (b.x - a.x));
          out.push(a.applyMatrix4(mi), b.applyMatrix4(mi));
        }
        l.geometry.dispose();
        l.geometry = new THREE.BufferGeometry().setFromPoints(out);
      });
      // le trait du coin va exactement du fond au bord supérieur de la paroi (pas de pointe)
      if (cornerLine && yHi > yLo) {
        const q = cornerLine.geometry.attributes.position;
        cornerLine.geometry.setFromPoints([new THREE.Vector3(q.getX(0), yLo, q.getZ(0)), new THREE.Vector3(q.getX(0), yHi, q.getZ(0))]);
      }
      clipped = true;
    };
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // tiroir : ailettes d'angle et quatre parois se lèvent ensemble, doublures retournées vers l'intérieur (haut et bas, puis côtés), languettes sur le fond ;
      // fourreau : faces, patte ; le fourreau coulisse sur le tiroir
      T.cfal.g.rotation.z = -step(0.04, 0.2, Math.PI);
      T.cfar.g.rotation.z = step(0.04, 0.2, Math.PI);
      Bt.cfal.g.rotation.z = -step(0.04, 0.2, Math.PI);
      Bt.cfar.g.rotation.z = step(0.04, 0.2, Math.PI);
      [T, Bt].forEach((S) => { S.cfbl.g.rotation.x = S.cfbl.sgn * step(0.04, 0.2, Math.PI); S.cfbr.g.rotation.x = S.cfbr.sgn * step(0.04, 0.2, Math.PI); });
      T.wall.g.rotation.x = step(0.04, 0.2);
      Bt.wall.g.rotation.x = -step(0.04, 0.2);
      Lf.wall.g.rotation.z = -step(0.04, 0.2);
      Rt.wall.g.rotation.z = step(0.04, 0.2);
      // ordre du schéma : 1 parois et ailettes, 2 doublures gauche et droite avec leurs languettes, 3 doublures haut et bas avec leurs languettes
      // les languettes restent parallèles au sol pendant tout le mouvement : elles se contre-tournent de la rotation de la paroi et de la doublure,
      // se retournent par-dessus quand la doublure est couchée à l'horizontale, et finissent à plat sur le fond, vers l'intérieur
      const W = step(0.04, 0.2);
      const lining = (a, b) => {
        const m = a + (b - a) * 0.35;
        const m2 = a + (b - a) * 0.65;
        const L = step(a, m) + step(m2, b);
        const P = step(m, m2, Math.PI);
        return [L, P - W - L];
      };
      const [Ls, Ts] = lining(0.22, 0.38);
      const [Lt, Tt] = lining(0.42, 0.58);
      Lf.lin.g.rotation.z = -Ls;
      Rt.lin.g.rotation.z = Ls;
      Lf.tab.g.rotation.z = -Ts;
      Rt.tab.g.rotation.z = Ts;
      T.lin.g.rotation.x = Lt;
      Bt.lin.g.rotation.x = -Lt;
      T.tab.g.rotation.x = Tt;
      Bt.tab.g.rotation.x = -Tt;
      // les languettes finissent à plat DESSUS le fond (leur face est retournée : on les relève de l'épaisseur voulue)
      [[Lf, 0.38], [Rt, 0.38], [T, 0.58], [Bt, 0.58]].forEach(([S, b]) => { panelOf.get(S.tab).position.y = -4 * 0.0025 * phase(t, b - 0.05, b); });
      SC.g.rotation.x = -step(0.62, 0.67);
      SA.g.rotation.x = step(0.62, 0.67);
      SD.g.rotation.x = -step(0.67, 0.71);
      ST.g.rotation.x = -step(0.71, 0.75);
      // le fourreau s'élargit légèrement une fois refermé pour envelopper le tiroir (la face du tiroir ne doit pas dépasser du fourreau)
      const grow = phase(t, 0.62, 0.75);
      SLV.scale.set(1, 1 + 0.04 * grow, 1 + 0.05 * grow);
      SLV.position.x = base + (slideX - base) * phase(t, 0.8, 0.95);
      SLV.position.y = -0.004 * phase(t, 0.8, 0.95);
      // les ailettes d'angle, prises entre la paroi et la doublure, disparaissent une fois les doublures rabattues (dans la boîte réelle, elles sont collées dessous)
      [T, Bt].forEach((S) => [S.cfal, S.cfar, S.cfbl, S.cfbr].forEach((n) => (n.g.visible = t < 0.6)));
      if (t >= 0.98 && !clipped) clipDrawerEdges();
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (201,6) sous le tiroir, B (101,6) à droite, H (50,6) à gauche
    const zBot = 167 * Math.max(qb, qh) + 24;
    const xR = 217 * Math.max(qa, qh) + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

