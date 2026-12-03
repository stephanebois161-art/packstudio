  // ---------- Bac ouvert à échancrure (modèle 171050, PDF source et vidéos) : kraft, 0,5 mm ----------
  // Bande unique : [patte de collage][A long 200,6][B court 150,6][C long à échancrure][D court], 100,8 mm de haut. Sous chaque paroi pend
  // un rabat de fond : les quatre rabats se replient à plat à l'intérieur et forment le fond ; la paroi C porte une échancrure arrondie.
  // Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation (les rabats ne s'emboîtent pas).
  function buildTray2(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qa = W / 200.6;
    const qb = D / 150.6;
    const fh = H / 100.8;
    const k = SCENE_SIZE / Math.max(W, D, 2 * H + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = -1; // patron affiché en miroir (côté imprimé en haut), comme les autres boîtes
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const add = (n, pts, o = {}) => n.g.add(panel(P(n, pts), { only3d: true, noContour: true, ...o }));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT0 = /*CUT0*/;
    const FOLDS = /*FOLDS*/;
    const at = (x, y) => CUT0.findIndex((p) => p[0] === x && p[1] === y);

    // Parois : B (court) au centre ; A et la patte de collage à gauche du PDF, C et D à droite.
    const wB = { g: content, hx: 310.9, hy: 50.4, sx: qb, sz: fh };
    const wA = node(wB, 235.6, 50.4, qa, fh);
    const gl = node(wA, 35, 50.4, 1, fh);
    const wC = node(wB, 386.2, 50.4, qa, fh);
    const wD = node(wC, 586.8, 50.4, qb, fh);
    const f1 = node(wA, 135, 100.8, qa, qb);
    const f2 = node(wB, 310.9, 100.8, qb, qa);
    const f3 = node(wC, 486.5, 100.8, qa, qb);
    const f4 = node(wD, 661.8, 100.8, qb, qa);

    // contours des rabats de fond et de l'échancrure : points du contour du PDF
    const sl = (x0, y0, x1, y1) => CUT0.slice(at(x0, y0), at(x1, y1) + 1);
    const scoop = sl(413.77, 0, 559.23, 0);
    add(wA, R(35, 0, 235.6, 100.8), { art: has('back'), part: 'back' });
    add(gl, [[35, 0], [35, 100.8], [0, 91.42], [0, 9.38]], { part: 'glue', inset: 4 });
    add(wB, R(235.6, 0, 386.2, 100.8), { art: has('sideL'), part: 'side' });
    add(wC, [[386.2, 100.8], [386.2, 0], ...scoop, [586.8, 0], [586.8, 100.8]], { art: has('front'), part: 'front' });
    add(wD, R(586.8, 0, 736.9, 100.8), { art: has('sideR'), part: 'side' });
    add(f1, [[35, 100.8], ...sl(235.45, 100.8, 102, 176.1)], { part: 'lid', inset: 2 });
    add(f2, [[235.6, 100.8], ...sl(386.05, 100.8, 235.85, 194.55), [235.85, 100.8]], { part: 'lid', inset: 1 });
    add(f3, [[386.2, 100.8], [586.8, 100.8], ...sl(586.55, 206.1, 386.45, 206.1)], { part: 'lid', inset: 3 });
    add(f4, [[586.8, 100.8], [736.9, 100.8], ...sl(736.9, 194.55, 586.95, 100.8)], { part: 'lid', inset: 1 });

    // Patron 2D : coupes et plis du PDF, chaque tracé suivant la pièce qui le porte.
    const ownerOf = (x, y) => {
      if (y > 100.9) return x < 235.6 ? f1 : x < 386.2 ? f2 : x < 586.8 ? f3 : f4;
      if (x <= 35.1) return gl;
      return x < 235.6 ? wA : x < 386.2 ? wB : x < 586.8 ? wC : wD;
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
    // le contour passe d'une pièce à l'autre : on le coupe à la ligne des plis (y = 100,8) et aux colonnes des parois
    const splitAt = (pts) => {
      const out = [];
      for (let i = 0; i + 1 < pts.length; i++) {
        out.push(pts[i]);
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const cuts = [];
        if ((y0 - 100.8) * (y1 - 100.8) < 0) cuts.push((100.8 - y0) / (y1 - y0));
        [35, 235.6, 386.2, 586.8].forEach((X) => {
          if ((x0 - X) * (x1 - X) < 0) cuts.push((X - x0) / (x1 - x0));
        });
        cuts.sort((a, b) => a - b).forEach((u) => out.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]));
      }
      out.push(pts[pts.length - 1]);
      return out;
    };
    cutRun(splitAt([...CUT0, CUT0[0]]));
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2 - 0.1);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // les traits suivent le décalage (inset) de la pièce qui les porte
    new Map([[gl, 4], [f1, 2], [f2, 1], [f3, 3], [f4, 1]]).forEach((ins, nd) => nd.g.children.forEach((o) => o.isLine && (o.position.y += ins * 0.006)));
    // montée, coupes (noir) et plis (bleu) restent tracés sur la face imprimée ; ceux des rabats repliés à l'intérieur disparaissent
    const hidden = [gl, f1, f2, f3, f4].map((nd) => nd.g);
    content.traverse((o) => {
      if (o.isLine && (o.userData.innerContour || o.userData.fold)) o.userData[hidden.includes(o.parent) ? 'cutKeep' : 'cutAlways'] = true;
    });

    function fold(t) {
      const body = (Math.PI / 2) * phase(t, 0.05, 0.4);
      const step = (a, b) => (Math.PI / 2) * phase(t, a, b);
      wA.g.rotation.z = body;
      gl.g.rotation.z = body;
      wC.g.rotation.z = -body;
      wD.g.rotation.z = -body;
      // rabats de fond : les courts (B, D) d'abord, puis les longs (A, C) par-dessus
      f2.g.rotation.x = -step(0.44, 0.58);
      f4.g.rotation.x = -step(0.44, 0.58);
      f1.g.rotation.x = -step(0.62, 0.78);
      f3.g.rotation.x = -step(0.62, 0.78);
    }

    const yDim = -(50.4 * fh + 25);
    return finish(content, k, fold, Q_STANDING, [
      ['A', [-W / 2, yDim], [W / 2, yDim], W],
      ['B', [W / 2, yDim], [W / 2 + D, yDim], D],
      ['H', [W / 2 + D + 50, -H / 2], [W / 2 + D + 50, H / 2], H],
    ]);
  }

