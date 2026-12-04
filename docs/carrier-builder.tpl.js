  // ---------- Porte-bouteilles à poignée (modèle 170050, PDF source et vidéos) : carton ondulé ----------
  // Manchon collé [patte | grand côté | bout | grand côté | bout] ; chaque grand côté se prolonge par un triangle de poignée
  // et un volet à trou qui se replie à 180° sur ce triangle. Fond fermé par quatre rabats.
  // Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation (la fermeture du fond est simplifiée).
  function buildCarrier(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qL = W / 202;
    const qS = D / 101;
    const qh = H / 152.5;
    const k = SCENE_SIZE / Math.max(W + 2 * D + 10, H + 100 * qh + 80 * qS);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // même convention que les autres modèles à manchon : patron inversé gauche-droite à plat
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(panel(P(n, pts), o)));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT3 = /*CUT3*/;
    const CUT4 = /*CUT4*/;
    const FOLDS = /*FOLDS*/;

    // Pièces : grand côté A (fr) au centre, bouts (E1, E2), grand côté B (SB), patte de collage (G), volets de poignée (H1, H2), rabats du fond
    const fr = { g: content, hx: 126, hy: 252.5, sx: qL, sz: qh };
    const E1 = node(fr, 227, 252.5, qS, qh);
    const SB = node(E1, 328, 252.5, qL, qh);
    const E2 = node(SB, 530, 252.5, qS, qh);
    const G = node(fr, 25, 252.5, qS, qh);
    const H1 = node(fr, 125, 100, qL, qh);
    const H2 = node(SB, 428, 100, qL, qh);
    const FE1 = node(E1, 277.5, 252.5, qS, qS);
    const FE2 = node(E2, 580, 252.5, qS, qS);
    const FA = node(fr, 126, 252.5, qL, qS);
    const FB = node(SB, 429, 252.5, qL, qS);

    add(fr, [[25, 252.5], [25, 100], [125, 100], [125, 0], [227, 100], [227, 252.5]], { art: has('front'), part: 'front' });
    add(E1, R(227, 100, 328, 252.5), { art: has('sideL'), part: 'side' });
    add(SB, [[328, 252.5], [328, 100], [428, 100], [428, 0], [530, 100], [530, 252.5]], { art: has('back'), part: 'back' });
    add(E2, R(530, 100, 630, 252.5), { art: has('sideR'), part: 'side' });
    add(G, [[25, 100], [0, 106.7], [0, 220.18], [6.99, 240.49], [25, 252.2]], { part: 'glue', inset: 1 });
    add(H1, R(25.5, 0, 125, 100), { part: 'lid', inset: -2, lining: true, polyHoles: [P(H1, CUT3)] });
    add(H2, R(328.5, 0, 428, 100), { part: 'lid', inset: -2, lining: true, polyHoles: [P(H2, CUT4)] });
    add(FE1, [[227.7, 252.5], [327.3, 252.5], [277.09, 303], [246.19, 303]], { part: 'lid', inset: 1 });
    add(FE2, [[530.7, 252.5], [629.5, 252.5], [580.09, 303], [549.19, 303]], { part: 'lid', inset: 1 });
    add(FA, [[26, 252.5], [226.3, 252.5], [220.1, 259.74], [224, 263.64], [224, 329.5], [220, 333.5], [207.35, 333.5], [176.85, 303], [126, 303], [126, 305.34], [99.5, 333.5], [33.03, 333.5]], { part: 'lid', inset: 2 });
    add(FB, [[329, 252.5], [529.3, 252.5], [523.1, 259.74], [527, 263.64], [527, 329.5], [523, 333.5], [510.35, 333.5], [479.85, 303], [429, 303], [429, 305.34], [402.5, 333.5], [336.03, 333.5]], { part: 'lid', inset: 2 });

    // Patron 2D : plis du PDF ; chaque tracé suit la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });

    function fold(t) {
      const body = (Math.PI / 2) * phase(t, 0, 0.4);
      E1.g.rotation.z = body;
      SB.g.rotation.z = body;
      E2.g.rotation.z = body;
      G.g.rotation.z = -body;
      // volets de poignée repliés sur l'intérieur des triangles, puis rabats du fond : bouts d'abord, grands côtés ensuite
      H1.g.rotation.z = -(Math.PI) * phase(t, 0.42, 0.58);
      H2.g.rotation.z = -(Math.PI) * phase(t, 0.42, 0.58);
      FE1.g.rotation.x = -(Math.PI / 2) * phase(t, 0.6, 0.72);
      FE2.g.rotation.x = -(Math.PI / 2) * phase(t, 0.6, 0.72);
      FA.g.rotation.x = -(Math.PI / 2) * phase(t, 0.76, 0.9);
      FB.g.rotation.x = -(Math.PI / 2) * phase(t, 0.76, 0.9);
    }

    const yDim = -(H + 100 * qh + 30);
    return finish(content, k, fold, Q_STANDING, [
      ['A', [-W / 2, yDim], [W / 2, yDim], W],
      ['B', [W / 2, yDim], [W / 2 + D, yDim], D],
      ['H', [W / 2 + D + 25, -H], [W / 2 + D + 25, 0], H],
    ]);
  }

