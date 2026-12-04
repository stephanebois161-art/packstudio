  // ---------- Présentoir à cloison centrale et flancs inclinés (modèle 170110, PDF source et vidéos) : carton ondulé ----------
  // Fond 302 × 209,5 mm ; dos haut (pli double à 180°) ; deux flancs inclinés rattachés au dos ; chacun se prolonge par un volet
  // qui se couche sur le fond puis par une pièce qui se dresse au centre : les deux pièces forment la cloison centrale à double épaisseur.
  // Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation (dents et fentes ne s'emboîtent pas vraiment).
  function buildDivider(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qx = W / 302;
    const qd = D / 209.5;
    const qh = H / 230;
    const k = SCENE_SIZE / Math.max(W, D, 2 * H + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde l'orientation du PDF et se plie sur place (voir finish, noFlip)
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

    // Pièces : fond (fl), dos (Bk) prolongé par P2a et P2b (replié sur P2a), languettes du haut (Tb), paroi avant (Fw),
    // flancs (UL, UR) avec leur oreille (EL, ER), volets couchés sur le fond (ML, MR) et pièces de cloison dressées (LL, LR)
    const fl = { g: content, hx: 358, hy: 561.75, sx: qx, sz: qd };
    const Bk = node(fl, 358, 457, qx, qh);
    const P2a = node(Bk, 358, 303.5, qx, qh);
    const P2b = node(P2a, 358, 226.75, qx, qh);
    const Tb = node(P2b, 358, 150.5, qx, qh);
    const Fw = node(fl, 358, 615.5, qx, qh);
    const F7 = node(Fw, 358, 666.5, qx, qh);
    const UL = node(Bk, 207, 380, qd, qh);
    const UR = node(Bk, 509, 380, qd, qh);
    const EL = node(UL, 50, 430, qd, qh);
    const ER = node(UR, 666, 430, qd, qh);
    const ML = node(UL, 128, 456, qd, (qx * 151) / 150.5); // 151 mm de chaque côté : les deux pièces de cloison se touchent au centre
    const MR = node(UR, 587, 456, qd, (qx * 151) / 150.5);
    const LL = node(ML, 128, 606.5, qd, qh);
    const LR = node(MR, 587, 606.5, qd, qh);
    const ELL = node(LL, 50, 630, qd, qh);
    const ELR = node(LR, 666, 630, qd, qh);

    // la partie basse de la paroi avant : bord du PDF entre les dents (extrait du contour)
    const front = [[207, 666.5], [509, 666.5], [507.5, 671.5], [507.5, 720.25], [458.5, 720.25], [457, 724], [410, 724], [408.5, 720.25], [360.5, 720.25], [355.5, 720.25], [307.5, 720.25], [306, 724], [259, 724], [257.5, 720.25], [208.5, 720.25], [208.5, 671.5]];
    add(fl, R(207, 457, 509, 615.5), { part: 'front' }); // les fentes ne sont tracées qu'en trait de coupe
    add(Bk, R(207, 303.5, 509, 457), { art: has('back'), part: 'back' });
    add(P2a, R(207, 226.75, 509, 303.5), { art: has('back'), part: 'back' });
    add(P2b, R(207, 150.5, 509, 226.75), { part: 'lid', inset: -2, lining: true });
    add(Tb, [[208.5, 150.5], [208.5, 5], [209.96, 1.46], [213.5, 0], [350.5, 0], [354.04, 1.46], [355.5, 5], [355.5, 150.5]], { part: 'lid', inset: -4, lining: true });
    add(Tb, [[360.5, 150.5], [360.5, 5], [361.96, 1.46], [365.5, 0], [502.5, 0], [506.04, 1.46], [507.5, 5], [507.5, 150.5]], { part: 'lid', inset: -4, lining: true });
    add(Fw, R(207, 615.5, 509, 666.5), { art: has('front'), up: '+z', part: 'front' });
    add(F7, [[208.5, 666.5], [355.5, 666.5], [355.5, 720.25], [307.5, 720.25], [306, 724], [259, 724], [257.5, 720.25], [208.5, 720.25]], { part: 'lid', inset: -2, lining: true });
    add(F7, [[360.5, 666.5], [507.5, 666.5], [507.5, 720.25], [458.5, 720.25], [457, 724], [410, 724], [408.5, 720.25], [360.5, 720.25]], { part: 'lid', inset: -2, lining: true });
    add(UL, [[207, 303.5], [50, 405], [50, 456], [207, 457]], { art: has('sideL'), up: '-x', part: 'side' });
    add(UR, [[509, 303.5], [666, 405], [666, 456], [509, 457]], { art: has('sideR'), up: '+x', part: 'side' });
    add(EL, [[50, 405], [48.5, 406.5], [0, 406.5], [0, 456], [50, 456]], { part: 'lid', inset: 2 });
    add(ER, [[666, 405], [667.5, 406.5], [716, 406.5], [716, 456], [666, 456]], { part: 'lid', inset: 2 });
    add(ML, [[50, 456], [204, 456], [204, 606.5], [50, 606.5], [50, 557.5], [55, 557.5], [55, 505.5], [50, 505.5]], { part: 'lid', inset: 1 });
    add(MR, [[666, 456], [512, 456], [512, 606.5], [666, 606.5], [666, 557.5], [661, 557.5], [661, 505.5], [666, 505.5]], { part: 'lid', inset: 1 });
    add(LL, [[50, 606.5], [204, 606.5], [204, 716.5], [207, 719.5], [207, 757.5], [204, 757.5], [50, 655]], { part: 'lid', inset: 0 });
    add(LR, [[666, 606.5], [512, 606.5], [512, 716.5], [509, 719.5], [509, 757.5], [512, 757.5], [666, 655]], { part: 'lid', inset: 0 });
    add(ELL, [[0, 606.5], [50, 606.5], [50, 655], [48.5, 653.5], [0, 653.5]], { part: 'lid', inset: 3 });
    add(ELR, [[716, 606.5], [666, 606.5], [666, 655], [667.5, 653.5], [716, 653.5]], { part: 'lid', inset: 3 });

    // Patron 2D : coupes et plis du PDF, chaque tracé suivant la pièce qui le porte.
    const ownerOf = (x, y) => {
      // pointe de la pièce de cloison (x = 207 / 509, sous la paroi avant) : le trait suit sa pièce, pas les volets de la paroi avant
      if (y > 719 && (x < 207.5 || x > 508.5)) return x < 358 ? LL : LR;
      if (x < 207 || x > 509) {
        // colonnes latérales
        const left = x < 207;
        if (y < 456.8) return left ? (x < 49.5 ? EL : UL) : (x > 666.5 ? ER : UR);
        const ear = x < 49.5 || x > 666.5; // le bord haut de l'oreille de la pièce de cloison (y = 606,5) lui appartient, pas au volet
        if (y < (ear ? 606.25 : 606.9)) return left ? ML : MR;
        return left ? (x < 49.5 ? ELL : LL) : (x > 666.5 ? ELR : LR);
      }
      if (y < 150.3) return Tb;
      if (y < 226.6) return P2b;
      if (y < 303.3) return P2a;
      if (y < 457.2) return Bk;
      if (y < 615.7) return fl;
      if (y < 666.8) return Fw;
      return F7;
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
        [150.3, 226.6, 303.3, 456.8, 457.2, 606.9, 615.7, 666.8].forEach((Y) => {
          if ((y0 - Y) * (y1 - Y) < 0) cuts.push((Y - y0) / (y1 - y0));
        });
        [49.5, 206.9, 509.1, 666.5].forEach((X) => {
          if ((x0 - X) * (x1 - X) < 0) cuts.push((X - x0) / (x1 - x0));
        });
        cuts.sort((a, b) => a - b).forEach((u) => out.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]));
      }
      out.push(pts[pts.length - 1]);
      return out;
    };
    cutRun(splitAt([...CUT0, CUT0[0]]));
    [CUT1, CUT4].forEach((c) => cutRun(c));
    // fentes du fond : tracées à plat puis masquées une fois la paroi avant relevée (les dents des volets les recouvrent)
    const slots = [];
    [CUT2, CUT3].forEach((c) => {
      cutOpenAt(fl, c);
      slots.push(fl.g.children[fl.g.children.length - 1]);
    });
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // les traits suivent le décalage (inset) de la pièce qui les porte
    new Map([[P2b, -2], [Tb, -4], [EL, 2], [ER, 2], [ML, 1], [MR, 1], [LL, 0], [LR, 0], [ELL, 3], [ELR, 3], [F7, -2]]).forEach((ins, nd) => nd.g.children.forEach((o) => o.isLine && (o.position.y += ins * 0.006)));
    // monté, seuls les contours de coupe (noir) des faces extérieures restent tracés ; plis et pièces repliées disparaissent
    const hidden = [P2b, Tb, EL, ER, ML, MR, LL, LR, ELL, ELR, F7].map((nd) => nd.g);
    content.traverse((o) => {
      if (o.isLine && o.userData.fold) o.userData.cutKeep = true;
      else if (o.isLine && o.userData.innerContour) o.userData[hidden.includes(o.parent) ? 'cutKeep' : 'cutAlways'] = true;
    });

    // les traits d'une pièce repliée et recouverte disparaissent dès qu'elle est couverte (sinon ils transparaissent à travers la paroi qui la masque) : flancs et cloison, dont les plis arrivent contre la paroi avant, une fois celle-ci relevée
    slots.forEach((o) => ((o.userData.innerContour = false), (o.userData.cutAlways = false), (o.userData.cutKeep = true), (o.userData.hideAfter = 0.5)));
    const gone = new Map([[F7, 0.77], [P2b, 0.95], [Tb, 0.95], [EL, 0.16], [ER, 0.16], [ELL, 0.28], [ELR, 0.28], [UL, 0.62], [UR, 0.62], [ML, 0.62], [MR, 0.62], [LL, 0.62], [LR, 0.62]]);
    content.traverse((o) => o.isLine && o.userData.cutKeep && (o.userData.hideAfter = gone.get([...gone.keys()].find((nd) => nd.g === o.parent)) ?? 1));

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre noté : 1 flancs, 2 pièces de cloison, 3 volets à plat, 4 dos, 5 fond (fixe), 6 paroi avant, 7 volets de la paroi avant (à 180°), 8 double pli du haut
      UL.g.rotation.z = -step(0.03, 0.12);
      UR.g.rotation.z = step(0.03, 0.12);
      EL.g.rotation.z = -step(0.08, 0.14);
      ER.g.rotation.z = step(0.08, 0.14);
      LL.g.rotation.x = -step(0.14, 0.24);
      LR.g.rotation.x = -step(0.14, 0.24);
      ELL.g.rotation.z = -step(0.2, 0.26);
      ELR.g.rotation.z = step(0.2, 0.26);
      ML.g.rotation.x = -step(0.26, 0.36);
      MR.g.rotation.x = -step(0.26, 0.36);
      Bk.g.rotation.x = step(0.38, 0.5);
      Fw.g.rotation.x = -step(0.52, 0.62);
      F7.g.rotation.x = -step(0.64, 0.76, Math.PI);
      // repliés, les volets (53,5 mm avec les dents) ne dépassent pas de la paroi (51 mm) : les dents s'arrêtent au fond, sans traverser
      F7.g.scale.z = 1 - (3 / 53.5) * phase(t, 0.64, 0.76);
      P2b.g.rotation.x = step(0.78, 0.94, Math.PI);
    }

    const yDim = -(561.75 * qd + 30);
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-W / 2, yDim], [W / 2, yDim], W],
      ['B', [358 * qx + 30, -D / 2], [358 * qx + 30, D / 2], D],
      ['H', [W / 2 + 10, yDim], [W / 2 + 10 + H, yDim], H],
    ], { pin: true, noFlip: true, lowLift: true });
  }

