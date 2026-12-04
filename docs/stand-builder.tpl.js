  // ---------- Présentoir tube à dossier haut (modèle 170180, PDF source et vidéos) : carton ondulé E ----------
  // Tube collé [patte | dos haut | flanc incliné | face basse | flanc incliné] ; le dos monte à 241 mm, la face avant à 90 mm,
  // les flancs suivent la pente. Fond fermé par quatre rabats ; deux ailes découpées dans le dos se replient vers l'extérieur.
  // Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation (languette et verrouillage du fond simplifiés).
  function buildStand(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qx = W / 120.6;
    const qd = D / 60.6;
    const qh = H / 241.2;
    const k = SCENE_SIZE / Math.max(W + 2 * D, H + D);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // à plat, le patron apparaît inversé gauche-droite par rapport au PDF (demande : dos haut à droite)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const add = (n, pts, o = {}) => n.g.add(panel(P(n, pts), o));
    const CUT1 = /*CUT1*/;
    const CUT2 = /*CUT2*/;
    const CUT3 = /*CUT3*/;
    const CUT4 = /*CUT4*/;
    const CUT5 = /*CUT5*/;
    const FOLDS = /*FOLDS*/;

    // Pièces : face basse (fr) au centre, flancs (sL, sR), dos (bk) et patte de collage (gl), ailes du dos, rabats du fond
    const fr = { g: content, hx: 257.5, hy: 241.2, sx: qx, sz: qh };
    const sL = node(fr, 197.2, 241.2, qd, qh);
    const bk = node(sL, 136.6, 241.2, qx, qh);
    const gl = node(bk, 16, 241.2, qd, qh);
    const sR = node(fr, 317.8, 241.2, qd, qh);
    const wL = node(bk, 56.2, 241.2, qx, qh);
    const wR = node(bk, 96.4, 241.2, qx, qh);
    const tg = node(bk, 76.3, 227.745, qx, qh);
    const fB = node(bk, 76.3, 241.2, qx, qd);
    const fL = node(sL, 166.7, 241.2, qd, qd);
    const fF = node(fr, 257.5, 241.2, qx, qd);
    const fR = node(sR, 347.6, 241.2, qd, qd);

    // trous du dos à l'emplacement des ailes (elles se replient vers l'intérieur) : sommet ramené à 241,0 pour rester dans le panneau
    const wingL = [[56.2, 241], ...CUT1.slice(1)];
    const wingR = [[96.4, 241], ...CUT2.slice(1)];
    // trou du dos : les deux ailes et la languette en arc forment une seule ouverture (contour d'un seul tenant)
    const hole = [...wingL.slice().reverse(), [56.2, 227.745], [96.4, 227.745], ...wingR, [96.4, 210.69], [56.2, 210.69]];
    add(fr, [[197.2, 150.9], [317.8, 150.9], [317.8, 241.2], [197.2, 241.2]], { art: has('front'), part: 'front' });
    add(sL, [[136.6, 241.2], [136.6, 120.6], [197.2, 150.9], [197.2, 241.2]], { art: has('sideL'), part: 'side' });
    add(sR, [[317.8, 241.2], [317.8, 150.9], [377.4, 120.6], [377.4, 241.2]], { art: has('sideR'), part: 'side' });
    add(bk, [[16, 0], [136.6, 0], [136.6, 241.2], [16, 241.2]], { art: has('back'), part: 'back', polyHoles: [P(bk, hole)] });
    add(gl, [[16, 121.6], [0, 129.6], [0, 236.6], [16, 241.2]], { part: 'glue', inset: 1 });
    add(wL, wingL.map((p, i) => (i === 0 ? [56.2, 241.2] : p)), { part: 'lid', inset: -1, noContour: true });
    add(wR, wingR.map((p, i) => (i === 0 ? [96.4, 241.2] : p)), { part: 'lid', inset: -1, noContour: true });
    add(tg, CUT3, { part: 'lid', inset: -2, noContour: true, polyHoles: [P(tg, [[51.2, 210.9], [61.2, 210.9], [56.2, 215.69]]), P(tg, [[91.4, 210.9], [101.4, 210.9], [96.4, 215.69]])] }); // languette en arc : se replie avec les ailes et les relie en bas
    add(fB, [[17, 241.2], [135.6, 241.2], [135.6, 287.5], [109.6, 287.5], [105.6, 283.5], [105.6, 271.5], [47, 271.5], [47, 283.5], [43, 287.5], [17, 287.5]], { part: 'lid', inset: 2 });
    add(fL, [[137.3, 241.2], [196.2, 241.2], [196.2, 287.5], [171.6, 287.5], [167.6, 283.5], [167.6, 272.2]], { part: 'lid', inset: 1 });
    add(fF, [[197.9, 241.2], [317.1, 241.2], [286.3, 271.5], [286.3, 283.5], [282.3, 287.5], [267.75, 287.5], [267.75, 271.5], [247.25, 271.5], [247.25, 287.5], [232.7, 287.5], [228.7, 283.5], [228.7, 271.5]], { part: 'lid', inset: 3 });
    add(fR, [[318.5, 241.2], [377.4, 241.2], [348.1, 272.2], [348.1, 283.5], [344.1, 287.5], [318.8, 287.5], [318.8, 241.9]], { part: 'lid', inset: 1 });

    // Patron 2D : plis et coupes intérieures du PDF, chacun suivant la pièce qui le porte.
    const ownerOf = (x, y) => {
      if (y > 241.4) {
        if (x < 136) return fB;
        if (x < 197) return fL;
        if (x < 317.8) return fF;
        return fR;
      }
      if (x < 16) return gl;
      if (x < 136.6) return bk;
      if (x < 197.2) return sL;
      if (x < 317.8) return fr;
      return sR;
    };
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      const before = n.g.children.length;
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
      // plis de la zone des ailes : ils restent affichés pendant tout le pliage
      if (n === bk && Math.min(x0, x1) >= 55 && Math.max(x0, x1) <= 97 && Math.min(y0, y1) >= 144) n.g.children.slice(before).forEach((o) => (o.userData.cutKeep = true));
    });
    // les ailes n'ont pas de contour fermé : leur charnière est un pli (bleu), seuls les tracés de coupe du PDF sont dessinés
    const loops = [];
    bk.g.traverse((o) => o.isLineLoop && loops.push(o));
    loops.forEach((o) => o.parent.remove(o));
    // les deux petits triangles tracés dans la languette suivent la languette (sinon elle les recouvre)
    [[CUT1, bk], [CUT2, bk], [CUT3, bk], [CUT4, tg], [CUT5, tg]].forEach(([c, n]) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P(n, c).map(([x, z]) => new THREE.Vector3(x * k, n === tg ? -0.0155 : -0.0015, z * k))), cutMat); // la languette est décalée de 2 couches (inset -2) : ses traits passent au-dessus
      l.userData.innerContour = true;
      l.userData.cutKeep = true; // traits de coupe de la zone des ailes : affichés pendant tout le pliage
      n.g.add(l);
    });

    function fold(t) {
      const body = (Math.PI / 2) * phase(t, 0, 0.5);
      sR.g.rotation.z = body;
      sL.g.rotation.z = -body;
      bk.g.rotation.z = -body;
      gl.g.rotation.z = -body;
      // rabats du fond (flancs, dos, face basse) puis, en dernier, les ailes et la languette du dos vers l'extérieur ; jusque-là cette zone reste telle quelle
      wL.g.rotation.z = (Math.PI / 2) * phase(t, 0.86, 1);
      wR.g.rotation.z = -(Math.PI / 2) * phase(t, 0.86, 1);
      tg.g.rotation.x = -(Math.PI / 2) * phase(t, 0.86, 1);
      fL.g.rotation.x = -(Math.PI / 2) * phase(t, 0.5, 0.6);
      fR.g.rotation.x = -(Math.PI / 2) * phase(t, 0.5, 0.6);
      fB.g.rotation.x = -(Math.PI / 2) * phase(t, 0.62, 0.72);
      fF.g.rotation.x = -(Math.PI / 2) * phase(t, 0.74, 0.84);
    }

    const yDim = -(H + 30);
    return finish(content, k, fold, Q_STANDING, [
      ['A', [-W / 2, yDim], [W / 2, yDim], W],
      ['B', [W / 2, yDim], [W / 2 + D, yDim], D],
      ['H', [W / 2 + D + 25, -H], [W / 2 + D + 25, 0], H],
    ]);
  }

