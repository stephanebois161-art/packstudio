  // ---------- Bac ouvert à flancs inclinés (modèle 171002, PDF source et vidéos) : carton ondulé E, 1,5 mm ----------
  // Fond 202 × 312 mm ; deux flancs inclinés (101 mm au fond du bac, 49,5 mm à l'avant) ; deux parois d'extrémité à double épaisseur
  // (paroi + rabat replié, dents glissées dans les fentes du fond) ; quatre pattes d'angle qui se replient contre les parois d'extrémité.
  // Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation (les dents ne passent pas dans les fentes).
  function buildBin(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qx = W / 202;
    const qy = D / 312;
    const fh = H / 101;
    const k = SCENE_SIZE / Math.max(W, D, 2 * H + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // pas de retournement du patron : x et y gardent l'orientation du PDF, le bac se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const add = (n, pts, o = {}) => n.g.add(panel(P(n, pts), { only3d: true, noContour: true, ...o }));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT0 = /*CUT0*/;
    const CUT1 = /*CUT1*/;
    const CUT2 = /*CUT2*/;
    const CUT3 = /*CUT3*/;
    const CUT4 = /*CUT4*/;
    const FOLDS = /*FOLDS*/;

    // Pièces : fond (base), flancs L et R, parois d'extrémité T1 (avant) et B1 (fond du bac) avec leurs rabats T2 et B2, pattes d'angle
    const fl = { g: content, hx: 202, hy: 264.5, sx: qx, sz: qy };
    const L = node(fl, 101, 264.5, fh, qy);
    const Rw = node(fl, 303, 264.5, fh, qy);
    const T1 = node(fl, 202, 108.5, qx, fh);
    const T2 = node(T1, 202, 57.5, qx, fh);
    const B1 = node(fl, 202, 420.5, qx, fh);
    const B2 = node(B1, 202, 521.5, qx, fh);
    const TL = node(L, 75, 110, fh, qy);
    const TR = node(Rw, 329, 110, fh, qy);
    const BL = node(L, 50, 419.7, fh, qy);
    const BR = node(Rw, 354, 419.7, fh, qy);

    add(fl, R(101, 108.5, 303, 420.5), { part: 'front' }); // fentes : seul le trait de coupe est tracé, le fond reste plein (les dents repliées passent dessous, invisibles)
    add(L, [[101, 108.5], [51.5, 108.5], [50, 110], [0, 264], [0, 419], [1.5, 420.5], [101, 420.5]], { art: has('sideL'), up: '-x', part: 'side' });
    add(Rw, [[303, 108.5], [352.5, 108.5], [354, 110], [404, 264], [404, 419], [402.5, 420.5], [303, 420.5]], { art: has('sideR'), up: '+x', part: 'side' });
    add(T1, R(101, 57.5, 303, 108.5), { art: has('front'), part: 'front' });
    add(T2, [[102.5, 57.5], [102.5, 3.75], [142.5, 3.75], [144, 0], [180, 0], [181.5, 3.75], [222.5, 3.75], [224, 0], [260, 0], [261.5, 3.75], [301.5, 3.75], [301.5, 57.5]], { part: 'lid', inset: -5 });
    add(B1, R(101, 420.5, 303, 521.5), { art: has('back'), up: '+z', part: 'back' });
    add(B2, [[102.5, 521.5], [102.5, 625.25], [142.5, 625.25], [144, 629], [180, 629], [181.5, 625.25], [222.5, 625.25], [224, 629], [260, 629], [261.5, 625.25], [301.5, 625.25], [301.5, 521.5]], { part: 'lid', inset: -5 });
    add(TL, [[51.5, 110], [51.5, 29], [98, 29], [98, 110]], { part: 'lid', inset: 2 });
    add(TR, [[306, 110], [306, 29], [352.5, 29], [352.5, 110]], { part: 'lid', inset: 2 });
    add(BL, [[1.5, 419.7], [1.5, 500], [98, 500], [98, 419.7]], { part: 'lid', inset: 2 });
    add(BR, [[306, 419.7], [306, 500], [402.5, 500], [402.5, 419.7]], { part: 'lid', inset: 2 });

    // Patron 2D : coupes et plis du PDF, chaque tracé suivant la pièce qui le porte.
    const ownerOf = (x, y) => {
      if (x < 101) return y < 109.2 ? TL : y < 419.7 ? L : BL;
      if (x > 303) return y < 109.2 ? TR : y < 419.7 ? Rw : BR;
      if (y < 55) return T2;
      if (y < 108.7) return T1;
      if (y < 420.3) return fl;
      return y < 523 ? B1 : B2;
    };
    const cutOpenAt = (n, pts) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat);
      l.userData.innerContour = true;
      n.g.add(l);
    };
    const cutRun = (pts) => {
      let run = null;
      const flush = () => run && run.pts.length > 1 && cutOpenAt(run.n, run.pts);
      for (let i = 0; i + 1 < pts.length; i++) {
        const n = ownerOf((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
        if (!run || run.n !== n) {
          flush();
          run = { n, pts: [pts[i]] };
        }
        run.pts.push(pts[i + 1]);
      }
      flush();
    };
    // le contour passe d'une pièce à l'autre : on le coupe aux lignes de plis (colonnes x = 101 / 303, lignes y)
    const splitAt = (pts) => {
      const out = [];
      for (let i = 0; i + 1 < pts.length; i++) {
        out.push(pts[i]);
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const cuts = [];
        [55, 108.7, 109.2, 419.7, 420.3, 523].forEach((Y) => {
          if ((y0 - Y) * (y1 - Y) < 0) cuts.push((Y - y0) / (y1 - y0));
        });
        [101, 303].forEach((X) => {
          if ((x0 - X) * (x1 - X) < 0) cuts.push((X - x0) / (x1 - x0));
        });
        cuts.sort((a, b) => a - b).forEach((u) => out.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]));
      }
      out.push(pts[pts.length - 1]);
      return out;
    };
    cutRun(splitAt([...CUT0, CUT0[0]]));
    [CUT1, CUT2, CUT3, CUT4].forEach((c) => cutRun(c));
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // les traits suivent le décalage (inset) de la pièce qui les porte
    new Map([[T2, -5], [B2, -5], [TL, 2], [TR, 2], [BL, 2], [BR, 2]]).forEach((ins, nd) => nd.g.children.forEach((o) => o.isLine && (o.position.y += ins * 0.006)));
    // montée, seuls les contours de coupe (noir) des faces extérieures restent tracés ; plis et rabats repliés disparaissent
    const hidden = [T2, B2, TL, TR, BL, BR].map((nd) => nd.g);
    content.traverse((o) => {
      // montés, les plis (pointillés bleus) ne se voient plus ; seuls les contours de coupe des faces extérieures restent tracés
      if (o.isLine && o.userData.fold) o.userData.cutKeep = true;
      else if (o.isLine && o.userData.innerContour) o.userData[hidden.includes(o.parent) ? 'cutKeep' : 'cutAlways'] = true;
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre noté : 1 et 2 les deux flancs en même temps ; 3 et 4 ensuite les quatre pattes d'angle en même temps ;
      // 5 les parois d'extrémité ; 6 les rabats doubles
      L.g.rotation.z = -step(0.05, 0.28);
      Rw.g.rotation.z = step(0.05, 0.28);
      TL.g.rotation.x = step(0.32, 0.46);
      BL.g.rotation.x = -step(0.32, 0.46);
      TR.g.rotation.x = step(0.32, 0.46);
      BR.g.rotation.x = -step(0.32, 0.46);
      T1.g.rotation.x = step(0.5, 0.66);
      B1.g.rotation.x = -step(0.5, 0.66);
      T2.g.rotation.x = step(0.7, 0.88, Math.PI);
      B2.g.rotation.x = -step(0.7, 0.88, Math.PI);
      // repliés, les rabats (57,5 mm) ne dépassent pas de la paroi (51 mm) : ils ne ressortent pas sous le fond
      T2.g.scale.z = 1 - (6.5 / 57.5) * phase(t, 0.7, 0.88);
      B2.g.scale.z = 1 - (6.5 / 57.5) * phase(t, 0.7, 0.88);
    }

    const yDim = -(264.5 * qy + 30);
    // le patron est posé tête-bêche (demi-tour autour de la verticale, une fois pour toutes, sans animation) : la paroi basse,
    // qui est la face avant, est ainsi tournée vers la caméra, sans que la vue ni le bac ne tournent pendant le pliage
    const res = finish(content, k, fold, Q_FLAT, [
      ['A', [-W / 2, yDim], [W / 2, yDim], W],
      ['B', [212 * qx + 30, -D / 2], [212 * qx + 30, D / 2], D],
      ['H', [W / 2 + 10, yDim], [W / 2 + 10 + H, yDim], H],
    ], { pin: true, noFlip: true, lowLift: true });
    res.group.rotation.y = Math.PI;
    return res;
  }

