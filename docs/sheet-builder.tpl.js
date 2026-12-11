  // ---------- Constructeur générique « patron PDF → pliage » ----------
  // cfg.faces : polygones (mm, repère du PDF) ; cfg.tree : { f, parent, hinge: [[x0, y0], [x1, y1]], inset } (parent -1 = pièce de base) ;
  // cfg.steps : { f, ang, a, b } (ang en degrés, positif = la pièce se relève vers la caméra, entre les instants a et b) ; cfg.folds : plis (mm) ;
  // cfg.dims : cotes [lettre, [x, y], [x, y], valeur] en mm du PDF ; cfg.ref : dimension de référence (largeur A) ; cfg.size : [largeur, hauteur] du patron.
  // Le patron 2D reprend exactement les tracés du PDF ; la 3D en est une approximation d'après la vidéo.
  function buildSheet(s, art, cfg) {
    const q = s.width / cfg.ref;
    const k = SCENE_SIZE / (Math.max(cfg.size[0], cfg.size[1]) * q);
    const panel = makePanelFactory(s, k);
    const content = new THREE.Group();
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x8c95a8 });
    const nodes = [];
    const polys = [];
    const P = (n, pts) => pts.map(([X, Y]) => [(X - n.hx) * q, (Y - n.hy) * q]);
    const near = (p, x0, y0, x1, y1) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const u = Math.max(0, Math.min(1, ((p[0] - x0) * dx + (p[1] - y0) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(p[0] - (x0 + u * dx), p[1] - (y0 + u * dy)) <= 1.6;
    };
    const skipOf = (pts) => pts.map((_, i) => i).filter((i) => cfg.folds.some(([x0, y0, x1, y1]) => near(pts[i], x0, y0, x1, y1) && near(pts[(i + 1) % pts.length], x0, y0, x1, y1)));
    // axe de rotation (repère de la pièce parente) orienté pour que l'angle positif relève la pièce
    const axisOf = (n, hinge, pts) => {
      const [[x0, y0], [x1, y1]] = hinge;
      let ax = x1 - x0;
      let az = y1 - y0;
      const len = Math.hypot(ax, az) || 1;
      ax /= len;
      az /= len;
      const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length - x0;
      const cz = pts.reduce((t, p) => t + p[1], 0) / pts.length - y0;
      const d = cx * ax + cz * az;
      const nx = cx - d * ax;
      const nz = cz - d * az;
      if (az * nx - ax * nz < 0) {
        ax = -ax;
        az = -az;
      }
      return new THREE.Vector3(ax, 0, az);
    };
    cfg.tree.forEach((t) => {
      const pts = cfg.faces[t.f];
      const par = t.parent < 0 ? null : nodes[t.parent];
      const extra = t.parent < 0 && t.at;
      const [hx, hy] = extra ? t.at : t.parent < 0 ? [cfg.root[0], cfg.root[1]] : t.hinge[0];
      const g = par ? hinge(par.g, (hx - par.hx) * q, (hy - par.hy) * q, k) : extra ? hinge(content, (hx - cfg.root[0]) * q, (hy - cfg.root[1]) * q, k) : content;
      const n = { g, hx, hy, axis: par ? axisOf(par, t.hinge, pts) : extra ? new THREE.Vector3(1, 0, 0) : null };
      if (extra) n.p0 = g.position.clone();
      nodes[t.f] = n;
      polys.push({ n, pts, t });
    });
    polys.forEach(({ n, pts, t }) => {
      const skip = skipOf(pts);
      const g = panel(P(n, pts), { skipEdges: skip, part: t.part || 'front', inset: t.inset || 0, art: !!t.art && art.includes(t.art) });
      const c = g.children.find((o2) => o2.isLine && !o2.userData.innerContour);
      if (c) {
        c.material = edgeMat;
        // à plat, le trait de coupe passe au-dessus de la face : tracé visible en 2D seulement
        const pp = P(n, pts);
        const v = [];
        pts.forEach((_, i) => {
          if (skip.includes(i)) return;
          const p0 = pp[i];
          const p1 = pp[(i + 1) % pts.length];
          v.push(new THREE.Vector3(p0[0] * k, -0.0015, p0[1] * k), new THREE.Vector3(p1[0] * k, -0.0015, p1[1] * k));
        });
        const c2 = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(v), edgeMat);
        c2.userData.innerContour = true;
        c2.userData.cutKeep = true; // le trait de coupe reste tracé pendant tout le pliage
        g.add(c2);
      }
      n.g.add(g);
    });
    // Patron 2D : plis du PDF, chacun suivant la pièce qui le porte.
    const ownerOf = makeOwner(polys.map(({ n, pts }) => ({ n, pts })));
    cfg.folds.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // coupes intérieures ouvertes (fentes, découpes) : tracées sur la pièce qui les porte
    (cfg.slits || []).forEach((pts) => {
      const mid = pts[pts.length >> 1];
      const n = ownerOf(mid[0], mid[1]);
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat);
      l.userData.innerContour = true;
      l.userData.cutKeep = true;
      n.g.add(l);
    });
    content.traverse((o) => o.isLine && o.userData.fold && (o.userData.cutKeep = true));

    function fold(t) {
      cfg.tree.forEach((tt) => {
        if (tt.parent >= 0 || tt.at) nodes[tt.f].g.quaternion.identity();
        if (nodes[tt.f].p0) nodes[tt.f].g.position.copy(nodes[tt.f].p0);
      });
      cfg.steps.forEach(({ f, ang, a, b, move }) => {
        const n = nodes[f];
        if (move) {
          if (!n.p0) n.p0 = n.g.position.clone();
          const u = phase(t, a, b);
          n.g.position.set(n.p0.x + move[0] * q * k * u, n.p0.y + move[2] * q * k * u, n.p0.z + move[1] * q * k * u);
          return;
        }
        const dq = new THREE.Quaternion().setFromAxisAngle(n.axis, ((ang * Math.PI) / 180) * phase(t, a, b));
        n.g.quaternion.premultiply(dq);
      });
    }

    const dims = cfg.dims.map(([l, a, b, v]) => [l, [(a[0] - cfg.root[0]) * q, (a[1] - cfg.root[1]) * q], [(b[0] - cfg.root[0]) * q, (b[1] - cfg.root[1]) * q], v]);
    if (cfg.upright) {
      // patron dressé face à la caméra (comme la vidéo) : les pièces se replient vers la caméra
      const outer = new THREE.Group();
      outer.add(content);
      if (cfg.mirror) content.scale.x = -1;
      const dimsU = cfg.mirror ? dims.map(([l, a, b, v]) => [l, [-a[0], a[1]], [-b[0], b[1]], v]) : dims;
      return finish(outer, k, fold, Q_GABLE, dimsU, { root: content, pin: true, noFlip: true, lowLift: true, lift: 0.0045, upright: true, noZoom: true, lineOnFace: true });
    }
    if (cfg.down) {
      // face imprimée vers la caméra : les pièces se replient vers le bas (côté intérieur = dessous)
      const outer = new THREE.Group();
      outer.add(content);
      content.scale.y = -1;
      return finish(outer, k, fold, new THREE.Quaternion(), dims, { root: content, pin: true, noFlip: true, lowLift: true, lift: 0.0045, lineOnFace: true });
    }
    return finish(content, k, fold, new THREE.Quaternion(), dims, { pin: true, noFlip: true, lowLift: true, lift: 0.0045, lineOnFace: true });
  }

