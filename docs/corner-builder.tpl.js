  // ---------- Présentoir ouvert à plateau (modèle 171140, PDF source et vidéos) : carton ondulé E, 1,5 mm ----------
  // Bande unique : [patte de collage][A dos][B côté][C bandeau avant à arc][D côté], 203,5 mm de haut. Le couvercle et sa languette
  // prolongent le bandeau C ; les côtés B et D portent un rabat de dessus. Sous A pend le plancher (167 mm) terminé par une lèvre à
  // arc et deux pattes. Les côtés prolongent leur paroi par un muret bas à double épaisseur (rabat replié) et un rabat de fond.
  // Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation (rabats de fond et pattes simplifiés).
  function buildCorner(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qa = W / 209;
    const qb = D / 82;
    const fh = H / 203.5;
    const k = SCENE_SIZE / Math.max(W, 2 * D + 85 * qb, H);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = -1; // patron affiché en miroir (côté imprimé en haut), comme les autres boîtes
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
    const CUT6 = /*CUT6*/;
    const FOLDS = /*FOLDS*/;

    // Pièces : A (dos, base), collage, côtés B et D, bandeau C, couvercle et languette, plancher, lèvre, pattes, rabats
    const A = { g: content, hx: 135, hy: 208.75, sx: qa, sz: fh };
    const G = node(A, 30.5, 208.75, 1, fh);
    const B = node(A, 239.5, 208.75, qb, fh);
    const C = node(B, 321.5, 130, qa, fh);
    const Dn = node(C, 530.5, 130, qb, fh);
    const Bt = node(B, 280, 107, qb, qb);
    const Dt = node(Dn, 570, 107, qb, qb);
    const Lid = node(C, 426, 105.5, qa, qb);
    const Tuck = node(Lid, 426, 25, qa, 1);
    const E1 = node(B, 350, 267, qb, 1);
    const E1d = node(Dn, 500, 267, qb, 1);
    const Bf = node(B, 320, 310.5, qb, qb);
    const Df = node(Dn, 520, 310.5, qb, qb);
    const A2 = node(A, 135, 310.5, qa, qb);
    const Lip = node(A2, 135, 477.6, qa, 1);
    const LugL = node(Lip, 32, 498, 1, 1);
    const LugR = node(Lip, 238, 498, 1, 1);

    // arcs du bandeau C et de la lèvre : points du contour du PDF
    const at = (x, y) => CUT0.findIndex((p) => p[0] === x && p[1] === y);
    const arcC = CUT0.slice(at(530.5, 156.38), at(321.5, 156.38) + 1);
    const arcLip = CUT0.slice(at(217, 519.1), at(53, 519.1) + 1);
    add(A, R(30.5, 107, 239.5, 310.5), { art: has('back'), artInside: has('front'), part: 'back' });
    add(G, [[30.5, 107], [30.5, 309], [11.5, 303.91], [11.5, 112.09]], { part: 'glue', inset: 4 });
    add(B, [[239.5, 107], [321.5, 107], [321.5, 156.38], [294.5, 156.38], [294.5, 267], [405.1, 267], [405.1, 309], [403.6, 310.5], [239.5, 310.5]], { art: has('sideL'), part: 'side' });
    add(Bt, [[241, 107], [241, 98], [244, 95], [251.37, 63.08], [253.03, 58.67], [255.7, 55.52], [259.37, 53.63], [264.04, 53], [316, 53], [317, 102.5], [317.96, 105.98], [318.71, 107]], { part: 'lid', inset: 1 });
    add(C, [[321.5, 105.5], [530.5, 105.5], ...arcC], { art: has('back'), part: 'front' });
    add(Dn, [[530.5, 107], [611.5, 107], [611.5, 310.5], [448.4, 310.5], [446.9, 309], [446.9, 267], [557.5, 267], [557.5, 156.38], [530.5, 156.38]], { art: has('sideR'), part: 'side' });
    add(Dt, [[533.29, 107], [535, 102.5], [536, 53], [587.96, 53], [592.63, 53.63], [596.3, 55.52], [598.97, 58.67], [600.63, 63.08], [608, 95], [611, 98], [611, 107]], { part: 'lid', inset: 1 });
    add(Lid, R(321.5, 25, 530.5, 105.5), { art: has('back'), part: 'lid', inset: 2 });
    add(Tuck, [[323, 25], [529, 25], [529, 13], [528.19, 7.31], [525.75, 3.25], [521.69, 0.81], [516, 0], [336, 0], [330.31, 0.81], [326.25, 3.25], [323.81, 7.31], [323, 13]], { part: 'lid', inset: 3 });
    add(E1, R(294.5, 225, 403.6, 267), { part: 'lid', inset: -3 });
    add(E1d, R(448.4, 225, 557.5, 267), { part: 'lid', inset: -3 });
    add(Bf, R(243.1, 310.5, 403.6, 379), { part: 'lid', inset: 1 });
    add(Df, R(448.4, 310.5, 611.5, 379), { part: 'lid', inset: 1 });
    add(A2, R(30.5, 310.5, 239.5, 477.6), { part: 'lid', inset: 2 });
    add(Lip, [[32, 477.6], [238, 477.6], [238, 519.1], ...arcLip, [32, 519.1]], { part: 'lid', inset: 3 });
    add(LugL, [[32, 479.1], [0, 479.1], [0, 517.6], [30.5, 517.6], [32, 519.1]], { part: 'lid', inset: 0 });
    add(LugR, [[238, 479.1], [270, 479.1], [270, 517.6], [239.5, 517.6], [238, 519.1]], { part: 'lid', inset: 0 });

    // Patron 2D : coupes et plis du PDF, chaque tracé suivant la pièce qui le porte.
    const ownerOf = (x, y) => {
      if (y >= 477.6) return x < 32 ? LugL : x > 238 ? LugR : Lip;
      if (y >= 310.5) return x <= 239.7 ? A2 : x < 425 ? Bf : Df;
      if (y >= 224 && y < 268.5) {
        if (x > 294.5 && x <= 406) return E1;
        if (x >= 446 && x < 557.4) return E1d;
      }
      if (x < 239.5) return x <= 30.6 ? G : A;
      if (x < 321.4) return y < 107 ? Bt : B;
      if (x < 530.5) {
        if (y < 105.5) return y < 25 ? Tuck : Lid;
        return y < 156.4 ? C : y < 310.5 && x <= 405.5 ? B : Dn;
      }
      if (y < 107) return Dt;
      return Dn;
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
    [CUT0, CUT1, CUT2, CUT3, CUT4, CUT5, CUT6].forEach((c) => cutRun(c));
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // les traits suivent le décalage (inset) de la pièce qui les porte : sinon ils flottent à côté d'elle une fois la boîte montée
    new Map([[G, 4], [Bt, 1], [Dt, 1], [Lid, 2], [Tuck, 3], [E1, -3], [E1d, -3], [Bf, 1], [Df, 1], [A2, 2], [Lip, 3], [LugL, 0], [LugR, 0]]).forEach((ins, nd) => nd.g.children.forEach((o) => o.isLine && (o.position.y += ins * 0.006)));
    // traits de coupe et plis : ils restent tracés pendant le pliage (masqués une fois la boîte montée)
    const hidden = [G, Bt, Dt, Tuck, E1, E1d, Bf, Df, LugL, LugR].map((nd) => nd.g);
    content.traverse((o) => {
      // montée, coupes (noir) et plis (bleu) restent tracés sur la face imprimée ; ceux des rabats repliés à l'intérieur (dessus, murets, fonds, pattes) disparaissent
      if (o.isLine && (o.userData.innerContour || o.userData.fold)) o.userData[hidden.includes(o.parent) ? 'cutKeep' : 'cutAlways'] = true;
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // 1) rabats de fond des côtés ; 2) pattes de la lèvre ; 3) lèvre (à plat) ; puis le tube (collage, côtés, bandeau),
      // le plancher ; 4) les murets bas à double épaisseur, avant le dessus (rabats, couvercle, languette)
      Bf.g.rotation.x = -step(0.02, 0.12);
      Df.g.rotation.x = -step(0.02, 0.12);
      LugL.g.rotation.z = step(0.14, 0.24);
      LugR.g.rotation.z = -step(0.14, 0.24);
      Lip.g.rotation.x = -step(0.26, 0.36);
      Lip.g.scale.x = 1 + (3 / 206) * phase(t, 0.26, 0.36); // la lèvre (206 mm) rejoint les côtés (209 mm) : plus de jour aux deux bouts
      const body = step(0.38, 0.52);
      G.g.rotation.z = body;
      
      B.g.rotation.z = -body;
      C.g.rotation.z = -body;
      Dn.g.rotation.z = -body;
      Dn.g.scale.x = 1 + (0.95 / 81.5) * (body / (Math.PI / 2)); // D est plus courte que B sur le PDF : allongée de 1 mm une fois montée, elle déborde légèrement derrière A et ferme le coin sans fente (la patte de collage ne se voit plus de l’extérieur)
      A2.g.rotation.x = -step(0.54, 0.62);
      E1.g.rotation.x = step(0.64, 0.76, Math.PI);
      E1d.g.rotation.x = step(0.64, 0.76, Math.PI);
      Bt.g.rotation.x = step(0.78, 0.84);
      Dt.g.rotation.x = step(0.78, 0.84);
      Lid.g.rotation.x = step(0.85, 0.92);
      Lid.g.scale.z = 1 + (1.6 / 80.5) * phase(t, 0.85, 0.92); // le couvercle (80,5 mm) rejoint le dos : plus de fente par laquelle on verrait l'intérieur
      Tuck.g.rotation.x = step(0.92, 1);
    }

    const yDim = -(208.75 * fh + 24);
    return finish(content, k, fold, Q_GABLE, [
      ['A', [-104.5 * qa, yDim], [104.5 * qa, yDim], W],
      ['B', [-104.5 * qa, yDim - 26], [-(104.5 * qa + 82 * qb), yDim - 26], D],
      ['H', [104.5 * qa + 46, -101.75 * fh], [104.5 * qa + 46, 101.75 * fh], H],
    ]);
  }

