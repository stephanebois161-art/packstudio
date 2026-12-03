  // ---------- Bac à dossier haut (modèle 170311, PDF source et vidéos) : carton ondulé E, 1,5 mm ----------
  // Fond 207 × 241 mm ; paroi avant échancrée et paroi arrière prolongée par un dossier à double pli (P1, P2, languette) ;
  // deux flancs à double épaisseur (dents glissées dans les fentes du fond) ; quatre pattes d'angle repliées vers l'intérieur.
  // Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation (dents et languette ne s'emboîtent pas vraiment).
  function buildRack(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qx = W / 204;
    const qy = D / 241;
    const fh = H / 131;
    const k = SCENE_SIZE / Math.max(W, D, 2 * H + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // pas de retournement : le patron se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const add = (n, pts, o = {}) => n.g.add(panel(P(n, pts), { only3d: true, noContour: true, ...o }));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT0 = /*CUT0*/;
    const CUT1 = /*CUT1*/;
    const CUT2 = /*CUT2*/;
    const CUT3 = /*CUT3*/;
    const CUT4 = /*CUT4*/;
    const CUT5 = /*CUT5*/;
    const FOLDS = /*FOLDS*/;

    // échancrure de la paroi avant : points du contour du PDF entre (440,91 ; 872,75) et (299,59 ; 872,75)
    const near = (p, x, y) => Math.abs(p[0] - x) < 0.05 && Math.abs(p[1] - y) < 0.05;
    const iA = CUT0.findIndex((p) => near(p, 440.91, 872.75));
    const iB = CUT0.findIndex((p) => near(p, 299.59, 872.75));
    const notch = CUT0.slice(iA, iB + 1);

    // languette en U (poignée) : découpée dans le dossier P1, elle prolonge le rabat P2 au-delà du pli
    const under = CUT1.filter((p) => p[1] > 248.9);
    const tongue = [[308.25, 248.85], ...under, [432.25, 248.85]];

    // Pièces : fond, parois avant (Fw) et arrière (Bk), dossier (P1, P2, languette Tb), flancs (L, Rw) et leurs rabats (LO, RO), pattes d'angle
    const fl = { g: content, hx: 370.25, hy: 621.25, sx: qx, sz: qy };
    const Bk = node(fl, 370.25, 500.75, qx, fh);
    const Fw = node(fl, 370.25, 741.75, qx, fh);
    const P1 = node(Bk, 370.25, 368.25, qx, fh);
    const P2 = node(P1, 370.25, 248.85, qx, fh);
    const Tb = node(P2, 370.25, 129.5, qx, fh);
    const L = node(fl, 266.75, 621.25, fh, qy);
    const LO = node(L, 135.75, 621.25, fh, qy);
    const Rw = node(fl, 473.75, 621.25, fh, qy);
    const RO = node(Rw, 604.75, 621.25, fh, qy);
    const SBL = node(Bk, 268.25, 434.5, qy, fh);
    const SBR = node(Bk, 472.25, 434.5, qy, fh);
    const SFL = node(Fw, 268.25, 807.25, qy, fh);
    const SFR = node(Fw, 472.25, 807.25, qy, fh);

    add(fl, R(266.75, 500.75, 473.75, 741.75), { part: 'front' }); // fentes : seul le trait de coupe est tracé
    add(Bk, R(268.25, 368.25, 472.25, 500.75), { art: has('back'), part: 'back' });
    add(P1, R(268.25, 248.85, 472.25, 368.25), { art: has('back'), part: 'back', polyHoles: [P(P1, [[308.25, 249.6], ...under, [432.25, 249.6]])] });
    add(P2, [[268.25, 129.5], [472.25, 129.5], [472.25, 248.85], [432.25, 248.85], ...under.slice().reverse(), [308.25, 248.85], [268.25, 248.85]], { part: 'lid', inset: -2, lining: true });
    add(Tb, [[268.25, 129.5], [272, 125.75], [272, 12.95], [275.79, 3.79], [284.95, 0], [455.55, 0], [464.71, 3.79], [468.5, 12.95], [468.5, 125.75], [472.25, 129.5]], { part: 'lid', inset: -4, lining: true });
    add(Fw, [[268.25, 741.75], [472.25, 741.75], [472.25, 872.75], ...notch, [268.25, 872.75]], { art: has('front'), up: '+z', part: 'front' });
    add(L, R(135.75, 500.75, 266.75, 741.75), { art: has('sideL'), up: '-x', part: 'side' });
    add(LO, [[3.75, 502.25], [135.75, 502.25], [135.75, 740.25], [3.75, 740.25], [3.75, 693.25], [0, 691.75], [0, 646.75], [3.75, 645.25], [3.75, 597.25], [0, 595.75], [0, 550.75], [3.75, 549.25]], { part: 'lid', inset: -4, lining: true });
    add(Rw, R(473.75, 500.75, 604.75, 741.75), { art: has('sideR'), up: '+x', part: 'side' });
    add(RO, [[604.75, 502.25], [736.75, 502.25], [736.75, 549.25], [740.5, 550.75], [740.5, 595.75], [736.75, 597.25], [736.75, 645.25], [740.5, 646.75], [740.5, 691.75], [736.75, 693.25], [736.75, 740.25], [604.75, 740.25]], { part: 'lid', inset: -4, lining: true });
    add(SBL, [[268.25, 369.75], [266.75, 371.25], [188.25, 371.25], [188.25, 497.75], [266.75, 497.75], [268.25, 499.25]], { part: 'lid', inset: 2 });
    add(SBR, [[472.25, 369.75], [473.75, 371.25], [552.25, 371.25], [552.25, 497.75], [473.75, 497.75], [472.25, 499.25]], { part: 'lid', inset: 2 });
    add(SFL, [[268.25, 743.25], [266.75, 744.75], [188.25, 744.75], [188.25, 871.25], [266.75, 871.25], [268.25, 872.75]], { part: 'lid', inset: 2 });
    add(SFR, [[472.25, 743.25], [473.75, 744.75], [552.25, 744.75], [552.25, 871.25], [473.75, 871.25], [472.25, 872.75]], { part: 'lid', inset: 2 });

    // le trou de P1 n'a pas de contour propre : le trait de coupe en U vient du PDF
    P1.g.traverse((o) => o.isLineLoop && o.parent.remove(o));

    // Patron 2D : coupes et plis du PDF, chaque tracé suivant la pièce qui le porte.
    const ownerOf = (x, y) => {
      if (y < 500.3) {
        if (x < 268) return SBL;
        if (x > 472.5) return SBR;
        if (y < 129.2) return Tb;
        if (y < 248.85) return P2;
        if (y < 368.2) return P1;
        return Bk;
      }
      if (y < 742.2) {
        if (x < 266.6) return x < 135.7 ? LO : L;
        if (x > 473.9) return x > 606.3 ? RO : Rw;
        return fl;
      }
      if (x < 268) return SFL;
      if (x > 472.5) return SFR;
      return Fw;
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
    // le contour passe d'une pièce à l'autre : on le coupe aux lignes de plis
    const splitAt = (pts) => {
      const out = [];
      for (let i = 0; i + 1 < pts.length; i++) {
        out.push(pts[i]);
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const cuts = [];
        [129.2, 248.85, 368.2, 500.3, 742.2].forEach((Y) => {
          if ((y0 - Y) * (y1 - Y) < 0) cuts.push((Y - y0) / (y1 - y0));
        });
        [135.7, 266.6, 268, 472.5, 473.9, 606.3].forEach((X) => {
          if ((x0 - X) * (x1 - X) < 0) cuts.push((X - x0) / (x1 - x0));
        });
        cuts.sort((a, b) => a - b).forEach((u) => out.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]));
      }
      out.push(pts[pts.length - 1]);
      return out;
    };
    cutRun(splitAt([...CUT0, CUT0[0]]));
    [CUT1, CUT2, CUT3, CUT4, CUT5].forEach((c) => cutRun(c));
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // les traits suivent le décalage (inset) de la pièce qui les porte
    new Map([[P2, -2], [Tb, -4], [LO, -4], [RO, -4], [SBL, 2], [SBR, 2], [SFL, 2], [SFR, 2]]).forEach((ins, nd) => nd.g.children.forEach((o) => o.isLine && (o.position.y += ins * 0.006)));
    // montée, seuls les contours de coupe (noir) des faces extérieures restent tracés ; plis et pièces repliées disparaissent
    const hidden = [P2, Tb, LO, RO, SBL, SBR, SFL, SFR].map((nd) => nd.g);
    content.traverse((o) => {
      if (o.isLine && o.userData.fold) o.userData.cutKeep = true;
      else if (o.isLine && o.userData.innerContour) o.userData[hidden.includes(o.parent) ? 'cutKeep' : 'cutAlways'] = true;
    });

    // les traits d'une pièce disparaissent dès qu'elle est recouverte (sinon ils transparaissent à travers la pièce qui la couvre)
    const gone = new Map([[SBL, 0.5], [SBR, 0.5], [SFL, 0.5], [SFR, 0.5], [LO, 0.62], [RO, 0.62], [P2, 0.8], [Tb, 0.8], [fl, 0.6], [L, 0.58], [Rw, 0.58], [Bk, 0.9], [Fw, 0.9], [P1, 0.9]]);
    content.traverse((o) => o.isLine && o.userData.cutKeep && (o.userData.hideAfter = gone.get([...gone.keys()].find((nd) => nd.g === o.parent)) ?? 1));

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // d'après la vidéo : parois avant et arrière, pattes d'angle, flancs, rabats des flancs, puis le dossier se replie en double
      Bk.g.rotation.x = step(0.04, 0.2);
      Fw.g.rotation.x = -step(0.04, 0.2);
      SBL.g.rotation.z = -step(0.22, 0.34);
      SBR.g.rotation.z = step(0.22, 0.34);
      SFL.g.rotation.z = -step(0.22, 0.34);
      SFR.g.rotation.z = step(0.22, 0.34);
      L.g.rotation.z = -step(0.38, 0.54);
      Rw.g.rotation.z = step(0.38, 0.54);
      LO.g.rotation.z = -step(0.56, 0.68, Math.PI);
      RO.g.rotation.z = step(0.56, 0.68, Math.PI);
      P2.g.rotation.x = step(0.72, 0.88, Math.PI);
      // la languette du haut reste dans le prolongement du rabat et pend à l'intérieur : rien ne dépasse du dossier sauf la languette en U
    }

    const yDim = -(621.25 * qy + 30);
    const res = finish(content, k, fold, Q_FLAT, [
      ['A', [-W / 2, yDim], [W / 2, yDim], W],
      ['B', [366.5 * qx + 30, -D / 2], [366.5 * qx + 30, D / 2], D],
      ['H', [W / 2 + 10, yDim], [W / 2 + 10 + H, yDim], H],
    ], { pin: true, noFlip: true, lowLift: true });
    return res;
  }

