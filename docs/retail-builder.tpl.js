  // ---------- Présentoir de comptoir à dos haut (311 × 207,5 × 102 mm), contours repris du fichier source ----------
  // Fond 311 × 207,5 mm ; paroi arrière de 102 mm prolongée par un dos haut (panneau doublé, avec rabat arrondi qui se glisse derrière) et deux ailettes d'angle ;
  // parois latérales en pente (102 mm à l'arrière, 51 mm à l'avant) à rebord doublé ; paroi avant de 51 mm doublée, avec deux ailettes d'angle. Le patron 2D reprend les tracés du PDF.
  function buildRetail(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 311;
    const qb = B / 207.5;
    const qh = H / 102;
    const k = SCENE_SIZE / Math.max(311 * qa + 2 * 195 * qh + 10, 406.5 * qh + 207.5 * qb + 110 * qh + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const rotp = (n, u, v) => (n.a ? [u * Math.cos(n.a) - v * Math.sin(n.a), u * Math.sin(n.a) + v * Math.cos(n.a)] : [u, v]);
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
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
    const P = (n, pts) => pts.map(([X, Y]) => rotp(n, M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz));
    const polys = [];
    const layers = []; // pièces repliées à l'intérieur : à plat elles touchent le sol, elles ne se décalent d'une couche qu'une fois repliées
    const FOLDS = /*FOLDS*/;
    // bords des pièces qui sont des plis (donc sans trait de coupe) : un bord est un pli s'il est entièrement porté par un trait de pli du PDF
    // jonctions sans trait dans le PDF (plis interrompus ou pièces d'un seul tenant) : ni coupe ni pli
    const SKIP = [...FOLDS, [195.67, 198, 504.67, 198], [194.67, 406.5, 194.67, 614], [505.67, 406.5, 505.67, 614], [194.67, 614, 505.67, 614]];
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
      polys.push({ n, pts, only2d: !!o.only2d });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n) && !o.only2d && !o.only3d) panelOf.set(n, pg);
    };
        const lay = (n, ins, a = 0.03, b = 0.85) => layers.push([n.g.children[n.g.children.length - 1], ins, a, b]); // a, b : moment du pliage de la pièce (le décalage de couche n'apparaît qu'à ce moment)
    const mx = (pts) => pts.map(([x, y]) => [700.34 - x, y]).reverse(); // symétrie par rapport à l'axe du patron (x = 350,17)
    const cub = (a, b, c, d, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });

    // Pièces : fond (FL), paroi arrière (BW), dos haut (P2 puis P1 replié derrière, rabat F0), ailettes d'angle arrière (GL, GR), parois latérales (SL, SR) et rebords (RL, RR),
    // paroi avant (FW) doublée (FW2), ailettes d'angle avant (FCL, FCR)
    const FL = { g: content, hx: 350.17, hy: 510.25, sx: qa, sz: qb };
    const BW = node(FL, 350.17, 406.5, qa, qh);
    const P2 = node(BW, 350.17, 303, qa, qh);
    const P1 = node(P2, 350.17, 198, qa, qh);
    const F0 = node(P1, 350.17, 102, qa, qh);
    const SR = node(FL, 505.67, 406.5, qh, qb);
    const SL = node(FL, 194.67, 406.5, qh, qb);
    const gr = [[504.67, 306], [607.67, 331.44], [607.67, 403.5], [507.67, 403.5], [505.26, 404.59], [504.67, 405.5]];
    const sr = [[505.67, 406.5], [607.67, 406.5], [556.67, 613], [505.67, 613]];
    const rr = [[607.67, 406.5], [612.28, 408.7], [700.34, 455.02], [668.8, 514.98], [671.42, 518.05], [640.69, 576.47], [636.68, 576.05], [605.13, 636.01], [561.77, 613.2], [556.67, 613]];
    const fcr = [[506.67, 613], [555.67, 613], [555.67, 719], [508.67, 719], [508.67, 616], [507.58, 613.59]];
    const RR = nodeD(SR, 607.67, 406.5, 556.67, 613, qh, qb, rr);
    const RL = nodeD(SL, 92.67, 406.5, 143.67, 613, qh, qb, mx(rr));
    const GR = node(BW, 504.67, 306, qh, qh);
    const GL = node(BW, 195.67, 306, qh, qh);
    const FW = node(FL, 350.17, 614, qa, qh);
    const FW2 = node(FW, 350.17, 665, qa, qh);
    const FCR = node(SR, 531, 613, qh, qh);
    const FCL = node(SL, 169.34, 613, qh, qh);

    const f0 = [[201.17, 102], [201.17, 26], ...cub([201.17, 26], [201.17, 11.64], [212.81, 0], [227.17, 0]).slice(1), [473.17, 0], ...cub([473.17, 0], [487.53, 0], [499.17, 11.64], [499.17, 26]).slice(1), [499.17, 102]];
    // languette en demi-lune du dos : découpée dans le dos (arc = trait de coupe), elle reste attachée au pli de la partie haute (P1) ; une fois P1 replié à 180°, elle dépasse en arche
    const arc = cub([234.67, 202.5], [305, 247.83], [395.34, 247.83], [465.67, 202.5], 14);
    const tongue = [[234.67, 198], ...arc, [465.67, 198]];
    const notch = [[195.67, 198], [234.67, 198], ...arc, [465.67, 198], [504.67, 198], [504.67, 303], [195.67, 303]];
    const fw2 = [[194.67, 665], [196.17, 670], [196.17, 719], [257.17, 719], [258.67, 722.75], [317.67, 722.75], [319.17, 719], [381.17, 719], [382.67, 722.75], [441.67, 722.75], [443.17, 719], [504.17, 719], [504.17, 670], [505.67, 665]];

    // quatre fentes de verrouillage de 5 mm dans le fond (le long des parois latérales et du pli avant), découpées dans le PDF
    const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const slots = [rect(194.72, 475.25, 199.67, 544.25), rect(500.67, 475.25, 505.62, 544.25), rect(257.17, 609.05, 319.17, 613.95), rect(381.17, 609.05, 443.17, 613.95)];
    add(FL, [[194.67, 406.5], [505.67, 406.5], [505.67, 614], [194.67, 614]], { art: has('front'), part: 'front', polyHoles: slots.map((r) => P(FL, r)) });
    add(BW, [[195.67, 303], [504.67, 303], [504.67, 406.5], [195.67, 406.5]], { art: has('back'), part: 'back' });
    // en 3D le dos est plein (la languette découpée le comble avant son pliage, puis reste derrière) ; le patron à plat porte l'encoche
    add(P2, [[195.67, 198], [504.67, 198], [504.67, 303], [195.67, 303]], { art: has('back'), part: 'back', only3d: true });
    add(P2, notch, { art: has('back'), part: 'back', only2d: true });
    add(P1, [[195.67, 103.47], [201.17, 102], [499.17, 102], [504.67, 103.47], [504.67, 198], [195.67, 198]], { part: 'lid', inset: 1, lining: true });
    lay(P1, -2, 0.75, 0.85);
    add(P1, tongue, { part: 'lid', inset: 1, lining: true });
    lay(P1, -2, 0.75, 0.85);
    add(F0, f0, { part: 'lid', inset: 1, lining: true });
    lay(F0, -3, 0.75, 0.85);
    add(SR, sr, { art: has('sideR'), part: 'side' });
    add(SL, mx(sr), { art: has('sideL'), part: 'side' });
    add(RR, rr, { part: 'lid', inset: 1, lining: true });
    lay(RR, -2, 0.34, 0.44);
    add(RL, mx(rr), { part: 'lid', inset: 1, lining: true });
    lay(RL, -2, 0.34, 0.44);
    add(GR, gr, { part: 'lid', inset: 1, lining: true });
    lay(GR, 1, 0.14, 0.21);
    add(GL, mx(gr), { part: 'lid', inset: 1, lining: true });
    lay(GL, 1, 0.14, 0.21);
    add(FW, [[194.67, 614], [505.67, 614], [505.67, 665], [194.67, 665]], { art: has('front'), part: 'front' });
    add(FW2, fw2, { part: 'lid', inset: 1, lining: true });
    lay(FW2, -2, 0.65, 0.73);
    add(FCR, fcr, { part: 'lid', inset: 1, lining: true });
    lay(FCR, 2, 0.46, 0.53);
    add(FCL, mx(fcr), { part: 'lid', inset: 1, lining: true });
    lay(FCL, 2, 0.46, 0.53);

    // pièces repliées à l'intérieur : elles ne projettent pas d'ombre (sinon elles tachent de gris les parois qu'elles doublent)
    [RR, RL, GR, GL, FW2, FCR, FCL, P1].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // les traits (coupes, plis) d'une pièce qui vient de se replier à l'intérieur ne se voient plus : une fois pliée, ce n'est plus qu'un bord de papier
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [[GR, 0.18], [GL, 0.18], [RR, 0.39], [RL, 0.39], [FCR, 0.5], [FCL, 0.5], [FW2, 0.69], [P1, 0.8]].forEach(([n, t]) => hideAt(n, t));
    panelOf.get(FL).traverse((o) => o.isLine && o.userData.innerContour && (o.userData.hideAfter = 0.6)); // fentes du fond, recouvertes par la paroi avant

    // présentoir fermé : fines arêtes grises sur les faces visibles (sinon le tout se lit comme un bloc blanc sans repère)
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x5d6680, transparent: true, opacity: 0.55 });
    const edges = [];
    const outer = [FW, SR, SL, BW, P2, P1, F0, RR, RL, FW2];
    polys.filter((p) => outer.includes(p.n) && !p.only2d).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, 0.0006, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre : 1 paroi arrière (avec le dos), 2 ailettes d'angle arrière, 3 parois latérales, 4 rebords des parois latérales, 5 ailettes d'angle avant,
      // 6 paroi avant, 7 doublure de la paroi avant, 8 dos haut replié (avec son rabat)
      BW.g.rotation.x = step(0.03, 0.12);
      GR.g.rotation.z = step(0.14, 0.21);
      GL.g.rotation.z = -step(0.14, 0.21);
      SR.g.rotation.z = step(0.23, 0.32);
      SL.g.rotation.z = -step(0.23, 0.32);
      RR.g.rotation.x = RR.sgn * step(0.34, 0.44, Math.PI);
      RL.g.rotation.x = RL.sgn * step(0.34, 0.44, Math.PI);
      FCR.g.rotation.x = FCL.g.rotation.x = -step(0.46, 0.53);
      FW.g.rotation.x = -step(0.55, 0.63);
      FW2.g.rotation.x = -step(0.65, 0.73, Math.PI);
      P1.g.rotation.x = step(0.75, 0.85, Math.PI);
      edges.forEach((l) => (l.visible = t >= 0.98));
      layers.forEach(([pg, ins, a, b]) => (pg.position.y = ins * 0.0025 * phase(t, a, b)));
    }

    // cotes : A (311) sous le patron, B (207,5) à droite, H (102) à gauche
    const zBot = 215 * qh + 25;
    const xR = 155.5 * qa + 195 * qh + 25;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -207 * qh], [-xR, -104.5 * qh], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

