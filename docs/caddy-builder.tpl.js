  // ---------- Panier à cloisons croisées (modèle 120221, PDF source et vidéos) : carton ondulé E, 1,5 mm ----------
  // Bande unique : [patte de collage][paroi A][paroi B][paroi C][paroi D], 100 mm de haut. Sous chaque paroi pendent deux panneaux
  // séparés par des doubles plis : le 1er (150 mm) se rabat à l'intérieur et forme le fond (les quatre se rejoignent au centre), le 2e se
  // redresse au centre : grand panneau à poignée ovale (parois A et C, dos à dos) et petite cloison à encoche (parois B et D) ; les fentes
  // des deux jeux de cloisons s'emboîtent en croix.
  // Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation (les fentes d'emboîtement ne sont pas découpées en 3D).
  function buildCaddy(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qa = W / 300;
    const qb = D / 300;
    const fh = H / 100;
    const k = SCENE_SIZE / Math.max(W, D, 2 * H + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = -1; // patron affiché en miroir (côté imprimé en haut), comme les autres boîtes
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const add = (n, pts, o = {}) => n.g.add(panel(P(n, pts), { only3d: true, ...o }));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT0 = /*CUT0*/;
    const CUT1 = /*CUT1*/;
    const CUT2 = /*CUT2*/;
    const CUT3 = /*CUT3*/;
    const CUT4 = /*CUT4*/;
    const FOLDS = /*FOLDS*/;

    // Parois : la paroi B (avant) au centre ; A et la patte de collage à gauche du PDF, C et D à droite.
    const wB = { g: content, hx: 495, hy: 50, sx: qa, sz: fh };
    const wA = node(wB, 345, 50, qb, fh);
    const gl = node(wA, 45, 50, qb, fh);
    const wC = node(wB, 645, 50, qb, fh);
    const wD = node(wC, 945, 50, qa, fh);
    const walls = [
      { n: wA, x0: 45, x1: 345, handle: true, a: 'sideL', szP1: qa },
      { n: wB, x0: 345, x1: 645, handle: false, a: 'front', szP1: qb },
      { n: wC, x0: 645, x1: 945, handle: true, a: 'sideR', szP1: qa },
      { n: wD, x0: 945, x1: 1244, handle: false, a: 'back', szP1: qb },
    ];
    add(gl, [[45, 0], [45, 100], [0, 87.94], [0, 12.06]], { part: 'glue', inset: 1, noContour: true });
    const stadium = (cx) => {
      const pts = [];
      for (let i = 0; i <= 12; i++) pts.push([cx + 40 + 20 * Math.sin((i / 12) * Math.PI), 399.5 - 20 * Math.cos((i / 12) * Math.PI)]);
      for (let i = 0; i <= 12; i++) pts.push([cx - 40 - 20 * Math.sin((i / 12) * Math.PI), 399.5 + 20 * Math.cos((i / 12) * Math.PI)]);
      return pts;
    };
    const p1s = [];
    const p2s = [];
    walls.forEach((w, i) => {
      const xl = w.x0 + 1.5;
      const xr = (i === 3 ? 1242.5 : w.x1 - 1.5);
      const cx = (w.x0 + w.x1) / 2;
      add(w.n, R(w.x0, 0, w.x1, 100), { art: has(w.a), part: i === 1 ? 'front' : 'side' });
      // 1er panneau : fond (se rabat vers l'intérieur) ; 2e panneau : cloison (se redresse au centre)
      const p1 = node(w.n, cx, 100.5, w.n.sx, w.szP1);
      add(p1, R(xl, 100.5, xr, 250), { part: 'lid', inset: i % 2 ? 2 : 1, noContour: true });
      const p2 = node(p1, cx, 250, w.n.sx, fh);
      if (w.handle) {
        const r = 20;
        const arc = (ox, oy, a0) => Array.from({ length: 5 }, (_, j) => [ox + r * Math.cos(a0 + (j / 4) * (Math.PI / 2)), oy + r * Math.sin(a0 + (j / 4) * (Math.PI / 2))]);
        const pts = [[xl, 250], [xr, 250], [xr, 429.5], ...arc(xr - r, 429.5, 0), ...arc(xl + r, 429.5, Math.PI / 2), [xl, 429.5]];
        add(p2, pts, { part: 'cloison', inset: 0, noContour: true, polyHoles: [P(p2, stadium(cx))] });
      } else {
        const dx = xl - 346.5;
        const pts = [[xl, 250], [xr, 250], [xr, 349], [510 + dx, 349], [497 + dx, 336], [497 + dx, 298], [493 + dx, 298], [493 + dx, 336], [480 + dx, 349], [xl, 349]];
        add(p2, pts, { part: 'cloison', inset: 0, noContour: true });
      }
      p1s.push(p1);
      p2s.push(p2);
    });

    // Patron 2D : coupes (contour, fentes) et plis du PDF, chaque tracé suivant la pièce qui le porte.
    const ownerOf = (x, y) => {
      if (x < 45) return gl;
      const i = x < 345 ? 0 : x < 645 ? 1 : x < 945 ? 2 : 3;
      return y < 100.6 ? walls[i].n : y < 250 ? p1s[i] : p2s[i];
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
    // les fentes traversent les deux panneaux : on les coupe au pli (y = 250)
    const splitY = (pts) => {
      const out = [];
      for (let i = 0; i + 1 < pts.length; i++) {
        out.push(pts[i]);
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        [100.5, 250].forEach((Y) => {
          if ((y0 - Y) * (y1 - Y) < 0) out.push([x0 + ((x1 - x0) * (Y - y0)) / (y1 - y0), Y]);
        });
      }
      out.push(pts[pts.length - 1]);
      return out;
    };
    cutRun(CUT0);
    cutRun(splitY(CUT1));
    cutRun(splitY(CUT2));
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });

    content.traverse((o) => {
      if (o.isLine && (o.userData.innerContour || o.userData.fold)) o.userData.cutKeep = true;
    });

    function fold(t) {
      const body = (Math.PI / 2) * phase(t, 0.05, 0.4);
      const step = (x, y) => (Math.PI / 2) * phase(t, x, y);
      wA.g.rotation.z = body;
      gl.g.rotation.z = body;
      wC.g.rotation.z = -body;
      wD.g.rotation.z = -body;
      [0, 2].forEach((i) => (p1s[i].g.rotation.x = -step(0.42, 0.55)));
      [1, 3].forEach((i) => (p1s[i].g.rotation.x = -step(0.69, 0.81)));
      [0, 2].forEach((i) => (p2s[i].g.rotation.x = -step(0.55, 0.67)));
      [1, 3].forEach((i) => (p2s[i].g.rotation.x = -step(0.81, 0.93)));
    }

    const yDim = -(50 * fh + 25);
    return finish(content, k, fold, Q_STANDING, [
      ['A', [-W / 2, yDim], [W / 2, yDim], W],
      ['B', [W / 2, yDim], [W / 2 + D, yDim], D],
      ['H', [W / 2 + D + 45 * qb + 25, -H / 2], [W / 2 + D + 45 * qb + 25, H / 2], H],
    ]);
  }

