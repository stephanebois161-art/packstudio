  // ---------- Boîte à fenêtre latérale (modèle 100242, PDF source et vidéos) ----------
  // Ordre à plat : [patte de collage][face 1 + couvercle][face 2][face 3][face 4] ; la fenêtre (rectangle arrondi) court sur les faces
  // 2, 3 et 4. Haut : trois rabats chanfreinés (faces 2, 3, 4) + couvercle articulé sur la face 1 avec languette qui entre dans la
  // fente de la face 3. Bas : faces 1 et 3 à grands rabats en V, faces 2 et 4 à rabats trapézoïdaux.
  // Le patron 2D reprend les tracés du PDF (coupes : contour extérieur, fente, fenêtre ; plis) ; la 3D en est une approximation.
  function buildWindow(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 120.6;
    const qb = B / 120.6;
    const fh = H / 200.6;
    const k = SCENE_SIZE / Math.max(A, B, H + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = -1; // patron affiché en miroir (côté imprimé en haut), comme les autres boîtes hautes
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const add = (n, pts, o = {}) => n.g.add(panel(P(n, pts), { only3d: true, ...o }));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT0 = /*CUT0*/;
    const SLOT = /*CUT1*/;
    const WINDOW = /*CUT2*/;
    const FOLDS = /*FOLDS*/;

    // Faces (la face 3, avec fenêtre, est au centre) ; les faces 2, 1 et la patte de collage sont à gauche du PDF, la face 4 à droite.
    const root = { g: content, hx: 317.5, hy: 240.9, sx: qa, sz: fh };
    const f2 = node(root, 257.2, 240.9, qb, fh);
    const f1 = node(f2, 136.6, 240.9, qa, fh);
    const gl = node(f1, 16, 240.9, qa, fh);
    const f4 = node(root, 377.8, 240.9, qb, fh);
    const arcL = [[206.55, 173.88], [204.31, 174.56], [202.24, 175.67], [200.42, 177.17], [198.92, 178.99], [197.81, 181.06], [197.13, 183.3]];
    const arcLb = [[197.13, 298], [197.81, 300.24], [198.92, 302.31], [200.42, 304.14], [202.24, 305.63], [204.31, 306.74], [206.55, 307.42]];
    const arcR = [[428.45, 173.88], [430.69, 174.56], [432.76, 175.67], [434.59, 177.17], [436.08, 178.99], [437.19, 181.06], [437.87, 183.3]];
    const arcRb = [[437.87, 298], [437.19, 300.24], [436.08, 302.31], [434.59, 304.14], [432.76, 305.63], [430.69, 306.74], [428.45, 307.42]];
    // face 3 : deux bandes (la fenêtre la traverse de part en part)
    add(root, R(257.2, 140.6, 377.8, 173.65), { part: 'front' });
    add(root, R(257.2, 307.65, 377.8, 341.2), { part: 'front' });
    add(f2, [[136.6, 140.6], [257.2, 140.6], [257.2, 173.65], [208.9, 173.65], ...arcL, [196.9, 185.65], [196.9, 295.65], ...arcLb, [208.9, 307.65], [257.2, 307.65], [257.2, 341.2], [136.6, 341.2]], { art: has('sideL'), part: 'side' });
    add(f4, [[377.8, 140.6], [497.9, 140.6], [497.9, 341.2], [377.8, 341.2], [377.8, 307.65], [426.1, 307.65], ...arcRb.reverse(), [438.1, 295.65], [438.1, 185.65], ...arcR.reverse(), [426.1, 173.65], [377.8, 173.65]], { art: has('sideR'), part: 'side' });
    add(f1, R(16, 140.6, 136.6, 341.2), { art: has('back'), part: 'back' });
    add(gl, [[16, 140.6], [0, 144.89], [0, 320.72], [0.31, 324.19], [1.18, 327.54], [2.59, 330.7], [4.51, 333.61], [6.89, 336.16], [9.64, 338.26], [12.69, 339.89], [16, 341]], { part: 'glue', inset: 1, noContour: true });

    // Haut : trois rabats chanfreinés (faces 2, 3, 4), couvercle sur la face 1 et languette d'insertion.
    const tf2 = node(f2, 196.9, 140.6, qb, 1);
    const tf3 = node(root, 317.5, 140.6, qa, 1);
    const tf4 = node(f4, 437.85, 140.6, qb, 1);
    add(tf2, [[136.6, 140.6], [140.1, 137.1], [141.1, 104.6], [220.93, 104.6], [257.2, 140.6]], { part: 'dust', inset: 1, noContour: true });
    add(tf3, [[257.2, 140.6], [293.47, 104.6], [341.53, 104.6], [377.8, 140.6]], { part: 'dust', inset: 2, noContour: true });
    add(tf4, [[377.8, 140.6], [414.07, 104.6], [493.4, 104.6], [494.4, 137.1], [497.9, 140.6]], { part: 'dust', inset: 1, noContour: true });
    const lid = node(f1, 76.3, 140.1, qa, qb);
    add(lid, R(16, 20, 136.6, 140.1), { part: 'couvercle' });
    const lip = node(lid, 76.3, 20, qa, 1);
    add(lip, [[16, 20], [16, 9], [17.5, 4.0], [20, 1.5], [25, 0], [127.6, 0], [132.6, 1.5], [135.1, 4.0], [136.6, 9], [136.6, 20]], { part: 'couvercle' });

    // Bas : faces 1 et 3 (grands rabats en V), faces 2 et 4 (rabats trapézoïdaux).
    const b1 = node(f1, 76.3, 341.2, qa, qb);
    const b2 = node(f2, 196.9, 341.2, qb, qa);
    const b3 = node(root, 317.5, 341.2, qa, qb);
    const b4 = node(f4, 437.85, 341.2, qb, qa);
    const deep = (dx) => [[16.4 + dx, 341.2], [24.83 + dx, 437.5], [44.43 + dx, 437.5], [75.13 + dx, 406.8], [76.3 + dx, 404], [76.3 + dx, 401.5], [112.3 + dx, 437.5], [129.6 + dx, 437.5], [133.6 + dx, 433.5], [133.6 + dx, 352.34], [129.35 + dx, 348.09], [136.2 + dx, 341.2]];
    add(b1, deep(0), { part: 'lid', inset: 2, noContour: true });
    add(b3, deep(241.2), { part: 'lid', inset: 3, noContour: true });
    add(b2, [[137, 341.2], [158.95, 401.5], [196.7, 401.5], [256.8, 341.2]], { part: 'lid', inset: 1, noContour: true });
    add(b4, [[378.2, 341.2], [400.15, 401.5], [438.1, 401.5], [497.9, 341.2]], { part: 'lid', inset: 1, noContour: true });

    // Patron 2D : coupes (contour extérieur, fente, fenêtre) et plis du PDF, chaque tracé suivant la pièce qui le porte.
    const ownerOf = (x, y) => {
      if (y < 140.5) {
        if (x < 16) return gl;
        if (x <= 136.65) return y > 20 ? lid : lip;
        return x < 257.2 ? tf2 : x < 377.8 ? tf3 : tf4;
      }
      if (y > 341.05) return x < 16 ? gl : x < 136.6 ? b1 : x < 257.2 ? b2 : x < 377.8 ? b3 : b4;
      return x < 16 ? gl : x < 136.6 ? f1 : x < 257.2 ? f2 : x < 377.8 ? root : f4;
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
    const cutOpenAt = (n, pts) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat);
      l.userData.innerContour = true;
      n.g.add(l);
    };
    // la fenêtre est coupée aux plis verticaux pour que chaque morceau suive sa face
    const split = (pts) => {
      const out = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1];
        const [x1, y1] = pts[i];
        const cross = [257.2, 377.8].filter((X) => (x0 - X) * (x1 - X) < 0).sort((a, b) => Math.abs(a - x0) - Math.abs(b - x0));
        cross.forEach((X) => out.push([X, y0 + ((y1 - y0) * (X - x0)) / (x1 - x0)]));
        out.push(pts[i]);
      }
      return out;
    };
    cutRun(CUT0);
    cutRun(SLOT);
    cutRun(split(WINDOW));
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });

    function fold(t, o = 0) {
      // o : ouverture (0 = fermé, 1 = ouvert) — la languette sort de la fente, puis le couvercle se relève.
      const oLip = phase(o, 0, 0.3);
      const oLid = phase(o, 0.3, 1);
      const body = (Math.PI / 2) * phase(t, 0, 0.3);
      const step = (x, y) => (Math.PI / 2) * phase(t, x, y);
      f4.g.rotation.z = -body;
      f2.g.rotation.z = body;
      f1.g.rotation.z = body;
      gl.g.rotation.z = body;
      b2.g.rotation.x = -step(0.3, 0.4);
      b4.g.rotation.x = -step(0.3, 0.4);
      b1.g.rotation.x = -step(0.4, 0.52);
      b3.g.rotation.x = -step(0.46, 0.58);
      tf2.g.rotation.x = step(0.6, 0.7);
      tf4.g.rotation.x = step(0.6, 0.7);
      tf3.g.rotation.x = step(0.68, 0.78);
      lid.g.rotation.x = step(0.8, 0.9) - (Math.PI / 2 + 0.45) * oLid;
      lip.g.rotation.x = step(0.9, 1) * (1 - oLip);
    }

    const yDim = -(100.8 * fh + 140.1 * qb + 25);
    return finish(content, k, fold, Q_STANDING, [
      ['A', [-A / 2, yDim], [A / 2, yDim], A],
      ['B', [A / 2, yDim], [A / 2 + B, yDim], B],
      ['H', [A / 2 + B + A + 16 * qa + 25, -H / 2], [A / 2 + B + A + 16 * qa + 25, H / 2], H],
    ]);
  }

