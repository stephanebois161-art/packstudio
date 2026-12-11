  // ---------- Coffret rigide à couvercle (184 × 104 × 84 mm), d'après le fichier source et la vidéo ----------
  // Coffret en carton gris de 2 mm recouvert de papier : un fond (plateau de 44 mm) prolongé par un col de 36 mm, et un couvercle de 40 mm qui coiffe le col.
  // Dans la vidéo le coffret est déjà monté : le couvercle, d'abord soulevé au-dessus du col, descend et ferme le coffret. Les pièces à plat (plateau, couvercle, col, papiers de recouvrement) sont dans le plan technique.
  function buildRigid(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qh = H / 84.3;
    const k = SCENE_SIZE / (Math.max(A, B) * 1.45 + 40);
    const content = new THREE.Group();
    const model = new THREE.Group();
    model.scale.setScalar(k);
    content.add(model);
    const mat = new THREE.MeshStandardMaterial({ color: 0xf7f6f1, roughness: 0.85 });
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const put = (parent, geo, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), edgeMat));
      parent.add(m);
      return m;
    };
    // anneau de parois : rectangle w × d, épaisseur t, hauteur h, posé en y0
    const ring = (parent, w, d, t, h, y0) => {
      const sh = new THREE.Shape([new THREE.Vector2(-w / 2, -d / 2), new THREE.Vector2(w / 2, -d / 2), new THREE.Vector2(w / 2, d / 2), new THREE.Vector2(-w / 2, d / 2)]);
      sh.holes.push(new THREE.Path([new THREE.Vector2(-w / 2 + t, -d / 2 + t), new THREE.Vector2(-w / 2 + t, d / 2 - t), new THREE.Vector2(w / 2 - t, d / 2 - t), new THREE.Vector2(w / 2 - t, -d / 2 + t)]));
      const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      return put(parent, g, 0, y0, 0);
    };
    const plate = (parent, w, d, t, y0) => put(parent, new THREE.BoxGeometry(w, t, d), 0, y0 + t / 2, 0);

    // plateau de 36 mm, col de 36 mm un peu en retrait (d'après les images de la vidéo)
    const bw = A;
    const bd = B;
    const nw = A - 6.5;
    const nd = B - 6.5;
    const hBase = 38 * qh;
    const hNeck = 36 * qh;
    const base = new THREE.Group();
    model.add(base);
    plate(base, bw, bd, 2, 0);
    ring(base, bw, bd, 2, hBase, 0);
    ring(base, nw, nd, 2, hNeck, hBase);
    // trait de jonction plateau / col
    const seam = [[-nw / 2, -nd / 2], [nw / 2, -nd / 2], [nw / 2, nd / 2], [-nw / 2, nd / 2]].map(([x, z]) => new THREE.Vector3(x, hBase, z));
    base.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(seam), edgeMat));

    // couvercle : 184,3 × 104,3 mm, hauteur 40,3 mm (parois et dessus de 2,4 mm), posé sur le col
    const hLid = 38 * qh; // même hauteur et même emprise que le plateau
    const lid = new THREE.Group();
    model.add(lid);
    ring(lid, A, B, 2.4, hLid - 2.4, 0);
    plate(lid, A, B, 2.4, hLid - 2.4);

    const yEnd = hBase + 8 * qh; // fermé : le col reste visible sur 8 mm sous le couvercle
    const GAP = 60 * qh; // couvercle soulevé au départ (comme dans la vidéo)
    function fold(t) {
      const down = Math.min(1, Math.max(0, t)); // descente continue, à vitesse constante comme dans la vidéo
      lid.position.y = yEnd + GAP * (1 - down);
    }

    // cotes : A (184) sous le coffret, B (104) à droite, H (84) à gauche
    const zBot = B / 2 + 24;
    const xR = A / 2 + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true, still: true });
  }

