  // ---------- Coffret à poignée (étui à deux pans), 302 × 152 × 182 mm, contours repris du fichier source ----------
  // Étui à quatre faces (avant 302 / côté 152 / arrière 302 / côté 151 mm) collé par une patte. Les faces avant et arrière se prolongent en haut par un grand rabat
  // à deux pans (la moitié basse ferme le dessus, la moitié haute forme la poignée à trou) ; les côtés portent un pignon triangulaire fendu. Le fond se ferme par
  // quatre rabats. Le patron 2D reprend les tracés du PDF.
  function buildCarry(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 302;
    const qb = B / 152;
    const qh = H / 182;
    const k = SCENE_SIZE / Math.max(302 * qa + 152 * qb + 152 * qb + 60, 439 * Math.max(qh, qb) + 40);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pièces repliées à l'intérieur : à plat elles touchent le sol, elles ne se décalent d'une couche qu'une fois repliées
    const FOLDS = /*FOLDS*/;
    // bords des pièces qui sont des plis (donc sans trait de coupe) : un bord est un pli s'il est entièrement porté par un trait de pli du PDF
    const SKIP = [...FOLDS];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(panel(P(n, pts), { ...o, skipEdges: skipOf(pts) })));
    const lay = (n, ins) => layers.push([n.g.children[n.g.children.length - 1], ins]);
    const cub = (a, b, c, d, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const slot = (x0, x1, y0, y1, r) => [...cub([x0 + r, y0], [x0 + r * 0.45, y0], [x0, y0 + r * 0.45], [x0, y0 + r], 4), ...cub([x0, y1 - r], [x0, y1 - r * 0.45], [x0 + r * 0.45, y1], [x0 + r, y1], 4), ...cub([x1 - r, y1], [x1 - r * 0.45, y1], [x1, y1 - r * 0.45], [x1, y1 - r], 4), ...cub([x1, y0 + r], [x1, y0 + r * 0.45], [x1 - r * 0.45, y0], [x1 - r, y0], 4)];

    // Pièces : face avant (FR, la base à plat), patte de collage (G), côtés (S1, S2), face arrière (BK) ; haut : grands rabats (FHl, FHu, KHl, KHu) et pignons (TS1, TS2) ; fond : rabats (FB, SB1, KB, SB2)
    const stage = new THREE.Group(); // l'étui se dresse en fin de fermeture (il se plie d'abord à plat, sur place)
    content.add(stage);
    const FR = { g: stage, hx: 196, hy: 242, sx: qa, sz: qh };
    const G = node(FR, 45, 242, qb, qh);
    const S1 = node(FR, 347, 242, qb, qh);
    const BK = node(S1, 499, 242, qa, qh);
    const S2 = node(BK, 801, 242, qb, qh);
    const FHl = node(FR, 196, 151, qa, qb);
    const FHu = node(FHl, 196, 75.5, qa, qb);
    const KHl = node(BK, 650, 151, qa, qb);
    const KHu = node(KHl, 650, 75.5, qa, qb);
    const TS1 = node(S1, 423, 149.5, qb, qb);
    const TS2 = node(S2, 877, 149.5, qb, qb);
    const FB = node(FR, 196, 333, qa, qb);
    const SB1 = node(S1, 423, 333, qb, qb);
    const KB = node(BK, 650, 333, qa, qb);
    const SB2 = node(S2, 877, 333, qb, qb);

    // grand rabat avant : moitié basse (FHl) et moitié haute (FHu, à trou) ; arrière identique, décalé de 454 mm, à fente en U
    const hl = (x) => [[x, 151], [x + 302, 151], [x + 301, 150], [x + 301, 75.5], [x + 1, 75.5], [x + 1, 150]];
    const hu = (x) => [[x + 1, 75.5], [x + 1, 28.5], ...cub([x + 1, 28.5], [x + 1, 21.32], [x + 6.82, 15.5], [x + 14, 15.5], 5), ...cub([x + 14, 15.5], [x + 21.18, 15.5], [x + 27, 21.32], [x + 27, 28.5], 5), [x + 27.93, 28.75], [x + 44.1, 0.75], [x + 45.4, 0], [x + 256.6, 0], [x + 257.9, 0.75], [x + 274.07, 28.75], [x + 275, 28.5], ...cub([x + 275, 28.5], [x + 275, 21.32], [x + 280.82, 15.5], [x + 288, 15.5], 5), ...cub([x + 288, 15.5], [x + 295.18, 15.5], [x + 301, 21.32], [x + 301, 28.5], 5), [x + 301, 75.5]];
    add(FR, [[45, 151], [347, 151], [347, 332.7], [346.29, 333], [45.72, 333], [45, 332.7]], { art: has('front'), part: 'front' });
    add(G, [[45, 151], [0, 163.06], [0, 320.64], [45, 332.7]], { part: 'glue', inset: 1 });
    lay(G, 1);
    add(S1, [[347, 151], [348.67, 149.5], [497.32, 149.5], [499, 151], [499, 332.7], [498.29, 333], [347.72, 333], [347, 332.7]], { art: has('sideL'), part: 'side' });
    add(BK, [[499, 151], [801, 151], [801, 332.7], [800.29, 333], [499.72, 333], [499, 332.7]], { art: has('back'), part: 'back' });
    add(S2, [[801, 151], [802.68, 149.5], [952, 149.5], [952, 333], [801.72, 333], [801, 332.7]], { art: has('sideR'), part: 'side' });
    add(FHl, hl(45), { part: 'lid' });
    add(FHu, hu(45), { part: 'lid', polyHoles: [P(FHu, slot(151, 241, 23, 53, 15))] });
    add(KHl, hl(499), { part: 'lid' });
    add(KHu, hu(499), { part: 'lid' });
    add(TS1, [[348.67, 149.5], [497.32, 149.5], [498.22, 150.62], ...cub([498.22, 150.62], [498.22, 150.62], [438.66, 75.67], [438.66, 75.67], 1).slice(1), ...cub([438.66, 75.67], [434.87, 70.89], [429.1, 68.11], [423, 68.11], 5).slice(1), ...cub([423, 68.11], [416.9, 68.11], [411.14, 70.89], [407.34, 75.67], 5).slice(1), [347.78, 150.62]], { part: 'lid', inset: 1, polyHoles: [P(TS1, [[424.5, 148], [424.5, 94.61], [423, 93.11], [421.5, 94.61], [421.5, 148], [423, 149.5]])] });
    add(TS2, [[802.68, 149.5], [952, 149.5], [892.66, 75.67], ...cub([892.66, 75.67], [888.87, 70.89], [883.1, 68.11], [877, 68.11], 5).slice(1), ...cub([877, 68.11], [870.9, 68.11], [865.14, 70.89], [861.34, 75.67], 5).slice(1), [801.78, 150.62]], { part: 'lid', inset: 1, polyHoles: [P(TS2, [[878.5, 148], [878.5, 94.61], [877, 93.11], [875.5, 94.61], [875.5, 148], [877, 149.5]])] });
    add(FB, [[45.72, 333], [346.29, 333], [346, 333.7], [346, 439], [278.5, 439], ...cub([278.5, 439], [274.08, 439], [270.5, 435.42], [270.5, 431], 4).slice(1), [270.5, 409], [121.5, 409], [121.5, 431], ...cub([121.5, 431], [121.5, 435.42], [117.92, 439], [113.5, 439], 4).slice(1), [46, 439], [46, 333.7]], { part: 'lid', inset: 1 });
    add(SB1, [[347.72, 333], [498.29, 333], [498, 333.7], [498, 439], [431, 439], ...cub([431, 439], [426.58, 439], [423, 435.42], [423, 431], 4).slice(1), [423, 409.5]], { part: 'lid', inset: 2 });
    add(KB, [[499.72, 333], [800.29, 333], [724, 409], [724, 431], ...cub([724, 431], [724, 435.42], [720.42, 439], [716, 439], 4).slice(1), [584, 439], ...cub([584, 439], [579.58, 439], [576, 435.42], [576, 431], 4).slice(1), [576, 409]], { part: 'lid', inset: 2 });
    add(SB2, [[801.72, 333], [952, 333], [877, 409.5], [877, 431], ...cub([877, 431], [877, 435.42], [873.42, 439], [869, 439], 4).slice(1), [802, 439], [802, 333.7]], { part: 'lid', inset: 1 });
    [SB1, KB].forEach((n) => lay(n, 2));
    [FB, SB2].forEach((n) => lay(n, 1));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // fente en U de la poignée arrière : traits de coupe seuls
    KHu.g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(P(KHu, [...cub([620, 23], [611.72, 23], [605, 29.71], [605, 38], 5), ...cub([605, 38], [605, 46.28], [611.72, 53], [620, 53], 5).slice(1), [680, 53], ...cub([680, 53], [688.28, 53], [695, 46.28], [695, 38], 5).slice(1), ...cub([695, 38], [695, 29.71], [688.28, 23], [680, 23], 5).slice(1)]).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat));
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));

    // étui fermé : fines arêtes grises sur les faces visibles (sinon le tout se lit comme un bloc blanc sans repère)
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x5d6680, transparent: true, opacity: 0.55 });
    const edges = [];
    const outer = [FR, S1, BK, S2, FHl, FHu, KHl, KHu];
    polys.filter((p) => outer.includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.002, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      n.g.add(l);
      edges.push(l);
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // 1 patte de collage ; 2 à 4 les côtés et la face arrière se rabattent autour de la face avant ; l'étui se dresse ; fond : côtés, arrière, avant ;
      // dessus : moitiés basses des grands rabats (elles ferment le dessus), moitiés hautes (elles forment la poignée), puis en dernier les pignons
      G.g.rotation.z = -step(0.02, 0.07);
      S1.g.rotation.z = step(0.08, 0.14);
      BK.g.rotation.z = step(0.14, 0.2);
      S2.g.rotation.z = step(0.2, 0.26);
      stage.rotation.x = step(0.28, 0.4);
      SB1.g.rotation.x = SB2.g.rotation.x = -step(0.42, 0.48);
      KB.g.rotation.x = -step(0.49, 0.55);
      FB.g.rotation.x = -step(0.56, 0.62);
      FHl.g.rotation.x = KHl.g.rotation.x = step(0.64, 0.71);
      FHu.g.rotation.x = KHu.g.rotation.x = -step(0.72, 0.8);
      TS1.g.rotation.x = TS2.g.rotation.x = step(0.82, 0.9, Math.PI / 4);
      edges.forEach((l) => (l.visible = t >= 0.98));
      layers.forEach(([pg, ins]) => (pg.position.y = ins * 0.006 * phase(t, 0.02, 0.88)));
    }

    // cotes : A (302) et B (152) sous le patron, H (182) à droite
    const zBot = 197 * Math.max(qh, qb) + 22;
    const xR = 756 * Math.max(qa, qb) + 22;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-151 * qa, zBot], [151 * qa, zBot], A],
      ['B', [151 * qa, zBot], [151 * qa + B, zBot], B],
      ['H', [xR, -H / 2], [xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true });
  }

