  // ---------- Porte-gobelets à poignée centrale (modèle 171210, PDF source et vidéos) : carton ondulé E, 1,5 mm ----------
  // Bande unique de 250 mm : [poignée + cloison centrale A][fond A][paroi A][dessus avec 4 trous][paroi B][fond B][cloison centrale B + poignée].
  // Les parois se rabattent sous le dessus, les deux demi-fonds se rejoignent au centre, les deux cloisons se dressent dos à dos au
  // centre du fond et leurs languettes en U (poignée) sortent par la fente du dessus. Les quatre volets du milieu du dessus se
  // rabattent vers le bas et forment les cloisons d'extrémité de la cuvette centrale.
  // Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation (la fente de 3 mm du dessus n'est pas découpée en 3D).
  function buildCups(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qa = W / 250;
    const qb = D / 152;
    const fh = H / 62;
    const k = SCENE_SIZE / Math.max(W, D, 2 * H + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // pas de retournement du patron : le dessus reste visible pendant le pliage (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const add = (n, pts, o = {}) => n.g.add(panel(P(n, pts), { only3d: true, ...o }));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT0 = /*CUT0*/;
    const CUT1 = /*CUT1*/;
    const CUT2 = /*CUT2*/;
    const CUT3 = /*CUT3*/;
    const CUT4 = /*CUT4*/;
    const CUT5 = /*CUT5*/;
    const CUT6 = /*CUT6*/;
    const CUT7 = /*CUT7*/;
    const CUT8 = /*CUT8*/;
    const CUT9 = /*CUT9*/;
    const FOLDS = /*FOLDS*/;

    // Dessus (base, ancrée) ; parois sous le dessus ; demi-fonds ; cloisons centrales (avec la languette de poignée)
    const deck = { g: content, hx: 125, hy: 336, sx: qa, sz: qb };
    const w1 = node(deck, 125, 260, qa, fh);
    const f1 = node(w1, 125, 198, qa, qb);
    const p1 = node(f1, 125, 122.5, qa, fh);
    const w2 = node(deck, 125, 412, qa, fh);
    const f2 = node(w2, 125, 474, qa, qb);
    const p2 = node(f2, 125, 549.5, qa, fh);
    // volets du milieu du dessus : charnières à x = 76 et x = 174
    const flapNode = (hx) => node(deck, hx, 336, fh, qb);
    const vLa = flapNode(76);
    const vLb = flapNode(76);
    const vRa = flapNode(174);
    const vRb = flapNode(174);

    const idx = (x, y) => CUT0.findIndex((p) => p[0] === x && p[1] === y);
    const topTab = [...CUT0.slice(0, idx(250, 62) + 1), [250, 122.5]];
    const botTab = [[250, 549.5], ...CUT0.slice(idx(250, 610), idx(0, 610) + 1), [0, 549.5]];
    add(deck, R(0, 260, 76, 412), { art: has('front'), part: 'front', polyHoles: [P(deck, CUT6), P(deck, CUT7)], noContour: true });
    add(deck, R(174, 260, 250, 412), { art: has('front'), part: 'front', polyHoles: [P(deck, CUT8), P(deck, CUT9)], noContour: true });
    add(w1, R(0, 198, 250, 260), { art: has('sideL'), part: 'side', noContour: true });
    add(f1, R(0, 122.5, 250, 198), { part: 'lid', inset: 1, noContour: true });
    add(p1, topTab, { part: 'cloison', noContour: true, polyHoles: [P(p1, CUT4)] });
    add(w2, R(0, 412, 250, 474), { art: has('sideR'), part: 'side', noContour: true });
    add(f2, R(0, 474, 250, 549.5), { part: 'lid', inset: 1, noContour: true });
    add(p2, botTab, { part: 'cloison', noContour: true, polyHoles: [P(p2, CUT5)] });
    add(vLa, R(76, 261, 125, 336), { part: 'cloison', inset: 1, noContour: true });
    add(vLb, R(76, 336, 125, 411), { part: 'cloison', inset: 1, noContour: true });
    add(vRa, R(125, 261, 174, 336), { part: 'cloison', inset: 1, noContour: true });
    add(vRb, R(125, 336, 174, 411), { part: 'cloison', inset: 1, noContour: true });

    // Patron 2D : coupes (contour, fentes, trous) et plis du PDF, chaque tracé suivant la pièce qui le porte.
    const ownerOf = (x, y) => {
      if (y < 122.5) return p1;
      if (y < 198) return f1;
      if (y < 260) return w1;
      if (y < 412) {
        if (x < 76 || x > 174) return deck;
        const up = y < 336;
        return x <= 125 ? (up ? vLa : vLb) : up ? vRa : vRb;
      }
      if (y < 474) return w2;
      if (y < 549.5) return f2;
      return p2;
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
    // le contour passe d'une pièce à l'autre aux plis : on le découpe aux ordonnées des plis horizontaux
    const splitY = (pts) => {
      const out = [];
      for (let i = 0; i + 1 < pts.length; i++) {
        out.push(pts[i]);
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        (y1 > y0 ? [122.5, 198, 260, 412, 474, 549.5] : [549.5, 474, 412, 260, 198, 122.5]).forEach((Y) => {
          if ((y0 - Y) * (y1 - Y) < 0) out.push([x0 + ((x1 - x0) * (Y - y0)) / (y1 - y0), Y]);
        });
      }
      out.push(pts[pts.length - 1]);
      return out;
    };
    cutRun(splitY(CUT0));
    // certaines coupes du dessus traversent plusieurs pièces (volets, extrémités) : on les coupe à x = 76, 125 et 174
    const splitX = (pts) => {
      const out = [];
      for (let i = 0; i + 1 < pts.length; i++) {
        out.push(pts[i]);
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        (x1 > x0 ? [76, 125, 174] : [174, 125, 76]).forEach((X) => {
          if ((x0 - X) * (x1 - X) < 0) out.push([X, y0 + ((y1 - y0) * (X - x0)) / (x1 - x0)]);
        });
      }
      out.push(pts[pts.length - 1]);
      return out;
    };
    [CUT1, CUT2, CUT3].forEach((c) => cutRun(splitX(c)));
    [CUT4, CUT5, CUT6, CUT7, CUT8, CUT9].forEach((c) => cutRun(c));
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // traits de coupe et plis : ils restent tracés pendant le pliage (masqués une fois la boîte montée)
    content.traverse((o) => {
      if (o.isLine && o.userData.innerContour) o.userData.cutAlways = true;
      else if (o.isLine && o.userData.fold) o.userData.cutKeep = true;
    });

    // montées, les deux cloisons centrales sont superposées : on ne garde que le contour de l'une (sinon il paraît doublé)
    const p2Cuts = [];
    p2.g.traverse((o) => o.userData.cutAlways && p2Cuts.push(o));
    // à plat les demi-fonds font 75,5 mm (PDF) ; montés, les deux cloisons centrales doivent être collées : 0,5 mm de plus chacune
    const p1z = p1.g.position.z;
    const p2z = p2.g.position.z;
    function fold(t) {
      const step = (a, b) => (Math.PI / 2) * phase(t, a, b);
      p2Cuts.forEach((l) => (l.visible = t < 0.7));
      p1.g.position.z = p1z - 0.5 * qb * k * phase(t, 0.3, 0.5);
      p2.g.position.z = p2z + 0.5 * qb * k * phase(t, 0.3, 0.5);
      // parois, puis demi-fonds, puis cloisons centrales (dos à dos) ; enfin les volets du milieu du dessus
      w1.g.rotation.x = -step(0.05, 0.3);
      w2.g.rotation.x = step(0.05, 0.3);
      f1.g.rotation.x = -step(0.3, 0.5);
      f2.g.rotation.x = step(0.3, 0.5);
      p1.g.rotation.x = -step(0.5, 0.7);
      p2.g.rotation.x = step(0.5, 0.7);
      vLa.g.rotation.z = -step(0.74, 0.92);
      vLb.g.rotation.z = -step(0.74, 0.92);
      vRa.g.rotation.z = step(0.74, 0.92);
      vRb.g.rotation.z = step(0.74, 0.92);
    }

    const zTop = -(76 * qb + 62 * fh + 75.5 * qb + 122.5 * fh);
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-125 * qa, zTop - 22], [125 * qa, zTop - 22], W],
      ['B', [125 * qa + 28, -76 * qb], [125 * qa + 28, 76 * qb], D],
      ['H', [125 * qa + 28, 76 * qb], [125 * qa + 28, 76 * qb + 62 * fh], H],
    ], { pin: true, noFlip: true, lowLift: true });
  }

