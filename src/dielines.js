// Patrons (gabarits) pliables : boîte linéaire à pattes opposées, sac et coffret.
// Chaque emballage est construit à plat puis plié par charnières :
//   setState(t, o)  t = 0 → à plat (vue 2D, côté imprimé visible), t = 1 → monté
//                   o = 0 → fermé, o = 1 → ouvert (rabats ou couvercle)
// Dimensions internes : A = largeur (face avant), B = longueur (côté), H = hauteur, en mm.
import * as THREE from 'three';

export const DIM_COLORS = { A: '#5b4ee0', B: '#e8702a', H: '#14a389' };

const UP = { '-z': [0, -1], '+z': [0, 1], '-x': [-1, 0], '+x': [1, 0] };
export const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const clamp01 = (v) => THREE.MathUtils.clamp(v, 0, 1);
const phase = (t, a, b) => ease(clamp01((t - a) / (b - a)));
export const rect =(x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

const dimLineMats = Object.fromEntries(
  Object.entries(DIM_COLORS).map(([key, c]) => [key, new THREE.LineBasicMaterial({ color: c, depthTest: false })])
);
Object.values(dimLineMats).forEach((m) => (m.userData.shared = true));

// Étiquette de cote colorée : « A  80 mm ».
function dimLabel(letter, value) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const text = `${Math.round(value)} mm`;
  ctx.font = '700 42px Inter, system-ui, sans-serif';
  const w = 64 + Math.ceil(ctx.measureText(text).width) + 24;
  c.width = w;
  c.height = 64;
  const color = DIM_COLORS[letter];
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(2, 2, w - 4, 60, 30);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(32, 32, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = '800 32px Inter, system-ui, sans-serif';
  ctx.fillText(letter, 32, 34);
  ctx.fillStyle = color;
  ctx.font = '700 42px Inter, system-ui, sans-serif';
  ctx.fillText(text, 64 + (w - 64) / 2, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sprite.scale.set((0.15 * w) / 64, 0.15, 1);
  sprite.renderOrder = 15;
  return sprite;
}

// Cote complète (ligne, traits d'extrémité, étiquette cliquable) entre deux points 3D.
export function makeDimension(letter, A, B, value, upright = false) {
  const g = new THREE.Group();
  const dir = B.clone().sub(A).normalize();
  // upright : le patron est dressé face à la caméra, les traits d'extrémité sont dans son plan
  const perp = (upright ? new THREE.Vector3(dir.y, -dir.x, 0) : new THREE.Vector3(-dir.z, 0, dir.x)).multiplyScalar(0.03);
  const mat = dimLineMats[letter];
  const seg = (p, q) => {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([p, q]), mat);
    l.renderOrder = 14;
    g.add(l);
  };
  seg(A, B);
  seg(A.clone().add(perp), A.clone().sub(perp));
  seg(B.clone().add(perp), B.clone().sub(perp));
  const label = dimLabel(letter, value);
  label.userData.dim = letter; // cliquable : ouvre la saisie de cette mesure
  label.position.copy(A.clone().add(B).multiplyScalar(0.5));
  label.position.y = upright ? label.position.y + 0.03 : A.y + 0.03;
  g.add(label);
  return g;
}

// Petite cote de repère (sans lettre, non cliquable) : trait, extrémités et texte court.
const noteMat = new THREE.LineBasicMaterial({ color: 0x5b6a8c, depthTest: false });
noteMat.userData.shared = true;
function noteLabel(text) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = '700 34px Inter, system-ui, sans-serif';
  const w = Math.ceil(ctx.measureText(text).width) + 24;
  c.width = w;
  c.height = 52;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.strokeStyle = '#5b6a8c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(2, 2, w - 4, 48, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2b3a7a';
  ctx.font = '700 34px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, 27);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sprite.scale.set((0.13 * w) / 52, 0.13, 1);
  sprite.renderOrder = 15;
  return sprite;
}
export function makeNote(A, B, text) {
  const g = new THREE.Group();
  if (B) {
    const dir = B.clone().sub(A).normalize();
    const perp = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(0.02);
    const seg = (p, q) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([p, q]), noteMat);
      l.renderOrder = 14;
      g.add(l);
    };
    seg(A, B);
    seg(A.clone().add(perp), A.clone().sub(perp));
    seg(B.clone().add(perp), B.clone().sub(perp));
  }
  const label = noteLabel(text);
  label.position.copy(B ? A.clone().add(B).multiplyScalar(0.5) : A.clone()).setY(A.y + 0.03);
  g.add(label);
  return g;
}

// Mode « patron debout, caméra figée, aucun trait pendant le pliage » : appliqué par défaut à tous les emballages à patron plié (voir finish).
export const buildMode = { still: false, flat: false };
// Emballages posés sur leur plancher (patron « à plat » : la boîte monte en gardant le plancher au sol) : le patron dressé les ferait finir sur la tranche, on garde leur orientation d'origine.
const FLAT_REST = new Set(['coffret-plateau-fenetre', 'coffret-boule', 'coffret-biseau', 'boite-pivotante', 'coffret-postal-securise', 'coffret-ruban', 'coffret-anses', 'coffret-tiroir-long', 'coffret-rentrant', 'bac-dossier', 'bac-pente', 'boite-double-couche', 'boite-tissu', 'boite-carree', 'caisse-carree', 'boite-chaussures', 'coffret-couvercle', 'boite-postale', 'coffret-bijoux', 'boite-cadeau', 'boite-jeu', 'boite-pignon-fenetre', 'plateau-repas', 'boite-rabats', 'boite-evasee', 'boite-rabat', 'boite-tiroir', 'tiroir-fourreau', 'presentoir-cloison', 'porte-gobelets', 'coffret', 'boite-poignee-carree', 'porte-bouteilles', 'boite-gateau', 'boite-burger', 'boite-patisserie', 'presentoir-trous', 'presentoir-retail', 'boite-biscuits-fenetre', 'coffret-livre', 'coffret-rigide-rabat', 'boite-pizza', 'boite-gateau-fenetre', 'boite-cadeau-couvercle']);
const STILL_EXCLUDE = new Set(['presentoir', 'plateau-alveoles', 'sachet-zip', 'sachet-kraft', 'sachet-zip-kraft', 'sac-ruban', 'sachet-oreiller', 'sachet-zip-euro', ...FLAT_REST]); // présentoir déplié et plateau à alvéoles ont leur propre mise en scène
export const isFlatRest = (type) => FLAT_REST.has(type);
export const isStillType = (type) => !STILL_EXCLUDE.has(type) && !(typeof location !== 'undefined' && location.search.includes('nostill')); // ?nostill : comparer avec l'ancien rendu (débogage)

export function makeDielineBuilders({ drawFace, makeMaterial, contrastColor, SCENE_SIZE }) {
  const cutMat = new THREE.LineBasicMaterial({ color: 0x12172a, transparent: true, opacity: 0.4 });
  const foldMat = new THREE.LineDashedMaterial({ color: 0x2b5cff, dashSize: 0.035, gapSize: 0.025 });
  // Patron du présentoir 12 trous : traits de coupe en rouge plein, plis en bleu pointillé.
  const cutRedMat = new THREE.LineBasicMaterial({ color: 0xd31f1f });
  [cutMat, foldMat, cutRedMat].forEach((m) => (m.userData.shared = true));

  // Matériaux unis (carton brut à l'intérieur, couleur sans décor à l'extérieur) : ils ne dépendent que de
  // la couleur et de la finition, on les garde d'une reconstruction à l'autre.
  let plainCache = null;
  function plainMaterials(s) {
    const key = `${s.color}|${s.finish}`;
    if (plainCache?.key === key) return plainCache;
    plainCache?.mats.forEach((m) => (m.map?.dispose(), m.dispose()));
    const insideMat = makeMaterial(drawFace(300, 300, { ...s, color: '#f3f1ec' }), s.finish === 'kraft' ? 'kraft' : 'mat');
    insideMat.side = THREE.FrontSide;
    const plainMat = makeMaterial(drawFace(300, 300, s), s.finish);
    plainMat.side = THREE.BackSide;
    const insideBackMat = insideMat.clone(); // carton brut aussi sur la face extérieure (couches doublées repliées à l'intérieur)
    insideBackMat.side = THREE.BackSide;
    const mats = [insideMat, plainMat, insideBackMat];
    mats.forEach((m) => (m.userData.shared = true));
    plainCache = { key, insideMat, plainMat, insideBackMat, mats };
    return plainCache;
  }

  // ---------- Panneau : face extérieure imprimée (dessous à plat), face intérieure en carton brut ----------
  function makePanelFactory(s, k) {
    const { insideMat, plainMat, insideBackMat } = plainMaterials(s);

    // inset : nombre de « couches » vers l'intérieur. Un rabat replié contre une paroi est légèrement
    // décalé pour rester caché derrière elle (sinon les deux surfaces se confondent et le rabat transparaît).
    // holes : perçages circulaires [x, z, rayon] en mm, dans le même repère que pts.
    return function panel(pts, { art = false, artInside = false, up = '-z', part = null, crease = false, inset = 0, holes = [], slots = [], polyHoles = [], only3d = false, only2d = false, noContour = false, lining = false, skipEdges = null } = {}) {
      const [ua, uc] = UP[up];
      const right = [uc, -ua]; // « droite » vue depuis l'extérieur
      const proj = ([x, z]) => [x * right[0] + z * right[1], x * ua + z * uc];
      const P = pts.map(proj);
      const u0 = Math.min(...P.map((p) => p[0]));
      const u1 = Math.max(...P.map((p) => p[0]));
      const v0 = Math.min(...P.map((p) => p[1]));
      const v1 = Math.max(...P.map((p) => p[1]));

      const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x * k, -z * k)));
      holes.forEach(([x, z, r]) => {
        const h = new THREE.Path();
        h.absarc(x * k, -z * k, r * k, 0, Math.PI * 2, true);
        shape.holes.push(h);
      });
      // slots : trous allongés à bouts ronds [x0, z0, x1, z1] en mm (rayon = demi-hauteur)
      const slotPts = (x0, z0, x1, z1, n = 10) => {
        const r = Math.min(x1 - x0, z1 - z0) / 2;
        const cz = (z0 + z1) / 2;
        const pts = [];
        for (let i = 0; i <= n; i++) pts.push([x1 - r + r * Math.sin((i / n) * Math.PI), cz - r * Math.cos((i / n) * Math.PI)]);
        for (let i = 0; i <= n; i++) pts.push([x0 + r - r * Math.sin((i / n) * Math.PI), cz + r * Math.cos((i / n) * Math.PI)]);
        return pts;
      };
      slots.forEach((sl) => {
        const h = new THREE.Path();
        slotPts(...sl).forEach(([x, z], i) => (i ? h.lineTo(x * k, -z * k) : h.moveTo(x * k, -z * k)));
        shape.holes.push(h);
      });
      polyHoles.forEach((pts) => {
        const h = new THREE.Path();
        pts.forEach(([x, z], i) => (i ? h.lineTo(x * k, -z * k) : h.moveTo(x * k, -z * k)));
        shape.holes.push(h);
      });
      const geo = new THREE.ShapeGeometry(shape, 32);
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const [pu, pv] = proj([pos.getX(i) / k, -pos.getY(i) / k]);
        uv.setXY(i, (pu - u0) / (u1 - u0 || 1), (pv - v0) / (v1 - v0 || 1));
      }
      uv.needsUpdate = true;
      geo.rotateX(-Math.PI / 2);

      let outMat = lining ? insideBackMat : plainMat;
      if (art || crease) {
        outMat = makeMaterial(drawFace(u1 - u0, v1 - v0, s, { art, crease }), s.finish);
        outMat.side = THREE.BackSide;
      }
      const outside = new THREE.Mesh(geo, outMat);
      // artInside : le décor est sur la face intérieure (visible par l'ouverture, p. ex. le fond d'un présentoir ouvert)
      let inMat = insideMat;
      if (artInside) {
        inMat = makeMaterial(drawFace(u1 - u0, v1 - v0, s, { art: artInside }), s.finish);
        if (inMat.map) {
          inMat.map.wrapS = THREE.RepeatWrapping;
          inMat.map.repeat.x = -1;
          inMat.map.offset.x = 1;
        }
      }
      const inside = new THREE.Mesh(geo, inMat);
      outside.receiveShadow = inside.receiveShadow = true;
      const outline = pts.map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k));
      outline.push(outline[0].clone());
      const g = new THREE.Group();
      // skipEdges : indices des bords (de pts[i] à pts[i+1]) qui sont des plis, donc sans trait de coupe
      let contour;
      if (skipEdges && skipEdges.length) {
        const segs = [];
        pts.forEach((p, i) => {
          if (skipEdges.includes(i)) return;
          segs.push(outline[i], outline[(i + 1) % pts.length]);
        });
        contour = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs), cutMat);
      } else contour = new THREE.Line(new THREE.BufferGeometry().setFromPoints(outline), cutMat);
      // Rabats intérieurs : leur contour ne sert qu'au patron 2D. En 3D, collés contre une paroi ou le
      // couvercle, il transparaîtrait à travers.
      contour.userData.innerContour = inset !== 0;
      contour.userData.only3d = only3d; // contour visible en 3D seulement (le patron 2D a son propre tracé)
      g.add(outside, inside, contour);
      if (noContour) {
        contour.visible = false; // bords qui sont des plis, pas des coupes
        contour.userData.hiddenContour = true; // jamais rétabli par le pliage (voir finish)
      }
      if (noContour && only3d) contour.userData.only3d = contour.userData.innerContour = false; // sinon finish() le rendrait visible en 3D
      if (only2d) g.userData.only2d = true; // pièce visible seulement sur le patron à plat (repliée à l'intérieur une fois montée)
      polyHoles.forEach((pts) => {
        const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat);
        loop.userData.innerContour = true;
        g.add(loop);
      });
      slots.forEach((sl) => {
        const ring = slotPts(...sl).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k));
        const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring), cutMat);
        loop.userData.innerContour = true;
        g.add(loop);
      });
      // Contour des perçages : utile au patron 2D seulement.
      holes.forEach(([x, z, r]) => {
        const ring = Array.from({ length: 32 }, (_, i) => {
          const a = (i / 32) * Math.PI * 2;
          return new THREE.Vector3((x + r * Math.cos(a)) * k, -0.0015, (z + r * Math.sin(a)) * k);
        });
        const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring), cutMat);
        loop.userData.innerContour = true;
        g.add(loop);
      });
      g.userData.part = part;
      g.userData.isPanel = true; // contour (mm, repère local) : sert à rattacher plis et coupes à la pièce qui les porte (voir finish)
      g.userData.outlinePts = pts;
      g.position.y = inset * 0.006; // +y local = côté intérieur du carton
      return g;
    };
  }

  function hinge(parent, x, z, k) {
    const h = new THREE.Group();
    h.position.set(x * k, 0, z * k);
    parent.add(h);
    return h;
  }

  function foldLine(parent, a, b, k) {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(a[0] * k, -0.003, a[1] * k),
      new THREE.Vector3(b[0] * k, -0.003, b[1] * k),
    ]);
    const line = new THREE.Line(geo, foldMat);
    line.computeLineDistances();
    line.userData.fold = true;
    parent.add(line);
  }

  // Épaisseur réelle du carton : dalle de « mm » millimètres prolongeant une pièce vers l'intérieur (+y local). À plat, seule la feuille est tracée.
  function makeSlabber(s, k, mm) {
    const mat = plainMaterials(s).insideMat.clone();
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = 2;
    mat.polygonOffsetUnits = 2;
    return (pts, holes = []) => {
      const v2 = (l) => l.map(([x, z]) => new THREE.Vector2(x * k, -z * k));
      const shape = new THREE.Shape(v2(pts));
      holes.forEach((hole) => shape.holes.push(new THREE.Path(v2(hole)))); // découpes (poignées, fenêtres) : la dalle reste ajourée
      const geo = new THREE.ExtrudeGeometry(shape, { depth: mm * k, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, mat);
      m.userData.only3d = true;
      m.userData.noCast = true;
      return m;
    };
  }

  // ---------- Assemblage commun : orientation, échelle 2D / 3D, centrage, cotes ----------
  // opts.pin : la pièce de base (à l'origine du contenu) reste en place pendant le pliage au lieu de recentrer la boîte
  // englobante à chaque image (qui fait dériver tout le patron quand des pièces se déplacent loin du plateau).
  function finish(content, k, fold, q1, dims, opts = {}) {
    if (buildMode.still) {
      const stood = !!(opts.upright || opts.noTurn);
      opts = { noLines: true, noTurn: true, pin: true, still: true, ...opts }; // réglages communs ; une boîte peut les surcharger
      if (!stood) q1 = Q_GABLE; // patron dressé face à la caméra, les pièces se replient vers elle
    } else if (buildMode.flat) opts = { noLines: true, ...opts }; // boîtes posées sur leur plancher : orientation d'origine, mais aucun trait pendant le pliage
    let pin = null;
    const stand = !!(opts.upright || opts.noTurn); // patron dressé : mêmes cotes et mêmes dimensions à plat que l’option upright
    const g = new THREE.Group();
    g.add(content);

    // Rattachement des plis et coupes à leur pièce : dans les anciens modèles ils sont posés sur le patron entier et resteraient en place pendant
    // le pliage. À plat, on cherche la pièce qui contient chaque trait (découpé en tronçons s'il traverse plusieurs pièces) et on le lui confie.
    (function adoptLines() {
      fold(0, 0);
      content.updateMatrixWorld(true);
      const groups = [];
      content.traverse((o) => o.userData.isPanel && groups.push(o));
      if (!groups.length) return;
      const invs = groups.map((p) => p.matrixWorld.clone().invert());
      const nearPoly = (pts, x, z, tol) => {
        let c = false;
        let best = Infinity;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, zi] = pts[i];
          const [xj, zj] = pts[j];
          if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
          const dx = xj - xi;
          const dz = zj - zi;
          const u = dx || dz ? Math.max(0, Math.min(1, ((x - xi) * dx + (z - zi) * dz) / (dx * dx + dz * dz))) : 0;
          best = Math.min(best, Math.hypot(x - (xi + u * dx), z - (zi + u * dz)));
        }
        return c || best <= tol;
      };
      let allowed = null; // indices autorisés (pour les traits posés sur une charnière : seules les couches décalées qui s'y trouvent)
      const ownerAt = (wp) => {
        for (let i = 0; i < groups.length; i++) {
          if (allowed && !allowed.includes(i)) continue;
          const lp = wp.clone().applyMatrix4(invs[i]);
          if (nearPoly(groups[i].userData.outlinePts, lp.x / k, lp.z / k, 0.6)) return i;
        }
        return -1;
      };
      const cands = [];
      content.traverse((o) => {
          if (o.isLine && (o.parent === content || o.parent === opts.root)) cands.push(o); // les traits posés sur le patron entier ne suivent aucune pièce
          // traits posés sur une charnière à côté d'une couche décalée (inset) : ils doivent suivre le décalage de cette couche (sinon ils affleurent la paroi voisine)
          else if (o.isLine && o.parent && !o.userData.isPanel && !o.parent.userData.isPanel && o.parent !== content && o.parent !== opts.root && groups.some((gg) => gg.parent === o.parent && Math.abs(gg.position.y) > 1e-6)) cands.push(o);
      });
      cands.forEach((l) => {
        const pos = l.geometry.attributes.position;
        if (!pos || pos.count < 2) return;
        allowed = l.parent === content || l.parent === opts.root ? null : groups.map((gg, i) => (gg.parent === l.parent && Math.abs(gg.position.y) > 1e-6 ? i : -1)).filter((i) => i >= 0);
        const wps = [];
        for (let i = 0; i < pos.count; i++) wps.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(l.matrixWorld));
        const home = l.parent;
        const homeInv = l.matrixWorld.clone().invert();
        const make = (pts, owner, closed) => {
          if (pts.length < 2) return;
          const target = owner >= 0 ? groups[owner] : home;
          const inv = owner >= 0 ? invs[owner] : homeInv;
          const geo = new THREE.BufferGeometry().setFromPoints(pts.map((p) => p.clone().applyMatrix4(inv)));
          const nl = new (closed ? THREE.LineLoop : THREE.Line)(geo, l.material);
          nl.userData = { ...l.userData };
          nl.renderOrder = l.renderOrder;
          if (l.material.isLineDashedMaterial) nl.computeLineDistances();
          target.add(nl);
        };
        // un tracé est découpé en tronçons selon la pièce qui le porte (un contour entier traverse plusieurs pièces)
        const split = (pts, closed) => {
          const seq = closed ? [...pts, pts[0]] : pts;
          const runs = [];
          let cur = null;
          const push = (p, o) => {
            if (!cur || cur.o !== o) {
              if (cur) cur.pts.push(p.clone());
              cur = { o, pts: [p.clone()] };
              runs.push(cur);
            } else cur.pts.push(p.clone());
          };
          for (let i = 0; i + 1 < seq.length; i++) {
            const m = Math.max(1, Math.ceil(seq[i].distanceTo(seq[i + 1]) / k / 0.8));
            for (let j = i === 0 ? 0 : 1; j <= m; j++) {
              const p = seq[i].clone().lerp(seq[i + 1], j / m);
              push(p, ownerAt(p));
            }
          }
          if (runs.length === 1) make(closed ? pts : runs[0].pts, runs[0].o, closed);
          else runs.forEach((r) => make(r.pts, r.o, false));
        };
        if (l.isLineSegments) for (let i = 0; i + 1 < wps.length; i += 2) split([wps[i], wps[i + 1]], false);
        else split(wps, l.isLineLoop);
        home.remove(l);
      });
    })();
    // À plat, côté imprimé en haut : retourné autour de l'axe vertical du patron, pour garder le haut en haut.
    const q0 = opts.upright || opts.noTurn ? q1.clone() : opts.noFlip ? new THREE.Quaternion() : new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI); // noFlip : le patron ne se retourne pas, il se plie à l'endroit
    const box3 = new THREE.Box3();
    const faceBox = new THREE.Box3();
    const size = new THREE.Vector3();
    const folds = [];
    const meshes = [];
    const only3d = [];
    const only2d = [];
    const alwaysCut = []; // traits de coupe toujours visibles (contours de la boîte montée)
    const keepCut = []; // coupes qui restent tracées pendant le pliage (masquées une fois la boîte montée)
    content.traverse((o) => {
      if (o.userData.hiddenContour) return; // contour de pli (noContour) : jamais tracé, ni à plat ni en 3D
      if (o.userData.only2d) only2d.push(o);
      if (o.userData.only3d) only3d.push(o);
      else if (o.userData.cutAlways) alwaysCut.push(o);
      else if (o.userData.cutKeep) keepCut.push(o);
      else if (o.userData.fold || o.userData.innerContour) folds.push(o);
      if (o.isMesh) meshes.push(o);
    });

    // Plis et coupes intérieures vus de l'extérieur : le patron est tracé sur la face intérieure (+y) ; pendant le pliage la caméra voit l'autre face.
    // Chaque trait a donc une copie côté extérieur (-y), visible seulement quand la caméra regarde cette face (voir le test d'occlusion).
    // lineOnFace : un seul trait par pli ou coupe, posé exactement sur la face (les faces sont légèrement reculées pour que le trait passe devant, des deux côtés) :
    // pas de double trait, et le test de profondeur du GPU masque tout trait recouvert par une autre pièce
    const onFace = !opts.hardware; // tous les modèles (sauf ceux qui gèrent déjà leur profondeur) : traits sur la face, masqués par le tampon de profondeur
    // onFace : chaque trait existe en deux exemplaires, 0,0012 de part et d'autre de la face : le tampon de profondeur ne montre que celui du côté
    // regardé, et un trait d'une pièce recouverte par une autre (à plus de 0,004) reste caché, quel que soit l'angle
    if (onFace) {
      [folds, keepCut, alwaysCut].forEach((list) => {
        list.slice().forEach((f) => {
          if (!f.isLine || !f.parent) return;
          const c = f.clone();
          c.geometry = f.geometry.clone(); // géométrie propre : la plage de dessin dépend du côté regardé
          c.userData = { ...f.userData, twin: -1 };
          f.userData.twin = 1;
          f.parent.add(c);
          list.push(c);
          if (f.userData.only2d) only2d.push(c); // la copie suit le trait : un trait réservé au patron à plat ne doit pas apparaître en 3D
          if (f.userData.only3d) only3d.push(c);
        });
      });
    }
    const outsideCopies = [];
    const keepLines = !opts.legacyLines; // legacyLines : anciens modèles dont les traits ne suivent pas les pièces (ils restent tracés seulement à plat)
    if (!opts.hardware && !onFace && keepLines) {
      [...folds, ...keepCut].forEach((f) => {
        if (!f.isLine || !f.parent) return;
        const c = f.clone();
        c.userData = { ...f.userData, outsideCopy: true };
        f.parent.add(c);
        outsideCopies.push(c);
      });
    }

    // sans retournement, le dessus du patron est le côté +y : plis et coupes (tracés en y = -0,003) passent au-dessus des faces
    // (les pièces superposées sont décalées de inset × 0,006 : le tracé doit passer au-dessus de la plus haute)
    const lifted = opts.noFlip || onFace ? [...folds, ...keepCut, ...alwaysCut] : [];
    // opts.hardware : les traits sont posés à 0,6 mm (échelle de la scène) au-dessus de LEUR face (le builder les place dans le groupe de la pièce qui les porte) ;
    // c'est le tampon de profondeur du GPU qui cache alors tout trait recouvert par une autre pièce, sans calcul de visibilité à part.
    const hw = !!opts.hardware;
    lifted.forEach((f) => (f.userData.y0 = f.position.y));
    lifted.forEach((f) => (f.userData.vy = f.geometry.attributes.position.getY(0)));
    const lsign = opts.outsideView ? -1 : 1; // outsideView : la caméra voit la face extérieure (côté -y) : traits et plis sont soulevés de ce côté
    const lift0 = stand ? 0.005 : 0.03; // patron dressé vu de biais : un trait trop soulevé paraîtrait détaché du bord (double contour)
    if (!onFace) lifted.forEach((f) => (f.position.y += lsign * lift0));

    // Occlusion des traits : un pli ou une coupe n'est tracé que s'il est visible depuis la caméra, c'est-à-dire non caché par une AUTRE pièce
    // (la face qui porte le trait ne compte pas : les plis se voient par transparence du patron pendant le pliage). Évite les traits qui transparaissent
    // à travers le couvercle, les parois ou les rabats repliés, quelle que soit la complexité du pliage. Actif seulement en 3D (t > 0).
    let occlude = false;
    const rc = new THREE.Raycaster();
    const camP = new THREE.Vector3();
    const pa = new THREE.Vector3();
    const pb = new THREE.Vector3();
    const pc = new THREE.Vector3();
    const rd = new THREE.Vector3();
    const nW = new THREE.Vector3();
    let seenFrame = -1;
    let occluders = [];
    let occBoxArr = [];
    let folded = false;
    const shown = (o) => {
      for (; o; o = o.parent) if (!o.visible) return false;
      return true;
    };
    const lineCache = [];
    let fcFrame = -1;
    let fcMeshes = [];
    let fcSig = 0;
    let fcBoxes = [];
    const fcHit = new THREE.Vector3();
    let fcSame = false;
    const fcRay = new THREE.Raycaster();
    const fcP = new THREE.Vector3();
    const fcN = new THREE.Vector3();
    const fcTo = new THREE.Vector3();
    // Le papier d'une autre pièce passe-t-il devant le point pt du trait l ? On compare, sur le rayon caméra → pt, la surface de la pièce qui porte le trait
    // (dOwn) à celle de la première autre pièce (dOther) : si l'autre est devant, le trait est derrière du papier. Les pièces plaquées à quelques dixièmes de mm
    // s'ordonnent ainsi sans dépendre de la précision du tampon de profondeur ; si la pièce du trait n'est pas touchée, une autre pièce devant ou à moins de 2 mm derrière le recouvre.
    // le point touché est-il sur le bord de la pièce (à moins de 0,9 mm) ? Un pli est à la jonction de deux pièces : le voisin ne le recouvre pas.
    const hitV = new THREE.Vector3();
    const onEdge = (h) => {
      const pg = h.object.parent;
      const poly = pg && pg.userData.outlinePts;
      if (!poly) return false;
      hitV.copy(h.point);
      pg.worldToLocal(hitV);
      const px = hitV.x / k;
      const pz = hitV.z / k;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const L2 = dx * dx + dz * dz || 1;
        const u = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L2));
        if (Math.hypot(px - (a[0] + u * dx), pz - (a[1] + u * dz)) < 0.9) return true;
      }
      return false;
    };
    const hitCover = (l, pt, camPos, ms, boxes) => {
      fcTo.copy(pt).sub(camPos);
      const dist = fcTo.length();
      fcRay.set(camPos, fcTo.normalize());
      fcRay.near = 0;
      // 1. autres pièces : rien à moins de 2 mm derrière le trait → découvert ; une pièce nettement devant (plus de 1,5 mm) → recouvert sans autre calcul
      fcRay.far = dist + 0.002;
      let dOther = Infinity;
      for (let q = 0; q < ms.length; q++) {
        const m = ms[q];
        if (m.parent === l.parent || m.parent.parent === l.parent) continue;
        const hit = fcRay.ray.intersectBox(boxes[q], fcHit);
        if (!hit || hit.distanceTo(camPos) > fcRay.far) continue;
        const h = fcRay.intersectObject(m, false);
        if (!h.length || onEdge(h[0])) continue;
        if (h[0].distance < dist - 0.0015) return true;
        dOther = Math.min(dOther, h[0].distance);
      }
      if (dOther === Infinity) return false;
      // 2. pièce quasi plaquée au trait : on la compare à la surface de la pièce qui porte le trait
      fcRay.far = dist + 0.01;
      let dOwn = Infinity;
      for (let q = 0; q < ms.length; q++) {
        const m = ms[q];
        if (m.parent !== l.parent && m.parent.parent !== l.parent) continue;
        const hit = fcRay.ray.intersectBox(boxes[q], fcHit);
        if (!hit || hit.distanceTo(camPos) > fcRay.far) continue;
        const h = fcRay.intersectObject(m, false);
        if (h.length) dOwn = Math.min(dOwn, h[0].distance);
      }
      return dOwn === Infinity || dOther < dOwn - 0.0002;
    };
    // Trait en partie recouvert par une autre pièce : on ne garde que la plus longue portion découverte (bornes affinées par dichotomie).
    // covered(i) : vrai si le sommet i est caché. Renvoie faux si tout le trait est caché ; sinon règle drawRange.
    const cutRuns = (dr, n, covered) => {
      const K = Math.min(n, Math.max(14, Math.min(70, Math.ceil(n / 3))));
      const idx = [];
      for (let k = 0; k < K; k++) idx.push(Math.round((k * (n - 1)) / (K - 1)));
      const cov = idx.map((i) => covered(i));
      const hidden = cov.filter(Boolean).length;
      dr.start = 0;
      dr.count = Infinity;
      if (hidden === 0) return true;
      if (hidden === K) return false;
      let best = null;
      for (let k = 0; k < K; k++) {
        if (cov[k]) continue;
        let e = k;
        while (e + 1 < K && !cov[e + 1]) e++;
        if (!best || e - k > best[1] - best[0]) best = [k, e];
        k = e;
      }
      let s0 = idx[best[0]];
      let s1 = idx[best[1]];
      if (best[0] > 0) {
        let lo = idx[best[0] - 1];
        let hi = s0;
        while (hi - lo > 1) {
          const m = (lo + hi) >> 1;
          if (covered(m)) lo = m;
          else hi = m;
        }
        s0 = hi;
      }
      if (best[1] < K - 1) {
        let lo = s1;
        let hi = idx[best[1] + 1];
        while (hi - lo > 1) {
          const m = (lo + hi) >> 1;
          if (covered(m)) hi = m;
          else lo = m;
        }
        s1 = lo;
      }
      dr.start = s0;
      dr.count = s1 - s0 + 1;
      return true;
    };
    content.traverse((l) => {
      if (!l.isLine || l.userData.tearDetail) return; // la bande de déchirure gère elle-même sa visibilité (voir buildGable)
      if (onFace) {
        // Tous les traits : (1) un trait en double exemplaire n'est dessiné que du côté de sa pièce que la caméra regarde ;
        // (2) un trait d'une couche décalée (rabat replié contre une paroi, patte) est à quelques millièmes de la paroi qui le recouvre, trop près pour s'en remettre
        // au tampon de profondeur : trois rayons caméra → trait, et s'ils rencontrent une autre pièce avant lui, il n'est pas dessiné.
        // Le reste (trait derrière une pièce lointaine) est masqué par le tampon de profondeur.
        if (l.parent && l.geometry.attributes.position) {
          l.onBeforeRender = (renderer, scene, camera) => {
            const attr0 = l.geometry.attributes.position;
            let show = true;
            if (l.userData.twin !== undefined) {
              fcP.fromBufferAttribute(attr0, 0).applyMatrix4(l.matrixWorld);
              fcN.setFromMatrixColumn(l.parent.matrixWorld, 1).normalize();
              fcTo.copy(camera.position).sub(fcP);
              show = (fcN.dot(fcTo) >= 0 ? 1 : -1) === l.userData.twin;
            }
            if (!folded) {
              // patron à plat : pas de pièce devant une autre
              l.geometry.drawRange.start = 0;
              l.geometry.drawRange.count = show ? Infinity : 0;
              l.userData.fcDone = false;
              return;
            }
            const frame = renderer.info.render.frame;
            if (frame !== fcFrame) {
              fcFrame = frame;
              fcMeshes = meshes.filter((m) => m.visible);
              // boîtes englobantes en repère monde (rejet rapide des rayons)
              fcBoxes = fcMeshes.map((m) => {
                if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
                return new THREE.Box3().copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).expandByScalar(0.002);
              });
              // rien n’a bougé (caméra, pièces) depuis l’image précédente : on garde les décisions
              let sig = 0;
              camera.matrixWorld.elements.forEach((e, i) => (sig += e * (i + 1)));
              fcMeshes.forEach((m, mi) => m.parent.matrixWorld.elements.forEach((e, i) => (sig += e * (i + 1) * (mi + 2))));
              fcSame = sig === fcSig;
              fcSig = sig;
            }
            if (fcSame && l.userData.fcDone) return;
            l.userData.fcDone = true;
            const dr = l.geometry.drawRange;
            dr.start = 0;
            if (show) {
              const n = attr0.count;
              // rayon caméra → sommet i (ou milieu de i et j) : vrai si une autre pièce passe devant
              const covered = (i, j = i) => {
                fcP.fromBufferAttribute(attr0, i);
                if (i !== j) fcP.add(fcN.fromBufferAttribute(attr0, j)).multiplyScalar(0.5);
                fcP.applyMatrix4(l.matrixWorld);
                return hitCover(l, fcP, camera.position, fcMeshes, fcBoxes);
              };
              if (n <= 2) {
                // petits segments (tirets, rayons) : un seul rayon, au milieu
                if (covered(0, 1)) show = false;
              } else if (!cutRuns(dr, n, covered)) show = false;
              else if (dr.count !== Infinity) return;
            }
            dr.count = show ? Infinity : 0;
          };
        }
        return;
      }
      const attr = l.geometry.attributes.position;
      l.onBeforeRender = (renderer, scene, camera) => {
        const dr = l.geometry.drawRange;
        if (!folded || !attr || attr.count < 2) {
          dr.start = 0;
          dr.count = Infinity;
          return;
        }
        const frame = renderer.info.render.frame;
        if (frame !== seenFrame) {
          seenFrame = frame;
          occluders = meshes.filter(shown);
          occBoxArr = occluders.map((m) => {
            if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
            return new THREE.Box3().copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).expandByScalar(0.002);
          });
        }
        camera.getWorldPosition(camP);
        const n = attr.count;
        // même découpe point par point que pour les autres traits : la partie cachée derrière une pièce n'est pas affichée
        const cutL = () => {
          if (n <= 2) return;
          const coveredL = (i) => {
            pa.fromBufferAttribute(attr, i);
            l.localToWorld(pa);
            return hitCover(l, pa, camP, occluders, occBoxArr);
          };
          if (!cutRuns(dr, n, coveredL)) dr.count = 0;
        };
        if (!occlude) {
          dr.start = 0;
          dr.count = Infinity;
          cutL();
          return;
        }
        pa.fromBufferAttribute(attr, 0);
        pb.fromBufferAttribute(attr, n - 1);
        pc.copy(pa).add(pb).multiplyScalar(0.5);
        // la face qui porte le trait ne le cache que si la caméra la regarde par le dos (trait d'une pièce repliée à l'envers, tourné vers la paroi)
        pa.copy(pc);
        l.localToWorld(pa);
        rd.setFromMatrixColumn(l.parent.matrixWorld, 1);
        const sy = rd.length();
        nW.copy(rd).normalize();
        rd.copy(nW);
        const fromBack = (l.userData.outsideCopy ? -1 : 1) * rd.dot(camP.clone().sub(pa)) < -0.002;
        // un pli (pointillé) porté par la face tournée vers la paroi est simplement derrière le papier : jamais visible
        if (fromBack && l.material.isLineDashedMaterial) {
          dr.count = 0;
          return;
        }
        const list = fromBack ? occluders : occluders.filter((m) => m.parent !== l.parent && m.parent.parent !== l.parent);
        let visible = false;
        for (const i of [0, (n >> 1) & ~1, n - 1]) {
          pa.fromBufferAttribute(attr, i).lerp(pc, 0.12);
          l.localToWorld(pa);
          // deepCull : le test se fait sur la surface du papier (et non au-dessus du trait soulevé), pour que des couches repliées très serrées se cachent entre elles
          if (l.userData.deepCull) pa.addScaledVector(nW, -l.position.y * sy);
          rd.copy(pa).sub(camP);
          const dist = rd.length();
          rc.set(camP, rd.normalize());
          rc.near = 0;
          rc.far = dist - (l.userData.deepCull ? 0.0008 : 0.004);
          if (!rc.intersectObjects(list, false).length) {
            visible = true;
            break;
          }
        }
        dr.start = 0;
        dr.count = visible ? Infinity : 0;
        if (visible) cutL();
      };
      lineCache.push(l);
    });

    let pinY = null; // still : hauteur fixe (boîte montée posée au sol), pour que rien ne saute quand les rabats du fond se replient
    function place(t, o, scale) {
      fold(t, o);
      content.quaternion.slerpQuaternions(q0, q1, ease(t));
      content.scale.setScalar(scale);
      content.position.set(0, 0, 0);
      // Boîte englobante des seules faces visibles : les traits du patron (plis, coupes) masqués en 3D ne doivent pas décaler le centre.
      content.updateMatrixWorld(true);
      box3.makeEmpty();
      let groundMin = Infinity; // groundParts : le sol est le bas de ces pièces (un rabat doublé qui dépasse sous le plancher n'est pas un pied)
      content.traverseVisible((o) => {
        if (!o.isMesh) return;
        box3.union(faceBox.setFromObject(o, !!opts.preciseGround)); // preciseGround : boîte exacte des sommets (la boîte rapide agrandit les panneaux inclinés et le sol se retrouve trop bas : la boîte flotte)
        if (opts.groundParts) {
          let p = o;
          while (p && !p.userData.part) p = p.parent;
          if (p && opts.groundParts.includes(p.userData.ground ? 'ground' : p.userData.part)) groundMin = Math.min(groundMin, faceBox.min.y);
        }
      });
      const cx = (box3.min.x + box3.max.x) / 2;
      const cz = (box3.min.z + box3.max.z) / 2;
      // À plat, le patron est un peu décalé vers le bas de l'écran pour laisser la place au badge en haut.
      // la pièce de base glisse vers le centre pendant le premier tiers du pliage, puis tout se plie autour d'elle
      const yy = opts.still && pinY !== null ? pinY : -(groundMin < Infinity ? groundMin : box3.min.y) + (opts.groundEps ?? 0.002); // groundEps : jeu entre le bas de la boîte et le sol (un jeu laisse passer une ligne claire sous l'arête, à côté de l'ombre)
      if (pin && t > 0) {
        const w = opts.still || opts.noSlide ? 1 : 1 - ease(Math.min(1, t / 0.33)); // noSlide : le fond ne glisse pas
        content.position.set(pin[0] * w, yy, pin[1] * w);
      }
      else content.position.set(-cx, yy, -cz + (opts.still ? 0 : 0.18) * (1 - ease(t)));
      content.updateMatrixWorld(true);
      return box3.max.y - box3.min.y;
    }

    // Échelle à plat : le patron entier tient dans la même zone que le présentoir déplié.
    place(0, 0, 1);
    box3.getSize(size); // place() vient de calculer la boîte englobante
    const flatScale = opts.still || opts.noZoom ? 1 : 3.1 / Math.max(size.x, size.z); // still : la maquette ne change ni de taille ni de place
    // Format à plat du patron (mm), largeur × hauteur telles qu'affichées en 2D.
    const flatSize = { w: Math.round(size.x / k), l: Math.round((stand ? size.y : size.z) / k) };
    place(0, 0, flatScale);
    if (opts.pin) pin = [content.position.x, content.position.z];
    if (opts.still) {
      place(1, 0, 1);
      pinY = content.position.y;
      place(0, 0, flatScale);
    }

    // Cotes A, B, H sur le patron à plat (positions calculées à plat, côté imprimé).
    const dimGroup = new THREE.Group();
    g.add(dimGroup);
    const toWorld = (x, z) => (stand ? content.localToWorld(new THREE.Vector3(x * k, 0, z * k)) : content.localToWorld(new THREE.Vector3(x * k, 0, z * k)).setY(0.02));
    dims.forEach(([letter, a, b, value]) =>
      dimGroup.add(letter === 'note' ? makeNote(toWorld(...a), b && toWorld(...b), value) : makeDimension(letter, toWorld(...a), toWorld(...b), value, stand))
    );

    function setState(t, o = 0) {
      const scale = flatScale + ((opts.endScale ?? 1) - flatScale) * ease(t); // endScale : taille de la boîte montée (la caméra ne bouge pas, la boîte grandit pour remplir le cadre)
      let anim = false;
      for (let p = g; p; p = p.parent) if (p.userData.animating) anim = true;
      const hideAll = opts.noLines && anim; // animation de pliage : ni traits ni cotes, dès la première image
      dimGroup.visible = t === 0 && !hideAll;
      occlude = t > 0 && !hw;
      folded = t > 0;
      // lowLift : montée, les tracés des pièces dos à dos (cloisons) ne doivent pas se dédoubler : soulèvement minimal
      lifted.forEach((f) => (f.position.y = onFace ? f.userData.y0 - f.userData.vy + 0.0012 * (f.userData.twin ?? 1) : hw && t > 0 ? 0.0006 - f.userData.vy : f.userData.y0 + lsign * (opts.lowLift && t > 0 ? (opts.lift ?? 0.008) : lift0)));
      folds.forEach((f) => (f.visible = keepLines ? t < (f.userData.hideAfter ?? 1) : t === 0)); // plis et coupes intérieures : tracés pendant tout le pliage (et le dépliage), retirés seulement une fois la boîte montée
      keepCut.forEach((f) => (f.visible = t < (f.userData.hideAfter ?? 1)));
      outsideCopies.forEach((f) => (f.visible = t > 0 && t < (f.userData.hideAfter ?? 1)));
      only3d.forEach((f) => (f.visible = t > 0 && t >= (f.userData.showAt ?? 0)));
      only2d.forEach((f) => (f.visible = t === 0));
      const h = place(t, o, scale);
      // pendant le pliage (et le dépliage), seuls les traits de coupe noirs restent : les plis bleus ne se voient qu'à plat
      if (hideAll && t === 0) content.traverse((o2) => o2.isLine && (o2.visible = false));
      if (t > 0) content.traverse((o2) => o2.isLine && (o2.userData.fold || (opts.noLines && !o2.userData.paperLine && !(o2.userData.keepLine && t >= 1))) && (o2.visible = false)); // keepLine : la bande de déchirure ne se trace que sur la boîte terminée
      content.traverse((o2) => o2.isLine && o2.userData.tearDetail && ((o2.visible = true), (o2.userData.flatNow = t === 0))); // la bande de déchirure dentelée ne change jamais
      meshes.forEach((m) => (m.castShadow = t > 0 && !m.userData.noCast)); // noCast : couche cachée derrière une autre (évite l'auto-ombrage)
      return h;
    }

    return { group: g, setState, flatSize };
  }

  const Q_STANDING = new THREE.Quaternion()
    .setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
  const Q_GABLE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2); // comme Q_STANDING, tourné d un demi-tour : la face avec l ailette et la bande de déchirure est la face avant
  const Q_FLAT = new THREE.Quaternion();

  // Attribution géométrique des traits : un trait appartient à la pièce dont le contour le contient (à 0,35 mm près ; sur une
  // arête commune, la première pièce déclarée). Évite les seuils écrits à la main, qui laissaient des traits sur la mauvaise pièce.
  const makeOwner = (entries) => {
    const inside = (pts, x, y) => {
      let c = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    const dist = (pts, x, y) => {
      let best = Infinity;
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        const dx = bx - ax;
        const dy = by - ay;
        const u = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0;
        best = Math.min(best, Math.hypot(x - (ax + u * dx), y - (ay + u * dy)));
      }
      return best;
    };
    return (x, y) => {
      let near = null;
      let nd = Infinity;
      for (const e of entries) {
        const dd = inside(e.pts, x, y) ? 0 : dist(e.pts, x, y);
        if (dd <= 0.35) return e.n;
        if (dd < nd) {
          nd = dd;
          near = e.n;
        }
      }
      return near;
    };
  };

  // Cotes A, B (au-dessus du patron, à la hauteur yDim) et H (à droite de la patte de collage).
  const bodyDims = (A, B, H, glue, yDim) => [
    ['A', [-A / 2, yDim], [A / 2, yDim], A],
    ['B', [A / 2, yDim], [A / 2 + B, yDim], B],
    ['H', [A / 2 + B + glue + 25, -H / 2], [A / 2 + B + glue + 25, H / 2], H],
  ];

  // ---------- Boîte linéaire à pattes opposées ----------
  function buildBox(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const k = SCENE_SIZE / Math.max(A, B, H);
    const tuck = Math.min(18, B * 0.35);
    const dust = Math.min(B * 0.7, A * 0.45);
    const bevel = B * 0.35; // biseau des rabats anti-poussière (sert aussi au calcul d'ouverture)
    const glue = Math.min(15, B * 0.4);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();

    // Corps : [dos A][côté B][face A][côté B][patte de collage], face au centre.
    content.add(panel(rect(-A / 2, -H / 2, A / 2, H / 2), { art: has('front'), part: 'front' }));
    const sR = hinge(content, A / 2, 0, k);
    sR.add(panel(rect(0, -H / 2, B, H / 2), { art: has('sideR'), part: 'side' }));
    const gl = hinge(sR, B, 0, k);
    gl.add(panel([[0, -H / 2 + 3], [glue, -H / 2 + 3 + glue * 0.5], [glue, H / 2 - 3 - glue * 0.5], [0, H / 2 - 3]], { part: 'glue', inset: 1 }));
    const sL = hinge(content, -A / 2, 0, k);
    sL.add(panel(rect(-B, -H / 2, 0, H / 2), { art: has('sideL'), part: 'side' }));
    const bk = hinge(sL, -B, 0, k);
    bk.add(panel(rect(-A, -H / 2, 0, H / 2), { art: has('back'), part: 'back' }));

    // Rabats de fermeture : le haut sur le dos, le bas sur la face (pattes opposées).
    const tuckShape = (w, sgn) => [
      [-w / 2, 0], [w / 2, 0], [w / 2 - 2, sgn * tuck * 0.55], [w / 2 - tuck * 0.5, sgn * tuck],
      [-w / 2 + tuck * 0.5, sgn * tuck], [-w / 2 + 2, sgn * tuck * 0.55],
    ];
    const lidTop = hinge(bk, -A / 2, -H / 2, k);
    lidTop.add(panel(rect(-A / 2, -B, A / 2, 0), { art: has('lidTop'), up: '+z', part: 'lid' }));
    const tuckTop = hinge(lidTop, 0, -B, k);
    tuckTop.add(panel(tuckShape(A - 2, -1), { part: 'tuck', inset: 1 }));
    const lidBot = hinge(content, 0, H / 2, k);
    lidBot.add(panel(rect(-A / 2, 0, A / 2, B), { part: 'lid' }));
    const tuckBot = hinge(lidBot, 0, B, k);
    tuckBot.add(panel(tuckShape(A - 2, 1), { part: 'tuck', inset: 1 }));

    // Rabats anti-poussière sur les côtés (haut et bas).
    // Biseau toujours du côté de la charnière du rabat de fermeture (arrière en haut, avant en bas),
    // pour que le rabat passe sans toucher. sgn : -1 = haut, +1 = bas. biselDir : sens du biseau en x local.
    const dustShape = (sgn, biselDir) => {
      const b = biselDir * (B / 2 - 1); // extrémité biseautée
      const f = -b; // extrémité droite
      return [[f, 0], [b, 0], [b - biselDir * bevel, sgn * dust], [f + biselDir * 3, sgn * dust], [f, sgn * dust * 0.85]];
    };
    const dusts = [];
    // Repères locaux : sur le côté droit, l'arrière est vers +x ; sur le côté gauche (en miroir), vers -x.
    for (const [parent, cx, backDir] of [[sR, B / 2, 1], [sL, -B / 2, -1]]) {
      const top = hinge(parent, cx, -H / 2, k);
      top.add(panel(dustShape(-1, backDir), { part: 'dust', inset: 1 }));
      const bot = hinge(parent, cx, H / 2, k);
      bot.add(panel(dustShape(1, -backDir), { part: 'dust', inset: 1 }));
      dusts.push([top, bot]);
    }

    // Lignes de pliage (vue 2D).
    [A / 2, -A / 2, A / 2 + B, -A / 2 - B].forEach((x) => foldLine(content, [x, -H / 2], [x, H / 2], k));
    foldLine(content, [-A / 2 - B - A, -H / 2], [-A / 2 - B, -H / 2], k);
    foldLine(content, [-A / 2, H / 2], [A / 2, H / 2], k);
    [[A / 2, A / 2 + B], [-A / 2 - B, -A / 2]].forEach(([x0, x1]) => {
      foldLine(content, [x0, -H / 2], [x1, -H / 2], k);
      foldLine(content, [x0, H / 2], [x1, H / 2], k);
    });

    function fold(t, o) {
      const body = (Math.PI / 2) * phase(t, 0, 0.55);
      const flaps = (Math.PI / 2) * phase(t, 0.45, 1);
      sR.rotation.z = body;
      gl.rotation.z = body;
      sL.rotation.z = -body;
      bk.rotation.z = -body;
      // Ouverture : le couvercle se soulève (angle theta depuis la position fermée) et les rabats
      // anti-poussière ne montent (angle phi) qu'autant que la place sous le couvercle le permet.
      // Avec le biseau, un rabat à la distance d de la charnière ne dépasse pas d·(dust / bevel)·sin(phi) ;
      // le couvercle y est à d·sin(theta). Il faut donc sin(phi) ≤ (bevel / dust)·sin(theta).
      const lidMax = Math.PI / 2 + (t === 1 ? 0.45 : 0); // au-delà de la verticale, il bascule vers l'arrière
      const theta = o * lidMax;
      const ratio = bevel / dust;
      const phiUnder = Math.asin(Math.min(1, 0.85 * ratio * Math.sin(Math.min(theta, Math.PI / 2))));
      let phi = phiUnder;
      if (theta > Math.PI / 2) {
        // Couvercle passé derrière le dos : les rabats peuvent se redresser et s'écarter un peu vers l'extérieur.
        const u = (theta - Math.PI / 2) / (lidMax - Math.PI / 2);
        phi = phiUnder + (Math.PI / 2 + 0.22 - phiUnder) * u;
      }
      const scale = flaps / (Math.PI / 2); // pendant l'animation de pliage
      dusts.forEach(([top, bot]) => {
        top.rotation.x = flaps - phi * scale;
        bot.rotation.x = -flaps;
      });
      lidTop.rotation.x = flaps - theta * scale;
      // La languette reste verticale, plaquée contre l'intérieur de la face avant, pendant que le couvercle
      // se lève (repli = 90° + theta, sinon son extrémité pivoterait vers l'extérieur). Elle ne se déplie
      // qu'une fois sortie : quand le bord du couvercle est plus haut que sa longueur, B·sin(theta) ≥ languette.
      const thetaClear = Math.asin(Math.min(1, (tuck * 1.1) / B));
      const tuckOpen = clamp01((theta - thetaClear) / 0.7);
      tuckTop.rotation.x = (flaps + theta * scale) * (1 - tuckOpen);
      lidBot.rotation.x = -flaps;
      tuckBot.rotation.x = -flaps;
    }

    return finish(content, k, fold, Q_STANDING, bodyDims(A, B, H, glue, -(H / 2 + B + tuck + 25)));
  }

  // ---------- Boîte à couvercle arrondi (vidéo « boîte noire ») ----------
  // Haut : couvercle sur le dos, languette arrondie avec encoche pour le pouce, petite patte de verrouillage
  // sur la face avant, rabats anti-poussière trapézoïdaux. Bas : fond à verrouillage (rabats des côtés biseautés,
  // dos à deux dents, face avant à biseaux).
  // v = 'lid' : boîte à couvercle arrondi (vidéo « boîte noire ») ; v = 'tube' : boîte tube modèle 102010 (PDF source :
  // sans encoche ni patte de verrouillage, rabats latéraux et fond à dents relevés sur le plan).
  function buildLidBox(s, art, v = 'lid') {
    const openBox = v === 'open';
    const tube = v !== 'lid'; // formes relevées sur les PDF (fond à dents, pas de patte de verrouillage)
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const k = (openBox ? 0.7 : 1) * SCENE_SIZE / Math.max(A, B, H); // boîte large : réduite pour tenir dans la vue 3D
    const tongue = tube ? B * 0.37 : B * 0.45; // languette du couvercle
    const rr = Math.min(A * 0.1, tongue * 0.9); // rayon des angles arrondis
    const notchR = tube ? 0 : A * 0.107; // encoche pour le pouce (aucune sur la boîte tube)
    const dust = B * (tube ? 0.69 : 0.78); // hauteur des rabats latéraux du haut
    const lidL = B; // longueur du couvercle : à ras de la face avant, pour que la languette se cache derrière elle
    const glue = openBox ? 16 * (A / 117) : Math.min(15, B * 0.4);
    const arcS = openBox ? Math.min(0.137 * A, 0.4 * H) : 0; // flèche de l'arc des faces avant et arrière
    const topY = -H / 2 + arcS; // haut des côtés (plus bas que le sommet de l'arc)
    const archR = openBox ? (A * A / 4 + arcS * arcS) / (2 * arcS) : 0;
    const archPts = (dx = 0) => Array.from({ length: 25 }, (_, n) => { const x = -A / 2 + (A * n) / 24; return [x + dx, -H / 2 + (archR - Math.sqrt(archR * archR - x * x))]; });
    const botD = B * (tube ? 0.8 : 0.76); // profondeur des rabats du fond
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const tubeSeq = v === 'tube' || v === 'lid'; // boîte tube et boîte à couvercle : ordre de pliage numéroté, le dos (face à couvercle) reste en place
    const outer = new THREE.Group();
    const content = new THREE.Group();
    if (tubeSeq) {
      content.matrixAutoUpdate = false; // recalé à chaque image sur la position à plat du dos (voir fold)
      outer.add(content);
    }
    const arc = (cx, cy, r, a0, a1, n = 8) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const a = a0 + ((a1 - a0) * i) / n;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      });

    // Corps (vu du côté imprimé, comme sur l'image) : [côté B][face A][côté B][dos A][patte de collage], face au centre.
    // La patte de verrouillage est découpée dans la face avant (deux fentes de lt de profondeur) : encoche en haut.
    const lw = A * 0.19;
    const lt = 9.2 * (A / 70);
    const frontG = panel(openBox ? [...archPts(), [A / 2, H / 2], [-A / 2, H / 2]] : tube ? rect(-A / 2, -H / 2, A / 2, H / 2) : [[-A / 2, -H / 2], [-lw / 2, -H / 2], [-lw / 2, -H / 2 + lt], [lw / 2, -H / 2 + lt], [lw / 2, -H / 2], [A / 2, -H / 2], [A / 2, H / 2], [-A / 2, H / 2]], { art: has('front'), part: 'front' });
    content.add(frontG);
    // Contour ouvert : on ne trace pas le fond de l'encoche (c'est le pli de la patte), seulement les deux fentes.
    const frontLine = tube ? null : frontG.children.find((o) => o.isLine);
    if (frontLine) {
    frontG.remove(frontLine);
    frontLine.geometry.dispose();
    const fp = [[lw / 2, -H / 2 + lt], [lw / 2, -H / 2], [A / 2, -H / 2], [A / 2, H / 2], [-A / 2, H / 2], [-A / 2, -H / 2], [-lw / 2, -H / 2], [-lw / 2, -H / 2 + lt]];
    const segs = [];
    for (let n = 0; n < fp.length - 1; n++) segs.push(fp[n], fp[n + 1]);
    frontG.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs.map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat));
    }
    const sR = hinge(content, A / 2, 0, k);
    sR.add(panel(rect(0, topY, B, H / 2), { art: has('sideR'), part: 'side' }));
    const sL = hinge(content, -A / 2, 0, k);
    sL.add(panel(rect(-B, topY, 0, H / 2), { art: has('sideL'), part: 'side' }));
    const bk = hinge(sR, B, 0, k);
    bk.add(panel(openBox ? [...archPts(A / 2), [A, H / 2], [0, H / 2]] : rect(0, -H / 2, A, H / 2), { art: has('back'), part: 'back' }));
    // Patte de collage : sur le bord extérieur du dos, collée à l'intérieur du côté gauche.
    const gl = hinge(bk, A, 0, k);
    // Plan d'origine (boîte à couvercle) : pli sur toute la hauteur, bord libre rentré de 3,1 mm en haut et de 5,8 mm en bas.
    gl.add(panel(tube ? [[0, topY + 3], [glue, topY + 3 + glue * 0.15], [glue, H / 2 - 3 - glue * 0.15], [0, H / 2 - 3]] : [[0, -H / 2], [glue, -H / 2 + 3.1 * (H / 111.7)], [glue, H / 2 - 5.8 * (H / 111.7)], [0, H / 2]], { part: 'glue', inset: 1 }));

    // Haut : couvercle (sur le dos) avec encoche semi-circulaire au pli, puis languette arrondie.
    const lidTop = hinge(bk, A / 2, -H / 2, k);
    if (!openBox) lidTop.add(panel([[-A / 2, 0], [A / 2, 0], [A / 2, -lidL], ...(tube ? [] : arc(0, -lidL, notchR, 0, Math.PI)), [-A / 2, -lidL]], { art: has('lidTop'), up: '+z', part: 'lid' }));
    const tuckTop = hinge(lidTop, 0, -lidL, k);
    const tw = A - 2;
    if (!openBox) tuckTop.add(panel([[-tw / 2, 0], [tw / 2, 0], ...arc(tw / 2 - rr, -tongue + rr, rr, 0, -Math.PI / 2, 5), ...arc(-tw / 2 + rr, -tongue + rr, rr, -Math.PI / 2, -Math.PI, 5)], { part: 'tuck', inset: 1 }));
    // Patte de verrouillage arrondie en haut de la face avant, repliée vers l'intérieur.
    const lockTab = hinge(content, 0, -H / 2 + lt, k);
    // Patte en deux plis (hors de la boîte : son contour reste visible en 3D) : tablette (jusqu'au bord haut), puis partie arrondie qui se redresse.
    if (!tube) lockTab.add(panel(rect(-lw / 2, -lt, lw / 2, 0), { part: 'tuck' }));
    const lockTop = hinge(lockTab, 0, -lt, k);
    if (!tube) lockTop.add(panel([[-lw / 2, 0], [lw / 2, 0], ...arc(0, -B * 0.42 + lw / 2, lw / 2, 0, -Math.PI, 10)], { part: 'tuck' }));

    // Bas : dos à deux dents, face avant à biseaux.
    const backBot = hinge(bk, A / 2, H / 2, k);
    const tooth = A * 0.235;
    const notchD = botD - B * 0.23;
    const inL = 4.5 * (A / 70); // retrait côté patte de collage
    const qa = A / 100.6; // proportions relevées sur le plan du modèle 102010 (L = 100,6 mm)
    const mirror = (pts) => pts.map(([x, y]) => [A / 2 - x * qa, y * (botD / 32.3)]);
    const backTube = mirror([[0.5, 0], [100.1, 0], [100.1, 32.3], [80.6, 32.3], [80.6, 20.3], [60.6, 20.3], [60.6, 32.3], [40, 32.3], [40, 20.3], [20, 20.3], [20, 32.3], [0.5, 32.3]]);
    const frontTube = [[0, 0], [99.8, 0], [79.95, 20.3], [79.95, 32.3], [60.45, 32.3], [60.45, 20.3], [39.35, 20.3], [39.35, 32.3], [19.85, 32.3], [19.85, 20.3]].map(([x, y]) => [x * qa - A / 2, y * (botD / 32.3)]);
    // Boîte à couvercle : fond relevé sur le plan d'origine (x en mm depuis le bord gauche du dos du plan, y vers le bas ; angles des dents coupés à 1,5 mm).
    const bsx = A / 70;
    const bsy = botD / 24.6;
    const lidBackBot = [[4.5, 0], [70, 0], [70, 23.1], [68.5, 24.6], [55.9, 24.6], [54.4, 23.1], [54.4, 16.8], [20.1, 16.8], [20.1, 23.1], [18.6, 24.6], [6, 24.6], [4.5, 23.1]].map(([x, y]) => [A / 2 - x * bsx, y * bsy]);
    const lidFrontBot = [[0, 0], [70, 0], [51.3, 16.8], [51.3, 23.1], [49.9, 24.6], [20.1, 24.6], [18.6, 23.1], [18.6, 16.8]].map(([x, y]) => [(x - 35) * bsx, y * bsy]);
    backBot.add(panel(tube ? backTube : lidBackBot, { part: 'lid', inset: 1 }));
    const frontBot = hinge(content, 0, H / 2, k);
    const ch = Math.min(A * 0.26, botD * 0.8);
    frontBot.add(panel(tube ? frontTube : lidFrontBot, { part: 'lid', inset: 0 }));

    // Rabats des côtés : haut = anti-poussière biseauté ; bas = rabat biseauté du fond.
    // Rabats des côtés, d'après l'image : e = sens « vers la face avant » (+1 : +x), u = position le long du bord.
    const tubeQ = B / 39.8; // relevé sur le plan 102010 : x depuis le bord de la face avant, y vers le haut / le bas
    const tubeTop = (e) => [[0, 0], [0, -6], [3, -9], [6.3, -23.35], [8, -26.4], [12.2, -28], [35.3, -28], [36.3, -3.5], [39.8, 0]].map(([x, y]) => [e * (B / 2 - x * tubeQ), y * tubeQ * (dust / (28 * tubeQ))]);
    const tubeBot = (e) => [[0, 0], [0, 32.3], [19.8, 32.3], [19.8, 20], [39.8, 0]].map(([x, y]) => [e * (B / 2 - x * tubeQ), y * (botD / 32.3)]);
    const dustShape = (e) => {
      if (tube) return tubeTop(e);
      const q = B / 32.8;
      return [[-16.5, 0], [-13.5, -4.3], [-12.5, -dust], [9.2, -dust], [14, -6], [16.5, -4.3], [16.5, 0]].map(([u, y]) => [e * u * q, y]);
    };
    // Boîte à couvercle (plan d'origine) : biseau du côté opposé à la face avant, bord droit côté face avant (il dépasse de 0,7 mm), angles coupés à 1,5 mm.
    const sideBotLid = [[0, 0], [17.4, 16.8], [17.4, 23.1], [18.9, 24.6], [32, 24.6], [33.5, 23.1], [33.5, 0]].map(([r, y]) => [-B / 2 + r * (B / 32.8), y * (botD / 24.6)]);
    const botShape = (e) => tube ? tubeBot(-e) : sideBotLid.map(([u, y]) => [-e * u, y]);
    const dusts = [];
    // sR : avant du côté vers -x (e = -1) ; sL : vers +x (e = +1). Haut : biseau vers l'avant ; bas : biseau côté dos / bord libre.
    for (const [parent, cx, e] of [[sR, B / 2, -1], [sL, -B / 2, 1]]) {
      const top = hinge(parent, cx, -H / 2, k);
      if (!openBox) top.add(panel(dustShape(e), { part: 'dust', inset: 1 }));
      const bot = hinge(parent, cx, H / 2, k);
      bot.add(panel(botShape(-e), { part: 'dust', inset: 3 }));
      dusts.push([top, bot]);
    }

    // Lignes de pliage (vue 2D).
    [A / 2, -A / 2, A / 2 + B, -A / 2 - B, A / 2 + B + A].forEach((x) => foldLine(content, [x, topY], [x, H / 2], k));
    foldLine(content, [A / 2 + B, H / 2], [A / 2 + B + A, H / 2], k);
    foldLine(content, [-A / 2, H / 2], [A / 2, H / 2], k);
    if (!openBox) {
      foldLine(content, [A / 2 + B, -H / 2], [A / 2 + B + A, -H / 2], k);
      if (!tube) {
        foldLine(content, [-lw / 2, -H / 2 + lt], [lw / 2, -H / 2 + lt], k);
        foldLine(content, [-lw / 2, -H / 2], [lw / 2, -H / 2], k);
        // Plan d'origine : les deux fentes et le fond de l'encoche sont des traits de coupe pleins (le pli pointillé passe dessus). Patron à plat seulement.
        const slit = new THREE.Line(new THREE.BufferGeometry().setFromPoints([[-lw / 2, -H / 2], [-lw / 2, -H / 2 + lt], [lw / 2, -H / 2 + lt], [lw / 2, -H / 2]].map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat);
        slit.userData.innerContour = true;
        slit.userData.only2d = true;
        content.add(slit);
      }
      // Plan d'origine : le pli de la languette s'interrompt à l'encoche du pouce (boîte à couvercle).
      const lidCx = A / 2 + B + A / 2;
      if (tube) foldLine(content, [lidCx - tw / 2, -H / 2 - lidL], [lidCx + tw / 2, -H / 2 - lidL], k);
      else {
        foldLine(content, [lidCx - tw / 2, -H / 2 - lidL], [lidCx - notchR, -H / 2 - lidL], k);
        foldLine(content, [lidCx + notchR, -H / 2 - lidL], [lidCx + tw / 2, -H / 2 - lidL], k);
      }
    }
    [[A / 2, A / 2 + B], [-A / 2 - B, -A / 2]].forEach(([x0, x1]) => {
      if (!openBox) foldLine(content, [x0, -H / 2], [x1, -H / 2], k);
      foldLine(content, [x0, H / 2], [x1, H / 2], k);
    });

    const flatBk = new THREE.Matrix4().makeTranslation(sR.position.x, 0, sR.position.z).multiply(new THREE.Matrix4().makeTranslation(bk.position.x, 0, bk.position.z));
    const nowBk = new THREE.Matrix4();
    function fold(t, o) {
      // Ordre de la vidéo : le corps se referme, le fond se ferme (côtés, dos, face avant), puis le haut :
      // rabats latéraux et patte, couvercle rabattu, enfin la languette rentre dans la face avant.
      const body = (Math.PI / 2) * phase(t, 0, openBox ? 0.35 : 0.22);
      const botStep = (x, y) => (Math.PI / 2) * phase(t, x, y);
      const S10 = (n) => [(n - 1) / (v === 'lid' ? 12 : 10), n / (v === 'lid' ? 12 : 10)]; // 10 étapes du schéma (boîte tube), 12 pour la boîte à couvercle (11 : patte de la face avant sort, 12 : elle s'insère)
      const topFlaps = tubeSeq ? botStep(...S10(8)) : botStep(0.56, 0.68);
      const lidF = tubeSeq ? botStep(...S10(v === 'lid' ? 10 : 9)) : botStep(0.68, 0.82);
      const tuckF = tubeSeq ? botStep(...S10(v === 'lid' ? 11 : 10)) : botStep(0.82, 0.9); // 1re insertion : la languette du couvercle
      const lockF = v === 'lid' ? botStep(...S10(9)) : topFlaps; // boîte à couvercle : 9 la patte de la face avant sort (pour passer dans l'encoche du couvercle), 10 couvercle, 11 languette, 12 la patte s'insère
      const ins = v === 'lid' ? phase(t, ...S10(12)) : phase(t, 0.9, 1); // dernière insertion : la petite patte de la face avant
      // Boîte cintrée à dessus ouvert : 7 étapes du schéma (1 patte, 2 côté gauche, 3 côté voisin de la face avant, 4 dos, 5 fond du dos, 6 fonds des côtés, 7 fond de la face avant), la face avant reste en place.
      const S7 = (n) => [(n - 1) / 7, n / 7];
      // Boîte tube : 1 patte, 2 côté voisin du dos, 3 face avant, 4 côté de gauche, 5 fond du dos, 6 fonds des côtés, 7 fond de la face avant, 8 rabats du haut, 9 couvercle, 10 languette.
      sR.rotation.z = openBox ? botStep(...S7(3)) : tubeSeq ? botStep(...S10(3)) : body;
      bk.rotation.z = openBox ? botStep(...S7(4)) : tubeSeq ? botStep(...S10(2)) : body;
      gl.rotation.z = openBox ? botStep(...S7(1)) : tubeSeq ? botStep(...S10(1)) : body;
      sL.rotation.z = openBox ? -botStep(...S7(2)) : tubeSeq ? -botStep(...S10(4)) : -body;
      const lidMax = Math.PI / 2; // comme au dépliage 3D → 2D : le couvercle finit droit, dans le plan du dos
      // Ouverture (curseur Fermé → Ouvert), dans l'ordre : 1) la petite patte ressort, 2) la languette du couvercle
      // se dégage de la face avant, 3) le couvercle se lève en dernier.
      const oTab = phase(o, 0, 0.3);
      const oTongue = phase(o, 0.3, 0.55);
      const oLid = phase(o, 0.55, 1);
      const theta = oLid * lidMax;
      const scale = lidF / (Math.PI / 2);
      const insNow = ins * (1 - oTab);
      dusts.forEach(([top, bot]) => {
        top.rotation.x = topFlaps; // les rabats restent à plat, le couvercle se lève au-dessus
        bot.rotation.x = -(openBox ? botStep(...S7(6)) : tubeSeq ? botStep(...S10(6)) : botStep(0.22, 0.38));
      });
      backBot.rotation.x = -(openBox ? botStep(...S7(5)) : tubeSeq ? botStep(...S10(5)) : botStep(0.3, 0.46));
      frontBot.rotation.x = -(openBox ? botStep(...S7(7)) : tubeSeq ? botStep(...S10(7)) : botStep(0.4, 0.56));
      // Patte (vidéo) : pendant le pliage, tablette vers l'extérieur (pli 1) + partie arrondie redressée (pli 2),
      // elle passe dans l'encoche du couvercle. Insertion : la tablette se rabat dans le plan de la face avant
      // (elle ferme l'encoche) et la partie arrondie bascule à l'horizontale sous le couvercle.
      lockTab.rotation.x = -lockF * (1 - insNow);
      lockTop.rotation.x = lockF;
      // Une fois insérée, la patte est cachée : plus de contour (il ferait un cadre sur la face avant).
      lockTab.traverse((o) => { if (o.isLine) o.visible = insNow < 0.001; });
      lidTop.rotation.x = lidF - theta * scale;
      tuckTop.rotation.x = tuckF * (1 - oTongue); // la languette reste dans le plan du couvercle une fois dégagée
      if (tubeSeq) {
        sR.updateMatrix();
        bk.updateMatrix();
        content.matrix.copy(flatBk).multiply(nowBk.multiplyMatrices(sR.matrix, bk.matrix).invert());
        content.matrixWorldNeedsUpdate = true;
      }
    }

    return finish(tubeSeq ? outer : content, k, fold, Q_STANDING, bodyDims(A, B, H, A + glue, openBox ? -(H / 2 + 25) : -(H / 2 + lidL + tongue + 25)), tubeSeq ? { root: content } : {});
  }

  // ---------- Boîte pignon (modèle 112044, PDF source) : toit à deux pans, ailette de scellage, fond à verrouillage ----------
  // Simplification 3D : les pignons latéraux sont des triangles plats dans le plan des côtés ; les deux pans du toit
  // s'inclinent vers le faîte et l'ailette de la face avant se rabat sur le pan arrière.
  function buildGable(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const roof = 1.09 * B; // pente du toit (66 mm pour B = 60,6)
    const fin = 1.1 * B; // ailette de scellage (67 mm)
    const phi = Math.asin(Math.min(0.95, B / 2 / roof)); // inclinaison des pans par rapport à la verticale
    const rise = roof * Math.cos(phi); // hauteur du faîte au-dessus du corps
    const k = SCENE_SIZE / Math.max(A, B, H + rise);
    const botD = B * 0.8;
    const glue = 16 * (A / 120.6);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();

    // Corps : [côté B][face A][côté B][dos A][patte de collage], face avant au centre ; pignons dans le plan des côtés.
    // Les arêtes entre les faces du corps sont des plis : pas de trait noir pendant le pliage, l'arête n'est tracée qu'une fois le pli fermé
    // (t0 = fin du mouvement de la face qui se rabat, dans l'échelle de fold()).
    const seam = (parent, x, showAt) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x * k, -0.0015, (-H / 2) * k), new THREE.Vector3(x * k, -0.0015, (H / 2) * k)]), cutMat);
      l.userData.only3d = true;
      l.userData.showAt = showAt;
      parent.add(l);
    };
    content.add(panel(rect(-A / 2, -H / 2, A / 2, H / 2), { art: has('back'), part: 'back', only3d: true, skipEdges: [1, 3] }));
    const sR = hinge(content, A / 2, 0, k);
    sR.add(panel(rect(-0.6, -H / 2, B, H / 2), { art: has('sideL'), part: 'side', only3d: true, skipEdges: [1, 3] }));
    const sL = hinge(content, -A / 2, 0, k);
    sL.add(panel(rect(-B, -H / 2, 0, H / 2), { art: has('sideR'), part: 'side', only3d: true, skipEdges: [1] }));
    const bk = hinge(sR, B, 0, k);
    bk.add(panel(rect(0, -H / 2, A + 0.6, H / 2), { art: has('front'), part: 'front', only3d: true, skipEdges: [1, 3] }));
    const gl = hinge(bk, A, 0, k);
    seam(content, A / 2, 0.113);
    seam(content, -A / 2, 0.151);
    seam(sR, B, 0.076);
    seam(bk, A, 0.038);
    gl.add(panel([[0, -H / 2], [glue, -H / 2 + 4.8], [glue, H / 2 - 16], [0, H / 2]], { part: 'glue', inset: 1, noContour: true }));
    gl.add(panel([[0, -H / 2], [glue, -H / 2 - 34.9 * (roof / 66)], [glue, -H / 2 - roof], [0, -H / 2 - roof]], { part: 'glue', only2d: true, noContour: true }));

    // Toit : pan avant + ailette, pan arrière.
    const frontRoof = hinge(content, 0, -H / 2, k);
    frontRoof.add(panel(rect(-A / 2, -roof + 0.8, A / 2, 0), { part: 'toit', only3d: true })); // 0,8 mm plus court au faîte : sa face intérieure ne dépasse pas du pan visible (plus de liseré gris sur la crête)
    const finH = hinge(frontRoof, 0, -roof, k);
    finH.add(panel(rect(-A / 2, -fin, A / 2, 0), { part: 'ailette', only3d: true }));
    // Bande de déchirure (entre les deux rangées de coupes) : une fois l'ailette rabattue, on la tire par un bout et on l'arrache.
    const tearZ0 = -fin + 28.5 * (fin / 67);
    const tearZ1 = -fin + 38.5 * (fin / 67);
    const tearG = hinge(finH, A / 2, (tearZ0 + tearZ1) / 2, k); // ancré à l'extrémité x = A/2, la bande s'arrache par l'autre bout
    // La bande est découpée en tronçons articulés : on l'arrache de la droite vers la gauche, la partie arrachée se
    // redresse en se courbant, la partie pas encore arrachée reste dans l'ailette.
    const tearN = 24;
    const tearW = A / tearN;
    const tearHalf = (tearZ1 - tearZ0) / 2;
    const tearSegs = [];
    // Forme de la bande : bords dentelés, comme les deux rangées de coupes du plan (dents de 6 mm, pente de 2 mm), pas un simple ruban droit.
    const tearSx = A / 120.6;
    const tearSy = fin / 67;
    const toothY = (xd) => {
      if (xd < 6.2) return 0;
      if (xd < 8.6) return (2 * (xd - 6.2)) / 2.4;
      if (xd < 9.6) return 2 * (1 - (xd - 8.6));
      const u = (xd - 9.6) % 6;
      if (u < 2.586) return 0;
      if (u < 5) return (2 * (u - 2.586)) / 2.414;
      return 2 * (1 - (u - 5));
    };
    const tearOutline = (i) => {
      const xdA = (A / 2 - (i + 1) * tearW + A / 2) / tearSx; // bord gauche du tronçon, en mm du plan
      const xdB = (A / 2 - i * tearW + A / 2) / tearSx;
      const bp = [xdA, xdB, 6.2, 8.6, 9.6];
      for (let n = -1; n < 21; n++) [0, 2.586, 5, 5.999].forEach((o) => bp.push(9.6 + 6 * n + o));
      const xs = [...new Set(bp.filter((x) => x >= xdA - 1e-9 && x <= xdB + 1e-9).map((x) => +x.toFixed(4)))].sort((a, b) => a - b);
      const toX = (xd) => xd * tearSx - A / 2 - (A / 2 - i * tearW); // abscisse locale du tronçon (de -tearW à 0)
      const top = xs.map((xd) => [toX(xd), (28.5 + toothY(xd) - 33.5) * tearSy]);
      const bot = xs.map((xd) => [toX(xd), (38.5 - toothY(xd) - 33.5) * tearSy]).reverse();
      return [...top, ...bot];
    };
    for (let i = 0; i < tearN; i++) {
      const sg = hinge(i === 0 ? tearG : tearSegs[i - 1], i === 0 ? 0 : -tearW, 0, k);
      sg.add(panel(tearOutline(i), { part: 'ailette', inset: -1, noContour: true }));
      tearSegs.push(sg);
    }
    const backRoof = hinge(bk, A / 2, -H / 2, k);
    backRoof.add(panel(rect(-A / 2, -roof, A / 2, 0), { part: 'toit', inset: 1, noContour: true }));

    // Pignons : triangle central relié au côté par le pli de base ; les deux triangles de pli (soufflets) lui sont
    // reliés par les diagonales (plis, côté non imprimé) et se rabattent derrière lui. Bords verticaux et haut : coupes.
    // Longueurs réelles : la diagonale (72,5 mm) est plus longue que le bord du pan de toit (66 mm), donc le pignon ne
    // reste pas vertical : il s'incline vers l'intérieur de φ (sommet sur le faîte) et le petit triangle reste un
    // plan incliné entre lui et le pan de toit. Angle de pli de ce triangle, calculé en 3D :
    const gusAngle = (() => {
      const apex = new THREE.Vector3(roof * Math.sin(phi), B / 2, roof * Math.cos(phi));
      const u = apex.clone().normalize();
      const perp = (v) => v.clone().sub(u.clone().multiplyScalar(v.dot(u)));
      const a = perp(new THREE.Vector3(roof * Math.sin(phi), 0, roof * Math.cos(phi)));
      const b = perp(new THREE.Vector3(0, B / 2, rise));
      return Math.acos(Math.max(-1, Math.min(1, a.dot(b) / (a.length() * b.length()))));
    })();
    const gables = [];
    const paperLines = [];
    const paperLineMat = new THREE.LineBasicMaterial({ color: 0xf2f2ef });
    const diagLines = []; // les quatre diagonales : toujours tracées, du patron à plat à la boîte montée
    const mkGable = (parent, x0) => {
      const g = hinge(parent, x0, -H / 2, k);
      const pig = panel([[0, 0], [B, 0], [B / 2, -roof]], { part: 'pignon', noContour: true });
      g.add(pig);
      const hl = hinge(g, 0, 0, k);
      const eps = 0.7; const dL = Math.hypot(B / 2, roof); const ex = (eps * roof) / dL; const ez = (eps * (B / 2)) / dL; // le soufflet dépasse de 0,7 mm sous le pignon : aucune fente à la charnière
      hl.add(panel([[ex, ez], [0, -roof], [B / 2 + ex, -roof + ez]], { part: 'soufflet', inset: -1, noContour: true }));
      hl.userData.axis = new THREE.Vector3(B / 2, 0, -roof).normalize();
      hl.userData.sign = -1;
      const hr = hinge(g, B, 0, k);
      hr.add(panel([[-ex, ez], [0, -roof], [-B / 2 - ex, -roof + ez]], { part: 'soufflet', inset: -1, noContour: true }));
      hr.userData.axis = new THREE.Vector3(-B / 2, 0, -roof).normalize();
      hr.userData.sign = 1;
      // Les quatre diagonales : un simple trait noir sur le pli, du patron à plat à la boîte montée.
      [0, B].forEach((px) => {
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([[px, 0], [B / 2, -roof]].map(([x, z]) => new THREE.Vector3(x * k, -0.003, z * k))), foldMat);
        l.computeLineDistances();
        l.userData.fold = true; // même trait (pli en pointillés bleus) à plat, pendant le pliage et monté
        l.userData.corner = px;
        g.add(l);
        diagLines.push({ l, g });
        // trait de la couleur du papier posé exactement sur la charnière : il comble la fente d’un pixel entre le pignon et le soufflet pendant le pliage
        [-0.0015, 0.0015].forEach((yy) => {
          const pl = new THREE.Line(new THREE.BufferGeometry().setFromPoints([[px, 0], [B / 2, -roof]].map(([x, z]) => new THREE.Vector3(x * k, yy, z * k))), paperLineMat);
          pl.userData.only3d = true;
          pl.userData.paperLine = true;
          g.add(pl);
          paperLines.push(pl);
        });
      });
      gables.push({ g, hs: [hl, hr], pig });
    };
    mkGable(sR, 0);
    mkGable(sL, -B);

    // Fond à verrouillage : flancs en trapèze, dos et face avant à dents (relevé sur le plan, L = 120,6 mm).
    const qa = A / 120.6;
    const dy = botD / 48.3;
    const flap = [[0.4, 0], [4.6, 48.3], [46.4, 48.3], [59.1, 35.6], [60.3, 32.8], [60.3, 30.3], [90.25, 30.3], [108.25, 48.3], [114.6, 48.3], [118.6, 44.3], [118.6, 9.7], [114.5, 5.7], [120.2, 0]].map(([x, y]) => [A / 2 - x * qa, y * dy]);
    const backBot = hinge(bk, A / 2, H / 2, k);
    backBot.add(panel(flap, { part: 'lid', inset: 1, noContour: true }));
    const frontBot = hinge(content, 0, H / 2, k);
    frontBot.add(panel(flap, { part: 'lid', inset: 0, only3d: true }));
    const qb = B / 60.6;
    const sideBot = [];
    const botR = hinge(sR, B / 2, H / 2, k);
    botR.add(panel([[0, 0], [30.5, 30.3], [49.2, 30.3], [60.6, 0]].map(([x, y]) => [-B / 2 + x * qb, y * qb]), { part: 'dust', inset: 3, noContour: true }));
    const botL = hinge(sL, -B / 2, H / 2, k);
    botL.add(panel([[0, 0], [11.4, 30.3], [30.3, 30.3], [60.1, 0]].map(([x, y]) => [B / 2 - x * qb, y * qb]), { part: 'dust', inset: 3, noContour: true }));
    sideBot.push(botR, botL);

    // Traits de coupe du patron à plat (vue 2D) : seulement le contour extérieur ; tous les bords internes sont des plis.
    const cutOpen = (parent, pts) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat);
      l.userData.innerContour = true;
      parent.add(l);
    };
    cutOpen(finH, [[-A / 2, 0], [-A / 2, -fin], [A / 2, -fin], [A / 2, 0]]);
    cutOpen(backRoof, [[-A / 2, -roof], [A / 2, -roof]]);
    cutOpen(sL, [[-B, -H / 2], [-B, H / 2]]);
    cutOpen(sL, [[-B, -H / 2 - roof], [-B, -H / 2]]);
    sL.children[sL.children.length - 1].userData.only2d = true; // bord du pignon à plat : en 3D, ce trait resterait debout au-dessus de la boîte
    cutOpen(gl, [[0, -H / 2], [glue, -H / 2 - 34.9 * (roof / 66)], [glue, -H / 2 - roof], [0, -H / 2 - roof]]);
    gl.children[gl.children.length - 1].userData.only2d = true; // contour du prolongement de la patte : patron à plat seulement (sinon il reste debout au-dessus de la boîte)
    cutOpen(gl, [[0, -H / 2 + 0.5], [glue, -H / 2 + 4.8], [glue, H / 2 - 16], [0, H / 2 - 0.4]]);
    [backBot, frontBot].forEach((b) => cutOpen(b, flap));
    cutOpen(botR, [[0, 0], [30.5, 30.3], [49.2, 30.3], [60.6, 0]].map(([x, y]) => [-B / 2 + x * qb, y * qb]));
    cutOpen(botL, [[0, 0], [11.4, 30.3], [30.3, 30.3], [60.1, 0]].map(([x, y]) => [B / 2 - x * qb, y * qb]));
    foldLine(content, [A / 2 + B + A, -H / 2], [A / 2 + B + A, -H / 2 - roof], k);
    content.children[content.children.length - 1].userData.only2d = true; // pli du même prolongement : patron à plat seulement

    // Lignes de pliage (vue 2D).
    [A / 2, -A / 2, A / 2 + B, -A / 2 - B, A / 2 + B + A].forEach((x) => foldLine(content, [x, -H / 2], [x, H / 2], k));
    foldLine(content, [-A / 2, -H / 2], [A / 2, -H / 2], k);
    foldLine(content, [-A / 2, -H / 2 - roof], [A / 2, -H / 2 - roof], k);
    foldLine(content, [A / 2 + B, -H / 2], [A / 2 + B + A, -H / 2], k);
    // Toit des côtés (patron à plat) : plis du soufflet, bord haut coupé.
    [[A / 2, A / 2 + B], [-A / 2 - B, -A / 2]].forEach(([x0, x1]) => {
      const xm = (x0 + x1) / 2;
      foldLine(content, [x0, -H / 2], [x1, -H / 2], k);
      const v = [[x0, -H / 2], [x0, -H / 2 - roof], [x1, -H / 2 - roof], [x1, -H / 2]].map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k));
      const cl = new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), cutMat);
      cl.userData.innerContour = true;
      content.add(cl);
    });
    // Bande de déchirure de l'ailette, comme sur le plan : deux rangées de coupes à bout biseauté (pas de 6 mm),
    // des points de perforation entre elles et un bout arrondi à droite.
    {
      const sx = A / 120.6;
      const sy = fin / 67;
      const y0 = -H / 2 - roof - fin;
      const X = (x) => -A / 2 + x * sx; // x relevé sur le plan, 0 = bord gauche de l'ailette
      const Y = (y) => y0 + y * sy;
      const zL = -H / 2 - roof; // origine de l’ailette (charnière) : les traits sont posés sur l’ailette et la suivent, à plat comme monté
      // Les traits sont posés à 0,011 de l'ailette. Vue de face (côté extérieur de l'ailette tourné vers la caméra), ils se tracent sans test de profondeur :
      // aucune partie du toit ne peut en cacher un bout (le bout droit de la bande disparaissait). Vue de côté ou de dos, le test de profondeur reste actif :
      // le trait ne flotte pas hors de la boîte et ne se voit pas à travers le carton.
      const tearMat = cutMat.clone();
      const qW = new THREE.Quaternion();
      const nW = new THREE.Vector3();
      const pW = new THREE.Vector3();
      const vW = new THREE.Vector3();
      const add3 = (pts) => [-1, 1].forEach((sgn) => {
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x * 0.98 * k, sgn * 0.011, (z - zL) * k))), tearMat);
        l.userData.only3d = true; // pas de copie jumelle : un exemplaire de chaque côté, le carton cache celui qui est à l'envers
        l.userData.tearDetail = true; // toujours tracés, du patron à plat à la boîte montée, pendant le pliage comme le dépliage
        l.onBeforeRender = (renderer, scene, camera) => {
          if (l.userData.flatNow) {
            // patron à plat : traits ordinaires posés sur la feuille (test de profondeur normal, les deux exemplaires)
            tearMat.depthTest = true;
            tearMat.opacity = cutMat.opacity;
            tearMat.uniformsNeedUpdate = true;
            l.geometry.drawRange.count = Infinity;
            return;
          }
          finH.getWorldQuaternion(qW);
          finH.getWorldPosition(pW);
          nW.set(0, -1, 0).applyQuaternion(qW);
          vW.copy(camera.position).sub(pW).normalize();
          const dn = nW.dot(vW);
          tearMat.depthTest = dn <= 0.45;
          tearMat.opacity = cutMat.opacity * Math.min(1, Math.max(0, (dn - 0.25) / 0.2)); // vue rasante : la bande disparaît progressivement (aucun point isolé hors du toit)
          tearMat.uniformsNeedUpdate = true;
          l.geometry.drawRange.count = sgn > 0 && dn > 0.45 ? 0 : Infinity; // vue de face : seul l'exemplaire extérieur se dessine (l'autre ferait un double trait, comme une ombre)
        };
        finH.add(l);
      });
      for (const [yy, dir] of [[28.5, 1], [38.5, -1]]) {
        add3([[X(0), Y(yy)], [X(3.6), Y(yy)], [X(6.2), Y(yy)], [X(8.6), Y(yy + dir * 2)]]);
        for (let n = 0; n < 19; n++) {
          const x0 = 9.6 + 6 * n;
          add3([[X(x0), Y(yy)], [X(x0 + 2.586), Y(yy)], [X(x0 + 5), Y(yy + dir * 2)]]);
        }
        add3([[X(120.6), Y(yy)], [X(117.6), Y(yy)]]);
      }
      for (let n = 0; n < 20; n++) {
        const c = [X(5.6 + 6 * n), Y(30.5)];
        add3(Array.from({ length: 13 }, (_, q) => [c[0] + 0.5 * sx * Math.cos((q / 12) * Math.PI * 2), c[1] + 0.5 * sy * Math.sin((q / 12) * Math.PI * 2)]));
      }
    }
    foldLine(content, [A / 2 + B, H / 2], [A / 2 + B + A, H / 2], k);
    foldLine(content, [-A / 2, H / 2], [A / 2, H / 2], k);
    [[A / 2, A / 2 + B], [-A / 2 - B, -A / 2]].forEach(([x0, x1]) => foldLine(content, [x0, H / 2], [x1, H / 2], k));

    // Les diagonales sont dans le plan du toit : monté, on les décale très légèrement vers l'extérieur du pignon et vers
    // l'intérieur du pan de toit, pour qu'elles se voient de côté sans transparaître à travers la face avant ou arrière.
    // Le décalage est une pure fonction de l'état de pliage (aucun test de caméra) : pas de scintillement.
    const qg = new THREE.Quaternion();
    const nOf = (obj, v) => v.applyQuaternion(obj.getWorldQuaternion(qg));
    function placeDiagonals(t) {
      content.updateMatrixWorld(true);
      diagLines.forEach(({ l, g }) => {
        paperLines.forEach((pl) => (pl.visible = t > 0.66 && t < 0.995)); // seulement pendant que les soufflets se replient
        // boîte terminée : le pignon rentre de 0,8 % (bord sous le toit, plus de jonction en pointillé)
        gables.forEach(({ pig }) => {
          const sc = t >= 0.995 ? 0.992 : 1;
          pig.scale.set(sc, 1, sc);
          pig.position.set((B / 2) * k * (1 - sc), 0, 0);
        });
        gables.forEach(({ hs }) => hs.forEach((h) => (h.visible = t < 0.995))); // boîte terminée : les soufflets sont repliés à l’intérieur, derrière le pignon et les pans de toit : rien à montrer (aucune trace)
        l.visible = t < 0.74; // dès que les pans de toit se rabattent sur les soufflets (0,68–0,8), ces plis sont à l’intérieur (soufflets rabattus derrière le pignon) : on ne les voit plus, comme les autres plis
        if (t === 0) return l.position.set(0, 0, 0);
        const p = g.localToWorld(new THREE.Vector3(l.userData.corner * k, 0, 0));
        const pan = frontRoof.getWorldPosition(new THREE.Vector3()).distanceTo(p) < backRoof.getWorldPosition(new THREE.Vector3()).distanceTo(p) ? frontRoof : backRoof;
        const nG = nOf(g, new THREE.Vector3(0, -1, 0));
        const nP = nOf(pan, new THREE.Vector3(0, -1, 0));
        const v = nG.sub(nP).normalize().multiplyScalar(0.012);
        l.position.copy(v.applyQuaternion(g.getWorldQuaternion(qg).invert()));
      });
    }

    function fold(t0) {
      // Corps refermé, fond verrouillé (flancs, dos, face avant), toit incliné, puis ailette rabattue sur le pan arrière ;
      // la dernière partie de l'animation arrache la bande de déchirure.
      const t = Math.min(1, t0 / 0.63); // les 5,1 premières secondes (sur 8,1 s) plient la boîte, le reste soulève la bande tout doucement
      const tear = phase(t0, 0.63, 1);
      // Ordre indiqué (schéma numéroté, 1 à 4 vers la caméra) : 1 patte de collage, 2 pli dos / côté, 3 pli côté / face, 4 pli face / côté ;
      // 5 rabat de fond du dos, 6 rabats de fond des côtés, 7 rabat de fond de la face ; 8 pignons, 9 pans de toit, 10 ailette.
      const step = (x, y) => (Math.PI / 2) * phase(t, x, y);
      gl.rotation.z = step(0, 0.06);
      bk.rotation.z = step(0.06, 0.12);
      sR.rotation.z = step(0.12, 0.18);
      sL.rotation.z = -step(0.18, 0.24);
      backBot.rotation.x = -step(0.26, 0.36);
      sideBot.forEach((b) => (b.rotation.x = -step(0.36, 0.46)));
      frontBot.rotation.x = -step(0.46, 0.56);
      const pg = phase(t, 0.66, 0.8); // pignons et pans de toit bougent ensemble : la pointe du pignon reste sur le coin du pan
      gables.forEach(({ g, hs }) => {
        g.rotation.x = phi * pg;
        hs.forEach((h) => h.quaternion.setFromAxisAngle(h.userData.axis, h.userData.sign * gusAngle * pg));
      });
      const tilt = phi * phase(t, 0.66, 0.8);
      frontRoof.rotation.x = tilt;
      backRoof.rotation.x = tilt;
      finH.rotation.x = (Math.PI - 2 * phi) * phase(t, 0.82, 1);
      placeDiagonals(t);
      // La bande reste toujours sur l'ailette : elle se soulève et se courbe de proche en proche, puis retombe à sa place.
      const wave = Math.sin(Math.PI * tear);
      const front = tearN * (1 - wave);
      tearSegs.forEach((sg, i) => {
        const d = i - front; // rang du tronçon depuis le front de soulèvement : les premiers se courbent, la suite se redresse presque droite
        sg.rotation.z = d < 0 ? 0 : d < 12 ? 0.1 * Math.min(1, d + 1) : 0.02;
        // largeur apparente identique : tous les tronçons soulevés ont la même torsion et le même élargissement, et la courbure est douce pour qu'ils ne se recouvrent pas
        const lw = d >= 0 ? 1 : 0; // toute la partie soulevée (courbure puis bout libre) : même élargissement et même torsion
        sg.children[0].scale.z = 1 + 0.4 * lw;
        sg.children[0].rotation.x = -0.9 * lw;
      });
    }

    // Sans pivotement : le patron reste dressé face à la caméra ; miroir pour retrouver la disposition du PDF (patte de collage à gauche)
    const outer = new THREE.Group();
    outer.add(content);
    content.scale.x = -1;
    const dimsM = bodyDims(A, B, H, A + glue, -(H / 2 + roof + fin + 25)).map(([l, p0, p1, v]) => [l, [-p0[0], p0[1]], [-p1[0], p1[1]], v]);
    return finish(outer, k, fold, Q_GABLE, dimsM, { root: content, noTurn: true, pin: true, still: true, noLines: true }); // pin : la face de base reste en place, la boîte ne se recentre pas à chaque image
  }

  // ---------- Boîte à poignée (modèle 112043, PDF source et vidéos) ----------
  // Ordre à plat : [patte de collage][face arrière][côté][face avant][côté]. Les faces avant et arrière se prolongent
  // d'un rabat à fente de poignée ; la face avant porte en plus une languette à fente qui se rabat sur le rabat avant.
  // Les côtés ont un pignon trapézoïdal et deux petits triangles de pli (même mécanisme que la boîte pignon).
  function buildHandle(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const F = 1.105 * B; // rabat de poignée (67 mm pour B = 60,6)
    const phi = Math.asin(Math.min(0.95, B / 2 / F)); // inclinaison des rabats : ils se rejoignent au faîte
    const cx = 0.2574 * B;
    const h2 = 0.5693 * B; // pignon trapézoïdal : hauteur et retrait de son bord supérieur
    const k = SCENE_SIZE / Math.max(A, B, H + F * Math.cos(phi) + 10);
    const qa = A / 120.6;
    const qb = B / 60.6;
    const glue = 16 * qa;
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const bez = (p0, p1, p2, p3, n = 6) =>
      Array.from({ length: n }, (_, i) => {
        const u = (i + 1) / n;
        const w = 1 - u;
        return [w * w * w * p0[0] + 3 * w * w * u * p1[0] + 3 * w * u * u * p2[0] + u * u * u * p3[0], w * w * w * p0[1] + 3 * w * w * u * p1[1] + 3 * w * u * u * p2[1] + u * u * u * p3[1]];
      });

    // Corps (affichage miroir du patron imprimé) : [côté][face avant][côté][face arrière][patte de collage], comme sur le PDF vu à l'endroit.
    content.add(panel(rect(-A / 2, -H / 2, A / 2, H / 2), { art: has('front'), part: 'front', only3d: true }));
    const sR = hinge(content, A / 2, 0, k);
    sR.add(panel(rect(0, -H / 2, B, H / 2), { art: has('sideR'), part: 'side', only3d: true }));
    const sL = hinge(content, -A / 2, 0, k);
    sL.add(panel(rect(-B, -H / 2, 0, H / 2), { art: has('sideL'), part: 'side', only3d: true }));
    const pL = hinge(sR, B, 0, k);
    pL.add(panel(rect(0, -H / 2, A, H / 2), { art: has('back'), part: 'back', only3d: true }));
    const gl = hinge(pL, A, 0, k);
    gl.add(panel([[0, -H / 2], [glue, -H / 2 + 4.3 * qb], [glue, H / 2 - 4.3 * qb], [0, H / 2]], { part: 'glue', inset: 1, noContour: true }));

    // Rabats de poignée (avant et arrière) avec fente ; languette à fente sur le rabat avant.
    const slotX = 36.25 * qa;
    const slot = [-slotX, -51.5 * (F / 67), slotX, -34.5 * (F / 67)];
    const frontF = hinge(content, 0, -H / 2, k);
    frontF.add(panel(rect(-A / 2, -F, A / 2, 0), { part: 'toit', only3d: true, slots: [slot] }));
    const backF = hinge(pL, A / 2, -H / 2, k);
    backF.add(panel(rect(-A / 2, -F, A / 2, 0), { part: 'toit', inset: 1, noContour: true, slots: [slot] }));
    // Face intérieure du pan opposé : rognée au niveau du faîte (plan de coupe monde, actif une fois la boîte montée) pour qu'elle ne dépasse pas en liseré sombre
    // sur la crête ; plus bas (fente de la poignée) elle reste entière.
    const crestPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6);
    const crestP = new THREE.Vector3();
    let foldedT = 0;
    {
      const inside = frontF.children[0].children[1]; // pan opposé = celui qui porte la languette (le plus loin de la caméra)
      inside.material = inside.material.clone();
      inside.material.clippingPlanes = [crestPlane];
      inside.onBeforeRender = () => {
        if (foldedT < 0.99) return void (crestPlane.constant = 1e6);
        backF.updateWorldMatrix(true, false);
        crestP.set(0, 0, -F * k).applyMatrix4(backF.matrixWorld);
        crestPlane.constant = crestP.y - 0.014;
      };
    }
    const tabH = hinge(frontF, 0, -F, k);
    const TX = (x) => -(x - 257.5) * qa;
    const TZ = (y) => -(67 - y) * (F / 67);
    const tabPts = [[197.2, 67], [202.023515, 11.866975]]
      .concat(bez([202.023515, 11.866975], [202.306917, 8.627675], [203.793988, 5.612194], [206.191373, 3.415395]))
      .concat(bez([206.191373, 3.415395], [208.588758, 1.218596], [211.722372, 0], [214.974046, 0]))
      .concat([[300.025954, 0]])
      .concat(bez([300.025954, 0], [303.277628, 0], [306.411242, 1.218596], [308.808627, 3.415395]))
      .concat(bez([308.808627, 3.415395], [311.205012, 5.612194], [312.693083, 8.627675], [312.976485, 11.866975]))
      .concat([[317.8, 67]])
      .map(([x, y]) => [TX(x), TZ(y)]);
    const tabSlot = [-slotX, -33.5 * (F / 67), slotX, -16.5 * (F / 67)];
    tabH.add(panel(tabPts, { part: 'languette', only3d: true, slots: [tabSlot] }));

    // Pignons des côtés : trapèze relié au côté par son pli de base, deux petits triangles reliés par les diagonales.
    const ear = (() => {
      const u = new THREE.Vector3(h2 * Math.sin(phi), cx, h2 * Math.cos(phi)).normalize();
      const perp = (v) => v.clone().sub(u.clone().multiplyScalar(v.dot(u)));
      const a = perp(new THREE.Vector3(F * Math.sin(phi), 0, F * Math.cos(phi)));
      const b = perp(new THREE.Vector3(0, B / 2, F * Math.cos(phi)));
      return Math.acos(Math.max(-1, Math.min(1, a.dot(b) / (a.length() * b.length()))));
    })();
    const gables = [];
    // Les petits triangles (oreilles) montrent la même couleur des deux côtés : plus de face intérieure plus sombre qui tranche avec le reste du carton.
    const seamPaperMat = new THREE.LineBasicMaterial({ color: 0xf1f1ee });
    const seamPapers = [];
    const sameBothSides = (grp) => {
      const [outside, inside] = grp.children;
      outside.material = outside.material.clone();
      outside.material.side = THREE.DoubleSide;
      inside.visible = false;
    };
    const mkGable = (parent, x0) => {
      const g = hinge(parent, x0, -H / 2, k);
      g.add(panel([[0, 0], [B, 0], [B - cx, -h2], [cx, -h2]], { part: 'pignon', noContour: true }));
      const hl = hinge(g, 0, 0, k);
      const eL = Math.hypot(cx, h2); const ex = (0.7 * h2) / eL; const ez = (0.7 * cx) / eL; // le soufflet dépasse de 0,7 mm sous le pignon : aucune fente à la charnière diagonale
      hl.add(panel([[ex, ez], [0, -F], [cx + ex, -h2 + ez]], { part: 'soufflet', inset: -1, noContour: true }));
      hl.userData.axis = new THREE.Vector3(cx, 0, -h2).normalize();
      hl.userData.sign = -1;
      const hr = hinge(g, B, 0, k);
      hr.add(panel([[-ex, ez], [0, -F], [-cx - ex, -h2 + ez]], { part: 'soufflet', inset: -1, noContour: true }));
      sameBothSides(g.children[0]); // pignon : mêmes couleurs des deux côtés
      {
        const pm = g.children[0].children[0].material; // un peu de lumière propre : vu de biais, son bord à l’ombre ne fait plus une ligne grise
        if (pm.emissive) {
          pm.emissive = new THREE.Color(0xffffff);
          pm.emissiveIntensity = 0.3;
        }
      }
      sameBothSides(hl.children[0]);
      sameBothSides(hr.children[0]);
      hr.userData.axis = new THREE.Vector3(-cx, 0, -h2).normalize();
      hr.userData.sign = 1;
      // trait de la couleur du papier sur les arêtes obliques du pignon, une fois la boîte montée : il comble la fente d'un pixel avec le pan voisin
      [[[0, 0], [cx, -h2]], [[B, 0], [B - cx, -h2]]].forEach((seg) => [-0.004, 0.004].forEach((yy) => {
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(seg.map(([x, z]) => new THREE.Vector3(x * k, yy, z * k))), seamPaperMat);
        l.userData.only3d = true;
        l.userData.paperLine = true;
        l.userData.seamPaper = true;
        g.add(l);
        seamPapers.push(l);
      }));
      gables.push({ g, hs: [hl, hr], pig: g.children[0] });
    };
    mkGable(sR, 0);
    mkGable(sL, -B);

    // Fond : rabats relevés sur le plan (x relatifs au centre de chaque panneau).
    const bpts = (pts, c) => pts.map(([x, y]) => [-(x - c) * qa, (y - 335.4) * qb]); // x inversé : le patron est affiché en miroir
    const bot = (parent, hx, c, pts, inset) => {
      const h = hinge(parent, hx, H / 2, k);
      h.add(panel(bpts(pts, c), { part: 'lid', inset, noContour: true }));
      return h;
    };
    const flapP3 = [[317.8, 335.4], [287.05, 365.9], [287.05, 377.9], [283.05, 381.9], [231.95, 381.9], [227.95, 377.9], [227.95, 365.9], [197.2, 335.4]];
    const flapP1 = [[136.1, 335.4], [136.1, 381.9], [110.1, 381.9], [106.1, 377.9], [106.1, 365.9], [46.5, 365.9], [46.5, 377.9], [42.5, 381.9], [16.5, 381.9], [16.5, 335.4]];
    const flapS1 = [[136.6, 335.4], [166.9, 366.1], [164.0, 376.9], [167.9, 381.9], [196.7, 381.9], [196.7, 335.4]];
    const flapS2 = [[377.9, 335.4], [348.1, 366.1], [351.0, 376.9], [347.1, 381.9], [318.3, 381.9], [318.3, 335.4]];
    const bFront = bot(content, 0, 257.5, flapP3, 0);
    const bBack = bot(pL, A / 2, 76.3, flapP1, 1);
    const bS1 = bot(sR, B / 2, 166.9, flapS1, 3);
    const bS2 = bot(sL, -B / 2, 347.85, flapS2, 3);

    // Patron 2D : seuls les bords extérieurs sont des coupes ; le reste est tracé en plis.
    const cutOpen = (parent, pts) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat);
      l.userData.innerContour = true;
      parent.add(l);
    };
    cutOpen(bFront, bpts(flapP3, 257.5));
    cutOpen(bBack, bpts(flapP1, 76.3));
    cutOpen(bS1, bpts(flapS1, 166.9));
    cutOpen(bS2, bpts(flapS2, 347.85));
    cutOpen(tabH, tabPts);
    cutOpen(backF, [[-A / 2, -F], [A / 2, -F]]);
    cutOpen(gl, [[0, -H / 2], [glue, -H / 2 + 4.3 * qb], [glue, H / 2 - 4.3 * qb], [0, H / 2]]);
    // Prolongement de la patte de collage vers le haut (épaule de la plan d'origine) : à plat seulement, du coin du rabat arrière jusqu'à la patte.
    {
      const sF = F / 66;
      const ext = [[0, -H / 2 - F], [glue, -H / 2 - 34.7 * sF], [glue, -H / 2 - 3 * sF], [0, -H / 2 + sF]];
      gl.add(panel(ext, { part: 'glue', only2d: true, noContour: true }));
      const mk = (pts, fold) => {
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x * k, fold ? -0.003 : -0.0015, z * k))), fold ? foldMat : cutMat);
        if (fold) l.computeLineDistances();
        l.userData.only2d = true;
        if (fold) l.userData.fold = true;
        else l.userData.innerContour = true;
        gl.add(l);
      };
      mk([[0, -H / 2 - F], [glue, -H / 2 - 34.7 * sF], [glue, -H / 2 - 3 * sF]], false); // bord extérieur (coupe)
      mk([[glue, -H / 2 - 3 * sF], [0, -H / 2 + sF]], true); // pli à la base du prolongement
      mk([[0, -H / 2 - F], [0, -H / 2]], true); // pli le long du rabat arrière
    }
    cutOpen(sL, [[-B, -H / 2], [-B, H / 2]]);
    // Plis du patron (vue 2D)
    [A / 2, -A / 2, A / 2 + B, -A / 2 - B, A / 2 + B + A].forEach((x) => foldLine(content, [x, -H / 2], [x, H / 2], k));
    [[-A / 2, A / 2], [A / 2, A / 2 + B], [-A / 2 - B, -A / 2], [A / 2 + B, A / 2 + B + A]].forEach(([x0, x1]) => {
      foldLine(content, [x0, -H / 2], [x1, -H / 2], k);
      foldLine(content, [x0, H / 2], [x1, H / 2], k);
    });
    // Côtés : diagonales des pignons et bords des petits triangles (plis), arêtes extérieures (coupes).
    [A / 2, -A / 2 - B].forEach((x0) => {
      foldLine(content, [x0, -H / 2], [x0 + cx, -H / 2 - h2], k);
      foldLine(content, [x0 + B, -H / 2], [x0 + B - cx, -H / 2 - h2], k);
      foldLine(content, [x0, -H / 2], [x0, -H / 2 - F], k);
      foldLine(content, [x0 + B, -H / 2], [x0 + B, -H / 2 - F], k);
      cutOpen(content, [[x0, -H / 2 - F], [x0 + cx, -H / 2 - h2], [x0 + B - cx, -H / 2 - h2], [x0 + B, -H / 2 - F]]);
    });
    foldLine(content, [-A / 2, -H / 2 - F], [A / 2, -H / 2 - F], k);

    function fold(t) {
      const step = (x, y) => (Math.PI / 2) * phase(t, x, y);
      foldedT = t;
      // Ordre du schéma numéroté (tous les plis vers la caméra) : 1 patte de collage, 2 côté droit, 3 côté gauche, 4 face arrière ;
      // 5 rabat de fond de la face arrière, 6 rabats de fond des côtés, 7 rabat de fond de la face avant ; 8 rabats de poignée et pignons, 9 languette.
      gl.rotation.z = step(0, 0.06);
      sL.rotation.z = -step(0.06, 0.12);
      sR.rotation.z = step(0.12, 0.18);
      pL.rotation.z = step(0.18, 0.24);
      bBack.rotation.x = -step(0.26, 0.36);
      bS1.rotation.x = -step(0.36, 0.46);
      bS2.rotation.x = -step(0.36, 0.46);
      bFront.rotation.x = -step(0.46, 0.56);
      const pg = phase(t, 0.58, 0.76);
      gables.forEach(({ g, hs, pig }) => {
        g.rotation.x = phi * pg;
        seamPapers.forEach((l) => (l.visible = t >= 0.995));
        const sc = t >= 0.995 ? 0.985 : 1; // boîte montée : le pignon rentre de 1,5 % (plus de jonction sombre avec le pan)
        pig.scale.set(sc, 1, sc);
        pig.position.set((B / 2) * k * (1 - sc), 0, 0);
        hs.forEach((h) => h.quaternion.setFromAxisAngle(h.userData.axis, h.userData.sign * ear * pg));
      });
      frontF.rotation.x = phi * pg;
      backF.rotation.x = phi * pg;
      tabH.rotation.x = -2 * phi * pg + Math.PI * phase(t, 0.78, 1); // la languette prolonge le pan avant, puis se rabat vers la caméra sur la face extérieure du pan avant // la languette passe le faîte et se rabat côté face arrière
    }

    // Patron retourné (miroir vertical) : les plis se font vers la caméra, et chaque face montre le bon côté du carton.
    const outer = new THREE.Group();
    outer.add(content);
    content.scale.y = -1;
    return finish(outer, k, fold, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI).multiply(Q_GABLE), bodyDims(A, B, H, A + glue, -(H / 2 + F + 25)), { root: content, noLines: true, noTurn: true, pin: true, still: true });
  }

  // ---------- Boîte à languette de suspension (modèle 100027, PDF source et vidéos) ----------
  // Ordre à plat : [patte de collage][face avant][côté][face arrière][côté]. Face avant : couvercle + languette d'insertion.
  // Face arrière : languette de suspension à fente européenne, pliée en deux (le bout rentre dans la boîte), qui reste debout.
  // Côtés : petit rabat anti-poussière en haut, rabat de fond en bas ; face arrière : grand rabat de fond avec languette.
  function buildHanger(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 120.6;
    const qb = B / 60.6;
    const fz = qb; // échelle verticale des rabats (profondeur)
    const hz = 40 * fz; // hauteur d'une épaisseur de la languette de suspension
    const k = SCENE_SIZE / Math.max(A, B, H + hz + 5);
    const glue = 16 * qa;
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    // La face arrière (celle de la languette de suspension) reste en place pendant le pliage : `content` est recalé à chaque image sur sa position à plat.
    const outer = new THREE.Group();
    const content = new THREE.Group();
    content.matrixAutoUpdate = false;
    outer.add(content);
    // Contour : [x, y] = point ; [c1, c2, p] = courbe de Bézier cubique depuis le point précédent.
    const path = (items) => {
      const out = [];
      items.forEach((it) => {
        if (it.length === 2 && typeof it[0] === 'number') out.push(it);
        else {
          const [c1, c2, p3] = it;
          const p0 = out[out.length - 1];
          for (let i = 1; i <= 5; i++) {
            const u = i / 5;
            const w = 1 - u;
            out.push([w * w * w * p0[0] + 3 * w * w * u * c1[0] + 3 * w * u * u * c2[0] + u * u * u * p3[0], w * w * w * p0[1] + 3 * w * w * u * c1[1] + 3 * w * u * u * c2[1] + u * u * u * p3[1]]);
          }
        }
      });
      return out;
    };

    // Corps : face avant (couvercle) au centre ; à gauche côté, face arrière (suspension), côté ; à droite patte de collage.
    content.add(panel(rect(-A / 2, -H / 2, A / 2, H / 2), { art: has('front'), part: 'front', only3d: true }));
    const sL1 = hinge(content, -A / 2, 0, k);
    sL1.add(panel(rect(-B, -H / 2, 0, H / 2), { art: has('sideL'), part: 'side', only3d: true }));
    const pL3 = hinge(sL1, -B, 0, k);
    pL3.add(panel(rect(-A, -H / 2, 0, H / 2), { art: has('back'), part: 'back', only3d: true }));
    const sL2 = hinge(pL3, -A, 0, k);
    sL2.add(panel(rect(-B, -H / 2, 0, H / 2), { art: has('sideR'), part: 'side', only3d: true }));
    const gl = hinge(content, A / 2, 0, k);
    gl.add(panel([[0, -H / 2], [glue, -H / 2 + 4.3 * qb], [glue, H / 2 - 4.3 * qb], [0, H / 2]], { part: 'glue', inset: 1, noContour: true }));

    // Couvercle (face avant) + languette d'insertion à coins arrondis.
    const lidTop = 90; // pli de la face
    const lidY = (y) => -(lidTop - y) * fz;
    const lidPts = path([
      [136.6, 89.5], [136.6, 29.9], [136.1, 29.9], [136.1, 23.65],
      [[136.1, 21.528], [135.257, 19.493], [133.757, 17.993]],
      [[132.257, 16.493], [130.222, 15.65], [128.1, 15.65]],
      [24.5, 15.65],
      [[22.378, 15.65], [20.343, 16.493], [18.843, 17.993]],
      [[17.343, 19.493], [16.5, 21.528], [16.5, 23.65]],
      [16.5, 29.9], [16, 29.9], [16, 89.5],
    ]).map(([x, y]) => [-(x - 76.3) * qa, lidY(y)]);
    const lid = hinge(content, 0, -H / 2, k);
    const lipLine = lidY(30.65);
    // lid = partie avant du couvercle (jusqu'au pli de la languette), lip = languette qui rentre.
    lid.add(panel([[-60.3 * qa, 0], [-60.3 * qa, lipLine], [60.3 * qa, lipLine], [60.3 * qa, 0]], { part: 'couvercle', only3d: true }));
    const lip = hinge(lid, 0, lipLine, k);
    const lipPts = [[-60.3 * qa, 0]].concat(lidPts.filter(([, z]) => z <= lipLine + 1e-6).map(([x, z]) => [x, z - lipLine]), [[60.3 * qa, 0]]);
    lip.add(panel(lipPts, { part: 'couvercle', only3d: true }));

    // Languette de suspension (face arrière) : deux épaisseurs + petit bout d'insertion, fente européenne dans chaque épaisseur.
    const hang = hinge(pL3, -A / 2, -H / 2, k);
    const HX = (x) => -(x - 257.5) * qa;
    const HZ = (y, y0) => -(y0 - y) * fz;
    const h1 = path([[197.7, 90], [197.7, 61], [[197.7, 58.348], [198.754, 55.804], [200.629, 53.929]], [[202.504, 52.054], [205.048, 51], [207.7, 51]], [208.7, 50], [306.3, 50], [307.3, 51], [[309.952, 51], [312.496, 52.054], [314.371, 53.929]], [[316.246, 55.804], [317.3, 58.348], [317.3, 61]], [317.3, 90]]).map(([x, y]) => [HX(x), HZ(y, 90)]);
    const euro = (y0, flip) => {
      // fente européenne : barre à bouts ronds + bosse centrale
      const pts = path([
        [245, 69], [[244.107, 69], [243.282, 68.524], [242.835, 67.75]], [[242.388, 66.976], [242.388, 66.024], [242.835, 65.25]], [[243.282, 64.477], [244.107, 64], [245, 64]],
        [253.5, 64], [[253.5, 62.571], [254.262, 61.25], [255.5, 60.536]], [[256.738, 59.821], [258.262, 59.821], [259.5, 60.536]], [[260.738, 61.25], [261.5, 62.571], [261.5, 64]],
        [270, 64], [[270.893, 64], [271.718, 64.477], [272.165, 65.25]], [[272.612, 66.024], [272.612, 66.976], [272.165, 67.75]], [[271.718, 68.524], [270.893, 69], [270, 69]],
      ]);
      return pts.map(([x, y]) => [HX(x), HZ(flip ? 100 - y : y, y0)]);
    };
    hang.add(panel(h1, { part: 'languette', only3d: true, polyHoles: [euro(90, false)] }));
    const h2h = hinge(hang, 0, HZ(50, 90), k);
    const h2 = path([[208.7, 50], [207.7, 49], [[205.048, 49], [202.504, 47.946], [200.629, 46.071]], [[198.754, 44.196], [197.7, 41.652], [197.7, 39]], [197.7, 12], [199.7, 10], [315.3, 10], [317.3, 12], [317.3, 39], [[317.3, 41.652], [316.246, 44.196], [314.371, 46.071]], [[312.496, 47.946], [309.952, 49], [307.3, 49]], [306.3, 50]]).map(([x, y]) => [HX(x), HZ(y, 50)]);
    h2h.add(panel(h2, { part: 'languette', inset: 1, only3d: true, polyHoles: [euro(50, true)] }));
    const tuckH = hinge(h2h, 0, HZ(10, 50), k);
    tuckH.add(panel([[199.7, 10], [201.46, 0], [313.54, 0], [315.3, 10]].map(([x, y]) => [HX(x), HZ(y, 10)]), { part: 'languette', inset: 1, only3d: true }));

    // Rabats anti-poussière (haut des côtés) et rabats de fond.
    const dust1 = path([[137.7, 90], [140.1, 86.5], [141.1, 52], [179.346, 52], [[181.381, 52], [183.356, 52.69], [184.949, 53.957]], [[186.541, 55.223], [187.657, 56.993], [188.115, 58.975]], [193.2, 81], [196.2, 84], [196.2, 90]]);
    const dust2 = path([[318.8, 90], [318.8, 84], [321.8, 81], [326.885, 58.975], [[327.343, 56.993], [328.459, 55.223], [330.051, 53.957]], [[331.644, 52.69], [333.619, 52], [335.654, 52]], [373.9, 52], [374.9, 86.5], [377.9, 90]]);
    const dTop1 = hinge(sL1, -B / 2, -H / 2, k);
    dTop1.add(panel(dust1.map(([x, y]) => [-(x - 166.9) * qb, lidY(y)]), { part: 'dust', inset: 1, noContour: true }));
    const dTop2 = hinge(sL2, -B / 2, -H / 2, k);
    dTop2.add(panel(dust2.map(([x, y]) => [-(x - 347.85) * qb, lidY(y)]), { part: 'dust', inset: 1, noContour: true }));
    const botY = (y) => (y - 250.1) * fz;
    const bs1 = [[136.9, 250.1], [136.9, 256.1], [139.9, 259.1], [144.98, 281.12], [147, 285.2], [153.75, 288.1], [192.7, 288.1], [193.7, 253.6], [196.2, 250.1]];
    const bs2 = [[318.9, 250.1], [321.3, 253.6], [322.3, 288.1], [361.05, 288.1], [366.6, 286.1], [369.36, 283.1], [369.8, 281.1], [374.9, 259.1], [377.9, 256.1], [377.9, 250.1]];
    const bBig = path([[197.2, 250.6], [197.2, 311.2], [197.7, 311.2], [197.7, 317.45], [[197.7, 319.572], [198.543, 321.607], [200.043, 323.107]], [[201.543, 324.607], [203.578, 325.45], [205.7, 325.45]], [309.3, 325.45], [[311.422, 325.45], [313.457, 324.607], [314.957, 323.107]], [[316.457, 321.607], [317.3, 319.572], [317.3, 317.45]], [317.3, 311.2], [317.8, 311.2], [317.8, 250.6]]);
    const botS1 = hinge(sL1, -B / 2, H / 2, k);
    botS1.add(panel(bs1.map(([x, y]) => [-(x - 166.9) * qb, botY(y)]), { part: 'lid', inset: 3, noContour: true }));
    const botS2 = hinge(sL2, -B / 2, H / 2, k);
    botS2.add(panel(bs2.map(([x, y]) => [-(x - 347.85) * qb, botY(y)]), { part: 'lid', inset: 3, noContour: true }));
    const botBig = hinge(pL3, -A / 2, H / 2, k);
    botBig.add(panel([[-60.3 * qa, 0], [-60.3 * qa, botY(310.45)], [60.3 * qa, botY(310.45)], [60.3 * qa, 0]], { part: 'lid', inset: 1, noContour: true }));
    const botLip = hinge(botBig, 0, botY(310.45), k);
    const bLip = [[197.2, 310.45]].concat(bBig.filter(([, y]) => y >= 310.45 - 1e-6), [[317.8, 310.45]]); // la languette part du pli, sans jour de 0,75 mm
    botLip.add(panel(bLip.map(([x, y]) => [-(x - 257.5) * qa, botY(y) - botY(310.45)]), { part: 'lid', inset: 1, noContour: true }));

    // Patron 2D : seuls les bords extérieurs sont des coupes ; le reste est tracé en plis.
    const cutOpen = (parent, pts) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat);
      l.userData.innerContour = true;
      parent.add(l);
    };
    cutOpen(lid, [[-60.3 * qa, 0], [-60.3 * qa, lipLine]]);
    cutOpen(lid, [[60.3 * qa, lipLine], [60.3 * qa, 0]]);
    cutOpen(lip, lipPts);
    foldLine(lid, [-52 * qa, lipLine], [52 * qa, lipLine], k);
    cutOpen(hang, h1);
    cutOpen(h2h, h2);
    cutOpen(tuckH, [[199.7, 10], [201.46, 0], [313.54, 0], [315.3, 10]].map(([x, y]) => [HX(x), HZ(y, 10)]));
    foldLine(hang, [HX(197.7), 0], [HX(317.3), 0], k);
    foldLine(h2h, [HX(199.7), HZ(10, 50)], [HX(315.3), HZ(10, 50)], k);
    cutOpen(dTop1, dust1.map(([x, y]) => [-(x - 166.9) * qb, lidY(y)]));
    cutOpen(dTop2, dust2.map(([x, y]) => [-(x - 347.85) * qb, lidY(y)]));
    cutOpen(botS1, bs1.map(([x, y]) => [-(x - 166.9) * qb, botY(y)]));
    cutOpen(botS2, bs2.map(([x, y]) => [-(x - 347.85) * qb, botY(y)]));
    // Petites fentes aux extrémités du pli de la languette d'insertion, et pont entre le rabat anti-poussière et la languette de suspension (PDF).
    cutOpen(lid, [[16.5, 29.9], [23.5, 29.9], [24, 30.4], [24, 31.15]].map(([x, y]) => [-(x - 76.3) * qa, lidY(y)]));
    cutOpen(lid, [[136.1, 29.9], [129.1, 29.9], [128.6, 30.4], [128.6, 31.15]].map(([x, y]) => [-(x - 76.3) * qa, lidY(y)]));
    cutOpen(sL1, [[196.2, 90], [197.7, 90]].map(([x, y]) => [-B / 2 - (x - 166.9) * qb, lidY(y) - H / 2]));
    cutOpen(botBig, [[-60.3 * qa, 0], [-60.3 * qa, botY(310.45)]]);
    cutOpen(botBig, [[60.3 * qa, botY(310.45)], [60.3 * qa, 0]]);
    cutOpen(botLip, bLip.map(([x, y]) => [-(x - 257.5) * qa, botY(y) - botY(310.45)]));
    foldLine(botBig, [-52 * qa, botY(310.45)], [52 * qa, botY(310.45)], k);
    // Petites encoches arrondies aux angles du fond de la face arrière (PDF) ; le pli du fond n'est tracé qu'au milieu.
    const nL = path([[197.2, 250.6], [[197.2, 250.414], [197.12, 250.237], [196.981, 250.113]], [[196.841, 249.99], [196.656, 249.932], [196.471, 249.955]], [[196.286, 249.978], [196.12, 250.078], [196.014, 250.232]]]);
    const nR = path([[317.8, 250.6], [[317.8, 250.435], [317.863, 250.275], [317.976, 250.155]], [[318.09, 250.034], [318.245, 249.961], [318.41, 249.951]], [[318.575, 249.941], [318.738, 249.994], [318.865, 250.1]], [[318.911, 250.138], [318.952, 250.183], [318.986, 250.232]]]);
    [nL, nR].forEach((n) => cutOpen(botBig, n.map(([x, y]) => [-(x - 257.5) * qa, botY(y)])));
    foldLine(botBig, [-36.3 * qa, 0], [36.3 * qa, 0], k);
    // Coupes du PDF : fentes à la base de la face arrière (de chaque angle vers le pli du fond) et petites fentes au pli de la languette.
    const hookL = path([[197.2, 252.6], [219.7, 252.6], [[220.098, 252.6], [220.479, 252.442], [220.761, 252.161]], [[221.042, 251.879], [221.2, 251.498], [221.2, 251.1]], [221.2, 250.1]]);
    const hookR = path([[317.8, 252.6], [295.3, 252.6], [[294.902, 252.6], [294.521, 252.442], [294.239, 252.161]], [[293.958, 251.879], [293.8, 251.498], [293.8, 251.1]], [293.8, 250.1]]);
    [hookL, hookR].forEach((n) => cutOpen(botBig, n.map(([x, y]) => [-(x - 257.5) * qa, botY(y)])));
    const lipY = (y) => botY(y) - botY(310.45);
    const slitL = path([[197.7, 311.2], [204.7, 311.2], [[204.833, 311.2], [204.96, 311.147], [205.054, 311.054]], [[205.147, 310.96], [205.2, 310.833], [205.2, 310.7]], [205.2, 309.95]]);
    const slitR = path([[317.3, 311.2], [310.3, 311.2], [[310.167, 311.2], [310.04, 311.147], [309.946, 311.054]], [[309.853, 310.96], [309.8, 310.833], [309.8, 310.7]], [309.8, 309.95]]);
    [slitL, slitR].forEach((n) => cutOpen(botLip, n.map(([x, y]) => [-(x - 257.5) * qa, lipY(y)])));
    cutOpen(gl, [[0, -H / 2], [glue, -H / 2 + 4.3 * qb], [glue, H / 2 - 4.3 * qb], [0, H / 2]]);
    cutOpen(sL2, [[-B, -H / 2], [-B, H / 2]]);
    [A / 2, -A / 2, -A / 2 - B, -A / 2 - B - A, -A / 2 - B - A - B].forEach((x) => foldLine(content, [x, -H / 2], [x, H / 2], k));
    [[-A / 2, A / 2], [-A / 2 - B, -A / 2], [-A / 2 - B - A, -A / 2 - B], [-A / 2 - 2 * B - A, -A / 2 - B - A]].forEach(([x0, x1]) => {
      foldLine(content, [x0, -H / 2], [x1, -H / 2], k);
      if (x0 !== -A / 2 - B - A) foldLine(content, [x0, H / 2], [x1, H / 2], k);
    });

    // Ordre de pliage du schéma (1 à 11), une étape après l'autre.
    const flatBack = new THREE.Matrix4().makeTranslation(sL1.position.x, 0, sL1.position.z).multiply(new THREE.Matrix4().makeTranslation(pL3.position.x, 0, pL3.position.z));
    const nowBack = new THREE.Matrix4();
    // Faces avant et arrière un peu plus larges (0,8 mm de chaque côté) une fois montées : elles recouvrent l'arête avec les côtés (sinon fente d'un pixel qui scintille quand la boîte tourne).
    const wide = [];
    content.traverse((o) => o.userData.part === 'front' && wide.push([o, 0]));
    content.traverse((o) => o.userData.part === 'back' && wide.push([o, -A / 2 * k]));
    const wideE = (2 * 0.8) / A;
    function fold(t) {
      const sx = 1 + wideE * phase(t, 0.28, 0.46);
      wide.forEach(([o, c]) => {
        o.scale.x = sx;
        o.position.x = (1 - sx) * c;
      });
      const step = (x, y) => (Math.PI / 2) * phase(t, x, y);
      const S = (n) => [0.1 + (n - 2) * 0.09, 0.1 + (n - 1) * 0.09]; // étapes 2 à 11
      h2h.rotation.x = Math.PI * phase(t, 0, 0.06); // 1 : la languette de suspension se plie en deux…
      tuckH.rotation.x = -(Math.PI / 2) * phase(t, 0.05, 0.1); // … et son bout rentre
      gl.rotation.z = step(...S(2)); // 2 : patte de collage
      sL2.rotation.z = -step(...S(3)); // 3 : côté de gauche
      pL3.rotation.z = -step(...S(4)); // 4 : côté suivant
      sL1.rotation.z = -step(...S(5)); // 5 : face avant
      botS1.rotation.x = -step(...S(6)); // 6 : rabats de fond des côtés
      botS2.rotation.x = -step(...S(6));
      botBig.rotation.x = -step(...S(7)); // 7 : fond de la face arrière
      botLip.rotation.x = -step(...S(8)); // 8 : sa languette
      dTop1.rotation.x = step(...S(9)); // 9 : rabats anti-poussière
      dTop2.rotation.x = step(...S(9));
      lid.rotation.x = step(...S(10)); // 10 : couvercle
      lip.rotation.x = step(...S(11)); // 11 : sa languette
      sL1.updateMatrix();
      pL3.updateMatrix();
      content.matrix.copy(flatBack).multiply(nowBack.multiplyMatrices(sL1.matrix, pL3.matrix).invert());
      content.matrixWorldNeedsUpdate = true;
    }

    // Pas d'auto-ombrage : les ombres portées sur les faces fines (acné d'ombre) scintillent quand la boîte tourne ; l'ombre au sol reste.
    content.traverse((o) => o.isMesh && (o.receiveShadow = false));
    return finish(outer, k, fold, Q_STANDING, bodyDims(A, B, H, A + glue, -(H / 2 + 90 * fz + 25)), { root: content });
  }

  // ---------- Boîte haute à fond automatique (modèle 110430, PDF source et vidéos) ----------
  // Ordre à plat : [patte de collage][face 1][face 2 : rabat haut à trou rond][face 3][face 4 : couvercle + languette].
  // Haut : petits rabats arrondis (faces 1 et 3), rabat à trou rond qui rentre dans la boîte (face 2), couvercle (face 4)
  // dont la languette est insérée. Bas : fond automatique à quatre rabats (relevés sur le plan).
  function buildTall(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 88.4;
    const qb = B / 88.4;
    const fh = H / 236.5;
    const fz = qb; // échelle des rabats (profondeur)
    const k = SCENE_SIZE / Math.max(A, B, H + 10);
    const glue = 16 * qa;
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const path = (items) => {
      const out = [];
      items.forEach((it) => {
        if (it.length === 2 && typeof it[0] === 'number') out.push(it);
        else {
          const [c1, c2, p3] = it;
          const p0 = out[out.length - 1];
          for (let i = 1; i <= 5; i++) {
            const u = i / 5;
            const w = 1 - u;
            out.push([w * w * w * p0[0] + 3 * w * w * u * c1[0] + 3 * w * u * u * c2[0] + u * u * u * p3[0], w * w * w * p0[1] + 3 * w * w * u * c1[1] + 3 * w * u * u * c2[1] + u * u * u * p3[1]]);
          }
        }
      });
      return out;
    };
    const shift = (pts, dx) => pts.map((p) => (p.length === 2 && typeof p[0] === 'number' ? [p[0] + dx, p[1]] : p.map(([x, y]) => [x + dx, y])));
    const TOP = 108; // pli haut des faces dans le PDF
    const BOT = 344.75; // pli bas
    const zt = (y) => -(TOP - y) * fz; // rabats du haut : z négatif
    const zb = (y) => (y - BOT) * fz; // rabats du bas : z positif

    // Corps : face 1 au centre ; à gauche face 2, face 3, face 4 ; à droite patte de collage.
    content.add(panel(rect(-A / 2, -H / 2, A / 2, H / 2), { art: has('front'), part: 'front', only3d: true }));
    const p2 = hinge(content, -A / 2, 0, k);
    p2.add(panel(rect(-B, -H / 2, 0, H / 2), { art: has('sideL'), part: 'side', only3d: true }));
    const p3 = hinge(p2, -B, 0, k);
    p3.add(panel(rect(-A, -H / 2, 0, H / 2), { art: has('back'), part: 'back', only3d: true }));
    const p4 = hinge(p3, -A, 0, k);
    p4.add(panel(rect(-B, -H / 2, 0, H / 2), { art: has('sideR'), part: 'side', only3d: true }));
    const gl = hinge(content, A / 2, 0, k);
    // Patte de collage (PDF) : bord extérieur droit, petit biseau en haut, coin du bas arrondi (rayon 16 mm) jusqu’au pli du fond.
    const gx = (x) => (16 - x) * qa;
    const gz = (y) => H / 2 + (y - 344.75) * fh;
    const gluePts = path([[0, -H / 2], [glue, -H / 2 + 2.8 * fh], [glue, gz(328.75)], [[gx(0), gz(332.993)], [gx(1.686), gz(337.063)], [gx(4.686), gz(340.064)]], [[gx(7.687), gz(343.064)], [gx(11.757), gz(344.75)], [gx(16), gz(344.75)]]]);
    gl.add(panel(gluePts, { part: 'glue', inset: 1, noContour: true }));

    // Petits rabats arrondis du haut (faces 1 et 3).
    const small = path([[16, 108], [16.5, 107.8], [19.56, 72.8], [[19.667, 71.568], [20.239, 70.409], [21.161, 69.564]], [[22.083, 68.719], [23.289, 68.25], [24.539, 68.25]], [95.094, 68.25], [[96.344, 68.25], [97.55, 68.719], [98.472, 69.564]], [[99.394, 70.409], [99.966, 71.568], [100.075, 72.814]], [103, 106.25], [104.67, 108], [105, 108]]);
    const mapX = (pts, c, q) => pts.map(([x, y]) => [-(x - c) * q, zt(y)]);
    const topS1 = hinge(content, 0, -H / 2, k);
    const small1 = mapX(small, 60.5, qa);
    topS1.add(panel(small1, { part: 'dust', inset: 2, noContour: true }));
    const topS3 = hinge(p3, -A / 2, -H / 2, k);
    const small3 = mapX(shift(small, 178), 238.5, qa);
    topS3.add(panel(small3, { part: 'dust', inset: 2, noContour: true }));

    // Face 2 : rabat haut en deux parties (24 mm puis 84 mm à trou rond), le tout rentre dans la boîte.
    const lowSeg = path([[105.5, 108], [105.5, 84], [193.5, 84], [193.5, 108]]);
    const topP2 = hinge(p2, -B / 2, -H / 2, k);
    topP2.add(panel(mapX(lowSeg, 149.5, qb), { part: 'dust', inset: 1, noContour: true }));
    const hz = hinge(topP2, 0, zt(84), k);
    const upSeg = path([[105.5, 84], [105.5, 0], [178.5, 0], [[178.5, 3.978], [180.08, 7.794], [182.893, 10.607]], [[185.706, 13.42], [189.522, 15], [193.5, 15]], [193.5, 84]]);
    const zu = (y) => -(84 - y) * fz;
    const upPts = upSeg.map(([x, y]) => [-(x - 149.5) * qb, zu(y)]);
    hz.add(panel(upPts, { part: 'dust', inset: 1, noContour: true, holes: [[0, -(84 - 42) * fz, 16.5 * qb]] }));

    // Face 4 : couvercle de 88 mm + languette arrondie d'insertion.
    const topP4 = hinge(p4, -B / 2, -H / 2, k);
    const lidY = (y) => -(TOP - y) * fz;
    topP4.add(panel([[-44.25 * qb, 0], [-44.25 * qb, lidY(19.75)], [44.25 * qb, lidY(19.75)], [44.25 * qb, 0]], { part: 'couvercle', only3d: true }));
    const lipHinge = hinge(topP4, 0, lidY(19.75), k);
    const lip = path([[283.5, 19.75], [283.9, 18.25], [283.9, 10.75], [[283.9, 8.363], [284.848, 6.074], [286.536, 4.386]], [[288.224, 2.698], [290.513, 1.75], [292.9, 1.75]], [362.1, 1.75], [[364.487, 1.75], [366.776, 2.698], [368.464, 4.386]], [[370.152, 6.074], [371.1, 8.363], [371.1, 10.75]], [371.1, 18.25], [371.5, 19.75]]);
    const lipPts = lip.map(([x, y]) => [-(x - 327.5) * qb, -(19.75 - y) * fz]);
    lipHinge.add(panel(lipPts, { part: 'couvercle', only3d: true }));

    // Fond automatique : faces 1 et 3 (V central, deux lobes), faces 2 et 4 (grand rabat arrondi).
    const bot13 = path([[16, 344.75], [16.5, 345.2], [21.6, 403.6], [22.9, 406.2], [25.6, 407.25], [40.6, 407.25], [43.5, 406.1], [60.1, 389.4], [60.5, 389.25], [60.9, 389.4], [80.4, 405.8], [83.5, 407.25], [96.3, 407.25], [99, 406.2], [100.3, 403.6], [104.5, 355.56], [99.3, 350.4], [104.6, 344.9], [105, 344.75]]);
    const bot24 = path([[105, 344.75], [105.4, 345], [129.8, 387.25], [131.3, 388.7], [133.3, 389.25], [149.5, 389.25], [[161.17, 389.25], [172.36, 384.61], [180.61, 376.36]], [[188.86, 368.11], [193.5, 356.92], [193.5, 345.25]], [194, 344.75]]);
    const mapB = (pts, c, q) => pts.map(([x, y]) => [-(x - c) * q, zb(y)]);
    const b1 = hinge(content, 0, H / 2, k);
    const b1p = mapB(bot13, 60.5, qa);
    b1.add(panel(b1p, { part: 'lid', inset: 1, noContour: true }));
    const b3 = hinge(p3, -A / 2, H / 2, k);
    const b3p = mapB(shift(bot13, 178), 238.5, qa);
    b3.add(panel(b3p, { part: 'lid', inset: 1, noContour: true }));
    const b2 = hinge(p2, -B / 2, H / 2, k);
    const b2p = mapB(bot24, 149.5, qb);
    b2.add(panel(b2p, { part: 'lid', inset: 2, noContour: true }));
    const b4 = hinge(p4, -B / 2, H / 2, k);
    const b4p = mapB(shift(bot24, 178), 327.5, qb);
    b4.add(panel(b4p, { part: 'lid', inset: 2, noContour: true }));

    // Patron 2D : seuls les bords extérieurs sont des coupes ; le reste est tracé en plis.
    const cutOpen = (parent, pts) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat);
      l.userData.innerContour = true;
      parent.add(l);
    };
    cutOpen(topS1, small1);
    cutOpen(topS3, small3);
    cutOpen(topP2, [[-44.25 * qb, 0], [-44.25 * qb, zt(84)]]);
    cutOpen(topP2, [[44.25 * qb, zt(84)], [44.25 * qb, 0]]);
    cutOpen(hz, upPts);
    cutOpen(topP4, [[-44.25 * qb, 0], [-44.25 * qb, lidY(19.75)]]);
    cutOpen(topP4, [[44.25 * qb, lidY(19.75)], [44.25 * qb, 0]]);
    cutOpen(lipHinge, lipPts);
    foldLine(hz, [-44 * qb, 0], [44 * qb, 0], k);
    foldLine(topP4, [-44 * qb, lidY(19.75)], [44 * qb, lidY(19.75)], k);
    // Petites fentes aux extrémités du pli de la languette (PDF).
    cutOpen(topP4, [[283.9, 18.25], [291.9, 18.25]].map(([x, y]) => [-(x - 327.5) * qb, lidY(y)]));
    cutOpen(topP4, [[371.1, 18.25], [363.1, 18.25]].map(([x, y]) => [-(x - 327.5) * qb, lidY(y)]));
    // Trou rond : anneau perforé (pli) et 12 petites coupes radiales, comme sur le PDF.
    const ringPts = (r) => Array.from({ length: 49 }, (_, i) => [r * Math.cos((i / 48) * Math.PI * 2), r * Math.sin((i / 48) * Math.PI * 2)]);
    const cz = -(84 - 42) * fz;
    const ring = ringPts(26.5 * qb).map(([x, z]) => [x, cz + z * (fz / qb)]);
    for (let i = 0; i < ring.length - 1; i += 2) foldLine(hz, ring[i], ring[i + 1], k);
    for (let n = 0; n < 12; n++) {
      const a = (n / 12) * Math.PI * 2 + Math.PI / 12 * 0;
      const p = (r) => [r * Math.cos(a) * qb, cz + r * Math.sin(a) * fz];
      cutOpen(hz, [p(16.5), p(26.5)]);
    }
    // Le même dessin reste visible en 3D (plaque horizontale) : l'anneau, les coupes radiales et le bord du trou ne changent pas de position ni de forme.
    {
      const v = ([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k);
      for (let i = 0; i < ring.length - 1; i += 2) {
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([v(ring[i]), v(ring[i + 1])]), foldMat);
        l.computeLineDistances();
        l.userData.only3d = true;
        hz.add(l);
      }
      for (let n = 0; n < 12; n++) {
        const an = (n / 12) * Math.PI * 2;
        const q = (r) => v([r * Math.cos(an) * qb, cz + r * Math.sin(an) * fz]);
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([q(16.5), q(26.5)]), cutMat);
        l.userData.only3d = true;
        hz.add(l);
      }
      const hole = ringPts(16.5 * qb).slice(0, 48).map(([x, z]) => v([x, cz + z * (fz / qb)]));
      const hl = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(hole), cutMat);
      hl.userData.only3d = true;
      hz.add(hl);
    }
    cutOpen(b1, b1p);
    cutOpen(b3, b3p);
    cutOpen(b2, b2p);
    cutOpen(b4, b4p);
    foldLine(b1, mapB([[99.3, 350.4], [60.5, 389.25]], 60.5, qa)[0], mapB([[99.3, 350.4], [60.5, 389.25]], 60.5, qa)[1], k);
    foldLine(b3, mapB([[277.3, 350.4], [238.5, 389.25]], 238.5, qa)[0], mapB([[277.3, 350.4], [238.5, 389.25]], 238.5, qa)[1], k);
    cutOpen(gl, gluePts);
    cutOpen(p4, [[-B, -H / 2], [-B, H / 2]]);
    [A / 2, -A / 2, -A / 2 - B, -A / 2 - B - A, -A / 2 - 2 * B - A].forEach((x) => foldLine(content, [x, -H / 2], [x, H / 2], k));
    [[-A / 2, A / 2], [-A / 2 - B, -A / 2], [-A / 2 - B - A, -A / 2 - B], [-A / 2 - 2 * B - A, -A / 2 - B - A]].forEach(([x0, x1]) => {
      foldLine(content, [x0, -H / 2], [x1, -H / 2], k);
      foldLine(content, [x0, H / 2], [x1, H / 2], k);
    });

    function fold(t, o = 0) {
      // o : ouverture (0 = fermé, 1 = ouvert) — on sort la languette, on relève le couvercle, puis les deux petits rabats.
      const oLip = phase(o, 0, 0.3);
      const oLid = phase(o, 0.3, 0.65);
      const oSmall = phase(o, 0.65, 1); // les deux petits rabats se relèvent en dernier
      const step = (x, y) => (Math.PI / 2) * phase(t, x, y);
      // Ordre indiqué : 1 patte ; 2, 3, 4 les faces ; 5 fond de la face 1 ; 6 grands rabats arrondis (faces 2 et 4) ; 7 fond de la face 3 ;
      // 9 puis 8 : rabat à trou rond (le pli de la partie à trou d'abord, puis le grand pli) ; 10 les deux petits rabats du haut ; 11 couvercle ; 12 languette.
      gl.rotation.z = step(0, 0.05);
      p2.rotation.z = -step(0.05, 0.12);
      p3.rotation.z = -step(0.12, 0.19);
      p4.rotation.z = -step(0.19, 0.26);
      b1.rotation.x = -step(0.28, 0.35);
      b2.rotation.x = -step(0.36, 0.45);
      b4.rotation.x = -step(0.36, 0.45);
      b3.rotation.x = -step(0.46, 0.53);
      topP2.rotation.x = Math.PI * phase(t, 0.64, 0.72); // pli 1 : 180° vers la face non imprimée, le rabat se plaque contre la paroi intérieure
      topP2.position.y = 0.012 * phase(t, 0.64, 0.72); // décalage appliqué seulement une fois replié : il reste du bon côté de la paroi sans cacher les traits du patron
      hz.rotation.x = -(Math.PI / 2) * phase(t, 0.56, 0.64); // pli 2 : 90° vers la face imprimée (donc vers le centre de la boîte) : plaque horizontale à trou rond
      topS1.rotation.x = step(0.74, 0.82) - Math.PI * oSmall; // ouvert : à plat vers l'extérieur, parallèle au sol
      topS3.rotation.x = step(0.74, 0.82) - Math.PI * oSmall;
      topP4.rotation.x = step(0.84, 0.92) - (Math.PI / 2 + 0.45) * oLid;
      topP4.scale.z = 1 - 0.008 * phase(t, 0.84, 0.92) * (1 - oLip); // le couvercle est un peu plus court une fois posé : la languette descend à l'intérieur de la paroi, pas dans son plan
      lipHinge.rotation.x = step(0.92, 1) * (1 - oLip);
    }

    // vu de l'intérieur (face non imprimée vers la caméra) : les faces se replient vers la caméra ; le miroir garde le patron dans le même sens qu'avant
    const outer = new THREE.Group();
    outer.add(content);
    content.scale.x = -1;
    // les cotes sont données dans le repère du patron non retourné : elles passent dans le repère miroir
    const dimsM = bodyDims(A, B, H, A + glue, -(H / 2 + 108 * fz + 25)).map(([l, p0, p1, v]) => [l, [-p0[0], p0[1]], [-p1[0], p1[1]], v]);
    dimsM[2][1][0] = dimsM[2][2][0] = -(A / 2 + glue + 25); // hauteur : juste à gauche de la patte
    return finish(outer, k, fold, Q_GABLE, dimsM, { root: content, noFlip: true });
  }

  // ---------- Boîte à couvercle articulé (modèle 106016, PDF source et vidéos) ----------
  // Ordre à plat : [patte de collage][face avant][côté][face arrière][côté]. Une ligne de déchirure (perforée, oblique sur les
  // côtés, horizontale à l'arrière) sépare le corps du couvercle ; le couvercle (paroi avant basse, parois latérales trapézoïdales,
  // paroi arrière haute, dessus + languette d'insertion) ne reste relié au corps que par le pli plein de la face avant.
  function buildHinged(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 120.6;
    const qb = B / 60.6;
    const sv = H / 160.6; // échelle verticale
    const lf = 22.5 * sv; // paroi avant du couvercle
    const lb = 46 * sv; // paroi arrière du couvercle
    const Bt = 59.85 * qb; // profondeur du dessus
    const k = SCENE_SIZE / Math.max(A, B, H + Bt);
    const glue = 16 * qa;
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const path = (items) => {
      const out = [];
      items.forEach((it) => {
        if (it.length === 2 && typeof it[0] === 'number') out.push(it);
        else {
          const [c1, c2, p3] = it;
          const p0 = out[out.length - 1];
          for (let i = 1; i <= 5; i++) {
            const u = i / 5;
            const w = 1 - u;
            out.push([w * w * w * p0[0] + 3 * w * w * u * c1[0] + 3 * w * u * u * c2[0] + u * u * u * p3[0], w * w * w * p0[1] + 3 * w * w * u * c1[1] + 3 * w * u * u * c2[1] + u * u * u * p3[1]]);
          }
        }
      });
      return out;
    };
    const shift = (pts, dx) => pts.map(([x, y]) => [x + dx, y]);
    const Y = (y) => -H / 2 + (y - 75.35) * sv; // y du PDF -> z du patron (haut du couvercle avant = -H/2)
    const zf = -H / 2 + lf; // pli plein de la face avant (charnière du couvercle)

    // Corps : face avant (partie basse) au centre ; à gauche côté, face arrière, côté ; à droite patte de collage.
    content.add(panel(rect(-A / 2, zf, A / 2, H / 2), { art: has('back'), part: 'back', only3d: true }));
    const sL1 = hinge(content, -A / 2, 0, k);
    sL1.add(panel([[0, zf], [-B, -H / 2 + lb], [-B, H / 2], [0, H / 2]], { art: has('sideR'), part: 'side', only3d: true }));
    const pL3 = hinge(sL1, -B, 0, k);
    pL3.add(panel(rect(-A, -H / 2 + lb, 0, H / 2), { art: has('front'), part: 'front', only3d: true }));
    const sL2 = hinge(pL3, -A, 0, k);
    sL2.add(panel([[0, -H / 2 + lb], [-B, zf], [-B, H / 2], [0, H / 2]], { art: has('sideL'), part: 'side', only3d: true }));
    const gl = hinge(content, A / 2, 0, k);
    // Patte de collage du PDF : bord libre avec une encoche en V face au pli de la paroi avant du couvercle, bas arrondi.
    const gluePts = path([[16, 75.35], [0, 78.171], [0, 95.029], [16, 97.85], [0, 103.973], [0, 213.123], [[0, 218.086], [1.539, 222.927], [4.404, 226.979]], [[7.27, 231.031], [11.321, 234.096], [16, 235.75]]]).map(([x, y]) => [(16 - x) * qa, Y(y)]);
    gl.add(panel(gluePts, { part: 'glue', inset: 1, noContour: true }));

    // Couvercle : relié au corps par le pli plein de la face avant (charnière).
    const lid = hinge(content, 0, zf, k);
    lid.add(panel(rect(-A / 2, -lf, A / 2, 0), { part: 'lid', only3d: true }));
    const l1 = hinge(lid, -A / 2, 0, k);
    l1.add(panel([[0, -lf], [-B, -lf], [-B, lb - lf], [0, 0]], { part: 'lid', only3d: true }));
    const l3 = hinge(l1, -B, 0, k);
    l3.add(panel(rect(-A, -lf, 0, lb - lf), { part: 'lid', only3d: true }));
    const l2 = hinge(l3, -A, 0, k);
    l2.add(panel([[0, -lf], [-B, -lf], [-B, 0], [0, lb - lf]], { part: 'lid', only3d: true }));
    // Dessus du couvercle (au-dessus de la paroi arrière) + languette d'insertion à coins arrondis.
    const topH = hinge(l3, -A / 2, -lf, k);
    topH.add(panel(rect(-A / 2, -Bt, A / 2, 0), { part: 'lid', only3d: true }));
    const lipPts = path([[197.7, 14.25], [197.7, 8], [[197.7, 5.878], [198.543, 3.843], [200.043, 2.343]], [[201.543, 0.843], [203.578, 0], [205.7, 0]], [309.3, 0], [[311.422, 0], [313.457, 0.843], [314.957, 2.343]], [[316.457, 3.843], [317.3, 5.878], [317.3, 8]], [317.3, 14.25]]);
    const lipHinge = hinge(topH, 0, -Bt, k);
    const lipZ = (y) => -(15 - y) * qb;
    lipHinge.add(panel([[-60.3 * qa, 0]].concat(lipPts.map(([x, y]) => [-(x - 257.5) * qa, lipZ(y)]), [[60.3 * qa, 0]]), { part: 'lid', only3d: true }));

    // Rabats anti-poussière (haut des parois latérales du couvercle).
    const dust1 = path([[136.9, 75.35], [136.9, 69.35], [139.9, 66.35], [144.985, 44.325], [[145.443, 42.343], [146.559, 40.573], [148.151, 39.307]], [[149.744, 38.04], [151.719, 37.35], [153.754, 37.35]], [192.7, 37.35], [193.7, 71.85], [196.014, 75.218], [196.134, 75.35]]);
    const dust2 = path([[318.865, 75.35], [318.985, 75.218], [321.3, 71.85], [322.3, 37.35], [361.046, 37.35], [[363.081, 37.35], [365.056, 38.04], [366.649, 39.307]], [[368.241, 40.573], [369.357, 42.343], [369.815, 44.325]], [374.9, 66.35], [377.9, 69.35], [377.9, 75.35]]);
    const dz = (y) => -(75.35 - y) * qb;
    const d1 = hinge(l1, -B / 2, -lf, k);
    d1.add(panel(dust1.map(([x, y]) => [-(x - 166.9) * qb, dz(y)]), { part: 'dust', inset: 1, noContour: true }));
    const d2 = hinge(l2, -B / 2, -lf, k);
    d2.add(panel(dust2.map(([x, y]) => [-(x - 347.85) * qb, dz(y)]), { part: 'dust', inset: 1, noContour: true }));

    // Fond (rabats relevés sur le plan).
    const botY = (y) => H / 2 + (y - 235.95) * sv;
    const bot13 = path([[16, 235.75], [16.5, 236.25], [20.7, 284.25], [62.3, 284.25], [75.128, 271.422], [76.3, 268.593], [76.3, 266.25], [106.25, 266.25], [124.25, 284.25], [130.6, 284.25], [134.6, 280.25], [134.6, 245.66], [130.72, 241.78], [136.2, 235.95]]);
    const botS1 = [[137, 235.95], [148.03, 266.25], [166.5, 266.25], [196.8, 235.95]];
    const botS2 = [[318.2, 235.95], [329.23, 266.25], [347.6, 266.25], [377.9, 235.95]];
    const mb = (pts, c, q) => pts.map(([x, y]) => [-(x - c) * q, botY(y) - H / 2]);
    const b1 = hinge(content, 0, H / 2, k);
    b1.add(panel(mb(bot13, 76.3, qa), { part: 'lid', inset: 1, noContour: true }));
    const b3 = hinge(pL3, -A / 2, H / 2, k);
    b3.add(panel(mb(shift(bot13, 181.2), 257.5, qa), { part: 'lid', inset: 1, noContour: true }));
    const bs1 = hinge(sL1, -B / 2, H / 2, k);
    bs1.add(panel(mb(botS1, 166.9, qb), { part: 'lid', inset: 3, noContour: true }));
    const bs2 = hinge(sL2, -B / 2, H / 2, k);
    bs2.add(panel(mb(botS2, 347.85, qb), { part: 'lid', inset: 3, noContour: true }));

    // Patron 2D : les bords extérieurs sont des coupes ; les plis en pointillé bleu ; la ligne de déchirure en traits courts.
    const cutOpen = (parent, pts) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat);
      l.userData.innerContour = true;
      parent.add(l);
    };
    const perfo = (parent, a, b) => {
      const dx = b[0] - a[0];
      const dz2 = b[1] - a[1];
      const len = Math.hypot(dx, dz2);
      const n = Math.max(1, Math.round(len / (3 * qb)));
      for (let i = 0; i < n; i++) {
        const u0 = i / n;
        const u1 = u0 + (2 / 3) / n;
        cutOpen(parent, [[a[0] + dx * u0, a[1] + dz2 * u0], [a[0] + dx * u1, a[1] + dz2 * u1]]);
      }
    };
    cutOpen(b1, mb(bot13, 76.3, qa));
    cutOpen(b3, mb(shift(bot13, 181.2), 257.5, qa));
    cutOpen(bs1, mb(botS1, 166.9, qb));
    cutOpen(bs2, mb(botS2, 347.85, qb));
    cutOpen(d1, dust1.map(([x, y]) => [-(x - 166.9) * qb, dz(y)]));
    cutOpen(d2, dust2.map(([x, y]) => [-(x - 347.85) * qb, dz(y)]));
    cutOpen(lipHinge, [[-60.3 * qa, 0]].concat(lipPts.map(([x, y]) => [-(x - 257.5) * qa, lipZ(y)]), [[60.3 * qa, 0]]));
    cutOpen(topH, [[-A / 2, 0], [-A / 2, -Bt]]);
    cutOpen(topH, [[A / 2, -Bt], [A / 2, 0]]);
    foldLine(lipHinge, [-52 * qa, 0], [52 * qa, 0], k);
    cutOpen(lid, [[-A / 2, -lf], [A / 2, -lf]]);
    cutOpen(l1, [[0, -lf], [-B, -lf]]);
    cutOpen(l2, [[-B, -lf], [-B, 0]]); // bord libre de la paroi latérale du couvercle
    cutOpen(gl, gluePts);
    cutOpen(sL2, [[-B, zf], [-B, H / 2]]);
    perfo(content, [-A / 2 - B, -H / 2 + lb], [-A / 2, zf]); // oblique côté 1
    perfo(content, [-A / 2 - B - A, -H / 2 + lb], [-A / 2 - B, -H / 2 + lb]); // arrière
    perfo(content, [-A / 2 - B - A - B, zf], [-A / 2 - B - A, -H / 2 + lb]); // oblique côté 2
    foldLine(content, [-A / 2, zf], [A / 2, zf], k);
    [A / 2, -A / 2, -A / 2 - B, -A / 2 - B - A].forEach((x) => foldLine(content, [x, -H / 2], [x, H / 2], k));
    [[-A / 2, A / 2], [-A / 2 - B, -A / 2], [-A / 2 - B - A, -A / 2 - B], [-A / 2 - 2 * B - A, -A / 2 - B - A]].forEach(([x0, x1]) => foldLine(content, [x0, H / 2], [x1, H / 2], k));
    // plis de la tête du couvercle (haut des côtés et de l'arrière)
    foldLine(content, [-A / 2 - B, -H / 2], [-A / 2, -H / 2], k);
    foldLine(content, [-A / 2 - B - A - B, -H / 2], [-A / 2 - B - A, -H / 2], k);
    foldLine(content, [-A / 2 - B - A, -H / 2], [-A / 2 - B, -H / 2], k);

    function fold(t, o = 0) {
      const step = (x, y) => (Math.PI / 2) * phase(t, x, y);
      const S = (n) => [(n - 1) / 10, n / 10]; // 10 étapes du schéma, l'une après l'autre
      const oLid = phase(o, 0, 1); // la languette reste repliée, comme à l'état fermé : seul le couvercle pivote
      gl.rotation.z = step(...S(1)); // 1 : patte de collage
      sL1.rotation.z = l1.rotation.z = -step(...S(2)); // 2 : côté voisin de la face à patte (avec la paroi du couvercle au-dessus)
      pL3.rotation.z = l3.rotation.z = -step(...S(3)); // 3 : face du centre
      sL2.rotation.z = l2.rotation.z = -step(...S(4)); // 4 : côté de gauche
      b3.rotation.x = -step(...S(5)); // 5 : fond de la face du centre
      bs1.rotation.x = -step(...S(6)); // 6 : rabats de fond des côtés
      bs2.rotation.x = -step(...S(6));
      b1.rotation.x = -step(...S(7)); // 7 : fond de la face à patte
      d1.rotation.x = step(...S(8)); // 8 : rabats anti-poussière
      d2.rotation.x = step(...S(8));
      topH.rotation.x = step(...S(9)); // 9 : dessus du couvercle
      lipHinge.rotation.x = step(...S(10)); // 10 : sa languette
      lid.rotation.x = -1.15 * oLid; // ouverture maximale ≈ 66°
    }

    return finish(content, k, fold, Q_GABLE, bodyDims(A, B, H, A + glue, -(H / 2 + Bt + 25))); // la face avant est celle du dessus du couvercle et de la languette
  }

  // ---------- Présentoir à alvéoles (modèle 170310, PDF source et vidéos) : carton ondulé E, 1,5 mm ----------
  // Plateau : plancher, parois avant (avec échancrure en arc) et arrière (avec dos haut), parois latérales doublées d'un rabat
  // intérieur à languettes, ailes de coin ; puis quatre cloisons longues et quatre cloisons courtes à fentes, croisées en grille 3 × 3.
  // Toutes les pièces sont décrites dans le repère du PDF (mm) puis mises à l'échelle (largeur, profondeur, hauteur).
  function buildTray(s, art) {
    const qa = s.width / 200;
    const qb = s.depth / 240;
    const qh = s.height / 130;
    const k = SCENE_SIZE / Math.max(s.width + 30, s.depth + 30, s.height * 2.6);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const path = (items) => {
      const out = [];
      items.forEach((it) => {
        if (it.length === 2 && typeof it[0] === 'number') out.push(it);
        else {
          const [c1, c2, p3] = it;
          const p0 = out[out.length - 1];
          for (let i = 1; i <= 5; i++) {
            const u = i / 5;
            const w = 1 - u;
            out.push([w * w * w * p0[0] + 3 * w * w * u * c1[0] + 3 * w * u * u * c2[0] + u * u * u * p3[0], w * w * w * p0[1] + 3 * w * w * u * c1[1] + 3 * w * u * u * c2[1] + u * u * u * p3[1]]);
          }
        }
      });
      return out;
    };
    // nœud = charnière + échelle propre (sx : horizontal, sz : vertical du patron)
    const M = 1; // pas de retournement du patron : x et y gardent l'orientation du PDF (voir finish, noFlip)
    const root = { g: content, hx: 370.25, hy: 621.25, sx: qa, sz: qb };
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const add = (n, pts, o = {}) => n.g.add(panel(P(n, pts), { only3d: true, ...o }));
    const cutOpen = (n, pts) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat);
      l.userData.innerContour = true;
      n.g.add(l);
    };
    const fl = (n, a, b) => foldLine(n.g, P(n, [a])[0], P(n, [b])[0], k);
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    // contour de coupe extérieur du PDF (une seule boucle, courbes aplaties) ; les 24 premiers points sont la tête du dos
    const OUTLINE = [[268.25,129.5],[272,125.75],[272,12.95],[272.25,10.41],[272.99,7.99],[274.18,5.77],[275.79,3.79],[277.77,2.18],[279.99,0.99],[282.41,0.25],[284.95,0],[455.55,0],[458.09,0.25],[460.51,0.99],[462.73,2.18],[464.71,3.79],[466.32,5.77],[467.51,7.99],[468.25,10.41],[468.5,12.95],[468.5,125.75],[472.25,129.5],[472.25,369.75],[473.75,371.25],[591.25,371.25],[591.25,497.75],[473.75,497.75],[473.46,497.78],[473.18,497.86],[472.92,498],[472.69,498.19],[472.5,498.42],[472.36,498.68],[472.28,498.96],[472.25,499.25],[472.28,499.54],[472.36,499.82],[472.5,500.08],[472.69,500.31],[472.92,500.5],[473.18,500.64],[473.46,500.72],[473.75,500.75],[604.75,500.75],[607.75,502.25],[736.75,502.25],[736.75,549.25],[740.5,550.75],[740.5,595.75],[736.75,597.25],[736.75,645.25],[740.5,646.75],[740.5,691.75],[736.75,693.25],[736.75,740.25],[607.75,740.25],[604.75,741.75],[473.75,741.75],[473.46,741.78],[473.18,741.86],[472.92,742],[472.69,742.19],[472.5,742.42],[472.36,742.68],[472.28,742.96],[472.25,743.25],[472.28,743.54],[472.36,743.82],[472.5,744.08],[472.69,744.31],[472.92,744.5],[473.18,744.64],[473.46,744.72],[473.75,744.75],[591.25,744.75],[591.25,871.25],[473.75,871.25],[472.25,872.75],[441.21,872.75],[439.4,872.59],[437.66,872.12],[436.03,871.36],[434.55,870.32],[433.27,869.04],[432.24,867.56],[431.48,865.93],[431.01,864.17],[426.4,837.63],[425.93,835.87],[425.17,834.24],[424.14,832.76],[422.86,831.48],[421.37,830.44],[419.74,829.68],[418,829.21],[416.2,829.05],[324.3,829.05],[322.5,829.21],[320.76,829.68],[319.13,830.44],[317.64,831.48],[316.36,832.76],[315.33,834.24],[314.57,835.87],[314.11,837.63],[309.49,864.17],[309.02,865.93],[308.26,867.56],[307.23,869.04],[305.95,870.32],[304.47,871.36],[302.84,872.12],[301.1,872.59],[299.29,872.75],[268.25,872.75],[266.75,871.25],[149.25,871.25],[149.25,744.75],[266.75,744.75],[267.04,744.72],[267.32,744.64],[267.58,744.5],[267.81,744.31],[268,744.08],[268.14,743.82],[268.22,743.54],[268.25,743.25],[268.22,742.96],[268.14,742.68],[268,742.42],[267.81,742.19],[267.58,742],[267.32,741.86],[267.04,741.78],[266.75,741.75],[135.75,741.75],[132.75,740.25],[3.75,740.25],[3.75,693.25],[0,691.75],[0,646.75],[3.75,645.25],[3.75,597.25],[0,595.75],[0,550.75],[3.75,549.25],[3.75,502.25],[132.75,502.25],[135.75,500.75],[266.75,500.75],[267.04,500.72],[267.32,500.64],[267.58,500.5],[267.81,500.31],[268,500.08],[268.14,499.82],[268.22,499.54],[268.25,499.25],[268.22,498.96],[268.14,498.68],[268,498.42],[267.81,498.19],[267.58,498],[267.32,497.86],[267.04,497.78],[266.75,497.75],[149.25,497.75],[149.25,371.25],[266.75,371.25],[268.25,369.75],[268.25,129.5]];

    // Plancher
    add(root, R(266.75, 500.75, 473.75, 741.75), { art: has('front'), part: 'front' });

    // Paroi arrière + ailes ; dos : trois épaisseurs repliées puis tête (haut).
    const bw = node(root, 370.25, 500.75, qa, qh);
    add(bw, R(268.25, 369.75, 472.25, 500.75), { art: has('back'), part: 'back' });
    const bwl = node(bw, 268.25, 500.75, qh, qh);
    add(bwl, R(149.25, 371.25, 268.25, 497.75), { part: 'aile', inset: 1 });
    const bwr = node(bw, 472.25, 500.75, qh, qh);
    add(bwr, R(472.25, 371.25, 591.25, 497.75), { part: 'aile', inset: 1 });
    // Dos à double épaisseur (vidéo / rendu final) : la paroi arrière se prolonge vers le haut (dos extérieur, 248 mm au total) ;
    // la partie haute (dos 2 + tête) se rabat à 180° contre l'intérieur, de sorte que les deux couches sont reliées au sommet par
    // le double pli. La languette découpée en U (largeur 124 mm), qui appartient à la couche intérieure, dépasse au-dessus du pli.
    const tabU = path([[308.15, 248.8], [308.15, 293.64], [[308.15, 297.598], [309.722, 301.394], [312.521, 304.192]], [[315.319, 306.99], [319.114, 308.563], [323.072, 308.563]], [417.428, 308.563], [[421.386, 308.563], [425.181, 306.99], [427.979, 304.192]], [[430.778, 301.394], [432.35, 297.598], [432.35, 293.64]], [432.35, 248.8]]);
    const bd = node(bw, 370.25, 368.25, qa, qh); // dos extérieur : prolonge la paroi vers le haut (pli à 368,25 non utilisé)
    add(bd, [[268.25, 368.25], [268.25, 249.6], [308.15, 249.6], ...tabU.slice(1, -1), [432.35, 249.6], [472.25, 249.6], [472.25, 368.25]], { part: 'dos', inset: 1, noContour: true }); // pas de contour : l'encoche en U de la couche extérieure transparaîtrait à travers la couche intérieure
    // Contour de l'encoche en U : tracé côté extérieur de la couche extérieure, donc visible depuis l'arrière seulement
    // (de l'intérieur, la couche intérieure le cache).
    const uLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P(bd, tabU).map(([x, z]) => new THREE.Vector3(x * k, -0.004, z * k))), cutMat);
    uLine.userData.only3d = true;
    bd.g.add(uLine);
    const bd2 = node(bd, 370.25, 248.8, qa, qh); // couche intérieure : se rabat à 180° au sommet
    // La couche intérieure est retournée à 180° : son décalage (inset) doit être négatif pour qu'elle passe côté intérieur, et
    // ses deux faces sont en carton brut (lining), comme le reste de l'intérieur.
    add(bd2, R(268.25, 129.5, 472.25, 248.8), { part: 'dos', inset: -2, lining: true });
    add(bd2, tabU, { part: 'dos', inset: -2, lining: true }); // languette : prolonge la couche intérieure au-delà du pli
    // La paroi arrière et le dos extérieur sont doublés par la couche intérieure, à 0,016 de distance : ils ne projettent pas
    // d'ombre sur elle (sinon la zone derrière l'encoche en U paraît plus claire que le reste).
    const keep = [bd2.g, bwl.g, bwr.g];
    [bw, bd].forEach((n) => n.g.traverse((o) => {
      let p = o.parent;
      while (p && p !== n.g && !keep.includes(p)) p = p.parent;
      if (o.isMesh && p === n.g) o.userData.noCast = true;
    }));
    const hd = node(bd2, 370.25, 129.5, qa, qh); // tête arrondie : prolonge la couche intérieure vers le bas (plancher)
    add(hd, OUTLINE.slice(0, 22), { part: 'dos', inset: -2, lining: true });

    // Paroi avant (échancrure en arc au bord supérieur) + ailes
    const fw = node(root, 370.25, 741.75, qa, qh);
    const frontPts = path([[268.25, 741.75], [472.25, 741.75], [472.25, 872.75], [441.208, 872.75], [[438.771, 872.75], [436.412, 871.89], [434.546, 870.321]], [[432.681, 868.752], [431.429, 866.575], [431.011, 864.173]], [426.395, 837.627], [[425.977, 835.225], [424.725, 833.048], [422.86, 831.479]], [[420.994, 829.91], [418.635, 829.05], [416.198, 829.05]], [324.302, 829.05], [[321.865, 829.05], [319.506, 829.91], [317.64, 831.479]], [[315.775, 833.048], [314.523, 835.225], [314.105, 837.627]], [309.489, 864.173], [[309.071, 866.575], [307.819, 868.752], [305.954, 870.321]], [[304.088, 871.89], [301.729, 872.75], [299.292, 872.75]], [268.25, 872.75]]);
    add(fw, frontPts, { art: has('front'), part: 'front' });
    const fwl = node(fw, 268.25, 741.75, qh, qh);
    add(fwl, R(149.25, 744.75, 268.25, 871.25), { part: 'aile', inset: 1 });
    const fwr = node(fw, 472.25, 741.75, qh, qh);
    add(fwr, R(472.25, 744.75, 591.25, 871.25), { part: 'aile', inset: 1 });

    // Parois latérales + rabat intérieur à languettes
    const lw = node(root, 266.75, 621.25, qh, qb);
    add(lw, R(135.75, 500.75, 266.75, 741.75), { art: has('sideL'), part: 'side' });
    const lf = node(lw, 135.75, 621.25, qh, qb);
    add(lf, [[135.75, 500.75], [132.75, 502.25], [3.75, 502.25], [3.75, 549.25], [0, 550.75], [0, 595.75], [3.75, 597.25], [3.75, 645.25], [0, 646.75], [0, 691.75], [3.75, 693.25], [3.75, 740.25], [132.75, 740.25], [135.75, 741.75]], { part: 'rabat', inset: 1 });
    const rw = node(root, 473.75, 621.25, qh, qb);
    add(rw, R(473.75, 500.75, 604.75, 741.75), { art: has('sideR'), part: 'side' });
    const rf = node(rw, 604.75, 621.25, qh, qb);
    add(rf, [[604.75, 500.75], [607.75, 502.25], [736.75, 502.25], [736.75, 549.25], [740.5, 550.75], [740.5, 595.75], [736.75, 597.25], [736.75, 645.25], [740.5, 646.75], [740.5, 691.75], [736.75, 693.25], [736.75, 740.25], [607.75, 740.25], [604.75, 741.75]], { part: 'rabat', inset: 1 });

    // Cloisons (pièces à part) : 4 longues (235 × 75,5) et 4 courtes (208 × 65,5), fentes aux croisements (2 mm × 34 mm).
    const dividers = [];
    // contour d'une cloison (u : longueur, v : hauteur, bord à fentes en v = hh) : angles arrondis côté v = 0, fentes de 2 mm
    // à entrée chanfreinée et fond rond, profondes de 33,8 mm (d'après le PDF)
    const stripOutline = (len, hh, slots) => {
      const r = 3.3;
      const pts = [[r, 0], [len - r, 0]];
      for (let a = 1; a <= 3; a++) pts.push([len - r + r * Math.sin((a * Math.PI) / 6), r - r * Math.cos((a * Math.PI) / 6)]);
      pts.push([len, hh]);
      for (let i = slots.length - 1; i >= 0; i--) {
        const c = slots[i];
        const d = hh - 33.8;
        pts.push([c + 4.2, hh], [c + 1, hh - 3.2], [c + 1, d + 1]);
        for (let a = 1; a <= 3; a++) pts.push([c + Math.cos((a * Math.PI) / 4), d + 1 - Math.sin((a * Math.PI) / 4)]);
        pts.push([c - 1, d + 1], [c - 1, hh - 3.2], [c - 4.2, hh]);
      }
      pts.push([0, hh], [0, r]);
      for (let a = 1; a <= 2; a++) pts.push([r - r * Math.cos((a * Math.PI) / 6), r - r * Math.sin((a * Math.PI) / 6)]);
      return pts;
    };
    const addStrip = (long, i, flatX, flatY) => {
      const len = long ? 235 : 198;
      const hh = 65.5;
      const slots = long ? [15, 83.3, 151.7, 220] : [15, 71, 127, 183];
      const uv = stripOutline(len, hh, slots);
      // repère de la pièce : longue = hauteur selon x, longueur selon z (centrée) ; courte = longueur selon x (centrée), hauteur selon z
      const pts = uv.map(([u, v]) => (long ? [M * v * qh, (u - len / 2) * qb] : [M * (u - len / 2) * qa, v * qh]));
      const g = new THREE.Group();
      g.add(panel(pts, { part: 'cloison', only3d: true }));
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.concat([pts[0]]).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat);
      l.userData.innerContour = true;
      g.add(l);
      content.add(g);
      const ox = long ? flatX : flatX + len / 2; // origine du repère de la pièce sur la feuille
      const oy = long ? flatY + len / 2 : flatY;
      dividers.push({ g, long, i, fx: M * (ox - 370.25) * qa, fz: (oy - 621.25) * qb });
    };
    [958.5, 1034, 1109.5, 1185].forEach((x, i) => addStrip(true, i, x, 503.75));
    [449.75, 525.25, 600.75, 676.25].forEach((y, i) => addStrip(false, i, 750.5, y));
    // grille : positions de croisement mesurées depuis le coin arrière gauche du plancher (les cloisons y sont centrées : 4,5 mm et 3 mm de jeu)
    const gx = [19.5, 75.5, 131.5, 187.5].map((v) => (v - 103.5) * qa);
    const gz = [18, 86.3, 154.7, 223].map((v) => (v - 120.5) * qb);

    // Patron 2D : contours de coupe (bords extérieurs) et plis (pointillés bleus)
    // contour extérieur du PDF, découpé par pièce (chaque morceau suit l'échelle de sa pièce)
    const ownerOf = ([ax, ay], [bx, by]) => {
      const x = (ax + bx) / 2;
      const y = (ay + by) / 2;
      const near = (v, t) => Math.abs(v - t) < 2.6;
      if ((near(y, 499.25) || near(y, 743.25)) && (near(x, 267.5) || near(x, 472.9)) && Math.abs(ay - by) < 3.1 && Math.abs(ax - bx) < 3.1) return root; // petits évidements d'angle
      if (x > 268.3 && x < 472.2) return y < 129.6 ? hd : y < 249 ? bd2 : y < 369.8 ? bd : y < 742 ? bw : fw;
      if (x <= 268.3) return y < 498 ? (y < 369 ? bd : bwl) : y < 744.5 ? (x < 135.8 ? lf : lw) : fwl;
      return y < 498 ? (y < 369 ? bd : bwr) : y < 744.5 ? (x > 604.7 ? rf : rw) : fwr;
    };
    let run = null;
    const flush = () => run && run.pts.length > 1 && cutOpen(run.n, run.pts);
    for (let i = 0; i + 1 < OUTLINE.length; i++) {
      const n = ownerOf(OUTLINE[i], OUTLINE[i + 1]);
      if (!run || run.n !== n) {
        flush();
        run = { n, pts: [OUTLINE[i]] };
      }
      run.pts.push(OUTLINE[i + 1]);
    }
    flush();
    // découpe en U dans le dos (trou) : 124 mm de large, 62 mm de haut
    cutOpen(bd, path([[308.15, 246.65], [308.15, 293.64], [[308.15, 297.598], [309.722, 301.394], [312.521, 304.192]], [[315.319, 306.99], [319.114, 308.563], [323.072, 308.563]], [417.428, 308.563], [[421.386, 308.563], [425.181, 306.99], [427.979, 304.192]], [[430.778, 301.394], [432.35, 297.598], [432.35, 293.64]], [432.35, 246.65]]));
    // fentes du plancher pour les languettes (petits rectangles de 3 mm)
    [[549.25, 597.25], [645.25, 693.25]].forEach(([y0, y1]) => {
      cutOpen(root, R(266.75, y0, 269.75, y1));
      cutOpen(root, R(470.75, y0, 473.75, y1));
    });
    // plis : plancher / parois, plis des dos, rabats
    fl(root, [266.75, 500.75], [473.75, 500.75]);
    fl(root, [266.75, 741.75], [473.75, 741.75]);
    fl(bw, [268.25, 368.25], [472.25, 368.25]);
    // double pli du dos (deux rainures à 1,5 mm), de part et d'autre de la découpe en U
    [248.15, 249.65].forEach((y) => {
      fl(bd, [268.25, y], [308.15, y]);
      fl(bd, [432.35, y], [472.25, y]);
    });
    fl(bd2, [268.25, 129.5], [472.25, 129.5]);
    fl(bw, [268.25, 369.75], [268.25, 499.25]);
    fl(bw, [472.25, 369.75], [472.25, 499.25]);
    fl(fw, [268.25, 743.25], [268.25, 872.75]);
    fl(fw, [472.25, 743.25], [472.25, 872.75]);
    fl(lw, [266.75, 500.75], [266.75, 549.25]);
    fl(lw, [266.75, 597.25], [266.75, 645.25]);
    fl(lw, [266.75, 693.25], [266.75, 741.75]);
    fl(rw, [473.75, 500.75], [473.75, 549.25]);
    fl(rw, [473.75, 597.25], [473.75, 645.25]);
    fl(rw, [473.75, 693.25], [473.75, 741.75]);
    // rabats latéraux : double pli (deux rainures à 3 mm)
    fl(lf, [135.75, 500.75], [135.75, 741.75]);
    fl(lf, [132.75, 502.25], [132.75, 740.25]);
    fl(rf, [604.75, 500.75], [604.75, 741.75]);
    fl(rf, [607.75, 502.25], [607.75, 740.25]);

    function fold(t) {
      const step = (a, b, ang) => ang * phase(t, a, b);
      // 1) les quatre ailes de coin d'abord, à plat ; puis les parois avant / arrière ; 2) ensuite les parois latérales et leurs rabats
      bwl.g.rotation.z = M * -step(0.02, 0.12, Math.PI / 2);
      bwr.g.rotation.z = M * step(0.02, 0.12, Math.PI / 2);
      fwl.g.rotation.z = M * -step(0.02, 0.12, Math.PI / 2);
      fwr.g.rotation.z = M * step(0.02, 0.12, Math.PI / 2);
      // les ailes avant et arrière (119 mm chacune) se rejoignent au milieu de la paroi latérale : sans cela, une fente claire d'environ 2 mm coupe la paroi intérieure
      const wingS = 1 + ((120 * qb + 0.3) / (119 * qh) - 1) * phase(t, 0.02, 0.12);
      [bwl, bwr, fwl, fwr].forEach((n) => (n.g.scale.x = wingS));
      bw.g.rotation.x = step(0.12, 0.24, Math.PI / 2);
      fw.g.rotation.x = -step(0.12, 0.24, Math.PI / 2);
      lw.g.rotation.z = M * -step(0.24, 0.34, Math.PI / 2);
      rw.g.rotation.z = M * step(0.24, 0.34, Math.PI / 2);
      lf.g.rotation.z = M * -step(0.34, 0.44, Math.PI);
      rf.g.rotation.z = M * step(0.34, 0.44, Math.PI);
      lf.g.position.y = 0.01 * phase(t, 0.34, 0.44);
      rf.g.position.y = 0.01 * phase(t, 0.34, 0.44);
      bd2.g.rotation.x = step(0.48, 0.62, Math.PI); // la couche intérieure se rabat vers l'intérieur
      bd2.g.position.y = 0.01 * phase(t, 0.48, 0.62);
      // cloisons : à plat, puis elles se dressent et se posent dans le plateau, l'une après l'autre
      dividers.forEach((dv, n) => {
        const u = phase(t, 0.64 + n * 0.03, 0.74 + n * 0.03);
        const tx = dv.long ? M * gx[dv.i] : 0;
        const tz = dv.long ? 0 : gz[dv.i];
        // longues : fentes vers le haut ; courtes : retournées, fentes vers le bas (elles s'emboîtent dans les longues)
        dv.g.position.set((dv.fx + (tx - dv.fx) * u) * k, (0.002 + (dv.long ? 0 : 65.5 * qh * k * u)), (dv.fz + (tz - dv.fz) * u) * k);
        dv.g.rotation.set(0, 0, 0);
        if (dv.long) dv.g.rotation.z = M * (Math.PI / 2) * u;
        else dv.g.rotation.x = (Math.PI / 2) * u;
        dv.g.visible = true;
      });
    }

    return finish(content, k, fold, Q_FLAT, [
      ['A', [-103.5 * qa, 125 * qb], [103.5 * qa, 125 * qb], s.width],
      ['B', [110 * qa, -120.5 * qb], [110 * qa, 120.5 * qb], s.depth],
    ], { pin: true, noFlip: true, noLines: true });
  }

  // ---------- Sac à soufflets ----------
  function buildBag(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const handleMm = Math.min(H * 0.3, A * 0.35);
    const k = SCENE_SIZE / Math.max(A, B, H + handleMm);
    const band = Math.min(30, H * 0.12);
    const glue = Math.min(18, B * 0.3);
    const botFlap = B * 0.6;
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();

    const front = new THREE.Group();
    content.add(front);
    front.add(panel(rect(-A / 2, -H / 2, A / 2, H / 2), { art: has('front'), part: 'front' }));
    const sR = hinge(content, A / 2, 0, k);
    sR.add(panel(rect(0, -H / 2, B, H / 2), { art: has('sideR'), crease: true, part: 'side' }));
    const gl = hinge(sR, B, 0, k);
    gl.add(panel(rect(0, -H / 2, glue, H / 2), { part: 'glue', inset: 1 }));
    const sL = hinge(content, -A / 2, 0, k);
    sL.add(panel(rect(-B, -H / 2, 0, H / 2), { art: has('sideL'), crease: true, part: 'side' }));
    const bk = hinge(sL, -B, 0, k);
    bk.add(panel(rect(-A, -H / 2, 0, H / 2), { art: has('back'), part: 'back' }));

    // Rempli du haut (replié vers l'intérieur) et rabats du fond.
    const bands = [];
    const bottoms = [];
    for (const [parent, cx, w] of [[content, 0, A], [sR, B / 2, B], [sL, -B / 2, B], [bk, -A / 2, A]]) {
      const top = hinge(parent, cx, -H / 2, k);
      // Rempli retourné à 180° : son côté « intérieur » regarde la paroi, d'où le décalage négatif.
      top.add(panel(rect(-w / 2, -band, w / 2, 0), { part: 'band', inset: -1 }));
      bands.push(top);
      const bot = hinge(parent, cx, H / 2, k);
      const depth = w === A ? botFlap : B / 2;
      bot.add(panel(rect(-w / 2, 0, w / 2, depth), { part: 'bottom', inset: w === A ? 1 : 2 }));
      bottoms.push(bot);
      foldLine(parent, [cx - w / 2, -H / 2], [cx + w / 2, -H / 2], k);
      foldLine(parent, [cx - w / 2, H / 2], [cx + w / 2, H / 2], k);
    }
    [A / 2, -A / 2, A / 2 + B, -A / 2 - B].forEach((x) => foldLine(content, [x, -H / 2], [x, H / 2], k));

    // Poignées en cordelette (apparaissent une fois le sac monté).
    const handleMat = new THREE.MeshStandardMaterial({ color: contrastColor(s), roughness: 0.7 });
    const handles = [];
    const hw = A * 0.2 * k;
    const hh = handleMm * k;
    for (const [parent, cx] of [[front, 0], [bk, -A / 2]]) {
      const zTop = (-H / 2) * k;
      const y = 0.012; // côté intérieur
      const curve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(cx * k - hw, y, zTop + 0.06),
        new THREE.Vector3(cx * k - hw, y, zTop - hh / 0.75),
        new THREE.Vector3(cx * k + hw, y, zTop - hh / 0.75),
        new THREE.Vector3(cx * k + hw, y, zTop + 0.06)
      );
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.016, 10, false), handleMat);
      tube.castShadow = true;
      parent.add(tube);
      handles.push(tube);
    }

    function fold(t) {
      const body = (Math.PI / 2) * phase(t, 0, 0.55);
      const flaps = phase(t, 0.45, 1);
      sR.rotation.z = body;
      gl.rotation.z = body;
      sL.rotation.z = -body;
      bk.rotation.z = -body;
      bands.forEach((b) => (b.rotation.x = Math.PI * flaps));
      bottoms.forEach((b) => (b.rotation.x = (-Math.PI / 2) * flaps));
      handles.forEach((h) => (h.visible = t > 0.97));
    }

    return finish(content, k, fold, Q_STANDING, bodyDims(A, B, H, glue, -(H / 2 + band + 25)));
  }

  // ---------- Coffret : fond + couvercle, deux plateaux montés ----------
  function buildCoffret(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const k = SCENE_SIZE / Math.max(A, B, H * 1.6);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();

    // Plateau : fond w × d, quatre parois de hauteur h, pattes d'angle sur les parois avant / arrière.
    function tray(parent, w, d, h, lid) {
      const walls = [];
      const tabs = [];
      parent.add(panel(rect(-w / 2, -d / 2, w / 2, d / 2), { art: lid && has('lidTop'), up: '-z', part: lid ? 'lid' : 'base' }));
      const tab = Math.min(15, d * 0.2);
      const sides = [
        // [x, z, axe, signe, points, haut du texte, nom de l'art]
        ['front', 0, d / 2, 'x', -1, rect(-w / 2, 0, w / 2, h), lid ? '-z' : '+z', 'lidFront'],
        ['back', 0, -d / 2, 'x', 1, rect(-w / 2, -h, w / 2, 0), lid ? '+z' : '-z', null],
        ['right', w / 2, 0, 'z', 1, rect(0, -d / 2, h, d / 2), lid ? '-x' : '+x', null],
        ['left', -w / 2, 0, 'z', -1, rect(-h, -d / 2, 0, d / 2), lid ? '+x' : '-x', null],
      ];
      for (const [name, x, z, axis, sgn, pts, up, artName] of sides) {
        const hg = hinge(parent, x, z, k);
        const isArt = lid && (artName ? has(artName) : has('lidAll'));
        hg.add(panel(pts, { art: isArt, up, part: lid ? 'lidWall' : 'wall' }));
        walls.push([hg, axis, sgn]);
        foldLine(parent, axis === 'x' ? [-w / 2, z] : [x, -d / 2], axis === 'x' ? [w / 2, z] : [x, d / 2], k);
        if (axis === 'x') {
          // Pattes d'angle collées à l'intérieur des parois latérales.
          for (const ts of [1, -1]) {
            const th = hinge(hg, ts * (w / 2), 0, k);
            const zz = name === 'front' ? [0, h] : [-h, 0];
            th.add(panel([[0, zz[0] + 2], [ts * tab, zz[0] + 4], [ts * tab, zz[1] - 4], [0, zz[1] - 2]], { part: 'tab', inset: 1 }));
            tabs.push([th, ts]);
          }
        }
      }
      return (f) => {
        walls.forEach(([hg, axis, sgn]) => {
          if (axis === 'x') hg.rotation.x = sgn * f;
          else hg.rotation.z = sgn * f;
        });
        tabs.forEach(([th, ts]) => (th.rotation.z = ts * f));
      };
    }

    const foldBase = tray(content, A, B, H, false);
    // Jeu entre fond et couvercle : 2 mm, et assez pour que les pattes intérieures du couvercle
    // (décalées d'une couche) restent à l'extérieur du fond, même sur un très grand coffret.
    const gap = Math.max(2, 0.01 / k);
    const lidW = A + 2 * gap;
    const lidD = B + 2 * gap;
    const lidH = Math.min(Math.max(H * 0.35, 15), H * 0.6);
    const lidPiece = new THREE.Group();
    content.add(lidPiece);
    const foldLid = tray(lidPiece, lidW, lidD, lidH, true);
    const flatX = A / 2 + H + 30 + lidH + lidW / 2;

    function fold(t, o) {
      const f = (Math.PI / 2) * phase(t, 0, 0.6);
      foldBase(f);
      foldLid(f);
      // Le couvercle se retourne (autour de l'axe avant-arrière, l'avant reste devant) et vient se poser sur le fond.
      // Montage en deux temps : le couvercle se retourne au-dessus du fond (p), puis descend tout droit (d).
      // S'il descendait en tournant encore, un de ses bords plongerait dans les parois du fond.
      const clear = lidH + 3; // hauteur qui dégage entièrement les parois du fond
      // Montage : le couvercle monte et se retourne sur place, à côté du fond (p), glisse au-dessus (s),
      // puis descend tout droit (d). À côté du fond, même en tournant, il ne peut pas le toucher.
      const up = phase(t, 0.45, 0.6);
      const p = phase(t, 0.45, 0.72);
      const s = phase(t, 0.72, 0.88);
      const d = phase(t, 0.88, 1);
      const hover = (H + 1 + clear) * up;
      // En tournant, un coin descend d'au plus (demi-largeur + hauteur)·sin(angle) : il reste au-dessus du sol.
      const arc = Math.max(0, (lidW / 2 + lidH) * Math.sin(Math.PI * p) - hover + 2);
      // Ouverture (une fois posé seulement) : il monte d'abord tout droit jusqu'à dégager le fond, puis recule
      // en s'inclinant, assez haut pour que l'arrière du couvercle ne plonge pas dans le fond.
      const oo = o * d;
      const lift = clamp01(oo / 0.3);
      const back = clamp01((oo - 0.3) / 0.7);
      const raise = clear * lift + Math.max((H * 0.9 - clear) * back, (lidD / 2) * Math.sin(0.35 * back));
      lidPiece.rotation.set(-0.35 * back, 0, Math.PI * p);
      lidPiece.position.set(
        flatX * k * (1 - s),
        (hover - clear * d + arc + raise) * k,
        -back * B * k * 0.25
      );
    }

    // Cotes du fond (dimensions internes).
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, -(B / 2 + H + 25)], [A / 2, -(B / 2 + H + 25)], A],
      ['B', [-A / 2 - H - 25, -B / 2], [-A / 2 - H - 25, B / 2], B],
      ['H', [A / 2 + 25, B / 2], [A / 2 + 25, B / 2 + H], H],
    ]);
  }

  // ---------- Présentoir de comptoir à 12 trous : une seule feuille pliée ----------
  // Patron (mesuré sur la référence) : [languette][plancher + 2 côtés][plateau carré percé][dos].
  // Le plancher reste au sol ; les premiers 20,5 mm du plateau (tablier) se replient en pente vers le sol, comme les biseaux des côtés,
  // et le plateau repose à l horizontale au-dessus du plancher (face imprimée dessus, 12 trous) ;
  // le dos se redresse à l'arrière du plateau. Aucun pied, aucun support.
  // A = largeur de la feuille et du plateau (carré), H = hauteur du dos. Les proportions suivent le patron mesuré
  // (calé sur A = 110 mm) et sont mises à l'échelle avec A.
  function buildCounter(s, art) {
    const A = s.width;
    const H = s.height;
    const q = A / 6.17;
    const u = q * 0.78;
    const tab = 0.41 * u; // languette d'extrémité
    const w = 1.08 * q; // largeur des côtés = hauteur du plateau
    const L = 5.79 * u - tab; // plancher
    const r = 0.5 * u; // recul du biseau des côtés
    const psi = Math.atan2(r, w); // inclinaison du tablier par rapport à la verticale
    const ap = Math.hypot(w, r); // longueur du tablier
    const T = A; // plateau carré
    const inner = A / 2 - w;
    const k = SCENE_SIZE / Math.max(A, L + T, H + w);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const z0 = -L / 2;
    const z1 = L / 2;
    // Plancher (fixe).
    content.add(panel(rect(-inner, z0 - tab, inner, z1), { art: has('lip'), up: '+z', part: 'plancher', only3d: true }));

    // Côtés du plancher : leur extrémité est biseautée, le haut suit la pente du tablier.
    const sides = [];
    for (const sgn of [1, -1]) {
      const h = hinge(content, sgn * inner, 0, k);
      // L'oreille d'extrémité (z0 - tab → z0) fait corps avec le côté : un seul pli.
      const pts = [[0, z0 - tab], [sgn * w, z0 - tab], [sgn * w, z1 - r], [0, z1]];
      h.add(panel(sgn > 0 ? pts : pts.slice().reverse(), { part: 'cote', only3d: true }));
      sides.push([h, sgn]);
    }

    // Languette d'extremite : d'un seul tenant avec le plancher (au centre) et avec les cotes (aux bords).

    // Tablier : les premiers 20,5 mm du plateau, repliés en pente vers le sol.
    const apron = hinge(content, 0, z1, k);
    apron.add(panel(rect(-A / 2, 0, A / 2, ap), { part: 'tablier', only3d: true }));

    // Plateau percé (3 trous en largeur, 4 dans le sens de la feuille) et dos.
    const tray = hinge(apron, 0, ap, k);
    const holes = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) holes.push([(i - 1) * q, T / 2 - ap + (j - 1.5) * u, 0.255 * q]);
    const lp = L - r; // partie percée : du pli du tablier jusqu'au 2e pli (67,9 mm)
    tray.add(panel(rect(-A / 2, 0, A / 2, lp), { art: has('tray'), up: '+z', holes, part: 'plateau', only3d: true }));
    // Partie haute : se rabat en arrière au 2e pli (reste du plateau puis dos, d'un seul tenant).
    const upper = hinge(tray, 0, lp, k);
    upper.add(panel(rect(-A / 2, 0, A / 2, T - ap - lp), { art: has('tray'), up: '+z', part: 'plateau-haut', only3d: true }));
    const back = hinge(upper, 0, T - ap - lp, k);
    back.add(panel(rect(-A / 2, 0, A / 2, H), { art: has('back'), up: '+z', part: 'dos', only3d: true }));

    // Lignes de pliage (vue 2D).
    foldLine(content, [-inner, z1], [inner, z1], k);
    foldLine(content, [-A / 2, z1 + ap], [A / 2, z1 + ap], k);
    foldLine(content, [-A / 2, z1 + ap + (L - r)], [A / 2, z1 + ap + (L - r)], k);
    foldLine(content, [-A / 2, z1 + T], [A / 2, z1 + T], k);
    for (const sgn of [1, -1]) foldLine(content, [sgn * inner, z0 - tab], [sgn * inner, z1], k);

    // Tracé de coupe du patron (vue 2D) : biseaux des côtés, séparation des côtés et de la languette, fentes du dos.
    const zn = z0 + (5.29 * u - tab);
    const flatLine = (pts, closed = false) => {
      const v = pts.map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k));
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(closed ? [...v, v[0].clone()] : v), cutMat);
      l.userData.innerContour = true;
      content.add(l);
    };
    flatLine([[-A / 2, z0 - tab], [A / 2, z0 - tab], [A / 2, zn], [inner, z1], [A / 2, z1], [A / 2, z1 + T + H], [-A / 2, z1 + T + H], [-A / 2, z1], [-inner, z1], [-A / 2, zn]], true);
    for (const sgn of [1, -1]) {
      flatLine([[sgn * inner, z0], [sgn * A / 2, z0]]);
      flatLine([[sgn * inner, z1 + T - 11.1 * (A / 110)], [sgn * inner, z1 + T + 11.1 * (A / 110)]]);
    }

    // Repère local : le côté intérieur (carton brut) est vers +y, les plis montants vont vers +y.
    function fold(t) {
      // Ordre de la vidéo : côtés, feuille dressée d'un bloc, puis les plis se ferment ensemble (face percée à plat, dos debout).
      const g1 = phase(t, 0, 0.2); // cotes
      const g2 = phase(t, 0.2, 0.45); // toute la feuille restante se dresse d'un bloc
      const g3 = phase(t, 0.45, 1); // les 3 plis se ferment ensemble pendant que la face bascule sur le plancher
      const lift = (65 * Math.PI) / 180; // inclinaison atteinte par la feuille entiere avant que les plis se ferment
      sides.forEach(([h, sgn]) => (h.rotation.z = sgn * (Math.PI / 2) * g1));
      apron.rotation.x = -(lift * g2 + (Math.PI / 2 + psi - lift) * g3);
      tray.rotation.x = -(Math.PI / 2 - psi) * g3;
      upper.rotation.x = -(Math.PI / 2) * g3;
      back.rotation.x = Math.PI * g3;
    }

    const q1 = new THREE.Quaternion(); // monté : face intérieure du plancher vers le haut
    // patron simplifié : seules les cotes A, B et H sont affichées
    return finish(content, k, fold, q1, [
      ['A', [-A / 2, z0 - tab - 25], [A / 2, z0 - tab - 25], A],
      ['B', [-A / 2 - 25, z1], [-A / 2 - 25, z1 + T], T],
      ['H', [A / 2 + 25, z1 + T], [A / 2 + 25, z1 + T + H], H],
    ], { noLines: true }); // aucun trait (ni coupe ni pli) pendant le pliage, le dépliage et sur la boîte montée ; traits seulement à plat
  }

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
    // La face à couvercle (f1) reste en place pendant le pliage : `content` est recalé à chaque image sur sa position à plat.
    const outer = new THREE.Group();
    const content = new THREE.Group();
    content.matrixAutoUpdate = false;
    outer.add(content);
    const M = -1; // patron affiché en miroir (côté imprimé en haut), comme les autres boîtes hautes
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const add = (n, pts, o = {}) => n.g.add(panel(P(n, pts), { only3d: true, ...o }));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT0 = [[16,341],[12.69,339.89],[9.64,338.26],[6.89,336.16],[4.51,333.61],[2.59,330.7],[1.18,327.54],[0.31,324.19],[0,320.72],[0,144.89],[16,140.6],[16,20],[35.5,20],[35.63,19.98],[35.74,19.94],[35.85,19.86],[35.93,19.76],[35.98,19.64],[36,19.52],[35.99,19.39],[35.95,19.27],[35.87,19.17],[35.78,19.08],[35.66,19.03],[35.54,19],[16,17.5],[16,9],[16.17,7.24],[16.68,5.56],[17.51,4.01],[18.64,2.64],[20.01,1.51],[21.56,0.69],[23.24,0.17],[25,0],[127.6,0],[129.36,0.17],[131.04,0.69],[132.59,1.51],[133.96,2.64],[135.09,4.01],[135.92,5.56],[136.43,7.24],[136.6,9],[136.6,17.5],[117.06,19],[116.94,19.03],[116.82,19.08],[116.73,19.17],[116.66,19.27],[116.61,19.39],[116.6,19.52],[116.62,19.64],[116.67,19.76],[116.75,19.86],[116.86,19.94],[116.97,19.98],[117.1,20],[136.6,20],[136.6,140.1],[136.61,140.23],[136.65,140.35],[136.71,140.46],[136.79,140.56],[136.89,140.64],[137,140.7],[137.12,140.74],[137.25,140.75],[137.36,140.74],[137.47,140.71],[137.57,140.67],[137.67,140.6],[137.7,140.57],[137.73,140.54],[137.75,140.51],[137.78,140.48],[140.1,137.1],[141.1,104.6],[220.93,104.6],[256.74,140.41],[256.84,140.49],[256.95,140.55],[257.07,140.59],[257.2,140.6],[257.33,140.59],[257.45,140.55],[257.56,140.49],[257.66,140.41],[293.47,104.6],[341.53,104.6],[377.34,140.41],[377.44,140.49],[377.55,140.55],[377.67,140.59],[377.8,140.6],[377.93,140.59],[378.05,140.55],[378.16,140.49],[378.26,140.41],[414.07,104.6],[493.4,104.6],[494.4,137.1],[497.9,140.6],[497.9,341.2],[438.1,401.5],[400.15,401.5],[378.2,341.2],[378.12,341.12],[378.02,341.05],[377.92,341.01],[377.8,341],[377.68,341.01],[377.58,341.05],[377.48,341.12],[377.4,341.2],[370.55,348.09],[374.8,352.34],[374.8,433.5],[374.72,434.28],[374.5,435.03],[374.13,435.72],[373.63,436.33],[373.02,436.83],[372.33,437.2],[371.58,437.42],[370.8,437.5],[353.5,437.5],[317.5,401.5],[317.5,401.5],[317.5,403.97],[317.42,404.75],[317.2,405.5],[316.83,406.19],[316.33,406.8],[285.63,437.5],[266.02,437.5],[257.6,341.2],[257.52,341.12],[257.42,341.05],[257.32,341.01],[257.2,341],[257.08,341.01],[256.98,341.05],[256.88,341.12],[256.8,341.2],[196.7,401.5],[158.95,401.5],[137,341.2],[136.92,341.12],[136.82,341.05],[136.72,341.01],[136.6,341],[136.48,341.01],[136.38,341.05],[136.28,341.12],[136.2,341.2],[129.35,348.09],[133.6,352.34],[133.6,433.5],[133.52,434.28],[133.3,435.03],[132.93,435.72],[132.43,436.33],[131.82,436.83],[131.13,437.2],[130.38,437.42],[129.6,437.5],[112.3,437.5],[76.3,401.5],[76.3,401.5],[76.3,403.97],[76.22,404.75],[76,405.5],[75.63,406.19],[75.13,406.8],[44.43,437.5],[24.83,437.5],[16.4,341.2],[16.32,341.12],[16.22,341.05],[16.12,341.01],[16,341]];
    const SLOT = [[277.95,140.6],[277.56,140.55],[277.2,140.4],[276.89,140.16],[276.65,139.85],[276.5,139.49],[276.45,139.1],[276.5,138.71],[276.65,138.35],[276.89,138.04],[277.2,137.8],[277.56,137.65],[277.95,137.6],[357.05,137.6],[357.44,137.65],[357.8,137.8],[358.11,138.04],[358.35,138.35],[358.5,138.71],[358.55,139.1],[358.5,139.49],[358.35,139.85],[358.11,140.16],[357.8,140.4],[357.44,140.55],[357.05,140.6],[277.95,140.6]];
    const WINDOW = [[208.9,173.65],[426.1,173.65],[428.45,173.88],[430.69,174.56],[432.76,175.67],[434.59,177.17],[436.08,178.99],[437.19,181.06],[437.87,183.3],[438.1,185.65],[438.1,295.65],[437.87,298],[437.19,300.24],[436.08,302.31],[434.59,304.14],[432.76,305.63],[430.69,306.74],[428.45,307.42],[426.1,307.65],[208.9,307.65],[206.55,307.42],[204.31,306.74],[202.24,305.63],[200.42,304.14],[198.92,302.31],[197.81,300.24],[197.13,298],[196.9,295.65],[196.9,185.65],[197.13,183.3],[197.81,181.06],[198.92,178.99],[200.42,177.17],[202.24,175.67],[204.31,174.56],[206.55,173.88],[208.9,173.65]];
    const FOLDS = [[16,140.6,16,341],[16,140.1,136.6,140.1],[136.6,140.1,136.6,341],[136.2,341.2,16.4,341.2],[35.5,20,117.1,20],[116.6,0,116.6,19.5],[36,19.5,36,0],[129.53,348.27,76.3,401.5],[137.67,140.6,257.2,140.6],[257.2,140.6,257.2,173.65],[257.2,307.65,257.2,341],[256.8,341.2,137,341.2],[257.2,140.6,277.95,140.6],[357.05,140.6,377.8,140.6],[377.8,140.6,377.8,173.65],[377.8,307.65,377.8,341],[377.4,341.2,257.6,341.2],[370.73,348.27,317.5,401.5],[377.8,140.6,497.9,140.6],[497.9,341.2,378.2,341.2]];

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

    const flatF1 = new THREE.Matrix4().makeTranslation(f2.g.position.x, 0, f2.g.position.z).multiply(new THREE.Matrix4().makeTranslation(f1.g.position.x, 0, f1.g.position.z));
    const nowF1 = new THREE.Matrix4();
    function fold(t, o = 0) {
      // o : ouverture (0 = fermé, 1 = ouvert) — la languette sort de la fente, puis le couvercle se relève.
      const oLip = phase(o, 0, 0.3);
      const oLid = phase(o, 0.3, 1);
      const step = (x, y) => (Math.PI / 2) * phase(t, x, y);
      const S = (n) => [(n - 1) / 11, n / 11]; // 11 étapes du schéma, l'une après l'autre
      gl.g.rotation.z = step(...S(1)); // 1 : patte de collage
      f1.g.rotation.z = step(...S(2)); // 2 : face à couvercle
      f2.g.rotation.z = step(...S(3)); // 3 : face à côté de la fenêtre
      f4.g.rotation.z = -step(...S(4)); // 4 : face de l'autre côté
      b1.g.rotation.x = -step(...S(5)); // 5 : fond de la face à couvercle
      b2.g.rotation.x = -step(...S(6)); // 6 : rabats de fond des côtés
      b4.g.rotation.x = -step(...S(6));
      b3.g.rotation.x = -step(...S(7)); // 7 : grand rabat de fond sous la fenêtre
      tf2.g.rotation.x = step(...S(8)); // 8 : rabats du haut des côtés
      tf4.g.rotation.x = step(...S(8));
      tf3.g.rotation.x = step(...S(9)); // 9 : rabat du haut sous la fenêtre
      lid.g.rotation.x = step(...S(10)) - (Math.PI / 2 + 0.45) * oLid; // 10 : couvercle
      lip.g.rotation.x = step(...S(11)) * (1 - oLip); // 11 : sa languette
      f2.g.updateMatrix();
      f1.g.updateMatrix();
      content.matrix.copy(flatF1).multiply(nowF1.multiplyMatrices(f2.g.matrix, f1.g.matrix).invert());
      content.matrixWorldNeedsUpdate = true;
    }

    // Couvercle : sa face supérieure laissait voir un liseré sombre sur le bord haut de la face (zone mal éclairée au pli) : un peu d'émissif l'éclaircit.
    content.traverse((o) => {
      if (o.userData.part !== 'couvercle' || !o.userData.isPanel) return;
      const inside = o.children[1];
      inside.material = inside.material.clone();
      inside.material.emissive.set(0xe8e8e8);
    });
    const yDim = -(100.8 * fh + 140.1 * qb + 25);
    return finish(outer, k, fold, Q_STANDING, [
      ['A', [-A / 2, yDim], [A / 2, yDim], A],
      ['B', [A / 2, yDim], [A / 2 + B, yDim], B],
      ['H', [A / 2 + B + A + 16 * qa + 25, -H / 2], [A / 2 + B + A + 16 * qa + 25, H / 2], H],
    ], { root: content });
  }

  // ---------- Panier à cloisons croisées (modèle 120221, PDF source et vidéos) : carton ondulé E, 1,5 mm ----------
  // Bande unique : [patte de collage][paroi A][paroi B][paroi C][paroi D], 100 mm de haut. Sous chaque paroi pendent deux panneaux
  // séparés par des doubles plis : le 1er (150 mm) se rabat à l'intérieur et forme le fond (les quatre se rejoignent au centre), le 2e se
  // redresse au centre : grand panneau à poignée ovale (parois A et C, dos à dos) et petite cloison à encoche (parois B et D) ; les fentes
  // des deux jeux de cloisons s'emboîtent en croix.
  // Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation (les fentes d'emboîtement ne sont pas découpées en 3D).
  function buildCaddy(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qa = W / 300;
    const qb = D / 300;
    const fh = H / 100;
    const k = SCENE_SIZE / Math.max(W, D, 2 * H + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = -1; // patron affiché en miroir (côté imprimé en haut), comme les autres boîtes
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const add = (n, pts, o = {}) => n.g.add(panel(P(n, pts), { only3d: true, ...o }));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT0 = [[45,0],[345,0],[645,0],[945,0],[1244,0],[1244,101],[1242.5,102],[1242.5,250.5],[1242.5,349],[1109,349],[1096,336],[1096,298],[1092,298],[1092,336],[1079,349],[945.5,349],[945.5,250.5],[946.5,250.5],[946.5,101.5],[946.49,101.37],[946.48,101.25],[946.45,101.12],[946.41,101],[946.32,100.79],[946.2,100.6],[946.04,100.42],[945.87,100.28],[945.67,100.16],[945.45,100.07],[945.23,100.02],[945,100],[944.71,100.03],[944.43,100.11],[944.17,100.25],[943.94,100.44],[943.75,100.67],[943.61,100.93],[943.53,101.21],[943.5,101.5],[943.5,249.5],[943.5,429.5],[943.11,433.42],[941.98,437.15],[940.14,440.6],[937.64,443.64],[934.6,446.14],[931.15,447.98],[927.42,449.11],[923.5,449.5],[666.5,449.5],[662.58,449.11],[658.85,447.98],[655.4,446.14],[652.36,443.64],[649.86,440.6],[648.02,437.15],[646.89,433.42],[646.5,429.5],[646.5,249.5],[646.5,101.5],[646.47,101.21],[646.39,100.93],[646.25,100.67],[646.06,100.44],[645.83,100.25],[645.57,100.11],[645.29,100.03],[645,100],[644.77,100.02],[644.55,100.07],[644.33,100.16],[644.13,100.28],[643.96,100.42],[643.8,100.6],[643.68,100.79],[643.59,101],[643.55,101.12],[643.52,101.25],[643.51,101.37],[643.5,101.5],[643.5,250.5],[643.5,349],[510,349],[497,336],[497,298],[493,298],[493,336],[480,349],[346.5,349],[346.5,250.5],[346.5,101.5],[346.49,101.37],[346.48,101.25],[346.45,101.12],[346.41,101],[346.32,100.79],[346.2,100.6],[346.04,100.42],[345.87,100.28],[345.67,100.16],[345.45,100.07],[345.23,100.02],[345,100],[344.71,100.03],[344.43,100.11],[344.17,100.25],[343.94,100.44],[343.75,100.67],[343.61,100.93],[343.53,101.21],[343.5,101.5],[343.5,249.5],[343.5,429.5],[343.11,433.42],[341.98,437.15],[340.14,440.6],[337.64,443.64],[334.6,446.14],[331.15,447.98],[327.42,449.11],[323.5,449.5],[66.5,449.5],[62.58,449.11],[58.85,447.98],[55.4,446.14],[52.36,443.64],[49.86,440.6],[48.02,437.15],[46.89,433.42],[46.5,429.5],[46.5,249.5],[46.5,101.5],[46.47,101.21],[46.39,100.93],[46.25,100.67],[46.06,100.44],[45.83,100.25],[45.57,100.11],[45.29,100.03],[45,100],[0,87.94],[0,12.06],[45,0]];
    const CUT1 = [[193,100],[197,100],[197,300.5],[193,300.5],[193,100]];
    const CUT2 = [[793,100],[797,100],[797,300.5],[793,300.5],[793,100]];
    const CUT3 = [[155,379.5],[235,379.5],[238.92,379.89],[242.65,381.02],[246.1,382.86],[249.14,385.36],[251.64,388.4],[253.48,391.85],[254.61,395.58],[255,399.5],[255,399.5],[254.61,403.42],[253.48,407.15],[251.64,410.6],[249.14,413.64],[246.1,416.14],[242.65,417.98],[238.92,419.11],[235,419.5],[155,419.5],[151.08,419.11],[147.35,417.98],[143.9,416.14],[140.86,413.64],[138.36,410.6],[136.52,407.15],[135.39,403.42],[135,399.5],[135,399.5],[135.39,395.58],[136.52,391.85],[138.36,388.4],[140.86,385.36],[143.9,382.86],[147.35,381.02],[151.08,379.89],[155,379.5]];
    const CUT4 = [[755,379.5],[835,379.5],[838.92,379.89],[842.65,381.02],[846.1,382.86],[849.14,385.36],[851.64,388.4],[853.48,391.85],[854.61,395.58],[855,399.5],[855,399.5],[854.61,403.42],[853.48,407.15],[851.64,410.6],[849.14,413.64],[846.1,416.14],[842.65,417.98],[838.92,419.11],[835,419.5],[755,419.5],[751.08,419.11],[747.35,417.98],[743.9,416.14],[740.86,413.64],[738.36,410.6],[736.52,407.15],[735.39,403.42],[735,399.5],[735,399.5],[735.39,395.58],[736.52,391.85],[738.36,388.4],[740.86,385.36],[743.9,382.86],[747.35,381.02],[751.08,379.89],[755,379.5]];
    const FOLDS = [[345,100,197,100],[193,100,45,100],[45,100,45,0],[643.59,101,346.41,101],[345,100,345,0],[945,0,945,100],[945,100,797,100],[793,100,645,100],[645,100,645,0],[1244,101,946.41,101],[343.5,249.5,197,249.5],[193,249.5,46.5,249.5],[943.5,249.5,797,249.5],[793,249.5,646.5,249.5],[643.5,250.5,346.5,250.5],[1242.5,250.5,946.5,250.5]];

    // Parois : la paroi B (avant) au centre ; A et la patte de collage à gauche du PDF, C et D à droite.
    const wB = { g: content, hx: 495, hy: 50, sx: qa, sz: fh };
    const wA = node(wB, 345, 50, qb, fh);
    const gl = node(wA, 45, 50, qb, fh);
    const wC = node(wB, 645, 50, qb, fh);
    const wD = node(wC, 945, 50, qa, fh);
    const walls = [
      { n: wA, x0: 45, x1: 345, handle: true, a: 'sideL', szP1: qa },
      { n: wB, x0: 345, x1: 645, handle: false, a: 'front', szP1: qb },
      { n: wC, x0: 645, x1: 945, handle: true, a: 'sideR', szP1: qa },
      { n: wD, x0: 945, x1: 1244, handle: false, a: 'back', szP1: qb },
    ];
    add(gl, [[45, 0], [45, 100], [0, 87.94], [0, 12.06]], { part: 'glue', inset: 1, noContour: true });
    const stadium = (cx) => {
      const pts = [];
      for (let i = 0; i <= 12; i++) pts.push([cx + 40 + 20 * Math.sin((i / 12) * Math.PI), 399.5 - 20 * Math.cos((i / 12) * Math.PI)]);
      for (let i = 0; i <= 12; i++) pts.push([cx - 40 - 20 * Math.sin((i / 12) * Math.PI), 399.5 + 20 * Math.cos((i / 12) * Math.PI)]);
      return pts;
    };
    const p1s = [];
    const p2s = [];
    walls.forEach((w, i) => {
      const xl = w.x0 + 1.5;
      const xr = (i === 3 ? 1242.5 : w.x1 - 1.5);
      const cx = (w.x0 + w.x1) / 2;
      add(w.n, R(w.x0, 0, w.x1, 100), { art: has(w.a), part: i === 1 ? 'front' : 'side' });
      // 1er panneau : fond (se rabat vers l'intérieur) ; 2e panneau : cloison (se redresse au centre)
      const p1 = node(w.n, cx, 100.5, w.n.sx, w.szP1);
      add(p1, R(xl, 100.5, xr, 250), { part: 'lid', inset: i % 2 ? 2 : 1, noContour: true });
      const p2 = node(p1, cx, 250, w.n.sx, fh);
      if (w.handle) {
        const r = 20;
        const arc = (ox, oy, a0) => Array.from({ length: 5 }, (_, j) => [ox + r * Math.cos(a0 + (j / 4) * (Math.PI / 2)), oy + r * Math.sin(a0 + (j / 4) * (Math.PI / 2))]);
        const pts = [[xl, 250], [xr, 250], [xr, 429.5], ...arc(xr - r, 429.5, 0), ...arc(xl + r, 429.5, Math.PI / 2), [xl, 429.5]];
        add(p2, pts, { part: 'cloison', inset: 0, noContour: true, polyHoles: [P(p2, stadium(cx))] });
      } else {
        const dx = xl - 346.5;
        const pts = [[xl, 250], [xr, 250], [xr, 349], [510 + dx, 349], [497 + dx, 336], [497 + dx, 298], [493 + dx, 298], [493 + dx, 336], [480 + dx, 349], [xl, 349]];
        add(p2, pts, { part: 'cloison', inset: 0, noContour: true });
      }
      p1s.push(p1);
      p2s.push(p2);
    });

    // Patron 2D : coupes (contour, fentes) et plis du PDF, chaque tracé suivant la pièce qui le porte.
    const ownerOf = (x, y) => {
      if (x < 45) return gl;
      const i = x < 345 ? 0 : x < 645 ? 1 : x < 945 ? 2 : 3;
      return y < 100.6 ? walls[i].n : y < 250 ? p1s[i] : p2s[i];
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
    // les fentes traversent les deux panneaux : on les coupe au pli (y = 250)
    const splitY = (pts) => {
      const out = [];
      for (let i = 0; i + 1 < pts.length; i++) {
        out.push(pts[i]);
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        [100.5, 250].forEach((Y) => {
          if ((y0 - Y) * (y1 - Y) < 0) out.push([x0 + ((x1 - x0) * (Y - y0)) / (y1 - y0), Y]);
        });
      }
      out.push(pts[pts.length - 1]);
      return out;
    };
    cutRun(CUT0);
    cutRun(splitY(CUT1));
    cutRun(splitY(CUT2));
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });

    content.traverse((o) => {
      if (o.isLine && (o.userData.innerContour || o.userData.fold)) o.userData.cutKeep = true;
    });

    function fold(t) {
      const body = (Math.PI / 2) * phase(t, 0.05, 0.4);
      const step = (x, y) => (Math.PI / 2) * phase(t, x, y);
      wA.g.rotation.z = body;
      gl.g.rotation.z = body;
      wC.g.rotation.z = -body;
      wD.g.rotation.z = -body;
      [0, 2].forEach((i) => (p1s[i].g.rotation.x = -step(0.42, 0.55)));
      [1, 3].forEach((i) => (p1s[i].g.rotation.x = -step(0.69, 0.81)));
      [0, 2].forEach((i) => (p2s[i].g.rotation.x = -step(0.55, 0.67)));
      [1, 3].forEach((i) => (p2s[i].g.rotation.x = -step(0.81, 0.93)));
    }

    const yDim = -(50 * fh + 25);
    return finish(content, k, fold, Q_STANDING, [
      ['A', [-W / 2, yDim], [W / 2, yDim], W],
      ['B', [W / 2, yDim], [W / 2 + D, yDim], D],
      ['H', [W / 2 + D + 45 * qb + 25, -H / 2], [W / 2 + D + 45 * qb + 25, H / 2], H],
    ]);
  }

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
    const CUT0 = [[0,122.5],[0,62],[62.5,62],[62.5,12],[62.73,9.65],[63.41,7.41],[64.52,5.34],[66.02,3.52],[67.84,2.02],[69.91,0.91],[72.15,0.23],[74.5,0],[175.5,0],[177.85,0.23],[180.09,0.91],[182.16,2.02],[183.99,3.52],[185.48,5.34],[186.59,7.41],[187.27,9.65],[187.5,12],[187.5,62],[250,62],[250,610],[187.5,610],[187.5,660],[187.27,662.35],[186.59,664.59],[185.48,666.66],[183.99,668.49],[182.16,669.98],[180.09,671.09],[177.85,671.77],[175.5,672],[74.5,672],[72.15,671.77],[69.91,671.09],[67.84,669.98],[66.02,668.49],[64.52,666.66],[63.41,664.59],[62.73,662.35],[62.5,660],[62.5,610],[0,610],[0,122.5]];
    const CUT1 = [[76,260],[76,261],[174,261],[174,260]];
    const CUT2 = [[76,412],[76,411],[174,411],[174,412]];
    const CUT3 = [[125,261],[125,261],[125,334.5],[187,334.5],[187.39,334.55],[187.75,334.7],[188.06,334.94],[188.3,335.25],[188.45,335.61],[188.5,336],[188.45,336.39],[188.3,336.75],[188.06,337.06],[187.75,337.3],[187.39,337.45],[187,337.5],[125,337.5],[125,411],[125,411],[125,337.5],[63,337.5],[62.61,337.45],[62.25,337.3],[61.94,337.06],[61.7,336.75],[61.55,336.39],[61.5,336],[61.55,335.61],[61.7,335.25],[61.94,334.94],[62.25,334.7],[62.61,334.55],[63,334.5],[125,334.5],[125,261]];
    const CUT4 = [[83.5,62],[83.5,29],[83.66,27.43],[84.11,25.94],[84.84,24.56],[85.84,23.34],[87.06,22.34],[88.44,21.61],[89.93,21.16],[91.5,21],[158.5,21],[160.07,21.16],[161.56,21.61],[162.94,22.34],[164.16,23.34],[165.16,24.56],[165.89,25.94],[166.34,27.43],[166.5,29],[166.5,62],[83.5,62]];
    const CUT5 = [[83.5,610],[83.5,643],[83.66,644.57],[84.11,646.06],[84.84,647.44],[85.84,648.66],[87.06,649.66],[88.44,650.39],[89.93,650.84],[91.5,651],[158.5,651],[160.07,650.84],[161.56,650.39],[162.94,649.66],[164.16,648.66],[165.16,647.44],[165.89,646.06],[166.34,644.57],[166.5,643],[166.5,610],[83.5,610]];
    const CUT6 = [[38,273],[31.48,273.87],[25.5,276.35],[20.36,280.28],[16.35,285.5],[13.84,291.58],[13,298],[13.84,304.42],[16.35,310.5],[20.36,315.72],[25.5,319.65],[31.48,322.13],[38,323],[44.52,322.13],[50.5,319.65],[55.64,315.72],[59.65,310.5],[62.16,304.42],[63,298],[62.16,291.58],[59.65,285.5],[55.64,280.28],[50.5,276.35],[44.52,273.87],[38,273]];
    const CUT7 = [[38,349],[31.48,349.87],[25.5,352.35],[20.36,356.28],[16.35,361.5],[13.84,367.58],[13,374],[13.84,380.42],[16.35,386.5],[20.36,391.72],[25.5,395.65],[31.48,398.13],[38,399],[44.52,398.13],[50.5,395.65],[55.64,391.72],[59.65,386.5],[62.16,380.42],[63,374],[62.16,367.58],[59.65,361.5],[55.64,356.28],[50.5,352.35],[44.52,349.87],[38,349]];
    const CUT8 = [[212,273],[205.48,273.87],[199.5,276.35],[194.36,280.28],[190.35,285.5],[187.84,291.58],[187,298],[187.84,304.42],[190.35,310.5],[194.36,315.72],[199.5,319.65],[205.48,322.13],[212,323],[218.52,322.13],[224.5,319.65],[229.64,315.72],[233.65,310.5],[236.16,304.42],[237,298],[236.16,291.58],[233.65,285.5],[229.64,280.28],[224.5,276.35],[218.52,273.87],[212,273]];
    const CUT9 = [[212,349],[205.48,349.87],[199.5,352.35],[194.36,356.28],[190.35,361.5],[187.84,367.58],[187,374],[187.84,380.42],[190.35,386.5],[194.36,391.72],[199.5,395.65],[205.48,398.13],[212,399],[218.52,398.13],[224.5,395.65],[229.64,391.72],[233.65,386.5],[236.16,380.42],[237,374],[236.16,367.58],[233.65,361.5],[229.64,356.28],[224.5,352.35],[218.52,349.87],[212,349]];
    const FOLDS = [[0,260,76,260],[76,261,76,334.5],[76,337.5,76,411],[76,412,0,412],[250,412,174,412],[174,411,174,337.5],[174,334.5,174,261],[174,260,250,260],[0,198,250,198],[0,122.5,250,122.5],[250,474,0,474],[250,549.5,0,549.5],[76,261,76,261]];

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
    add(p1, topTab, { part: 'cloison', inset: 1, noContour: true, polyHoles: [P(p1, CUT4)] });
    add(w2, R(0, 412, 250, 474), { art: has('sideR'), part: 'side', noContour: true });
    add(f2, R(0, 474, 250, 549.5), { part: 'lid', inset: 1, noContour: true });
    add(p2, botTab, { part: 'cloison', inset: 1, noContour: true, polyHoles: [P(p2, CUT5)] });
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
    const CUT0 = [[30.5,107],[239.5,107],[241,107],[241,98],[244,95],[251.37,63.08],[251.69,61.86],[252.08,60.71],[252.52,59.65],[253.03,58.67],[253.61,57.76],[254.24,56.94],[254.94,56.19],[255.7,55.52],[256.52,54.93],[257.41,54.42],[258.36,53.98],[259.37,53.63],[260.44,53.35],[261.58,53.16],[262.78,53.04],[264.04,53],[316,53],[317,102.5],[317.96,105.98],[317.99,106.06],[318.02,106.14],[318.05,106.21],[318.08,106.29],[318.11,106.36],[318.15,106.43],[318.2,106.49],[318.24,106.56],[318.29,106.62],[318.34,106.68],[318.39,106.74],[318.45,106.8],[318.51,106.85],[318.57,106.9],[318.64,106.95],[318.71,107],[318.76,107.04],[318.82,107.07],[318.88,107.1],[318.94,107.13],[319,107.16],[319.06,107.18],[319.12,107.21],[319.18,107.23],[319.24,107.24],[319.31,107.26],[319.37,107.27],[319.43,107.28],[319.5,107.29],[319.57,107.3],[319.63,107.3],[319.7,107.3],[319.92,107.29],[320.12,107.27],[320.31,107.24],[320.49,107.19],[320.65,107.12],[320.8,107.05],[320.93,106.96],[321.05,106.85],[321.16,106.73],[321.25,106.6],[321.32,106.45],[321.39,106.29],[321.44,106.11],[321.47,105.92],[321.49,105.72],[321.5,105.5],[321.5,23.5],[323,23.5],[323,13],[323.05,11.43],[323.2,9.95],[323.46,8.58],[323.81,7.31],[324.27,6.14],[324.83,5.08],[325.49,4.11],[326.25,3.25],[327.11,2.49],[328.08,1.83],[329.14,1.27],[330.31,0.81],[331.58,0.46],[332.95,0.2],[334.43,0.05],[336,0],[516,0],[517.57,0.05],[519.05,0.2],[520.42,0.46],[521.69,0.81],[522.86,1.27],[523.92,1.83],[524.89,2.49],[525.75,3.25],[526.51,4.11],[527.17,5.08],[527.73,6.14],[528.19,7.31],[528.54,8.58],[528.8,9.95],[528.95,11.43],[529,13],[529,23.5],[530.5,23.5],[530.5,105.5],[530.51,105.72],[530.53,105.92],[530.56,106.11],[530.61,106.29],[530.68,106.45],[530.75,106.6],[530.84,106.73],[530.95,106.85],[531.07,106.96],[531.2,107.05],[531.35,107.12],[531.51,107.19],[531.69,107.24],[531.88,107.27],[532.08,107.29],[532.3,107.3],[532.37,107.3],[532.43,107.3],[532.5,107.29],[532.57,107.28],[532.63,107.27],[532.69,107.26],[532.76,107.24],[532.82,107.23],[532.88,107.21],[532.94,107.18],[533,107.16],[533.06,107.13],[533.12,107.1],[533.18,107.07],[533.24,107.04],[533.29,107],[533.36,106.95],[533.43,106.9],[533.49,106.85],[533.55,106.8],[533.61,106.74],[533.66,106.68],[533.71,106.62],[533.76,106.56],[533.8,106.49],[533.85,106.43],[533.89,106.36],[533.92,106.29],[533.95,106.21],[533.98,106.14],[534.01,106.06],[534.04,105.98],[535,102.5],[536,53],[587.96,53],[589.22,53.04],[590.42,53.16],[591.56,53.35],[592.63,53.63],[593.64,53.98],[594.59,54.42],[595.48,54.93],[596.3,55.52],[597.06,56.19],[597.76,56.94],[598.39,57.76],[598.97,58.67],[599.48,59.65],[599.92,60.71],[600.31,61.86],[600.63,63.08],[608,95],[611,98],[611,107],[611.5,107],[611.5,309],[611.5,379],[448.4,379],[448.4,310.5],[446.9,309],[446.9,269],[448.4,265],[448.4,225],[480.95,225],[482.45,224.5],[523.45,224.5],[524.95,225],[557.5,225],[557.5,156.38],[530.5,156.38],[518.05,150.52],[505.36,145.44],[492.45,141.14],[479.37,137.63],[466.15,134.89],[452.83,132.94],[439.43,131.77],[426,131.38],[412.57,131.77],[399.17,132.94],[385.85,134.89],[372.63,137.63],[359.55,141.14],[346.64,145.44],[333.95,150.52],[321.5,156.38],[294.5,156.38],[294.5,225],[327.05,225],[328.55,224.5],[369.55,224.5],[371.05,225],[403.6,225],[403.6,265],[405.1,269],[405.1,309],[403.6,310.5],[403.6,379],[243.1,379],[243.1,310.5],[243.1,310.8],[243.1,310.68],[243.09,310.57],[243.07,310.45],[243.05,310.34],[243.02,310.24],[242.99,310.14],[242.95,310.04],[242.9,309.94],[242.85,309.85],[242.79,309.76],[242.72,309.68],[242.65,309.59],[242.57,309.52],[242.48,309.44],[242.39,309.37],[242.3,309.3],[242.24,309.23],[242.18,309.16],[242.12,309.1],[242.06,309.04],[242,308.98],[241.94,308.93],[241.88,308.89],[241.82,308.85],[241.76,308.81],[241.69,308.78],[241.63,308.76],[241.57,308.74],[241.5,308.72],[241.43,308.71],[241.37,308.7],[241.3,308.7],[241.08,308.71],[240.88,308.73],[240.69,308.76],[240.51,308.81],[240.35,308.88],[240.2,308.95],[240.07,309.04],[239.95,309.15],[239.84,309.27],[239.75,309.4],[239.68,309.55],[239.61,309.71],[239.56,309.89],[239.53,310.08],[239.51,310.28],[239.5,310.5],[239.5,477.6],[238,479.1],[270,479.1],[270,517.6],[239.5,517.6],[238,519.1],[217,519.1],[206.82,517.29],[196.62,515.73],[186.39,514.4],[176.14,513.32],[165.87,512.47],[155.59,511.87],[145.29,511.51],[135,511.39],[124.71,511.51],[114.41,511.87],[104.13,512.47],[93.86,513.32],[83.61,514.4],[73.38,515.73],[63.18,517.29],[53,519.1],[32,519.1],[30.5,517.6],[0,517.6],[0,479.1],[32,479.1],[30.5,477.6],[30.5,310.5],[30.5,309],[11.5,303.91],[11.5,112.09],[30.5,107]];
    const CUT1 = [[294.5,269],[294.5,225]];
    const CUT2 = [[557.5,269],[557.5,225]];
    const CUT3 = [[323,23.5],[331,23.5],[331.18,23.51],[331.35,23.52],[331.51,23.55],[331.66,23.59],[331.79,23.65],[331.91,23.71],[332.03,23.79],[332.13,23.88],[332.21,23.97],[332.29,24.09],[332.35,24.21],[332.41,24.34],[332.45,24.49],[332.48,24.65],[332.49,24.82],[332.5,25],[332.5,26.5]];
    const CUT4 = [[519.5,26.5],[519.5,25],[519.51,24.82],[519.52,24.65],[519.55,24.49],[519.59,24.34],[519.65,24.21],[519.71,24.09],[519.79,23.97],[519.88,23.88],[519.97,23.79],[520.09,23.71],[520.21,23.65],[520.34,23.59],[520.49,23.55],[520.65,23.52],[520.82,23.51],[521,23.5],[529,23.5]];
    const CUT5 = [[327.05,309],[327.05,313],[371.05,313],[371.05,309],[327.05,309]];
    const CUT6 = [[480.95,309],[480.95,313],[524.95,313],[524.95,309],[480.95,309]];
    const FOLDS = [[239.5,107,239.5,310.5],[30.5,309,30.5,107],[239.5,477.6,30.5,477.6],[30.5,310.5,239.5,310.5],[238,479.1,238,519.1],[32,519.1,32,479.1],[321.5,105.5,530.5,105.5],[530.5,105.5,530.5,156.38],[332.5,25,519.5,25],[241,107,318.71,107],[321.5,105.5,321.5,156.38],[294.5,269,405.1,269],[405.1,309,371.05,309],[327.05,309,242.3,309],[533.29,107,611,107],[611.5,309,524.95,309],[480.95,309,446.9,309],[446.9,269,557.5,269],[294.5,265,403.6,265],[448.4,265,557.5,265]];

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
    add(Lid, R(321.5, 25, 530.5, 105.5), { art: has('back'), part: 'lid', inset: 0 }); // couvercle à fleur du haut des parois
    add(Tuck, [[323, 25], [529, 25], [529, 13], [528.19, 7.31], [525.75, 3.25], [521.69, 0.81], [516, 0], [336, 0], [330.31, 0.81], [326.25, 3.25], [323.81, 7.31], [323, 13]], { part: 'lid', inset: 3 });
    add(E1, R(294.5, 225, 403.6, 267), { part: 'lid', inset: -3 });
    add(E1d, R(448.4, 225, 557.5, 267), { part: 'lid', inset: -3 });
    add(Bf, R(243.1, 310.5, 403.6, 379), { part: 'lid', inset: 1 });
    add(Df, R(448.4, 310.5, 611.5, 379), { part: 'lid', inset: 1 });
    add(A2, R(30.5, 310.5, 239.5, 477.6), { part: 'lid', inset: 2 });
    add(Lip, [[32, 477.6], [238, 477.6], [238, 519.1], ...arcLip, [32, 519.1]], { part: 'lid', inset: 0 }); // à fleur des côtés (le décalage de 3 couches la reculait de 1,8 mm)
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
    new Map([[G, 4], [Bt, 1], [Dt, 1], [Lid, 0], [Tuck, 3], [E1, -3], [E1d, -3], [Bf, 1], [Df, 1], [A2, 2], [Lip, 0], [LugL, 0], [LugR, 0]]).forEach((ins, nd) => nd.g.children.forEach((o) => o.isLine && (o.position.y += ins * 0.006)));
    // traits de coupe et plis : ils restent tracés pendant le pliage (masqués une fois la boîte montée)
    const hidden = [G, Bt, Dt, Tuck, E1, E1d, Bf, Df, LugL, LugR].map((nd) => nd.g);
    content.traverse((o) => {
      // montée, coupes (noir) et plis (bleu) restent tracés sur la face imprimée ; ceux des rabats repliés à l'intérieur (dessus, murets, fonds, pattes) disparaissent
      if (o.isLine && (o.userData.innerContour || o.userData.fold)) o.userData[hidden.includes(o.parent) ? 'cutKeep' : 'cutAlways'] = true;
    });

    const cz0 = C.g.position.z;
    const dz0 = Dn.g.position.z; // le côté D est porté par C : on compense pour qu'il reste en place
    // le bandeau C dépasse de 1,5 mm le haut des côtés sur le PDF (pli du couvercle à 105,5 au lieu de 107) : une fois monté il est descendu de 1,5 mm, tout le haut est au même niveau
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      C.g.position.z = cz0 + 1.5 * fh * k * phase(t, 0.38, 0.52);
      Dn.g.position.z = dz0 - 1.5 * fh * k * phase(t, 0.38, 0.52);
      B.g.scale.x = 1 + 0.0089 * phase(t, 0.38, 0.52); // le côté B (1,5 mm plus court que la lèvre) rejoint le plan avant ; D, porté par C, suit
      // 1) rabats de fond des côtés ; 2) pattes de la lèvre ; 3) lèvre (à plat) ; puis le tube (collage, côtés, bandeau),
      // le plancher ; 4) les murets bas à double épaisseur, avant le dessus (rabats, couvercle, languette)
      Bf.g.rotation.x = -step(0.02, 0.12);
      Df.g.rotation.x = -step(0.02, 0.12);
      LugL.g.rotation.z = step(0.14, 0.24);
      LugR.g.rotation.z = -step(0.14, 0.24);
      Lip.g.rotation.x = -step(0.26, 0.36);
      Lip.g.scale.z = 1 + (2 / 41.5) * phase(t, 0.26, 0.36); // la lèvre (41,5 mm) monte à la hauteur des murets des côtés (43,5 mm)
      Lip.g.scale.x = 1 + (3 / 206) * phase(t, 0.26, 0.36); // la lèvre (206 mm) rejoint les côtés (209 mm) : plus de jour aux deux bouts
      const body = step(0.38, 0.52);
      G.g.rotation.z = body;
      
      B.g.rotation.z = -body;
      C.g.rotation.z = -body;
      Dn.g.rotation.z = -body;
      Dn.g.scale.x = 1 + (0.505 / 81.5) * (body / (Math.PI / 2)); Dn.g.position.y = 0.44 * k * (body / (Math.PI / 2)); // D : 0,45 mm de moins qu'avant, décalée de 0,44 mm vers l'arrière : le bord avant rejoint celui de B, le bord arrière reste contre A. // D est plus courte que B sur le PDF : allongée de 1 mm une fois montée, elle déborde légèrement derrière A et ferme le coin sans fente (la patte de collage ne se voit plus de l’extérieur)
      A2.g.rotation.x = -step(0.54, 0.62);
      E1.g.rotation.x = step(0.64, 0.76, Math.PI);
      E1d.g.rotation.x = step(0.64, 0.76, Math.PI);
      Bt.g.rotation.x = step(0.78, 0.84);
      Dt.g.rotation.x = step(0.78, 0.84);
      Lid.g.rotation.x = step(0.85, 0.92);
      Lid.g.scale.z = 1 + (2.3 / 80.5) * phase(t, 0.85, 0.92); // le couvercle (80,5 mm) rejoint le dos : plus de fente par laquelle on verrait l'intérieur
      Tuck.g.rotation.x = step(0.92, 1);
    }

    const yDim = -(208.75 * fh + 24);
    return finish(content, k, fold, Q_GABLE, [
      ['A', [-104.5 * qa, yDim], [104.5 * qa, yDim], W],
      ['B', [-104.5 * qa, yDim - 26], [-(104.5 * qa + 82 * qb), yDim - 26], D],
      ['H', [104.5 * qa + 46, -101.75 * fh], [104.5 * qa + 46, 101.75 * fh], H],
    ]);
  }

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
    const outer = new THREE.Group();
    const content = new THREE.Group();
    content.matrixAutoUpdate = false; // recalé à chaque image : la paroi A (celle qui porte la patte de collage) reste en place
    outer.add(content);
    const M = -1; // patron affiché en miroir (côté imprimé en haut), comme les autres boîtes
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const add = (n, pts, o = {}) => n.g.add(panel(P(n, pts), { only3d: true, noContour: true, ...o }));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT0 = [[35,0],[386.2,0],[413.77,0],[414.08,0.01],[414.39,0.02],[414.7,0.05],[415.01,0.1],[415.32,0.15],[415.62,0.22],[415.92,0.29],[416.22,0.38],[416.51,0.48],[416.8,0.6],[417.08,0.72],[417.36,0.85],[417.64,1],[417.91,1.15],[418.17,1.32],[418.43,1.5],[418.68,1.68],[418.92,1.88],[419.16,2.08],[419.38,2.3],[419.6,2.52],[419.81,2.75],[420,2.99],[420.19,3.23],[420.37,3.48],[420.54,3.74],[420.7,4.01],[420.85,4.28],[420.99,4.56],[421.12,4.84],[421.24,5.13],[421.34,5.43],[434.66,44.58],[434.76,44.87],[434.88,45.16],[435.01,45.44],[435.15,45.72],[435.3,45.99],[435.46,46.26],[435.63,46.52],[435.81,46.77],[436,47.01],[436.19,47.25],[436.4,47.48],[436.62,47.7],[436.84,47.92],[437.08,48.12],[437.32,48.32],[437.57,48.5],[437.83,48.68],[438.09,48.85],[438.36,49],[438.64,49.15],[438.92,49.28],[439.2,49.4],[439.49,49.52],[439.78,49.62],[440.08,49.71],[440.38,49.78],[440.68,49.85],[440.99,49.9],[441.3,49.95],[441.61,49.98],[441.92,49.99],[442.23,50],[530.77,50],[531.08,49.99],[531.39,49.98],[531.7,49.95],[532.01,49.9],[532.32,49.85],[532.62,49.78],[532.92,49.71],[533.22,49.62],[533.51,49.52],[533.8,49.4],[534.08,49.28],[534.36,49.15],[534.64,49],[534.91,48.85],[535.17,48.68],[535.43,48.5],[535.68,48.32],[535.92,48.12],[536.16,47.92],[536.38,47.7],[536.6,47.48],[536.81,47.25],[537,47.01],[537.19,46.77],[537.37,46.52],[537.54,46.26],[537.7,45.99],[537.85,45.72],[537.99,45.44],[538.12,45.16],[538.24,44.87],[538.34,44.58],[551.66,5.43],[551.76,5.13],[551.88,4.84],[552.01,4.56],[552.15,4.28],[552.3,4.01],[552.46,3.74],[552.63,3.48],[552.81,3.23],[553,2.99],[553.19,2.75],[553.4,2.52],[553.62,2.3],[553.84,2.08],[554.08,1.88],[554.32,1.68],[554.57,1.5],[554.83,1.32],[555.09,1.15],[555.36,1],[555.64,0.85],[555.92,0.72],[556.2,0.6],[556.49,0.48],[556.78,0.38],[557.08,0.29],[557.38,0.22],[557.68,0.15],[557.99,0.1],[558.3,0.05],[558.61,0.02],[558.92,0.01],[559.23,0],[736.9,0],[736.9,194.55],[665.29,194.55],[664.83,194.54],[664.37,194.5],[663.91,194.43],[663.46,194.34],[663.02,194.22],[662.59,194.08],[662.17,193.91],[661.75,193.72],[661.35,193.51],[660.96,193.28],[660.59,193.02],[660.22,192.74],[659.88,192.44],[659.55,192.12],[659.24,191.78],[658.94,191.42],[658.67,191.04],[658.42,190.65],[658.2,190.25],[658,189.84],[657.82,189.42],[657.67,188.99],[657.55,188.55],[657.44,188.11],[657.37,187.66],[657.32,187.21],[657.29,186.76],[657.3,186.3],[657.32,185.84],[657.38,185.39],[657.46,184.93],[657.56,184.48],[662.1,167.55],[586.95,100.8],[586.94,100.79],[586.93,100.79],[586.92,100.78],[586.91,100.78],[586.9,100.77],[586.89,100.77],[586.88,100.76],[586.87,100.76],[586.86,100.76],[586.85,100.75],[586.83,100.75],[586.82,100.75],[586.81,100.75],[586.8,100.75],[586.79,100.75],[586.78,100.75],[586.76,100.75],[586.75,100.75],[586.74,100.76],[586.73,100.76],[586.72,100.76],[586.71,100.77],[586.7,100.77],[586.69,100.78],[586.68,100.78],[586.67,100.79],[586.66,100.79],[586.65,100.8],[586.64,100.81],[586.63,100.82],[586.62,100.82],[586.62,100.83],[586.61,100.84],[586.6,100.85],[586.59,100.86],[586.59,100.87],[586.58,100.88],[586.58,100.89],[586.57,100.9],[586.57,100.91],[586.56,100.92],[586.56,100.93],[586.56,100.94],[586.55,100.95],[586.55,100.97],[586.55,100.98],[586.55,100.99],[586.55,101],[586.55,206.1],[528.05,206.1],[527.65,206.09],[527.26,206.06],[526.87,206.01],[526.48,205.94],[526.1,205.86],[525.72,205.75],[525.35,205.63],[524.99,205.49],[524.63,205.33],[524.28,205.16],[523.94,204.97],[523.61,204.76],[523.29,204.53],[522.98,204.29],[522.68,204.03],[522.39,203.76],[522.12,203.47],[521.86,203.17],[521.62,202.86],[521.39,202.54],[521.18,202.21],[520.99,201.87],[520.82,201.52],[520.66,201.16],[520.52,200.8],[520.4,200.43],[520.29,200.05],[520.21,199.67],[520.14,199.28],[520.09,198.89],[520.06,198.5],[520.05,198.1],[520.05,176.1],[452.95,176.1],[452.95,198.1],[452.94,198.5],[452.91,198.89],[452.86,199.28],[452.79,199.67],[452.71,200.05],[452.6,200.43],[452.48,200.8],[452.34,201.16],[452.18,201.52],[452.01,201.87],[451.82,202.21],[451.61,202.54],[451.38,202.86],[451.14,203.17],[450.88,203.47],[450.61,203.76],[450.32,204.03],[450.02,204.29],[449.71,204.53],[449.39,204.76],[449.06,204.97],[448.72,205.16],[448.37,205.33],[448.01,205.49],[447.65,205.63],[447.28,205.75],[446.9,205.86],[446.52,205.94],[446.13,206.01],[445.74,206.06],[445.35,206.09],[444.95,206.1],[386.45,206.1],[386.45,101],[386.45,100.99],[386.45,100.98],[386.45,100.97],[386.45,100.95],[386.44,100.94],[386.44,100.93],[386.44,100.92],[386.43,100.91],[386.43,100.9],[386.42,100.89],[386.42,100.88],[386.41,100.87],[386.41,100.86],[386.4,100.85],[386.39,100.84],[386.39,100.83],[386.38,100.82],[386.37,100.82],[386.36,100.81],[386.35,100.8],[386.34,100.79],[386.33,100.79],[386.32,100.78],[386.31,100.78],[386.3,100.77],[386.29,100.77],[386.28,100.76],[386.27,100.76],[386.26,100.76],[386.25,100.75],[386.24,100.75],[386.22,100.75],[386.21,100.75],[386.2,100.75],[386.19,100.75],[386.18,100.75],[386.17,100.75],[386.15,100.75],[386.14,100.76],[386.13,100.76],[386.12,100.76],[386.11,100.77],[386.1,100.77],[386.09,100.78],[386.08,100.78],[386.07,100.79],[386.06,100.79],[386.05,100.8],[310.9,167.55],[315.44,184.48],[315.54,184.93],[315.62,185.39],[315.68,185.84],[315.7,186.3],[315.71,186.76],[315.68,187.21],[315.63,187.66],[315.56,188.11],[315.45,188.55],[315.33,188.99],[315.18,189.42],[315,189.84],[314.8,190.25],[314.58,190.65],[314.33,191.04],[314.06,191.42],[313.76,191.78],[313.45,192.12],[313.12,192.44],[312.78,192.74],[312.41,193.02],[312.04,193.28],[311.65,193.51],[311.25,193.72],[310.83,193.91],[310.41,194.08],[309.98,194.22],[309.54,194.34],[309.09,194.43],[308.63,194.5],[308.17,194.54],[307.71,194.55],[235.85,194.55],[235.85,101],[235.85,100.99],[235.85,100.98],[235.85,100.97],[235.85,100.95],[235.84,100.94],[235.84,100.93],[235.84,100.92],[235.83,100.91],[235.83,100.9],[235.82,100.89],[235.82,100.88],[235.81,100.87],[235.81,100.86],[235.8,100.85],[235.79,100.84],[235.79,100.83],[235.78,100.82],[235.77,100.82],[235.76,100.81],[235.75,100.8],[235.74,100.79],[235.73,100.79],[235.72,100.78],[235.71,100.78],[235.7,100.77],[235.69,100.77],[235.68,100.76],[235.67,100.76],[235.66,100.76],[235.65,100.75],[235.64,100.75],[235.62,100.75],[235.61,100.75],[235.6,100.75],[235.59,100.75],[235.58,100.75],[235.57,100.75],[235.55,100.75],[235.54,100.76],[235.53,100.76],[235.52,100.76],[235.51,100.77],[235.5,100.77],[235.49,100.78],[235.48,100.78],[235.47,100.79],[235.46,100.79],[235.45,100.8],[168.6,176.1],[168.6,198.1],[168.59,198.5],[168.56,198.89],[168.51,199.28],[168.44,199.67],[168.36,200.05],[168.25,200.43],[168.13,200.8],[167.99,201.16],[167.83,201.52],[167.66,201.87],[167.47,202.21],[167.26,202.54],[167.03,202.86],[166.79,203.17],[166.53,203.47],[166.26,203.76],[165.97,204.03],[165.67,204.29],[165.36,204.53],[165.04,204.76],[164.71,204.97],[164.37,205.16],[164.02,205.33],[163.66,205.49],[163.3,205.63],[162.93,205.75],[162.55,205.86],[162.17,205.94],[161.78,206.01],[161.39,206.06],[161,206.09],[160.6,206.1],[110,206.1],[109.6,206.09],[109.21,206.06],[108.82,206.01],[108.43,205.94],[108.05,205.86],[107.67,205.75],[107.3,205.63],[106.94,205.49],[106.58,205.33],[106.23,205.16],[105.89,204.97],[105.56,204.76],[105.24,204.53],[104.93,204.29],[104.63,204.03],[104.34,203.76],[104.07,203.47],[103.81,203.17],[103.57,202.86],[103.34,202.54],[103.13,202.21],[102.94,201.87],[102.77,201.52],[102.61,201.16],[102.47,200.8],[102.35,200.43],[102.24,200.05],[102.16,199.67],[102.09,199.28],[102.04,198.89],[102.01,198.5],[102,198.1],[102,176.1],[35,100.8],[0,91.42],[0,9.38],[35,0]];
    const FOLDS = [[235.45,100.8,35,100.8],[35,100.8,35,0],[386.05,100.8,235.75,100.8],[235.6,100.75,235.6,0],[586.8,0,586.8,100.75],[586.65,100.8,386.35,100.8],[386.2,100.75,386.2,0],[736.9,100.8,586.95,100.8]];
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

    const flatA = new THREE.Matrix4().makeTranslation(wA.g.position.x, 0, wA.g.position.z);
    const nowA = new THREE.Matrix4();
    function fold(t) {
      // Ordre du schéma : 1 patte de collage, 2 paroi courte voisine de la paroi A, 3 paroi à échancrure, 4 dernière paroi courte,
      // 5 fond de la paroi à échancrure, 6 fonds des parois courtes, 7 fond de la paroi A ; la paroi A (celle qui porte la patte de collage) reste en place.
      const S = (n) => (Math.PI / 2) * phase(t, (n - 1) / 7, n / 7);
      gl.g.rotation.z = S(1);
      wA.g.rotation.z = S(2);
      wC.g.rotation.z = -S(3);
      wD.g.rotation.z = -S(4);
      f3.g.rotation.x = -S(5);
      f2.g.rotation.x = -S(6);
      f4.g.rotation.x = -S(6);
      f1.g.rotation.x = -S(7);
      wA.g.updateMatrix();
      content.matrix.copy(flatA).multiply(nowA.copy(wA.g.matrix).invert());
      content.matrixWorldNeedsUpdate = true;
    }

    const yDim = -(50.4 * fh + 25);
    return finish(outer, k, fold, Q_STANDING, [
      ['A', [-W / 2, yDim], [W / 2, yDim], W],
      ['B', [W / 2, yDim], [W / 2 + D, yDim], D],
      ['H', [W / 2 + D + 50, -H / 2], [W / 2 + D + 50, H / 2], H],
    ], { root: content });
  }

  // ---------- Coffret long à tiroir (304 × 84 × 84 mm, modèle 360210, carton 2 mm habillé) ----------
  // Deux corps, contours repris du PDF : un fourreau (274 × 90 × 90, fermé à gauche) et un tiroir-tube (304 × 84 × 84, fermé à droite) qui s'y glisse par la droite (comme la vidéo).
  function buildLongSlide(s, art) {
    const q = s.width / 304;
    const k = SCENE_SIZE / (430 * q);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const EP = 2 * q;
    const slabOf = makeSlabber(s, k, EP);
    const mm = k / 0.006; // un millimètre, en unités d'« inset »
    const HALF = Math.PI / 2;
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    // Un corps : face de base (n° 3 du plan) fixe, les deux flancs et le dessus forment le tube, patte collée à l'intérieur, fond (dalle découpée) posé au bout fermé,
    // pattes puis grand volet rabattus par-dessus, rabats repliés dans l'ouverture.
    function body(cfg) {
      const { X0, X1, Y, end, centerX } = cfg; // end : côté du bout fermé (-1 gauche, +1 droite)
      const cx = (X0 + X1) / 2;
      const cy = (Y[2] + Y[3]) / 2;
      const root = new THREE.Group();
      root.position.x = centerX * q * k;
      content.add(root);
      const node = (parent, hx, hy) => ({ g: hinge(parent.g, (hx - parent.hx) * q, (hy - parent.hy) * q, k), hx, hy });
      const P = (n, pts) => pts.map(([x, y]) => [(x - n.hx) * q, (y - n.hy) * q]);
      const add = (n, pts, o = {}) => {
        const local = P(n, pts);
        const pg = panel(local, { only3d: true, noContour: true, part: 'lid', ...o });
        n.g.add(pg);
        return pg;
      };
      const base = { g: root, hx: cx, hy: cy };
      const sideB = node(base, cx, Y[2]);
      const top = node(sideB, cx, Y[1]);
      const sideF = node(base, cx, Y[3]);
      const glue = node(top, cx, Y[0]);
      const strips = [[top, Y[0], Y[1]], [sideB, Y[1], Y[2]], [base, Y[2], Y[3]], [sideF, Y[3], Y[4]]];
      const names = [null, 'back', null, 'front'];
      strips.forEach(([n, a, b], i) => {
        const pg = add(n, R(X0, a, X1, b), { art: !!names[i] && has(names[i]), part: names[i] || 'side' });
        const slab = R(X0, a, X1, b);
        pg.add(slabOf(P(n, slab)));
        if (i === 2) pg.userData.ground = cfg.ground;
      });
      add(glue, cfg.glue, { inset: 2.2 * mm });
      // bout fermé : pattes trapézoïdales et grand volet
      const endX = end < 0 ? X0 : X1;
      const dust = [[top, 0], [sideB, 1], [sideF, 3]].map(([n, i], j) => {
        const d = node(n, endX, n.hy);
        add(d, cfg.dust[j]);
        return d;
      });
      const flap = node(base, endX, cy);
      add(flap, cfg.flap, { art: has(cfg.endArt), part: 'side', inset: -0.45 * mm });
      // ouverture : bande de 2,5 mm sur la tranche du carton puis rabat de 30 mm à l'intérieur
      const openX = end < 0 ? X1 : X0;
      const midX = openX - end * 2.5;
      const wraps = strips.map(([n, a, b], i) => {
        const band = node(n, openX, n.hy);
        add(band, R(Math.min(openX, midX), a, Math.max(openX, midX), b));
        const inner = node(band, midX, n.hy);
        add(inner, cfg.wrap(a, b, i));
        return [band, inner];
      });
      // fond : dalle découpée (tenons), à plat sous le patron, puis présentée au bout fermé et enfoncée
      const cap = new THREE.Group();
      const plate = new THREE.Group();
      plate.position.y = (-EP / 2) * k;
      cap.add(plate);
      const cpts = cfg.cap.map(([x, y]) => [x * q, y * q]);
      const cg = panel(cpts, { only3d: true, noContour: true, part: 'lid' });
      cg.add(slabOf(cpts));
      plate.add(cg);
      root.add(cap);
      const size = Y[3] - Y[2];
      const flatPos = new THREE.Vector3(end * 90 * q * k, (EP / 2) * k, 205 * q * k);
      const inX = (endX - cx - end * 1) * q * k;
      const outPos = new THREE.Vector3(inX + end * 70 * q * k, (size / 2) * q * k, 0);
      const inPos = new THREE.Vector3(inX, (size / 2) * q * k, 0);

      const fold = (t) => {
        const st = (a, b, ang = HALF) => ang * phase(t, a, b);
        glue.g.rotation.x = st(0.02, 0.1);
        sideB.g.rotation.x = st(0.1, 0.32);
        top.g.rotation.x = st(0.14, 0.34);
        sideF.g.rotation.x = -st(0.1, 0.32);
        const u = phase(t, 0.34, 0.44);
        const v = phase(t, 0.44, 0.49);
        cap.position.lerpVectors(flatPos, outPos, u);
        cap.position.y += Math.sin(Math.PI * u) * 110 * q * k;
        cap.position.lerp(inPos, v);
        cap.rotation.z = end * HALF * u;
        dust.forEach((d) => (d.g.rotation.z = end * st(0.5, 0.57)));
        flap.g.rotation.z = end * st(0.57, 0.64);
        wraps.forEach(([band, inner]) => {
          band.g.rotation.z = -end * st(0.64, 0.69);
          inner.g.rotation.z = -end * st(0.69, 0.75);
        });
      };
      return { root, fold };
    }

    // fourreau (à gauche) : page « 面纸 » 396,7 × 384,8 ; fond 90 × 90
    const cap90 = [[2, 85.2], [22.5, 85.2], [22.5, 83.2], [67.5, 83.2], [67.5, 85.2], [88, 85.2], [88, 105.7], [90, 105.7], [90, 150.7], [88, 150.7], [88, 171.2], [67.5, 171.2], [67.5, 173.2], [22.5, 173.2], [22.5, 171.2], [2, 171.2], [2, 150.7], [0, 150.7], [0, 105.7], [2, 105.7]].map(([x, y]) => [x - 45, y - 128.2]);
    const OX = -16;
    const sleeve = body({
      X0: 89.6, X1: 364.2, Y: [98, 188.6, 279.2, 369.8, 459.8], end: -1, centerX: OX, ground: true, endArt: 'sideL',
      glue: [[89.6, 98], [93.7, 75], [360.1, 75], [364.2, 98]],
      dust: [
        [[89.6, 98], [89.5, 188.3], [69.6, 174.2], [69.6, 112.1]],
        [[89.5, 188.9], [89.1, 279.2], [87.3, 276.7], [69.6, 276.7], [69.6, 208.4]],
        [[89.2, 369.8], [89.6, 459.8], [69.6, 439.8], [69.6, 372.3], [87.3, 372.3]],
      ],
      flap: [[89.6, 279.2], [89.6, 369.8], [89.1, 369.8], [89.1, 369.3], [0, 369.3], [0, 279.7], [89.1, 279.7]],
      wrap: (a, b) => [[366.7, a], [368.7, a + 2], [396.7, a + 2], [396.7, b - 2], [368.7, b - 2], [366.7, b]],
      cap: cap90,
    });
    // tiroir-tube (à droite) : page « 面纸 » 420,7 × 360,8 ; fond 84 × 84
    const cap84 = [[2, 85.2], [21, 85.2], [21, 83.2], [63, 83.2], [63, 85.2], [82, 85.2], [82, 104.2], [84, 104.2], [84, 146.2], [82, 146.2], [82, 165.2], [63, 165.2], [63, 167.2], [21, 167.2], [21, 165.2], [2, 165.2], [2, 146.2], [0, 146.2], [0, 104.2], [2, 104.2]].map(([x, y]) => [x - 42, y - 125.2]);
    const IX = OX + 380;
    const drawer = body({
      X0: 32.5, X1: 337.1, Y: [98, 182.6, 267.2, 351.8, 435.8], end: 1, centerX: IX, ground: false, endArt: 'sideR',
      glue: [[32.5, 98], [36.6, 75], [333, 75], [337.1, 98]],
      dust: [
        [[337.1, 182.6], [337.1, 98], [357.1, 118], [357.1, 162.4]],
        [[337.1, 267.2], [337.1, 182.9], [357.1, 202.8], [357.1, 264.7], [339.4, 264.7]],
        [[337.1, 435.8], [337.1, 351.8], [339.4, 354.3], [357.1, 354.3], [357.1, 415.8]],
      ],
      flap: [[337.1, 267.2], [337.5, 267.7], [420.7, 267.7], [420.7, 351.3], [337.6, 351.3], [337.1, 351.8]],
      wrap: (a, b) => [[30, a], [30, b], [28, b - 2], [0, b - 2], [0, a + 2], [28, a + 2]],
      cap: cap84,
    });
    // dans le fourreau : au fond (OX − 137,3 + 2) + demi-longueur du tiroir ; il en dépasse de 32 mm
    const xEnd = OX - 137.3 + 2 + 152.3;

    // Comme la vidéo : les deux corps sont déjà montés, le pliage / dépliage n'est que l'insertion du tiroir (le patron à plat est sur le plan technique)
    function fold(t) {
      sleeve.fold(1);
      drawer.fold(1);
      drawer.root.position.x = (IX + (xEnd - IX) * phase(t, 0.05, 0.95)) * q * k;
      drawer.root.position.y = 3 * q * k; // à la hauteur du plancher du fourreau (2 mm de carton + jeu)
    }

    const res = finish(content, k, fold, Q_FLAT, [
      ['A', [(OX - 137) * q, 90 * q], [(OX + 169) * q, 90 * q], s.width],
      ['B', [(OX - 165) * q, -s.depth / 2], [(OX - 165) * q, s.depth / 2], s.depth],
      ['H', [(OX + 195) * q, 90 * q], [(OX + 195) * q + s.height, 90 * q], s.height],
    ], { pin: true, noFlip: true, lowLift: true, groundParts: ['ground'] });
    res.flatSize = null; // la vue de départ n'est pas un patron à plat : pas de « format à plat » affiché
    return res;
  }

  // ---------- Boîte coussin (150 × 44 × 113 mm), d'après deux rendus : deux faces bombées, plis de bout courbes, rabats rentrés ----------
  // Géométrie développable : chaque face est un arc de cylindre (le carton ne s'étire pas) ; le pli de bout est une courbe tracée dans un plan incliné,
  // si bien que le rabat rentré est exactement le reflet de la face dans ce plan.
  // Coffret livre à ruban (d'après des images, sans plan) : toujours monté, couvercle à rabat avant et nœud de satin
  function buildRibbonBox(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const B = 2.4; // épaisseur du carton de la couverture
    const k = SCENE_SIZE / Math.max(W, D, H);
    const content = new THREE.Group();
    const body = new THREE.Group();
    body.scale.setScalar(k);
    content.add(body);
    const cover = makeMaterial(drawFace(300, 300, s), s.finish);
    const innerBase = makeMaterial(drawFace(300, 300, { ...s, color: '#f1efea' }), s.finish);
    const printed = art.length ? makeMaterial(drawFace(W, D, s, { art: true }), s.finish) : cover;
    const lift = (mat, v) => {
      const m = mat.clone();
      m.emissive = new THREE.Color(0xffffff);
      m.emissiveMap = m.map;
      m.emissiveIntensity = v;
      return m;
    };
    const rim = lift(cover, 0.34);
    const inner = lift(innerBase, 0.4);
    const under = lift(cover, 0.22);
    const shade = makeMaterial(drawFace(300, 300, { ...s, color: '#d6d5d1' }), s.finish);
    const box = (x0, x1, y0, y1, z0, z1, mat) => {
      // ordre des faces : +x, −x, +y, −y, +z, −z (les bouts et le dessous de la couverture sont plus clairs)
      const faces = mat === cover ? [rim, rim, cover, under, cover, cover] : mat;
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), faces);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      m.userData.noCast = true; // référence sans ombre portée
      body.add(m);
    };
    const x = W / 2;
    const z = D / 2;
    const seam = H * 0.45; // bas du rabat avant
    const zr = z + 2.6; // nu du rabat : le dessus le recouvre, le liseré tourne l'angle d'un seul tenant
    const G = 1.2; // jour sous le dessus
    const slot = lift(shade, 0.22); // jours étroits, gris clair comme sur la référence
    box(-x, x, 0, B, -z, z, cover); // fond
    box(-x, x, H - B, H, -z, zr, [rim, rim, printed, cover, cover, cover]); // dessus imprimé
    box(-x, x, B, H - B, -z, -z + B, cover); // dos
    box(-x, x, seam, H - B, z + 0.4, zr, cover); // rabat aimanté, chant visible jusqu'à la couture
    box(-x + 2, x - 2, seam, H - B, z, z + 0.4, cover);
    box(-x + 2, x - 2, B, seam, z - B, z - 0.6, cover); // face avant du plateau
    // côtés du plateau
    box(-x + 3, x - 3, B, H - B, -z + B, z - B, slot); // fond du jour
    box(-x + 1.5, x - 1.5, B, H - B - G, -z + B + G, z - 3, inner);
    // bout du côté du ruban : un fin liseré détaché sous le dessus, entre deux jours
    [-1, 1].forEach((sx) => {
      const [x0, x1] = sx < 0 ? [-x, -x + 2] : [x - 2, x];
      const [g0, g1] = sx < 0 ? [-x + 0.8, -x + 2] : [x - 2, x - 0.8];
      box(x0, x1, B, H - B - G, z - 2.4, z, cover); // liseré
      box(g0, g1, B, H - B, z, z + 0.4, slot); // jour côté rabat
      box(g0, g1, B, H - B, z - 3, z - 2.4, slot); // jour côté plateau
    });

    const rep = document.createElement('canvas');
    rep.width = rep.height = 64;
    const rc = rep.getContext('2d');
    for (let i = 0; i < 64; i++) {
      rc.fillStyle = i % 8 < 4 ? '#ffffff' : '#000000';
      rc.fillRect(i, 0, 1, 64);
    }
    const grain = new THREE.CanvasTexture(rep);
    grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
    grain.anisotropy = 8;
    const satin = new THREE.MeshStandardMaterial({ color: 0xe9e9e8, roughness: 0.32, metalness: 0.08, emissive: 0x858585, bumpMap: grain, bumpScale: 0.12, vertexColors: true, side: THREE.DoubleSide });
    // ruban : ligne médiane + direction de la largeur en chaque point de passage
    const V = (a) => new THREE.Vector3(...a);
    const ribbon = (pts, slant = 0, gather = () => 0) => {
      const path = new THREE.CatmullRomCurve3(pts.map((p) => V([p[0], p[1], p[2] + 3.2])), false, 'centripetal'); // devant le nu du rabat
      const wide = new THREE.CatmullRomCurve3(pts.map((p) => V(p[3]).normalize().multiplyScalar(p[4])), false, 'centripetal');
      const N = 96;
      const M = 12; // découpes en largeur
      const pos = [];
      const uv = [];
      const col = [];
      const length = path.getLength();
      const index = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        // paramètre « par point de passage » : la largeur suit les mêmes repères que la ligne médiane
        const c = path.getPoint(u);
        const w = wide.getPoint(u);
        const t = path.getTangent(u);
        const len = w.length();
        w.addScaledVector(t, -w.dot(t)).setLength(len / 2);
        const n = new THREE.Vector3().crossVectors(t, w).normalize();
        if (n.z < 0) n.negate();
        const g = gather(u);
        for (let j = 0; j <= M; j++) {
          const v = j / M;
          const wave = Math.cos(v * Math.PI * 4);
          const p = c.clone().addScaledVector(w, 1 - 2 * v).addScaledVector(n, g * wave);
          if (i === N && slant) p.addScaledVector(t, slant * (1 - v)); // bout coupé en biais
          pos.push(p.x, p.y, p.z);
          uv.push((u * length) / 8, v);
          const tone = 1 - Math.min(1, g / 1.6) * 0.45 * (0.5 - 0.5 * wave);
          col.push(tone, tone, tone);
          if (i < N && j < M) {
            const q = i * (M + 1) + j;
            index.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1);
          }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(index);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, satin);
      m.userData.noCast = true;
      body.add(m);
    };
    const ky = H / 80;
    const y = (v) => v * ky;
    const up = [0, 1, 0];
    // d : millimètres devant la face (ribbon() avance déjà de 3,2 mm)
    const at = (px, py, d, w, width) => [px, y(py), z + d - 3.2, w, width];
    const tilt = [0, 1, -0.15];
    // tracés recoupés sur deux vues de référence (face et bout)
    const pinch = (u) => 1.35 * Math.max(0, 1 - Math.min(u, 1 - u) / 0.22);
    // boucles : brin avant puis brin arrière, pincées au centre
    ribbon([at(-4, 49, 15, up, 9), at(-12, 50.5, 22, up, 13), at(-26, 53, 31, up, 23), at(-46, 56, 38, up, 26), at(-69, 57.5, 30, up, 27), at(-66, 58, 11, up, 27), at(-32, 56, 7, tilt, 20), at(-4, 49, 8, up, 8)], 0, pinch);
    ribbon([at(4, 49, 15, up, 9), at(12, 51, 22, up, 13), at(24, 54, 31, up, 22), at(43, 58, 39, up, 27), at(62, 60, 37, up, 27), at(65, 61, 12, up, 27), at(32, 57, 7, tilt, 20), at(4, 49, 8, up, 8)], 0, pinch);
    // pans : ils avancent d'environ 10 cm et finissent à plat au sol
    ribbon([at(-6, 45, 15, [1, 0, 0], 10), at(-18, 35, 14, [1, -0.5, 0], 14), at(-35, 19, 22, [1, -0.8, 0], 20), at(-46, 8, 33, [1, -0.3, 0.4], 18), at(-46, 4, 51, [1, 0, 0.3], 18), at(-36, 1, 72, [1, 0, -0.5], 19), at(-18, -2, 90, [0.8, 0, -0.8], 20), at(4, -3, 105, [0.5, 0, -1], 7)], 11);
    ribbon([at(4, 52, 18, [0.3, 1, 0], 4), at(16, 51.5, 36, [0.45, 0.9, 0], 7), at(29, 43, 43, [0.5, 0.8, 0.3], 14), at(40, 29, 38, [0.5, 0.65, 0.6], 25), at(48, 15, 41, [0.5, 0.45, 0.75], 23), at(59, 7, 52, [0.45, 0.3, 0.84], 18), at(68, 2, 66, [0.05, 0.1, 1], 14), at(85, -1, 77, [-0.4, 0, 0.92], 16), at(116, -3, 85, [-0.25, 0, 0.97], 5)], 10);
    // petite boucle sous le nœud : une face et deux joues, coins du bas rabattus
    ribbon([at(0.5, 46, 13, [1, 0, 0], 12), at(0.5, 37, 14, [1, 0, 0], 12), at(0.5, 31.5, 13, [1, 0, 0], 12), at(0.5, 31, 7, [1, 0, 0], 12)]);
    [-1, 1].forEach((sx) => {
      ribbon([at(0.5 + sx * 7, 45, 11, [1, 0, sx * -0.55], 6), at(0.5 + sx * 9, 37, 11.5, [1, 0, sx * -0.55], 7), at(0.5 + sx * 8.6, 32.5, 11, [1, 0, sx * -0.55], 6.6), at(0.5 + sx * 6, 31.2, 10, [1, 0, sx * -0.55], 3)]);
    });
    // bandeau qui serre le nœud
    ribbon([at(0.6, 56, 11, [1, 0.08, 0], 9.5), at(0.5, 54.5, 23, [1, 0.08, 0], 11), at(0, 49, 24.5, [1, 0.08, 0], 9.6), at(-0.4, 43.5, 22, [1, 0.08, 0], 11.2), at(-0.5, 41.5, 11, [1, 0.08, 0], 10)]);

    function fold() {} // modèle sans pliage
    const zb = z + 110;
    const xr = x + 26;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-x, zb], [x, zb], W],
      ['H', [xr, 0], [xr, H], H],
      ['B', [xr, -z], [xr, z], D],
    ]);
  }

  function buildPillow(s, art) {
    const L = s.width;
    const T = s.depth; // épaisseur au milieu (2 × la flèche)
    const C = s.height; // hauteur de la boîte montée (corde de l'arc)
    const h = T / 2;
    const th1 = 2 * Math.atan((2 * h) / C); // demi-angle de l'arc
    const S = (C * th1) / Math.sin(th1); // largeur développée d'une face
    const a = Math.min(0.75, (0.3 * L) / h); // pente du plan du pli de bout
    const beta = Math.max(0, (1 + a * a) / (2 * a * a) - 1); // longueur des rabats : les deux se rejoignent au milieu
    const psi = Math.atan2((-2 * a) / (1 + a * a), 1 - 2 / (1 + a * a));
    const TAB = 12;
    const k = SCENE_SIZE / Math.max(L, C, 2 * T);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const { insideMat, plainMat } = plainMaterials(s);
    const outMat = plainMat.clone();
    outMat.side = THREE.FrontSide;
    const inMat = insideMat.clone();
    inMat.side = THREE.BackSide;

    // rabats rentrés : éclaircis (comme sur le rendu) pour que les deux moitiés qui ferment le bout se lisent comme une seule surface blanche
    const flapMats = [0, 1].map(() => {
      const m = outMat.clone();
      m.emissive = new THREE.Color(0xffffff);
      m.emissiveMap = m.map;
      m.emissiveIntensity = 0;
      const b = m.clone(); // même teinte sur l'envers
      b.side = THREE.BackSide;
      m.userData.back = b;
      return m;
    });
    const radius = (th) => S / (2 * th);
    const bulge = (v, th) => radius(th) * (Math.cos(th * ((2 * v) / S - 1)) - Math.cos(th));
    const chordAt = (v, th) => radius(th) * (Math.sin(th * ((2 * v) / S - 1)) + Math.sin(th)); // distance au pli le long de la corde, de 0 à C
    const chord = (th) => 2 * radius(th) * Math.sin(th);
    const cut = (v) => a * bulge(v, th1); // retrait du pli de bout (propriété du patron à plat)

    const grids = [];
    // flip : le paramètre « j » descend vers −z à plat (normale extérieure conservée)
    const grid = (nu, nv, flip, mat, at, uvOf, soft) => {
      const geo = new THREE.BufferGeometry();
      const n = (nu + 1) * (nv + 1);
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const uv = new Float32Array(n * 2);
      const index = [];
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const p = j * (nu + 1) + i;
          if (uvOf) uv.set(uvOf(i / nu, j / nv), p * 2);
          if (i < nu && j < nv) {
            const q = [p, p + 1, p + nu + 1, p + 1, p + nu + 2, p + nu + 1];
            if (flip) index.push(q[0], q[2], q[1], q[3], q[5], q[4]);
            else index.push(...q);
          }
        }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(index);
      const g = new THREE.Group();
      [mat, soft ? mat.userData.back : inMat].forEach((m) => {
        const mesh = new THREE.Mesh(geo, m);
        mesh.userData.noCast = true;
        g.add(mesh);
      });
      content.add(g);
      grids.push((state) => {
        const pos = geo.attributes.position;
        for (let j = 0; j <= nv; j++)
          for (let i = 0; i <= nu; i++) {
            const [x, y, z] = at(i / nu, j / nv, state);
            pos.setXYZ(j * (nu + 1) + i, x * k, y * k, z * k);
          }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
        // rabats de bout : normale sans la composante d'épaisseur, pour que les deux moitiés prennent la même lumière (aucune arête au milieu)
        const k0 = soft ? soft(state) : 0;
        if (k0 > 0) {
          const nor = geo.attributes.normal;
          const v = new THREE.Vector3();
          for (let q = 0; q < nor.count; q++) {
            v.fromBufferAttribute(nor, q);
            v.y *= 1 - k0;
            v.normalize();
            nor.setXYZ(q, v.x, v.y, v.z);
          }
          nor.needsUpdate = true;
        }
        geo.computeBoundingBox();
        geo.computeBoundingSphere();
      });
    };
    const printed = (name) => {
      if (!has(name)) return outMat;
      const m = makeMaterial(drawFace(L, S, s, { art: true }), s.finish);
      m.side = THREE.FrontSide;
      return m;
    };

    // face arrière (fixe, bord bas immobile) puis face avant, articulée sur son bord haut
    const back = (x, v, st, n = 0) => [x, -(bulge(v, st.th) + n), S / 2 - chord(st.th) + chordAt(v, st.th)];
    const onFront = (x, d, n, st) => {
      const hz = S / 2 - chord(st.th);
      const c = Math.cos(st.alpha);
      const sn = Math.sin(st.alpha);
      return [x, d * sn + n * c + ((0.4 * st.alpha) / Math.PI) * (1 - st.th / th1), hz - d * c];
    };
    const front = (x, v, st, n = 0) => onFront(x, chordAt(v, st.th), -(bulge(v, st.th) + n), st);
    const NV = 48;
    [[back, 'back', false], [front, 'front', true]].forEach(([face, name, flip]) => {
      const x = (u, v) => (2 * u - 1) * (L / 2 - cut(v * S));
      grid(12, NV, flip, printed(name), (u, v, st) => face(x(u, v), v * S, st), (u, v) => {
        const px = x(u, v) / L + 0.5;
        return name === 'front' ? [px, 1 - v] : [1 - px, 1 - v];
      });
      // rabats de bout : phi = 0 dans le prolongement de la face, 1 = rentrés (reflet dans le plan du pli)
      [1, -1].forEach((side) => {
        grid(8, NV, flip, flapMats[name === 'back' ? 0 : 1], (u, v, st) => {
          const vv = v * S;
          const c = cut(vv);
          const uu = side > 0 ? u : 1 - u;
          const phi = name === 'back' ? st.phiB : st.phiF;
          const e = uu * ((1 + beta) * c + 1.2 * phi * Math.min(1, c)); // 1,2 mm de recouvrement : pas de fente entre les deux rabats
          const ang = psi * phi;
          return face(side * (L / 2 - c + e * Math.cos(ang)), vv, st, e * Math.sin(ang));
        }, null, (st) => (name === 'back' ? st.phiB : st.phiF));
      });
    });
    // patte de collage au bord libre de la face avant : repliée à l'intérieur avant que la face ne se rabatte
    grid(2, 8, true, outMat, (u, v, st) => {
      const t = v * TAB;
      const x = (2 * u - 1) * (L / 2 - 6 * v);
      const lift = (0.3 * st.beta) / Math.PI;
      if (st.th > 0.001) return onFront(x, chordAt(S - t, st.th), -bulge(S - t, st.th) + lift, st);
      return onFront(x, S - t * Math.cos(st.beta), t * Math.sin(st.beta) + lift, st);
    });

    // patron 2D : coupes et plis (visibles à plat seulement)
    const die = new THREE.Group();
    content.add(die);
    const draw = (pts, fold) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x * k, 0.3 * k, z * k))), fold ? foldMat : cutMat);
      if (fold) l.computeLineDistances();
      die.add(l);
    };
    const rows = Array.from({ length: NV + 1 }, (_, j) => (j / NV) * S);
    [(v) => -S / 2 + v, (v) => -S / 2 - v].forEach((zOf) => {
      [1, -1].forEach((side) => {
        draw(rows.map((v) => [side * (L / 2 - cut(v)), zOf(v)]), true);
        draw(rows.map((v) => [side * (L / 2 + beta * cut(v)), zOf(v)]), false);
      });
    });
    draw([[-L / 2, -S / 2], [L / 2, -S / 2]], true); // pli entre les deux faces
    draw([[-L / 2, -1.5 * S], [L / 2, -1.5 * S]], true); // pli de la patte
    draw([[-L / 2, -1.5 * S], [-L / 2 + 6, -1.5 * S - TAB], [L / 2 - 6, -1.5 * S - TAB], [L / 2, -1.5 * S]], false);
    draw([[-L / 2, S / 2], [L / 2, S / 2]], false); // bord bas de la face arrière

    function fold(t) {
      const st = {
        beta: Math.PI * phase(t, 0.03, 0.15),
        alpha: Math.PI * phase(t, 0.17, 0.46),
        th: Math.max(1e-4, th1 * phase(t, 0.5, 0.72)),
        phiB: phase(t, 0.74, 0.88),
        phiF: phase(t, 0.82, 0.96),
      };
      grids.forEach((f) => f(st));
      [st.phiB, st.phiF].forEach((phi, i) => {
        flapMats[i].emissiveIntensity = flapMats[i].userData.back.emissiveIntensity = 0.42 * phi;
      });
      die.visible = t < 0.001;
    }

    const zb = S / 2 + 16;
    const xr = L / 2 + 26;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-L / 2, zb], [L / 2, zb], L],
      ['H', [xr, S / 2 - C], [xr, S / 2], C],
      ['B', [xr, zb], [xr + T, zb], T],
    ]);
  }

  // ---------- Coffret à couvercle rentrant (modèle 15130001, PDF source et vidéo) : carton blanc 0,5 mm ----------
  // Fond 103 × 107 mm, hauteur 73 mm ; flancs à double paroi (languettes dans les fentes du fond) qui pincent les ailes arrondies
  // de la paroi avant et les pattes de la paroi arrière ; couvercle à rabats et volet avant à encoche pour le doigt.
  function buildInsertLid(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qx = W / 103;
    const qy = D / 107;
    const fh = H / 73;
    const k = SCENE_SIZE / Math.max(W, D, H + D);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const CUT0 = [[110.3,72.3],[105.83,71.57],[101.75,69.39],[98.8,66.29],[96.85,62.2],[96.3,57.95],[96.87,50.22],[98.21,43.33],[100.31,36.67],[102.83,30.95],[106.47,24.7],[109.94,20.05],[114.56,15.12],[119.16,11.23],[124.7,7.59],[130.91,4.58],[136.48,2.71],[142.52,1.47],[149.3,1],[149.3,0],[251.7,0],[251.7,1],[258.48,1.47],[265.78,3.07],[274.56,6.64],[279.39,9.5],[283.93,12.89],[288.59,17.26],[292.12,21.38],[297.37,29.42],[301.51,38.97],[303.81,48.14],[304.7,58.64],[304.4,61.2],[303.57,63.82],[302.15,66.36],[300.48,68.32],[296.22,71.17],[293.6,72],[290.7,72.3],[325,72.3],[326.5,72.8],[398.75,72.8],[398.75,104.9],[401,105.4],[401,146.4],[398.75,146.9],[398.75,179],[326.5,179],[325,179.5],[305.2,179.5],[305.2,252.8],[304.5,252.8],[304.5,411.8],[208,411.8],[207.5,409.1],[205.87,406.56],[203.54,404.94],[200.68,404.3],[197.67,404.85],[195.26,406.43],[193.62,408.8],[193,411.8],[96.5,411.8],[96.5,252.8],[95.8,252.8],[95.8,179.5],[76,179.5],[74.5,179],[2.25,179],[2.25,146.9],[0,146.4],[0,105.4],[2.25,104.9],[2.25,72.8],[74.5,72.8],[76,72.3],[110.3,72.3]];
    const CUTS = [[[148.3,360.3],[148,360.5],[96.5,360.5]],[[252.7,360.3],[253,360.5],[304.5,360.5]],[[149.3,252.8],[95.8,252.8]],[[251.7,252.8],[305.2,252.8]],[[251.7,179.3],[252,179.5],[305.2,179.5]],[[149.3,179.3],[149,179.5],[95.8,179.5]],[[149.3,72.5],[149,72.3],[110.3,72.3]],[[251.7,72.5],[252,72.3],[290.7,72.3]],[[252,104.9],[250.5,105.4],[250.5,146.4],[252,146.9]],[[149,146.9],[150.5,146.4],[150.5,105.4],[149,104.9]],[[149,104.9],[150.5,105.4],[150.5,146.4],[149,146.9]],[[252,146.9],[250.5,146.4],[250.5,105.4],[252,104.9]],[[2.25,146.9],[0,146.4],[0,105.4],[2.25,104.9]],[[398.75,146.9],[401,146.4],[401,105.4],[398.75,104.9]]];
    const FOLDS = [[149.3,72.5,251.7,72.5],[149.3,1,149.3,72.5],[251.7,1,251.7,72.5],[76,72.3,76,179.5],[325,72.3,325,179.5],[149.3,179.3,149.3,252.8],[251.7,179.3,251.7,252.8],[149.3,179.3,251.7,179.3],[149.3,252.8,251.7,252.8],[253,252.8,253,360.5],[148,252.8,148,360.5],[148.3,360.3,252.7,360.3],[148.3,360.3,148.3,411.8],[252,72.3,252,104.9],[252,146.9,252,179.5],[149,146.9,149,179.5],[149,72.3,149,104.9],[252.7,360.3,252.7,411.8]];
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [(X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const EP = 0.5;
    const slabOf = makeSlabber(s, k, EP);
    const L1 = (EP * k) / 0.006; // une épaisseur, en unités d'« inset »
    const shifted = new Map();
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { only3d: true, noContour: true, ...o });
      pg.add(slabOf(P(n, pts)));
      n.g.add(pg);
      if (o.inset) shifted.set(n, o.inset);
      return pg;
    };
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

    const fl = { g: content, hx: 200.5, hy: 125.9, sx: qx, sz: qy };
    const A = node(fl, 200.5, 72.3, qx, fh); // paroi avant (haut du PDF)
    const B = node(fl, 200.5, 179.5, qx, fh); // paroi arrière, qui porte le couvercle
    const Lid = node(B, 200.5, 252.8, qx, qy);
    const Tk = node(Lid, 200.5, 360.4, qx, fh); // volet avant à encoche
    const SL = node(fl, 149, 125.9, fh, qy);
    const SR = node(fl, 252, 125.9, fh, qy);
    const OL = node(SL, 76, 125.9, fh, qy);
    const OR = node(SR, 325, 125.9, fh, qy);
    const WL = node(A, 149.3, 72.3, qy, fh);
    const WR = node(A, 251.7, 72.3, qy, fh);
    const FL = node(B, 149.3, 179.5, qy, fh);
    const FR = node(B, 251.7, 179.5, qy, fh);
    const DL = node(Lid, 148, 252.8, fh, qy);
    const DR = node(Lid, 253, 252.8, fh, qy);
    const TL = node(Tk, 148.3, 360.4, qy, fh);
    const TR = node(Tk, 252.7, 360.4, qy, fh);

    add(fl, [[149, 72.3], [252, 72.3], [252, 104.9], [250.5, 105.4], [250.5, 146.4], [252, 146.9], [252, 179.5], [149, 179.5], [149, 146.9], [150.5, 146.4], [150.5, 105.4], [149, 104.9]], { part: 'front' }).userData.ground = true;
    add(A, R(149.3, 0, 251.7, 72.3), { art: has('front'), part: 'front' });
    add(B, R(149.3, 179.5, 251.7, 252.8), { art: has('back'), part: 'back' });
    add(Lid, R(148, 252.8, 253, 360.4), { part: 'lid' });
    add(Tk, [[148.3, 360.4], [252.7, 360.4], [252.7, 411.8], ...[[208,411.8],[207.5,409.1],[205.87,406.56],[203.54,404.94],[200.68,404.3],[197.67,404.85],[195.26,406.43],[193.62,408.8],[193,411.8]], [148.3, 411.8]], { part: 'lid', inset: -L1 });
    add(SL, R(76, 72.3, 149, 179.5), { art: has('sideL'), up: '-x', part: 'side' });
    add(SR, R(252, 72.3, 325, 179.5), { art: has('sideR'), up: '+x', part: 'side' });
    add(OL, [[76, 72.8], [2.25, 72.8], [2.25, 104.9], [0, 105.4], [0, 146.4], [2.25, 146.9], [2.25, 179], [76, 179]], { part: 'lid', inset: -3.4 * L1 });
    add(OR, [[325, 72.8], [398.75, 72.8], [398.75, 104.9], [401, 105.4], [401, 146.4], [398.75, 146.9], [398.75, 179], [325, 179]], { part: 'lid', inset: -3.4 * L1 });
    add(WL, [[110.3,72.3],[105.83,71.57],[101.75,69.39],[98.8,66.29],[96.85,62.2],[96.3,57.95],[96.87,50.22],[98.21,43.33],[100.31,36.67],[102.83,30.95],[106.47,24.7],[109.94,20.05],[114.56,15.12],[119.16,11.23],[124.7,7.59],[130.91,4.58],[136.48,2.71],[142.52,1.47],[149.3,1],[149.3,72.3]], { part: 'lid', inset: 0.6 * L1 });
    add(WR, [[251.7,72.3],[251.7,1],[258.48,1.47],[265.78,3.07],[274.56,6.64],[279.39,9.5],[283.93,12.89],[288.59,17.26],[292.12,21.38],[297.37,29.42],[301.51,38.97],[303.81,48.14],[304.7,58.64],[304.4,61.2],[303.57,63.82],[302.15,66.36],[300.48,68.32],[296.22,71.17],[293.6,72],[290.7,72.3]], { part: 'lid', inset: 0.6 * L1 });
    add(FL, [[149.3, 179.5], [95.8, 179.5], [95.8, 252.8], [149.3, 252.8]], { part: 'lid', inset: 0.6 * L1 });
    add(FR, [[251.7, 179.5], [305.2, 179.5], [305.2, 252.8], [251.7, 252.8]], { part: 'lid', inset: 0.6 * L1 });
    add(DL, R(96.5, 252.8, 148, 360.4), { part: 'lid', inset: -L1 });
    add(DR, R(253, 252.8, 304.5, 360.4), { part: 'lid', inset: -L1 });
    add(TL, R(96.5, 360.4, 148.3, 411.8), { part: 'lid' });
    add(TR, R(252.7, 360.4, 304.5, 411.8), { part: 'lid' });

    // chant des flancs doublés : le pli entre le flanc et sa doublure (écartés de 1,7 mm) est un bandeau blanc plein, il tourne avec la doublure
    const crestMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, emissive: 0x333333 });
    [[OL, -1], [OR, 1]].forEach(([n, side]) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.6 * k, 3.4 * EP * k, (179 - 72.8) * qy * k), crestMat);
      band.position.set(side * 0.3 * k, -1.7 * EP * k, 0);
      band.userData.only3d = true;
      band.userData.noCast = true;
      n.g.add(band);
    });

    // Patron 2D : coupes et plis du PDF, chaque tracé suivant la pièce qui le porte.
    const ownerOf = makeOwner(polys);
    const cutRun = (pts) => {
      let run = null;
      const flush = () => {
        if (!run || run.pts.length < 2) return;
        const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P(run.n, run.pts).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat);
        l.userData.innerContour = true;
        run.n.g.add(l);
      };
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4)); // le contour passe d'une pièce à l'autre
        for (let j = 0; j < m; j++) {
          const a = [x0 + ((x1 - x0) * j) / m, y0 + ((y1 - y0) * j) / m];
          const b = [x0 + ((x1 - x0) * (j + 1)) / m, y0 + ((y1 - y0) * (j + 1)) / m];
          const n = ownerOf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
          if (!run || run.n !== n) {
            flush();
            run = { n, pts: [a] };
          }
          run.pts.push(b);
        }
      }
      flush();
    };
    [CUT0, ...CUTS].forEach(cutRun);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    shifted.forEach((ins, nd) => nd.g.children.forEach((o) => o.isLine && (o.position.y += ins * 0.006)));

    function fold(u) {
      // la paroi 7 se rabaisse et se relève lentement (1,45 s chaque fois) sans changer la vitesse des autres étapes (durée totale 12 s)
      const t = u < 8.2 / 12 ? u * 1.2 : u < 11.1 / 12 ? 0.82 + ((u - 8.2 / 12) * 1.2) / 2.9 : 0.92 + ((u - 11.1 / 12) * 0.96) / 0.9;
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre du schéma numéroté de l'utilisateur (11 = fond, fixe) : 1 pattes du volet, 2 volet, 3 rabats du couvercle,
      // 4 pattes arrière, 5 ailes avant, 6 flancs, 7 paroi avant, 8 paroi arrière, 9 doublures des flancs, 10 couvercle
      TL.g.rotation.z = -step(0, 0.08); // 1
      TR.g.rotation.z = step(0, 0.08);
      Tk.g.rotation.x = -step(0.09, 0.17); // 2
      DL.g.rotation.z = -step(0.18, 0.27); // 3
      DR.g.rotation.z = step(0.18, 0.27);
      FL.g.rotation.z = -step(0.28, 0.36); // 4
      FR.g.rotation.z = step(0.28, 0.36);
      WL.g.rotation.z = -step(0.37, 0.45); // 5
      WR.g.rotation.z = step(0.37, 0.45);
      SL.g.rotation.z = -step(0.46, 0.55); // 6
      SR.g.rotation.z = step(0.46, 0.55);
      A.g.rotation.x = step(0.56, 0.64) - step(0.82, 0.87) + step(0.87, 0.92); // 7 : relevée, puis reposée et relevée après les doublures (comme la vidéo)
      B.g.rotation.x = -step(0.65, 0.72); // 8
      OL.g.rotation.z = -step(0.73, 0.81, Math.PI); // 9
      OR.g.rotation.z = step(0.73, 0.81, Math.PI);
      // repliées, les doublures (76 mm languette comprise) s'arrêtent dans le fond (73 mm) : rien ne ressort dessous
      OL.g.scale.x = OR.g.scale.x = 1 - (3 / 76) * phase(t, 0.73, 0.81);
      Lid.g.rotation.x = -step(0.92, 1); // 10
    }

    const yDim = -(125.9 * qy + 30);
    const res = finish(content, k, fold, Q_FLAT, [
      ['A', [-W / 2, yDim], [W / 2, yDim], W],
      ['B', [200.5 * qx + 30, -D / 2], [200.5 * qx + 30, D / 2], D],
      ['H', [W / 2 + 10, yDim], [W / 2 + 10 + H, yDim], H],
    ], { pin: true, noFlip: true, lowLift: true, groundParts: ['ground'] });
    res.group.rotation.y = Math.PI;
    return res;
  }

  // ---------- Bac ouvert à flancs inclinés (modèle 171002, PDF source et vidéos) : carton ondulé E, 1,5 mm ----------
  // Fond 202 × 312 mm ; deux flancs inclinés (101 mm au fond du bac, 49,5 mm à l'avant) ; deux parois d'extrémité à double épaisseur
  // (paroi + rabat replié, dents glissées dans les fentes du fond) ; quatre pattes d'angle qui se replient contre les parois d'extrémité.
  // Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation (les dents ne passent pas dans les fentes).
  function buildBin(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qx = W / 202;
    const qy = D / 312;
    const fh = H / 101;
    const k = SCENE_SIZE / Math.max(W, D, 2 * H + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // pas de retournement du patron : x et y gardent l'orientation du PDF, le bac se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    // carton de 0,8 mm : chaque pièce est une dalle épaissie vers l'intérieur
    const EP = 0.8;
    const slabOf = makeSlabber(s, k, EP);
    const L1 = (EP * k) / 0.006; // une épaisseur, en unités d'« inset » : les couches repliées se touchent
    const TABT = ((EP - 1.5 * qy) * k) / 0.006; // pattes d'angle : charnière en retrait de la paroi (1,5 mm devant, 0,8 mm derrière), elles se collent contre elle
    const TABB = ((EP - 0.8 * qy) * k) / 0.006;
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { only3d: true, noContour: true, ...o });
      pg.add(slabOf(P(n, pts)));
      n.g.add(pg);
    };
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT0 = [[101,57.5],[102.5,52.5],[102.5,3.75],[142.5,3.75],[144,0],[180,0],[181.5,3.75],[222.5,3.75],[224,0],[260,0],[261.5,3.75],[301.5,3.75],[301.5,52.5],[303,57.5],[303,108.5],[303.01,108.65],[303.03,108.79],[303.06,108.94],[303.11,109.07],[303.18,109.21],[303.25,109.33],[303.34,109.45],[303.44,109.56],[303.55,109.66],[303.67,109.75],[303.79,109.82],[303.93,109.89],[304.06,109.94],[304.21,109.97],[304.35,109.99],[304.5,110],[304.65,109.99],[304.79,109.97],[304.94,109.94],[305.07,109.89],[305.21,109.82],[305.33,109.75],[305.45,109.66],[305.56,109.56],[305.66,109.45],[305.75,109.33],[305.82,109.21],[305.89,109.07],[305.94,108.94],[305.97,108.79],[305.99,108.65],[306,108.5],[306,107],[306,29],[352.5,29],[352.5,108.5],[354,110],[404,264],[404,419],[402.5,420.5],[402.5,500],[306,500],[306,422],[306,420.5],[305.99,420.35],[305.97,420.21],[305.94,420.06],[305.89,419.93],[305.82,419.79],[305.75,419.67],[305.66,419.55],[305.56,419.44],[305.45,419.34],[305.33,419.25],[305.21,419.18],[305.07,419.11],[304.94,419.06],[304.79,419.03],[304.65,419.01],[304.5,419],[304.35,419.01],[304.21,419.03],[304.06,419.06],[303.93,419.11],[303.79,419.18],[303.67,419.25],[303.55,419.34],[303.44,419.44],[303.34,419.55],[303.25,419.67],[303.18,419.79],[303.11,419.93],[303.06,420.06],[303.03,420.21],[303.01,420.35],[303,420.5],[303,521.5],[301.5,526.5],[301.5,625.25],[261.5,625.25],[260,629],[224,629],[222.5,625.25],[181.5,625.25],[180,629],[144,629],[142.5,625.25],[102.5,625.25],[102.5,526.5],[101,521.5],[101,420.5],[100.99,420.35],[100.97,420.21],[100.94,420.06],[100.89,419.93],[100.82,419.79],[100.75,419.67],[100.66,419.55],[100.56,419.44],[100.45,419.34],[100.33,419.25],[100.21,419.18],[100.07,419.11],[99.94,419.06],[99.79,419.03],[99.65,419.01],[99.5,419],[99.35,419.01],[99.21,419.03],[99.06,419.06],[98.93,419.11],[98.79,419.18],[98.67,419.25],[98.55,419.34],[98.44,419.44],[98.34,419.55],[98.25,419.67],[98.18,419.79],[98.11,419.93],[98.06,420.06],[98.03,420.21],[98.01,420.35],[98,420.5],[98,422],[98,500],[1.5,500],[1.5,420.5],[0,419],[0,264],[50,110],[51.5,108.5],[51.5,29],[98,29],[98,107],[98,108.5],[98.01,108.65],[98.03,108.79],[98.06,108.94],[98.11,109.07],[98.18,109.21],[98.25,109.33],[98.34,109.45],[98.44,109.56],[98.55,109.66],[98.67,109.75],[98.79,109.82],[98.93,109.89],[99.06,109.94],[99.21,109.97],[99.35,109.99],[99.5,110],[99.65,109.99],[99.79,109.97],[99.94,109.94],[100.07,109.89],[100.21,109.82],[100.33,109.75],[100.45,109.66],[100.56,109.56],[100.66,109.45],[100.75,109.33],[100.82,109.21],[100.89,109.07],[100.94,108.94],[100.97,108.79],[100.99,108.65],[101,108.5],[101,57.5]];
    const CUT1 = [[144.5,108.5],[179.5,108.5],[179.75,108.51],[179.99,108.55],[180.23,108.61],[180.46,108.69],[180.68,108.79],[180.89,108.92],[181.08,109.07],[181.27,109.23],[181.43,109.42],[181.58,109.61],[181.71,109.82],[181.81,110.04],[181.89,110.27],[181.95,110.51],[181.99,110.75],[182,111],[182,111],[181.99,111.25],[181.95,111.49],[181.89,111.73],[181.81,111.96],[181.71,112.18],[181.58,112.39],[181.43,112.58],[181.27,112.77],[181.08,112.93],[180.89,113.08],[180.68,113.21],[180.46,113.31],[180.23,113.39],[179.99,113.45],[179.75,113.49],[179.5,113.5],[144.5,113.5],[144.25,113.49],[144.01,113.45],[143.77,113.39],[143.54,113.31],[143.32,113.21],[143.11,113.08],[142.92,112.93],[142.73,112.77],[142.57,112.58],[142.42,112.39],[142.29,112.18],[142.19,111.96],[142.11,111.73],[142.05,111.49],[142.01,111.25],[142,111],[142,111],[142.01,110.75],[142.05,110.51],[142.11,110.27],[142.19,110.04],[142.29,109.82],[142.42,109.61],[142.57,109.42],[142.73,109.23],[142.92,109.07],[143.11,108.92],[143.32,108.79],[143.54,108.69],[143.77,108.61],[144.01,108.55],[144.25,108.51],[144.5,108.5]];
    const CUT2 = [[144.5,420.5],[144.25,420.49],[144.01,420.45],[143.77,420.39],[143.54,420.31],[143.32,420.21],[143.11,420.08],[142.92,419.93],[142.73,419.77],[142.57,419.58],[142.42,419.39],[142.29,419.18],[142.19,418.96],[142.11,418.73],[142.05,418.49],[142.01,418.25],[142,418],[142,418],[142.01,417.75],[142.05,417.51],[142.11,417.27],[142.19,417.04],[142.29,416.82],[142.42,416.61],[142.57,416.42],[142.73,416.23],[142.92,416.07],[143.11,415.92],[143.32,415.79],[143.54,415.69],[143.77,415.61],[144.01,415.55],[144.25,415.51],[144.5,415.5],[179.5,415.5],[179.75,415.51],[179.99,415.55],[180.23,415.61],[180.46,415.69],[180.68,415.79],[180.89,415.92],[181.08,416.07],[181.27,416.23],[181.43,416.42],[181.58,416.61],[181.71,416.82],[181.81,417.04],[181.89,417.27],[181.95,417.51],[181.99,417.75],[182,418],[182,418],[181.99,418.25],[181.95,418.49],[181.89,418.73],[181.81,418.96],[181.71,419.18],[181.58,419.39],[181.43,419.58],[181.27,419.77],[181.08,419.93],[180.89,420.08],[180.68,420.21],[180.46,420.31],[180.23,420.39],[179.99,420.45],[179.75,420.49],[179.5,420.5],[144.5,420.5]];
    const CUT3 = [[224.5,108.5],[259.5,108.5],[259.75,108.51],[259.99,108.55],[260.23,108.61],[260.46,108.69],[260.68,108.79],[260.89,108.92],[261.08,109.07],[261.27,109.23],[261.43,109.42],[261.58,109.61],[261.71,109.82],[261.81,110.04],[261.89,110.27],[261.95,110.51],[261.99,110.75],[262,111],[262,111],[261.99,111.25],[261.95,111.49],[261.89,111.73],[261.81,111.96],[261.71,112.18],[261.58,112.39],[261.43,112.58],[261.27,112.77],[261.08,112.93],[260.89,113.08],[260.68,113.21],[260.46,113.31],[260.23,113.39],[259.99,113.45],[259.75,113.49],[259.5,113.5],[224.5,113.5],[224.25,113.49],[224.01,113.45],[223.77,113.39],[223.54,113.31],[223.32,113.21],[223.11,113.08],[222.92,112.93],[222.73,112.77],[222.57,112.58],[222.42,112.39],[222.29,112.18],[222.19,111.96],[222.11,111.73],[222.05,111.49],[222.01,111.25],[222,111],[222,111],[222.01,110.75],[222.05,110.51],[222.11,110.27],[222.19,110.04],[222.29,109.82],[222.42,109.61],[222.57,109.42],[222.73,109.23],[222.92,109.07],[223.11,108.92],[223.32,108.79],[223.54,108.69],[223.77,108.61],[224.01,108.55],[224.25,108.51],[224.5,108.5]];
    const CUT4 = [[224.5,420.5],[224.25,420.49],[224.01,420.45],[223.77,420.39],[223.54,420.31],[223.32,420.21],[223.11,420.08],[222.92,419.93],[222.73,419.77],[222.57,419.58],[222.42,419.39],[222.29,419.18],[222.19,418.96],[222.11,418.73],[222.05,418.49],[222.01,418.25],[222,418],[222,418],[222.01,417.75],[222.05,417.51],[222.11,417.27],[222.19,417.04],[222.29,416.82],[222.42,416.61],[222.57,416.42],[222.73,416.23],[222.92,416.07],[223.11,415.92],[223.32,415.79],[223.54,415.69],[223.77,415.61],[224.01,415.55],[224.25,415.51],[224.5,415.5],[259.5,415.5],[259.75,415.51],[259.99,415.55],[260.23,415.61],[260.46,415.69],[260.68,415.79],[260.89,415.92],[261.08,416.07],[261.27,416.23],[261.43,416.42],[261.58,416.61],[261.71,416.82],[261.81,417.04],[261.89,417.27],[261.95,417.51],[261.99,417.75],[262,418],[262,418],[261.99,418.25],[261.95,418.49],[261.89,418.73],[261.81,418.96],[261.71,419.18],[261.58,419.39],[261.43,419.58],[261.27,419.77],[261.08,419.93],[260.89,420.08],[260.68,420.21],[260.46,420.31],[260.23,420.39],[259.99,420.45],[259.75,420.49],[259.5,420.5],[224.5,420.5]];
    const FOLDS = [[101,108.5,144.5,108.5],[179.5,108.5,224.5,108.5],[259.5,108.5,303,108.5],[303,108.5,303,420.5],[303,420.5,259.5,420.5],[224.5,420.5,179.5,420.5],[144.5,420.5,101,420.5],[101,420.5,101,108.5],[101,57.5,303,57.5],[303,521.5,101,521.5],[304.5,110,354,110],[404,419,304.5,419],[99.5,419,0,419],[50,110,99.5,110],[102.5,52.5,301.5,52.5],[301.5,526.5,102.5,526.5]];

    // Pièces : fond (base), flancs L et R, parois d'extrémité T1 (avant) et B1 (fond du bac) avec leurs rabats T2 et B2, pattes d'angle
    const fl = { g: content, hx: 202, hy: 264.5, sx: qx, sz: qy };
    const L = node(fl, 101, 264.5, fh, qy);
    const Rw = node(fl, 303, 264.5, fh, qy);
    const T1 = node(fl, 202, 108.5, qx, fh);
    const T2 = node(T1, 202, 57.5, qx, fh);
    const B1 = node(fl, 202, 420.5, qx, fh);
    const B2 = node(B1, 202, 521.5, qx, fh);
    const TL = node(L, 75, 110, fh, qy);
    const TR = node(Rw, 329, 110, fh, qy);
    const BL = node(L, 50, 419.7, fh, qy);
    const BR = node(Rw, 354, 419.7, fh, qy);

    add(fl, R(101, 108.5, 303, 420.5), { part: 'front' }); // fentes : seul le trait de coupe est tracé, le fond reste plein (les dents repliées passent dessous, invisibles)
    fl.g.children[fl.g.children.length - 1].userData.ground = true; // le fond (n° 0) reste au sol pendant tout le pliage
    add(L, [[101, 108.5], [51.5, 108.5], [50, 110], [0, 264], [0, 419], [1.5, 420.5], [101, 420.5]], { art: has('sideL'), up: '-x', part: 'side' });
    add(Rw, [[303, 108.5], [352.5, 108.5], [354, 110], [404, 264], [404, 419], [402.5, 420.5], [303, 420.5]], { art: has('sideR'), up: '+x', part: 'side' });
    add(T1, R(101, 57.5, 303, 108.5), { art: has('front'), part: 'front' });
    add(T2, [[102.5, 57.5], [102.5, 3.75], [142.5, 3.75], [144, 0], [180, 0], [181.5, 3.75], [222.5, 3.75], [224, 0], [260, 0], [261.5, 3.75], [301.5, 3.75], [301.5, 57.5]], { part: 'lid', inset: -3 * L1 });
    add(B1, R(101, 420.5, 303, 521.5), { art: has('back'), up: '+z', part: 'back' });
    add(B2, [[102.5, 521.5], [102.5, 625.25], [142.5, 625.25], [144, 629], [180, 629], [181.5, 625.25], [222.5, 625.25], [224, 629], [260, 629], [261.5, 625.25], [301.5, 625.25], [301.5, 521.5]], { part: 'lid', inset: -3 * L1 });
    add(TL, [[51.5, 110], [51.5, 29], [98, 29], [98, 110]], { part: 'lid', inset: TABT });
    add(TR, [[306, 110], [306, 29], [352.5, 29], [352.5, 110]], { part: 'lid', inset: TABT });
    add(BL, [[1.5, 419.7], [1.5, 500], [98, 500], [98, 419.7]], { part: 'lid', inset: TABB });
    add(BR, [[306, 419.7], [306, 500], [402.5, 500], [402.5, 419.7]], { part: 'lid', inset: TABB });

    // Patron 2D : coupes et plis du PDF, chaque tracé suivant la pièce qui le porte.
    const ownerOf = makeOwner(polys); // attribution géométrique : voir makeOwner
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
    // le contour passe d'une pièce à l'autre : on le coupe aux lignes de plis (colonnes x = 101 / 303, lignes y)
    const splitAt = (pts) => {
      const out = [];
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4));
        for (let j = 0; j < n; j++) out.push([x0 + ((x1 - x0) * j) / n, y0 + ((y1 - y0) * j) / n]);
      }
      out.push(pts[pts.length - 1]);
      return out;
    };
    cutRun(splitAt([...CUT0, CUT0[0]]));
    [CUT1, CUT2, CUT3, CUT4].forEach((c) => cutRun(c));
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // les traits suivent le décalage (inset) de la pièce qui les porte
    new Map([[T2, -3 * L1], [B2, -3 * L1], [TL, TABT], [TR, TABT], [BL, TABB], [BR, TABB]]).forEach((ins, nd) => nd.g.children.forEach((o) => o.isLine && (o.position.y += ins * 0.006)));
    // montée, seuls les contours de coupe (noir) des faces extérieures restent tracés ; plis et rabats repliés disparaissent
    const hidden = [T2, B2, TL, TR, BL, BR].map((nd) => nd.g);
    content.traverse((o) => {
      // montés, les plis (pointillés bleus) ne se voient plus ; seuls les contours de coupe des faces extérieures restent tracés
      if (o.isLine && o.userData.fold) o.userData.cutKeep = true;
      else if (o.isLine && o.userData.innerContour) o.userData[hidden.includes(o.parent) ? 'cutKeep' : 'cutAlways'] = true;
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre noté : 1 et 2 les deux flancs en même temps ; 3 et 4 ensuite les quatre pattes d'angle en même temps ;
      // 5 les parois d'extrémité ; 6 les rabats doubles
      L.g.rotation.z = -step(0.05, 0.28);
      Rw.g.rotation.z = step(0.05, 0.28);
      TL.g.rotation.x = step(0.32, 0.46);
      BL.g.rotation.x = -step(0.32, 0.46);
      TR.g.rotation.x = step(0.32, 0.46);
      BR.g.rotation.x = -step(0.32, 0.46);
      T1.g.rotation.x = step(0.5, 0.66);
      B1.g.rotation.x = -step(0.5, 0.66);
      T2.g.rotation.x = step(0.7, 0.88, Math.PI);
      B2.g.rotation.x = -step(0.7, 0.88, Math.PI);
      // repliés, le corps de chaque rabat pose sur le dessus du fond et ses dents (3,75 mm) s'enclenchent dans les fentes du fond
      // (rabat avant : 53,75 mm pour une paroi de 51 mm ; rabat arrière : 103,75 mm pour une paroi de 101 mm)
      const slot = (wall, flap) => 1 - (1 - (wall - EP / fh) / flap) * phase(t, 0.7, 0.88);
      T2.g.scale.z = slot(51, 53.75);
      B2.g.scale.z = slot(101, 103.75);
    }

    const yDim = -(264.5 * qy + 30);
    // le patron est posé tête-bêche (demi-tour autour de la verticale, une fois pour toutes, sans animation) : la paroi basse,
    // qui est la face avant, est ainsi tournée vers la caméra, sans que la vue ni le bac ne tournent pendant le pliage
    const res = finish(content, k, fold, Q_FLAT, [
      ['A', [-W / 2, yDim], [W / 2, yDim], W],
      ['B', [212 * qx + 30, -D / 2], [212 * qx + 30, D / 2], D],
      ['H', [W / 2 + 10, yDim], [W / 2 + 10 + H, yDim], H],
    ], { pin: true, noFlip: true, lowLift: true, groundParts: ['ground'] });
    res.group.rotation.y = Math.PI;
    return res;
  }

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
    const polys = [];
    // carton de 0,8 mm : chaque pièce est une dalle épaissie vers l'intérieur
    const EP = 0.8;
    const slabOf = makeSlabber(s, k, EP);
    const L1 = (EP * k) / 0.006; // une épaisseur, en unités d'« inset » : les couches repliées se touchent
    const TAB = ((EP - 1.5 * qx) * k) / 0.006; // pattes d'angle : leur charnière est 1,5 mm en retrait du flanc, elles se collent contre lui
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { only3d: true, noContour: true, ...o });
      pg.add(slabOf(P(n, pts), o.polyHoles));
      n.g.add(pg);
    };
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT0 = [[268.25,129.5],[272,125.75],[272,12.95],[272.06,11.67],[272.25,10.41],[272.56,9.18],[272.99,7.99],[273.53,6.85],[274.18,5.77],[274.93,4.74],[275.79,3.79],[276.74,2.93],[277.77,2.18],[278.85,1.53],[279.99,0.99],[281.18,0.56],[282.41,0.25],[283.67,0.06],[284.95,0],[455.55,0],[456.83,0.06],[458.09,0.25],[459.32,0.56],[460.51,0.99],[461.65,1.53],[462.73,2.18],[463.76,2.93],[464.71,3.79],[465.57,4.74],[466.32,5.77],[466.97,6.85],[467.51,7.99],[467.94,9.18],[468.25,10.41],[468.44,11.67],[468.5,12.95],[468.5,125.75],[472.25,129.5],[472.25,369.75],[473.75,371.25],[552.25,371.25],[552.25,497.75],[473.75,497.75],[473.6,497.76],[473.46,497.78],[473.31,497.81],[473.18,497.86],[473.04,497.93],[472.92,498],[472.8,498.09],[472.69,498.19],[472.59,498.3],[472.5,498.42],[472.43,498.54],[472.36,498.68],[472.31,498.81],[472.28,498.96],[472.26,499.1],[472.25,499.25],[472.25,499.25],[472.26,499.4],[472.28,499.54],[472.31,499.69],[472.36,499.82],[472.43,499.96],[472.5,500.08],[472.59,500.2],[472.69,500.31],[472.8,500.41],[472.92,500.5],[473.04,500.57],[473.18,500.64],[473.31,500.69],[473.46,500.72],[473.6,500.74],[473.75,500.75],[604.75,500.75],[607.75,502.25],[736.75,502.25],[736.75,549.25],[740.5,550.75],[740.5,595.75],[736.75,597.25],[736.75,645.25],[740.5,646.75],[740.5,691.75],[736.75,693.25],[736.75,740.25],[607.75,740.25],[604.75,741.75],[473.75,741.75],[473.6,741.76],[473.46,741.78],[473.31,741.81],[473.18,741.86],[473.04,741.93],[472.92,742],[472.8,742.09],[472.69,742.19],[472.59,742.3],[472.5,742.42],[472.43,742.54],[472.36,742.68],[472.31,742.81],[472.28,742.96],[472.26,743.1],[472.25,743.25],[472.25,743.25],[472.26,743.4],[472.28,743.54],[472.31,743.69],[472.36,743.82],[472.43,743.96],[472.5,744.08],[472.59,744.2],[472.69,744.31],[472.8,744.41],[472.92,744.5],[473.04,744.57],[473.18,744.64],[473.31,744.69],[473.46,744.72],[473.6,744.74],[473.75,744.75],[552.25,744.75],[552.25,871.25],[473.75,871.25],[472.25,872.75],[440.91,872.75],[440.03,872.71],[439.16,872.6],[438.31,872.41],[437.48,872.15],[436.68,871.81],[435.91,871.41],[435.17,870.94],[434.47,870.4],[433.82,869.81],[433.23,869.16],[432.71,868.47],[432.24,867.73],[431.84,866.96],[431.51,866.16],[431.25,865.32],[431.06,864.46],[426.34,837.34],[426.15,836.48],[425.89,835.64],[425.56,834.84],[425.16,834.07],[424.69,833.33],[424.16,832.64],[423.57,831.99],[422.92,831.4],[422.23,830.86],[421.49,830.39],[420.72,829.99],[419.91,829.66],[419.08,829.39],[418.23,829.2],[417.37,829.09],[416.49,829.05],[324.01,829.05],[323.13,829.09],[322.27,829.2],[321.42,829.39],[320.59,829.66],[319.78,829.99],[319.01,830.39],[318.27,830.86],[317.58,831.4],[316.93,831.99],[316.34,832.64],[315.81,833.33],[315.34,834.07],[314.94,834.84],[314.61,835.64],[314.35,836.48],[314.16,837.34],[309.44,864.46],[309.25,865.32],[308.99,866.16],[308.66,866.96],[308.26,867.73],[307.79,868.47],[307.27,869.16],[306.68,869.81],[306.03,870.4],[305.33,870.94],[304.59,871.41],[303.82,871.81],[303.02,872.15],[302.19,872.41],[301.34,872.6],[300.47,872.71],[299.59,872.75],[268.25,872.75],[266.75,871.25],[188.25,871.25],[188.25,744.75],[266.75,744.75],[266.9,744.74],[267.04,744.72],[267.19,744.69],[267.32,744.64],[267.46,744.57],[267.58,744.5],[267.7,744.41],[267.81,744.31],[267.91,744.2],[268,744.08],[268.07,743.96],[268.14,743.82],[268.19,743.69],[268.22,743.54],[268.24,743.4],[268.25,743.25],[268.25,743.25],[268.24,743.1],[268.22,742.96],[268.19,742.81],[268.14,742.68],[268.07,742.54],[268,742.42],[267.91,742.3],[267.81,742.19],[267.7,742.09],[267.58,742],[267.46,741.93],[267.32,741.86],[267.19,741.81],[267.04,741.78],[266.9,741.76],[266.75,741.75],[135.75,741.75],[132.75,740.25],[3.75,740.25],[3.75,693.25],[0,691.75],[0,646.75],[3.75,645.25],[3.75,597.25],[0,595.75],[0,550.75],[3.75,549.25],[3.75,502.25],[132.75,502.25],[135.75,500.75],[266.75,500.75],[266.9,500.74],[267.04,500.72],[267.19,500.69],[267.32,500.64],[267.46,500.57],[267.58,500.5],[267.7,500.41],[267.81,500.31],[267.91,500.2],[268,500.08],[268.07,499.96],[268.14,499.82],[268.19,499.69],[268.22,499.54],[268.24,499.4],[268.25,499.25],[268.25,499.25],[268.24,499.1],[268.22,498.96],[268.19,498.81],[268.14,498.68],[268.07,498.54],[268,498.42],[267.91,498.3],[267.81,498.19],[267.7,498.09],[267.58,498],[267.46,497.93],[267.32,497.86],[267.19,497.81],[267.04,497.78],[266.9,497.76],[266.75,497.75],[188.25,497.75],[188.25,371.25],[266.75,371.25],[268.25,369.75],[268.25,129.5]];
    const CUT1 = [[308.25,246.63],[308.25,293.88],[308.32,295.36],[308.54,296.81],[308.9,298.24],[309.39,299.62],[310.02,300.94],[310.77,302.2],[311.65,303.38],[312.64,304.48],[313.74,305.48],[314.93,306.36],[316.19,307.11],[317.51,307.73],[318.89,308.23],[320.31,308.58],[321.77,308.8],[323.25,308.88],[417.25,308.88],[418.73,308.8],[420.19,308.58],[421.61,308.23],[422.99,307.73],[424.31,307.11],[425.57,306.36],[426.76,305.48],[427.86,304.48],[428.85,303.38],[429.73,302.2],[430.48,300.94],[431.11,299.62],[431.6,298.24],[431.96,296.81],[432.18,295.36],[432.25,293.88],[432.25,246.63]];
    const CUT2 = [[266.75,549.25],[269.75,549.25],[269.75,597.25],[266.75,597.25],[266.75,549.25]];
    const CUT3 = [[473.75,549.25],[470.75,549.25],[470.75,597.25],[473.75,597.25],[473.75,549.25]];
    const CUT4 = [[266.75,645.25],[269.75,645.25],[269.75,693.25],[266.75,693.25],[266.75,645.25]];
    const CUT5 = [[473.75,645.25],[470.75,645.25],[470.75,693.25],[473.75,693.25],[473.75,645.25]];
    const FOLDS = [[473.75,500.75,473.75,549.25],[473.75,597.25,473.75,645.25],[473.75,693.25,473.75,741.75],[266.75,741.75,266.75,693.25],[266.75,645.25,266.75,597.25],[266.75,549.25,266.75,500.75],[266.75,741.75,473.75,741.75],[268.25,743.25,268.25,872.75],[472.25,872.75,472.25,743.25],[268.25,368.25,472.25,368.25],[473.75,500.75,266.75,500.75],[268.25,369.75,268.25,499.25],[472.25,499.25,472.25,369.75],[472.25,129.5,268.25,129.5],[472.25,248.13,432.25,248.13],[308.25,248.13,268.25,248.13],[308.25,249.63,268.25,249.63],[472.25,249.63,432.25,249.63],[132.75,740.25,132.75,502.25],[607.75,502.25,607.75,740.25],[135.75,741.75,135.75,500.75],[604.75,500.75,604.75,741.75]];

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
    fl.g.children[fl.g.children.length - 1].userData.ground = true; // le fond (n° 0) reste au sol ; les dents des rabats passent dessous sans le soulever
    add(Bk, R(268.25, 368.25, 472.25, 500.75), { art: has('back'), part: 'back' });
    add(P1, R(268.25, 248.85, 472.25, 368.25), { art: has('back'), part: 'back', polyHoles: [P(P1, [[308.25, 249.6], ...under, [432.25, 249.6]])] });
    add(P2, [[268.25, 129.5], [472.25, 129.5], [472.25, 248.85], [432.25, 248.85], ...under.slice().reverse(), [308.25, 248.85], [268.25, 248.85]], { part: 'lid', inset: -2 * L1, lining: true });
    add(Tb, [[268.25, 129.5], [272, 125.75], [272, 12.95], [275.79, 3.79], [284.95, 0], [455.55, 0], [464.71, 3.79], [468.5, 12.95], [468.5, 125.75], [472.25, 129.5]], { part: 'lid', inset: -2 * L1, lining: true });
    add(Fw, [[268.25, 741.75], [472.25, 741.75], [472.25, 872.75], ...notch, [268.25, 872.75]], { art: has('front'), up: '+z', part: 'front' });
    add(L, R(135.75, 500.75, 266.75, 741.75), { art: has('sideL'), up: '-x', part: 'side' });
    add(LO, [[3.75, 502.25], [135.75, 502.25], [135.75, 740.25], [3.75, 740.25], [3.75, 693.25], [0, 691.75], [0, 646.75], [3.75, 645.25], [3.75, 597.25], [0, 595.75], [0, 550.75], [3.75, 549.25]], { part: 'lid', inset: -3 * L1, lining: true });
    add(Rw, R(473.75, 500.75, 604.75, 741.75), { art: has('sideR'), up: '+x', part: 'side' });
    add(RO, [[604.75, 502.25], [736.75, 502.25], [736.75, 549.25], [740.5, 550.75], [740.5, 595.75], [736.75, 597.25], [736.75, 645.25], [740.5, 646.75], [740.5, 691.75], [736.75, 693.25], [736.75, 740.25], [604.75, 740.25]], { part: 'lid', inset: -3 * L1, lining: true });
    add(SBL, [[268.25, 369.75], [266.75, 371.25], [188.25, 371.25], [188.25, 497.75], [266.75, 497.75], [268.25, 499.25]], { part: 'lid', inset: TAB });
    add(SBR, [[472.25, 369.75], [473.75, 371.25], [552.25, 371.25], [552.25, 497.75], [473.75, 497.75], [472.25, 499.25]], { part: 'lid', inset: TAB });
    add(SFL, [[268.25, 743.25], [266.75, 744.75], [188.25, 744.75], [188.25, 871.25], [266.75, 871.25], [268.25, 872.75]], { part: 'lid', inset: TAB });
    add(SFR, [[472.25, 743.25], [473.75, 744.75], [552.25, 744.75], [552.25, 871.25], [473.75, 871.25], [472.25, 872.75]], { part: 'lid', inset: TAB });

    // le trou de P1 n'a pas de contour propre : le trait de coupe en U vient du PDF
    const holeLoops = [];
    P1.g.traverse((o) => o.isLineLoop && holeLoops.push(o));
    holeLoops.forEach((o) => o.parent.remove(o));

    // Patron 2D : coupes et plis du PDF, chaque tracé suivant la pièce qui le porte.
    const ownerOf = makeOwner(polys); // attribution géométrique : voir makeOwner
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
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4));
        for (let j = 0; j < n; j++) out.push([x0 + ((x1 - x0) * j) / n, y0 + ((y1 - y0) * j) / n]);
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
    new Map([[P2, -2 * L1], [Tb, -2 * L1], [LO, -3 * L1], [RO, -3 * L1], [SBL, TAB], [SBR, TAB], [SFL, TAB], [SFR, TAB]]).forEach((ins, nd) => nd.g.children.forEach((o) => o.isLine && (o.position.y += ins * 0.006)));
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
    ], { pin: true, noFlip: true, lowLift: true, groundParts: ['ground'] });
    return res;
  }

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
    // à plat, le dos haut apparaît à droite (demande). Patron dressé : la pièce est retournée d'un demi-tour pour que la façade basse soit
    // devant et le dos haut derrière ; M = -1 compense ce demi-tour, le patron à l'écran ne change pas.
    const M = buildMode.still ? -1 : 1;
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(panel(P(n, pts), o)));
    const CUT1 = [[56.2,241.2],[32.08,227.75],[50.17,144.72],[56.2,144.72]];
    const CUT2 = [[96.4,241.2],[120.52,227.75],[102.43,144.72],[96.4,144.72]];
    const CUT3 = [[56.2,227.75],[44.14,227.75],[44.14,227.41],[44.16,227.08],[44.18,226.75],[44.21,226.42],[44.25,226.09],[44.3,225.76],[44.36,225.43],[44.43,225.1],[47.67,210.69],[104.93,210.69],[108.17,225.1],[108.24,225.43],[108.3,225.76],[108.35,226.09],[108.39,226.42],[108.42,226.75],[108.44,227.08],[108.46,227.41],[108.46,227.75],[96.4,227.75]];
    const CUT4 = [[51.2,210.69],[61.2,210.69],[56.2,215.69],[51.2,210.69]];
    const CUT5 = [[91.4,210.69],[101.4,210.69],[96.4,215.69],[91.4,210.69]];
    const FOLDS = [[16,121.6,16,240.9],[56.2,144.72,56.2,210.69],[56.2,227.75,56.2,241.2],[96.4,241.2,96.4,227.75],[96.4,210.69,96.4,144.72],[96.4,227.75,56.2,227.75],[317.8,240.9,317.8,150.9],[197.2,150.9,197.2,240.9],[136.6,240.9,136.6,120.6],[16.71,241.2,135.89,241.2],[137.31,241.2,196.49,241.2],[318.51,241.2,377.4,241.2],[197.91,241.2,317.09,241.2]];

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
    const ownerOf = makeOwner(polys); // attribution géométrique : voir makeOwner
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
      sR.g.rotation.z = M * body;
      sL.g.rotation.z = -M * body;
      bk.g.rotation.z = -M * body;
      gl.g.rotation.z = -M * body;
      // rabats du fond (flancs, dos, face basse) puis, en dernier, les ailes et la languette du dos vers l'extérieur ; jusque-là cette zone reste telle quelle
      wL.g.rotation.z = M * (Math.PI / 2) * phase(t, 0.86, 1);
      wR.g.rotation.z = -M * (Math.PI / 2) * phase(t, 0.86, 1);
      tg.g.rotation.x = -(Math.PI / 2) * phase(t, 0.86, 1);
      fL.g.rotation.x = -(Math.PI / 2) * phase(t, 0.5, 0.6);
      fR.g.rotation.x = -(Math.PI / 2) * phase(t, 0.5, 0.6);
      fB.g.rotation.x = -(Math.PI / 2) * phase(t, 0.62, 0.72);
      fF.g.rotation.x = -(Math.PI / 2) * phase(t, 0.74, 0.84);
    }

    const yDim = -(H + 30);
    const q1 = buildMode.still ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI).multiply(Q_GABLE) : Q_STANDING;
    return finish(content, k, fold, q1, [
      ['A', [(-M * W) / 2, yDim], [(M * W) / 2, yDim], W],
      ['B', [(M * W) / 2, yDim], [M * (W / 2 + D), yDim], D],
      ['H', [M * (W / 2 + D + 25), -H], [M * (W / 2 + D + 25), 0], H],
    ], buildMode.still ? { noTurn: true } : {});
  }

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
    const polys = [];
    // carton de 0,8 mm : chaque pièce est une dalle épaissie vers l'intérieur
    const EP = 0.8;
    const slabOf = makeSlabber(s, k, EP);
    const L = (EP * k) / 0.006; // une épaisseur, en unités d'« inset » : les couches repliées se touchent
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { only3d: true, noContour: true, ...o });
      pg.add(slabOf(P(n, pts)));
      n.g.add(pg);
      return pg;
    };
    // cloison : la face visible de chaque épaisseur est la pièce elle-même, la dalle va vers le centre (sinon elle scintille)
    const outward = (pg) => {
      pg.position.y += EP * k;
      pg.children[pg.children.length - 1].position.y = -EP * k;
    };
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT0 = [[207,303.5],[207,150.5],[208.5,149.5],[208.5,5],[208.52,4.51],[208.6,4.02],[208.72,3.55],[208.88,3.09],[209.09,2.65],[209.34,2.23],[209.63,1.83],[209.96,1.46],[210.33,1.13],[210.73,0.84],[211.15,0.59],[211.59,0.38],[212.05,0.22],[212.52,0.1],[213.01,0.02],[213.5,0],[350.5,0],[350.99,0.02],[351.48,0.1],[351.95,0.22],[352.41,0.38],[352.85,0.59],[353.27,0.84],[353.67,1.13],[354.04,1.46],[354.37,1.83],[354.66,2.23],[354.91,2.65],[355.12,3.09],[355.28,3.55],[355.4,4.02],[355.48,4.51],[355.5,5],[355.5,50],[358,51],[360.5,50],[360.5,5],[360.52,4.51],[360.6,4.02],[360.72,3.55],[360.88,3.09],[361.09,2.65],[361.34,2.23],[361.63,1.83],[361.96,1.46],[362.33,1.13],[362.73,0.84],[363.15,0.59],[363.59,0.38],[364.05,0.22],[364.52,0.1],[365.01,0.02],[365.5,0],[502.5,0],[502.99,0.02],[503.48,0.1],[503.95,0.22],[504.41,0.38],[504.85,0.59],[505.27,0.84],[505.67,1.13],[506.04,1.46],[506.37,1.83],[506.66,2.23],[506.91,2.65],[507.12,3.09],[507.28,3.55],[507.4,4.02],[507.48,4.51],[507.5,5],[507.5,149.5],[509,150.5],[509,303.5],[666,405],[667.5,406.5],[716,406.5],[716,456],[666,456],[666,505.5],[661,505.5],[661,557.5],[666,557.5],[666,606.5],[716,606.5],[716,653.5],[667.5,653.5],[666,655],[512,757.5],[509,757.5],[509,719.5],[512,716.5],[512,457],[511.99,456.8],[511.95,456.61],[511.89,456.42],[511.8,456.25],[511.69,456.09],[511.56,455.94],[511.42,455.81],[511.25,455.7],[511.07,455.61],[510.89,455.55],[510.69,455.51],[510.5,455.5],[510.31,455.51],[510.11,455.55],[509.93,455.61],[509.75,455.7],[509.58,455.81],[509.44,455.94],[509.31,456.09],[509.2,456.25],[509.11,456.42],[509.05,456.61],[509.01,456.8],[509,457],[509,666.5],[507.5,671.5],[507.5,720.25],[458.5,720.25],[457,724],[410,724],[408.5,720.25],[360.5,720.25],[360.5,669],[360.48,668.67],[360.41,668.35],[360.31,668.04],[360.17,667.75],[359.99,667.48],[359.77,667.24],[359.53,667.02],[359.25,666.84],[358.95,666.69],[358.64,666.58],[358.32,666.52],[358,666.5],[357.68,666.52],[357.36,666.58],[357.05,666.69],[356.75,666.84],[356.47,667.02],[356.23,667.24],[356.01,667.48],[355.83,667.75],[355.69,668.04],[355.59,668.35],[355.52,668.67],[355.5,669],[355.5,720.25],[307.5,720.25],[306,724],[259,724],[257.5,720.25],[208.5,720.25],[208.5,671.5],[207,666.5],[207,457],[206.99,456.8],[206.95,456.61],[206.89,456.42],[206.8,456.25],[206.69,456.09],[206.56,455.94],[206.42,455.81],[206.25,455.7],[206.07,455.61],[205.89,455.55],[205.69,455.51],[205.5,455.5],[205.31,455.51],[205.11,455.55],[204.93,455.61],[204.75,455.7],[204.58,455.81],[204.44,455.94],[204.31,456.09],[204.2,456.25],[204.11,456.42],[204.05,456.61],[204.01,456.8],[204,457],[204,716.5],[207,719.5],[207,757.5],[204,757.5],[50,655],[48.5,653.5],[0,653.5],[0,606.5],[50,606.5],[50,557.5],[55,557.5],[55,505.5],[50,505.5],[50,456],[0,456],[0,406.5],[48.5,406.5],[50,405],[207,303.5]];
    const CUT1 = [[358,104.5],[358,51]];
    const CUT2 = [[257.5,615.5],[257.5,610.5],[307.5,610.5],[307.5,615.5],[257.5,615.5]];
    const CUT3 = [[408.5,615.5],[408.5,610.5],[458.5,610.5],[458.5,615.5],[408.5,615.5]];
    const CUT4 = [[355.5,104.5],[358,103.5],[360.5,104.5],[360.5,148],[360.48,148.33],[360.41,148.65],[360.31,148.96],[360.17,149.25],[359.99,149.52],[359.77,149.76],[359.53,149.98],[359.25,150.17],[358.95,150.31],[358.64,150.42],[358.32,150.48],[358,150.5],[357.68,150.48],[357.36,150.42],[357.05,150.31],[356.75,150.17],[356.47,149.98],[356.23,149.76],[356.01,149.52],[355.83,149.25],[355.69,148.96],[355.59,148.65],[355.52,148.33],[355.5,148],[355.5,104.5]];
    const FOLDS = [[207,457,509,457],[509,615.5,458.5,615.5],[408.5,615.5,307.5,615.5],[257.5,615.5,207,615.5],[207,457,207,303.5],[207,303.5,509,303.5],[509,303.5,509,457],[207,226.75,509,226.75],[207,150.5,358,150.5],[358,150.5,509,150.5],[509,666.5,358,666.5],[358,666.5,207,666.5],[507.5,671.5,360.5,671.5],[355.5,671.5,208.5,671.5],[204.38,456,50,456],[50,456,50,405],[204,606.5,50,606.5],[50,655,50,606.5],[666,405,666,456],[666,456,511.62,456],[666,606.5,512,606.5],[666,606.5,666,655]];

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
    const ML = node(UL, 128, 456, qd, (qx * 151) / 150.5); // les deux épaisseurs de la cloison se touchent au centre, chaque dalle de son côté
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
    add(P2b, R(207, 150.5, 509, 226.75), { part: 'lid', inset: -2 * L, lining: true });
    add(Tb, [[208.5, 150.5], [208.5, 5], [209.96, 1.46], [213.5, 0], [350.5, 0], [354.04, 1.46], [355.5, 5], [355.5, 150.5]], { part: 'lid', inset: -2 * L, lining: true });
    add(Tb, [[360.5, 150.5], [360.5, 5], [361.96, 1.46], [365.5, 0], [502.5, 0], [506.04, 1.46], [507.5, 5], [507.5, 150.5]], { part: 'lid', inset: -2 * L, lining: true });
    add(Fw, R(207, 615.5, 509, 666.5), { art: has('front'), up: '+z', part: 'front' });
    add(F7, [[208.5, 666.5], [355.5, 666.5], [355.5, 720.25], [307.5, 720.25], [306, 724], [259, 724], [257.5, 720.25], [208.5, 720.25]], { part: 'lid', inset: -2 * L, lining: true });
    add(F7, [[360.5, 666.5], [507.5, 666.5], [507.5, 720.25], [458.5, 720.25], [457, 724], [410, 724], [408.5, 720.25], [360.5, 720.25]], { part: 'lid', inset: -2 * L, lining: true });
    add(UL, [[207, 303.5], [50, 405], [50, 456], [207, 457]], { art: has('sideL'), up: '-x', part: 'side' });
    add(UR, [[509, 303.5], [666, 405], [666, 456], [509, 457]], { art: has('sideR'), up: '+x', part: 'side' });
    add(EL, [[50, 405], [48.5, 406.5], [0, 406.5], [0, 456], [50, 456]], { part: 'lid', inset: 0.1 * L });
    add(ER, [[666, 405], [667.5, 406.5], [716, 406.5], [716, 456], [666, 456]], { part: 'lid', inset: 0.1 * L });
    add(ML, [[50, 456], [204, 456], [204, 606.5], [50, 606.5], [50, 557.5], [55, 557.5], [55, 505.5], [50, 505.5]], { part: 'lid', inset: -0.2 * L });
    add(MR, [[666, 456], [512, 456], [512, 606.5], [666, 606.5], [666, 557.5], [661, 557.5], [661, 505.5], [666, 505.5]], { part: 'lid', inset: -0.2 * L });
    outward(add(LL, [[50, 606.5], [204, 606.5], [204, 716.5], [207, 719.5], [207, 757.5], [204, 757.5], [50, 655]], { part: 'lid', inset: 0 }));
    outward(add(LR, [[666, 606.5], [512, 606.5], [512, 716.5], [509, 719.5], [509, 757.5], [512, 757.5], [666, 655]], { part: 'lid', inset: 0 }));
    add(ELL, [[0, 606.5], [50, 606.5], [50, 655], [48.5, 653.5], [0, 653.5]], { part: 'lid', inset: 0.1 * L });
    add(ELR, [[716, 606.5], [666, 606.5], [666, 655], [667.5, 653.5], [716, 653.5]], { part: 'lid', inset: 0.1 * L });

    // Patron 2D : coupes et plis du PDF, chaque tracé suivant la pièce qui le porte.
    const ownerOf = makeOwner(polys); // attribution géométrique : voir makeOwner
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
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4));
        for (let j = 0; j < n; j++) out.push([x0 + ((x1 - x0) * j) / n, y0 + ((y1 - y0) * j) / n]);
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
    new Map([[P2b, -2 * L], [Tb, -2 * L], [EL, 0.1 * L], [ER, 0.1 * L], [ML, -0.2 * L], [MR, -0.2 * L], [LL, 0], [LR, 0], [ELL, 0.1 * L], [ELR, 0.1 * L], [F7, -2 * L]]).forEach((ins, nd) => nd.g.children.forEach((o) => o.isLine && (o.position.y += ins * 0.006)));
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

  // ---------- Porte-bouteilles à poignée (modèle 170050, PDF source et vidéos) : carton ondulé ----------
  // Manchon collé [patte | grand côté | bout | grand côté | bout] ; chaque grand côté se prolonge par un triangle de poignée
  // et un volet à trou qui se rabat à 90° vers l'intérieur ; les deux volets se rejoignent face à face au milieu. Fond fermé par quatre rabats.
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
    const M = -1; // patron inversé gauche-droite à plat, comme sur l'image de travail ; il se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // rabats du fond : à plat ils sont posés sur le sol (parallèles à lui), ils ne se décalent d'une couche qu'une fois repliés (voir fold)
    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(panel(P(n, pts), o)));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const CUT3 = [[42.25,50],[42.29,49.16],[42.41,48.33],[42.62,47.53],[42.9,46.75],[43.25,46],[43.68,45.28],[44.18,44.61],[44.74,43.99],[45.36,43.43],[46.03,42.93],[46.75,42.5],[47.5,42.15],[48.28,41.87],[49.08,41.66],[49.91,41.54],[50.75,41.5],[99.75,41.5],[100.59,41.54],[101.42,41.66],[102.22,41.87],[103,42.15],[103.75,42.5],[104.47,42.93],[105.14,43.43],[105.76,43.99],[106.32,44.61],[106.82,45.28],[107.25,46],[107.6,46.75],[107.88,47.53],[108.09,48.33],[108.21,49.16],[108.25,50],[108.21,50.84],[108.09,51.67],[107.88,52.47],[107.6,53.25],[107.25,54],[106.82,54.72],[106.32,55.39],[105.76,56.01],[105.14,56.57],[104.47,57.07],[103.75,57.5],[103,57.85],[102.22,58.13],[101.42,58.34],[100.59,58.46],[99.75,58.5],[50.75,58.5],[49.91,58.46],[49.08,58.34],[48.28,58.13],[47.5,57.85],[46.75,57.5],[46.03,57.07],[45.36,56.57],[44.74,56.01],[44.18,55.39],[43.68,54.72],[43.25,54],[42.9,53.25],[42.62,52.47],[42.41,51.67],[42.29,50.84],[42.25,50]];
    const CUT4 = [[345.25,50],[345.29,49.16],[345.41,48.33],[345.62,47.53],[345.9,46.75],[346.25,46],[346.68,45.28],[347.18,44.61],[347.74,43.99],[348.36,43.43],[349.03,42.93],[349.75,42.5],[350.5,42.15],[351.28,41.87],[352.08,41.66],[352.91,41.54],[353.75,41.5],[402.75,41.5],[403.59,41.54],[404.42,41.66],[405.22,41.87],[406,42.15],[406.75,42.5],[407.47,42.93],[408.14,43.43],[408.76,43.99],[409.32,44.61],[409.82,45.28],[410.25,46],[410.6,46.75],[410.88,47.53],[411.09,48.33],[411.21,49.16],[411.25,50],[411.21,50.84],[411.09,51.67],[410.88,52.47],[410.6,53.25],[410.25,54],[409.82,54.72],[409.32,55.39],[408.76,56.01],[408.14,56.57],[407.47,57.07],[406.75,57.5],[406,57.85],[405.22,58.13],[404.42,58.34],[403.59,58.46],[402.75,58.5],[353.75,58.5],[352.91,58.46],[352.08,58.34],[351.28,58.13],[350.5,57.85],[349.75,57.5],[349.03,57.07],[348.36,56.57],[347.74,56.01],[347.18,55.39],[346.68,54.72],[346.25,54],[345.9,53.25],[345.62,52.47],[345.41,51.67],[345.29,50.84],[345.25,50]];
    const FOLDS = [[125,100,125,0],[227,100,227,252.2],[226.29,252.5,25.71,252.5],[25,252.2,25,100],[328,100,328,252.2],[327.29,252.5,227.71,252.5],[428,100,428,0],[530,100,530,252.2],[529.29,252.5,328.71,252.5],[630,252.5,530.71,252.5],[220.1,259.74,176.85,303],[523.1,259.74,479.85,303],[530.71,252.5,630.29,252.5]];

    // Pièces : grand côté A (fr) au centre, bouts (E1, E2), grand côté B (SB), patte de collage (G), volets de poignée (H1, H2), rabats du fond
    const stage = new THREE.Group(); // ensemble qui se redresse en fin de pliage (le manchon se plie d'abord à plat, sur place)
    content.add(stage);
    const E1 = { g: stage, hx: 277.5, hy: 252.5, sx: qS, sz: qh }; // le bout central reste en place : les deux grands côtés se rabattent autour de lui
    const fr = node(E1, 227, 252.5, qL, qh);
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
    add(H1, R(25.5, 0, 125, 100), { part: 'lid', polyHoles: [P(H1, CUT3)] });
    add(H2, R(328.5, 0, 428, 100), { part: 'lid', inset: 0.5, polyHoles: [P(H2, CUT4)] });
    add(FE1, [[227.7, 252.5], [327.3, 252.5], [277.09, 303], [246.19, 303]], { part: 'lid' });
    layers.push([FE1.g.children[FE1.g.children.length - 1], 1]);
    add(FE2, [[530.7, 252.5], [629.5, 252.5], [580.09, 303], [549.19, 303]], { part: 'lid' });
    layers.push([FE2.g.children[FE2.g.children.length - 1], 1]);
    add(FA, [[26, 252.5], [226.3, 252.5], [220.1, 259.74], [224, 263.64], [224, 329.5], [220, 333.5], [207.35, 333.5], [176.85, 303], [126, 303], [126, 305.34], [99.5, 333.5], [33.03, 333.5]], { part: 'lid' });
    layers.push([FA.g.children[FA.g.children.length - 1], 2]);
    add(FB, [[329, 252.5], [529.3, 252.5], [523.1, 259.74], [527, 263.64], [527, 329.5], [523, 333.5], [510.35, 333.5], [479.85, 303], [429, 303], [429, 305.34], [402.5, 333.5], [336.03, 333.5]], { part: 'lid' });
    layers.push([FB.g.children[FB.g.children.length - 1], 2]);

    // Patron 2D : plis du PDF ; chaque tracé suit la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });

    // les plis (bleu) restent visibles pendant tout le pliage, comme les autres traits du patron ; ils disparaissent une fois le porte-bouteilles monté
    content.traverse((o) => o.isLine && o.userData.fold && (o.userData.cutKeep = true));

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre noté : 1 et 2 les deux grands côtés se relèvent à 90° (avec leur patte et leur bout) ; 3 rabats des bouts ; 4 rabats des grands côtés ;
      // 5 volets de poignée (à 90° vers l'intérieur) . Le manchon se redresse dès qu'il est refermé (fond parallèle au sol, jamais perpendiculaire) ; les rabats du fond se replient ensuite, posés sur le sol
      fr.g.rotation.z = step(0.03, 0.18);
      SB.g.rotation.z = -step(0.03, 0.18);
      G.g.rotation.z = step(0.18, 0.3);
      E2.g.rotation.z = -step(0.18, 0.3);
      FE1.g.rotation.x = -step(0.5, 0.6);
      FE2.g.rotation.x = -step(0.5, 0.6);
      FA.g.rotation.x = -step(0.62, 0.72);
      FB.g.rotation.x = -step(0.62, 0.72);
      H1.g.rotation.z = step(0.76, 0.9);
      H2.g.rotation.z = step(0.76, 0.9);
      // décalage d'épaisseur des rabats repliés (pour qu'ils ne se superposent pas au même niveau), appliqué au fil du pli
      layers.forEach(([pg, ins]) => (pg.position.y = ins * 0.006 * phase(t, 0.5, 0.72)));
      stage.rotation.x = step(0.32, 0.46);
    }

    const yDim = -(H + 100 * qh + 30);
    const xH = 75.5 * qS + 202 * qL + 25;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-W / 2, yDim], [W / 2, yDim], W],
      ['B', [W / 2, yDim], [W / 2 + D, yDim], D],
      ['H', [xH, -H], [xH, 0], H], // cote de hauteur à droite du patron, hors des pièces
    ], { pin: true, noFlip: true, lowLift: true });
  }

  // ---------- Boîte postale à couvercle (coffret d'expédition), contours repris du fichier source fourni ----------
  // Fond central 315 × 202 mm ; parois avant et arrière de 62 mm avec pattes d'angle ; deux flancs à double épaisseur (dents de verrouillage) ;
  // couvercle de 202 mm articulé sur la paroi arrière, avec rabats latéraux arrondis et languette à petites oreilles qui entre avec elle.
  function buildMailer(s, art) {
    const L = s.width;
    const Wd = s.depth;
    const Ht = s.height;
    const qL = L / 315;
    const qW = Wd / 202;
    const qH = Ht / 62;
    const k = SCENE_SIZE / Math.max(L + 2 * Ht + 280 * qH, Wd + 2 * Ht + 200);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    // épaisseurs : une couche = 0,4 mm (l'ancien pas d'une couche, ≈1,4 mm, ouvrait une fente de ≈5 mm au sommet des flancs doubles)
    const couche = (0.4 * qH * k) / 0.006;
    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(panel(P(n, pts), { ...o, inset: (o.inset || 0) * couche })));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const mir = (pts) => pts.map(([x, y]) => [566 - x, y]).reverse(); // symétrie par rapport à l'axe du fond (x = 283)
    const cub = (a, b, c, d, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });

    // Pièces : fond (fl), parois arrière (BW) et avant (FW) avec leurs pattes d'angle, couvercle (LID) avec languette (TK), oreilles (EarL, EarR) et rabats (DL, DR), flancs (SL1, SR1) et leur double (SL2, SR2)
    const fl = { g: content, hx: 283, hy: 427.5, sx: qL, sz: qW };
    const BW = node(fl, 283, 326.5, qL, qH);
    const BWL = node(BW, 126, 296, qH, qH);
    const BWR = node(BW, 440, 296, qH, qH);
    const LID = node(BW, 283, 265.25, qL, qW);
    const TK = node(LID, 283, 62, qL, qH);
    const EarL = node(TK, 126, 30, qH, qH);
    const EarR = node(TK, 440, 30, qH, qH);
    const DL = node(LID, 127, 163, qH, qW);
    const DR = node(LID, 439, 163, qH, qW);
    const FW = node(fl, 283, 528.5, qL, qH);
    const FWL = node(FW, 126, 560, qH, qH);
    const FWR = node(FW, 440, 560, qH, qH);
    const SL1 = node(fl, 125.5, 427.5, qH, qW);
    const SL2 = node(SL1, 63.5, 427.5, qH, qW);
    const SR1 = node(fl, 440.5, 427.5, qH, qW);
    const SR2 = node(SR1, 502.5, 427.5, qH, qW);

    const dust = [[127, 62], [126.51, 62.7], ...cub([75.37, 81.32], [69.44, 83.47], [65.5, 89.1], [65.5, 95.41]), ...cub([65.5, 231.09], [65.5, 237.39], [69.44, 243.03], [75.37, 245.18]), [126.51, 263.79], [127, 264.5]];
    const earR = [[440, 1], ...cub([440, 1], [469.83, 1], [494, 21.71], [494, 47.25]).slice(1), ...cub([494, 47.25], [494, 54.98], [487.73, 61.25], [480, 61.25]).slice(1), [440, 61.25]];
    const earL = mir(earR);
    const sl2 = [[63.5, 326.5], [62, 327], [2.25, 327], [2.25, 368], [0, 368.5], [0, 406.5], [2.25, 407], [2.25, 448], [0, 448.5], [0, 486.5], [2.25, 487], [2.25, 528], [62, 528], [63.5, 528.5]];
    const slots = [[[125.7, 367.5], [127, 368.5], [127, 406.5], [125.7, 407.5]], [[125.7, 447.5], [127, 448.5], [127, 486.5], [125.7, 487.5]], [[440.3, 367.5], [439, 368.5], [439, 406.5], [440.3, 407.5]], [[440.3, 447.5], [439, 448.5], [439, 486.5], [440.3, 487.5]]];
    const corner = [[126, 265.25], [45, 265.25], [45, 323.5], [123, 323.5], [126, 326]];
    const frontCorner = [[126, 529], [123.5, 531.5], [45.5, 531.5], [45.5, 590], [126, 590]];
    add(fl, R(125.5, 326.5, 440.5, 528.5), { part: 'front', polyHoles: slots.map((h) => P(fl, h)) });
    add(BW, R(126, 265.25, 440, 326), { art: has('back'), part: 'back' });
    add(BWL, corner, { part: 'lid', inset: 1 });
    add(BWR, mir(corner), { part: 'lid', inset: 1 });
    add(LID, R(127, 62, 439, 264.5), { art: has('front'), part: 'lid' });
    add(TK, [[126, 61.25], [126, 1], [127, 0], [439, 0], [440, 1], [440, 61.25]], { part: 'lid', inset: 1 });
    // petites oreilles de la languette : elles se replient à 90° et entrent dans la boîte avec la languette (jamais visibles à l'extérieur)
    add(EarL, earL, { part: 'lid', inset: 1 });
    add(EarR, earR, { part: 'lid', inset: 1 });
    add(DL, dust, { part: 'lid', inset: 1 });
    add(DR, mir(dust), { part: 'lid', inset: 1 });
    add(FW, R(126, 528.5, 440, 590), { art: has('front'), up: '+z', part: 'front' });
    add(FWL, frontCorner, { part: 'lid', inset: 1 });
    add(FWR, mir(frontCorner), { part: 'lid', inset: 1 });
    add(SL1, R(63.5, 326.5, 125.5, 528.5), { art: has('sideL'), up: '-x', part: 'side' });
    add(SL2, sl2, { part: 'lid', inset: -4, lining: true });
    add(SR1, R(440.5, 326.5, 502.5, 528.5), { art: has('sideR'), up: '+x', part: 'side' });
    add(SR2, mir(sl2), { part: 'lid', inset: -4, lining: true });

    // boîte en volume seulement : on bouche les jeux du patron (couvercle plus étroit que le fond, jeux de pli, fentes du fond), sinon traits et fentes
    const fillers = [];
    const fill = (n, x0, y0, x1, y1, part = 'lid') => {
      const holder = new THREE.Group();
      const pg = panel(P(n, R(x0, y0, x1, y1)), { part, only3d: true, noContour: true });
      pg.userData.only3d = true;
      holder.add(pg);
      n.g.add(holder);
      fillers.push(holder);
    };
    fill(LID, 125.5, 62, 127, 265.25);
    fill(LID, 439, 62, 440.5, 265.25);
    fill(LID, 127, 264.5, 439, 265.25);
    fill(TK, 126, 61.25, 440, 62);
    fill(BW, 125.5, 265.25, 126, 326.5, 'back');
    fill(BW, 440, 265.25, 440.5, 326.5, 'back');
    fill(BW, 126, 326, 440, 326.5, 'back');
    fill(FW, 125.5, 528.5, 126, 590, 'front');
    fill(FW, 440, 528.5, 440.5, 590, 'front');
    slots.forEach((h) => {
      const xs = h.map((p) => p[0]);
      const ys = h.map((p) => p[1]);
      fill(fl, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), 'front');
    });

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const FOLDS = [[127,62,439,62],[439,62,439,264.5],[439,264.5,127,264.5],[127,264.5,127,62],[440,1,440,61.25],[126,61.25,126,1],[126,326,126,265.25],[440,265.25,440,326],[440.5,326.5,125.5,326.5],[126,528.5,440,528.5],[126.5,529,126.5,590],[439.5,590,439.5,529],[440.5,326.5,440.5,367.5],[440.5,407.5,440.5,447.5],[440.5,487.5,440.5,528.5],[125.5,528.5,125.5,487.5],[125.5,447.5,125.5,407.5],[125.5,367.5,125.5,326.5],[63.5,528.5,63.5,326.5],[502.5,326.5,502.5,528.5]];
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // les plis restent visibles pendant le pliage, puis disparaissent une fois la boîte montée
    content.traverse((o) => o.isLine && o.userData.fold && (o.userData.cutKeep = true));

    // doubles des flancs : à plat et avant leur retournement, ils restent dans le même plan que le flanc (sinon la marche dessine un trait à la charnière)
    const doubles = [SL2, SR2].map((n) => ({ pg: n.g.children[0], y: n.g.children[0].position.y }));
    const tonguePg = TK.g.children.find((c) => c.userData.part); // de même pour la languette (les premiers enfants sont les charnières des oreilles)
    const tongue = { pg: tonguePg, y: tonguePg.position.y };

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre du schéma numéroté (0 = fond, fixe) : 1 pattes d'angle, 2 parois avant et arrière, 3 flancs, 4 doubles des flancs (180°),
      // 5 rabats du couvercle, 6 couvercle, 7 oreilles de la languette, 8 languette
      BWL.g.rotation.z = -step(0.02, 0.12);
      BWR.g.rotation.z = step(0.02, 0.12);
      FWL.g.rotation.z = -step(0.02, 0.12);
      FWR.g.rotation.z = step(0.02, 0.12);
      BW.g.rotation.x = step(0.13, 0.24);
      FW.g.rotation.x = -step(0.13, 0.24);
      SL1.g.rotation.z = -step(0.25, 0.36);
      SR1.g.rotation.z = step(0.25, 0.36);
      SL2.g.rotation.z = -step(0.37, 0.49, Math.PI);
      SR2.g.rotation.z = step(0.37, 0.49, Math.PI);
      // flancs ramenés juste sous le couvercle (patron : 62 mm, parois arrière et avant ≈61 mm), sinon leur sommet le traverse en pointillés
      SL1.g.scale.x = SR1.g.scale.x = t > 0 ? 60.6 / 62 : 1;
      SL2.g.scale.x = SR2.g.scale.x = 1 - (1 - 60.6 / 62) * phase(t, 0.37, 0.49); // les dents ne dépassent pas sous le fond
      doubles.forEach(({ pg, y }) => (pg.position.y = t > 0 ? y * phase(t, 0.37, 0.49) : y));
      DL.g.rotation.z = -step(0.5, 0.59);
      DR.g.rotation.z = step(0.5, 0.59);
      EarL.g.rotation.z = -step(0.74, 0.82);
      EarR.g.rotation.z = step(0.74, 0.82);
      // le couvercle se ferme à fond d'un coup ; les oreilles puis la languette se rabattent ensuite (groundParts : la boîte reste au sol)
      LID.g.rotation.x = step(0.6, 0.73);
      TK.g.rotation.x = step(0.83, 0.9);
      tongue.pg.position.y = t > 0 ? tongue.y * phase(t, 0.83, 0.9) : tongue.y;
      fillers.forEach((h) => (h.visible = t > 0));
    }

    const yDim = -(427.5 * qW + 40);
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-L / 2, yDim], [L / 2, yDim], L],
      ['B', [283 * qL + 40, -Wd / 2], [283 * qL + 40, Wd / 2], Wd],
      ['H', [283 * qL + 80, yDim], [283 * qL + 80 + Ht, yDim], Ht],
    ], { pin: true, noFlip: true, lowLift: true, groundParts: ['front'], noZoom: true, noSlide: true }); // sol = le fond : la boîte ne décolle jamais ; ni glissement ni changement de taille
  }

  // ---------- Boîte à couvercle (chaussures), 302 × 204 × 61 mm, contours repris du fichier source ----------
  // Deux plateaux en croix, tous deux à parois et pattes d'angle : le fond (base 302 × 204 mm, parois de 61 mm) et le couvercle (dessus 308 × 211,5 mm,
  // parois de 62,5 mm). Les petits côtés se relèvent avec leurs pattes d'angle (repliées vers l'intérieur), puis les grands côtés les recouvrent ;
  // enfin le couvercle se retourne et vient coiffer le fond. Le patron 2D reprend les tracés du PDF.
  function buildShoe(s, art) {
    const L = s.width;
    const Wd = s.depth;
    const Ht = s.height;
    const qL = L / 302;
    const qW = Wd / 204;
    const qH = Ht / 61;
    const k = SCENE_SIZE / Math.max(2 * L + 80 * qH, Wd + 2 * Ht + 120);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pattes d'angle : à plat elles touchent le sol, elles ne se décalent d'une couche qu'une fois repliées (voir fold)
    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(panel(P(n, pts), o)));
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const layer = (n, ins) => layers.push([n.g.children[n.g.children.length - 1], ins]);

    // Origine commune des deux plateaux : milieu de l'espace qui les sépare
    const org = { g: content, hx: 436, hy: 168, sx: qL, sz: qW };
    // Fond (plateau de gauche) : base, deux grands côtés (TWu, TWd), deux petits côtés (TSL, TSR) et leurs pattes d'angle
    const TB = node(org, 212, 168, qL, qW);
    const TWu = node(TB, 212, 66.25, qL, qH);
    const TWd = node(TB, 212, 270.25, qL, qH);
    const TSL = node(TB, 61, 168, qH, qW);
    const TSR = node(TB, 363, 168, qH, qW);
    const TCLu = node(TSL, 30, 67.25, qH, qH);
    const TCLd = node(TSL, 30, 269.25, qH, qH);
    const TCRu = node(TSR, 394, 67.25, qH, qH);
    const TCRd = node(TSR, 394, 269.25, qH, qH);
    // Couvercle (plateau de droite), de même construction ; son ensemble (LB) se retourne puis vient coiffer le fond
    const LB = node(org, 655.5, 168, qL, qW);
    const LWu = node(LB, 655.5, 62.5, qL, qH);
    const LWd = node(LB, 655.5, 274, qL, qH);
    const LSL = node(LB, 501.5, 168, qH, qW);
    const LSR = node(LB, 809.5, 168, qH, qW);
    const LCLu = node(LSL, 470, 63.5, qH, qH);
    const LCLd = node(LSL, 470, 273, qH, qH);
    const LCRu = node(LSR, 841, 63.5, qH, qH);
    const LCRd = node(LSR, 841, 273, qH, qH);

    add(TB, R(61, 66.25, 363, 270.25), { part: 'front' });
    add(TWu, R(62.5, 5.25, 361.5, 66.25), { part: 'side' });
    add(TWd, R(62.5, 270.25, 361.5, 331.25), { part: 'side' });
    add(TSL, R(0, 67.25, 61, 269.25), { part: 'side' });
    add(TSR, R(363, 67.25, 424, 269.25), { part: 'side' });
    add(TCLu, R(0, 5.25, 59.5, 65.75), { part: 'lid' });
    layer(TCLu, 2);
    add(TCLd, R(0, 270.75, 59.5, 331.25), { part: 'lid' });
    layer(TCLd, 2);
    add(TCRu, R(364.5, 5.25, 424, 65.75), { part: 'lid' });
    layer(TCRu, 2);
    add(TCRd, R(364.5, 270.75, 424, 331.25), { part: 'lid' });
    layer(TCRd, 2);

    add(LB, R(501.5, 62.5, 809.5, 274), { art: has('front'), part: 'lid' });
    add(LWu, R(502.9, 0, 808.1, 62.5), { art: has('back'), part: 'lid' });
    add(LWd, R(502.9, 274, 808.1, 336.5), { art: has('front'), part: 'lid' });
    add(LSL, R(439, 63.5, 501.5, 273), { art: has('sideL'), part: 'lid' });
    add(LSR, R(809.5, 63.5, 872, 273), { art: has('sideR'), part: 'lid' });
    add(LCLu, R(439, 0, 500, 62), { part: 'lid' });
    layer(LCLu, 2);
    add(LCLd, R(439, 274.5, 500, 336.5), { part: 'lid' });
    layer(LCLd, 2);
    add(LCRu, R(811, 0, 872, 62), { part: 'lid' });
    layer(LCRu, 2);
    add(LCRd, R(811, 274.5, 872, 336.5), { part: 'lid' });
    layer(LCRd, 2);

    // boîte en volume seulement : le patron laisse 1 à 1,5 mm de jeu au bout de chaque paroi, on le comble (sinon fente à chaque angle)
    const fillers = [];
    const fill = (n, x0, y0, x1, y1) => {
      const holder = new THREE.Group();
      const pg = panel(P(n, R(x0, y0, x1, y1)), { part: 'side', only3d: true, noContour: true });
      pg.userData.only3d = true;
      holder.add(pg);
      n.g.add(holder);
      fillers.push(holder);
    };
    [[TWu, 5.25, 66.25], [TWd, 270.25, 331.25]].forEach(([n, y0, y1]) => { fill(n, 61, y0, 62.5, y1); fill(n, 361.5, y0, 363, y1); });
    [[TSL, 0, 61], [TSR, 363, 424]].forEach(([n, x0, x1]) => { fill(n, x0, 66.25, x1, 67.25); fill(n, x0, 269.25, x1, 270.25); });
    [[LWu, 0, 62.5], [LWd, 274, 336.5]].forEach(([n, y0, y1]) => { fill(n, 501.5, y0, 502.9, y1); fill(n, 808.1, y0, 809.5, y1); });
    [[LSL, 439, 501.5], [LSR, 809.5, 872]].forEach(([n, x0, x1]) => { fill(n, x0, 62.5, x1, 63.5); fill(n, x0, 273, x1, 274); });
    // pattes d'angle : la première pièce de chaque charnière
    const tabsUp = [TCLu, TCRu, LCLu, LCRu].map((n) => n.g.children[0]);
    const tabsDown = [TCLd, TCRd, LCLd, LCRd].map((n) => n.g.children[0]);

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const FOLDS = [[0,67.25,61,67.25],[61,67.25,61,269.25],[0,269.25,61,269.25],[62.42,66.25,361.59,66.25],[363,67.25,363,269.25],[361.59,270.25,62.42,270.25],[363,67.25,424,67.25],[363,269.25,424,269.25],[439,63.5,501.5,63.5],[501.5,63.5,501.5,273],[439,273,501.5,273],[502.92,62.5,808.09,62.5],[809.5,63.5,809.5,273],[808.09,274,502.92,274],[809.5,63.5,872,63.5],[809.5,273,872,273],[363,67.25,363,67.25]];
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // les plis restent visibles pendant le pliage, puis disparaissent une fois la boîte montée
    content.traverse((o) => o.isLine && o.userData.fold && (o.userData.cutKeep = true));

    const lid0 = LB.g.position.clone();
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // petits côtés (avec leurs pattes d'angle, vers l'intérieur) puis grands côtés qui les recouvrent, pour le fond et le couvercle en même temps
      TSL.g.rotation.z = -step(0.03, 0.18);
      TSR.g.rotation.z = step(0.03, 0.18);
      LSL.g.rotation.z = -step(0.03, 0.18);
      LSR.g.rotation.z = step(0.03, 0.18);
      [TCLu, TCRu, LCLu, LCRu].forEach((n) => (n.g.rotation.x = step(0.2, 0.32)));
      [TCLd, TCRd, LCLd, LCRd].forEach((n) => (n.g.rotation.x = -step(0.2, 0.32)));
      TWu.g.rotation.x = step(0.34, 0.48);
      LWu.g.rotation.x = step(0.34, 0.48);
      TWd.g.rotation.x = -step(0.34, 0.48);
      LWd.g.rotation.x = -step(0.34, 0.48);
      // pattes d'angle à 0,6 mm de la paroi qui les couvre (et non plus ≈5 mm) ; leur jeu de pli de 1,5 mm est repris pour qu'elles ne dépassent pas
      layers.forEach(([pg, ins]) => (pg.position.y = ins * 0.3 * qH * k * phase(t, 0.2, 0.32)));
      const jeu = t > 0 ? 1.5 * qH * k : 0;
      tabsUp.forEach((pg) => (pg.position.z = jeu));
      tabsDown.forEach((pg) => (pg.position.z = -jeu));
      fillers.forEach((h) => (h.visible = t > 0));
      // le couvercle se retourne, se place au-dessus du fond puis descend sur lui
      const wall = 62.5 * qH * k;
      // en se retournant, le couvercle s'élève d'abord assez pour que son bord ne passe jamais sous le sol
      const flip = phase(t, 0.52, 0.66);
      const rise = flip * (wall + 70 * qH * k) + 66 * qW * k * Math.sin(Math.PI * flip) - phase(t, 0.86, 0.98) * 70 * qH * k;
      LB.g.rotation.x = step(0.52, 0.66, Math.PI);
      LB.g.position.set(lid0.x - phase(t, 0.68, 0.84) * 443.5 * qL * k, lid0.y + rise, lid0.z);
    }

    const yDim = -(168 * qW + 40);
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-L / 2 - 218 * qL, yDim], [L / 2 - 218 * qL, yDim], L],
      ['B', [-436 * qL - 40, -Wd / 2], [-436 * qL - 40, Wd / 2], Wd],
      ['H', [436 * qL + 40, yDim], [436 * qL + 40 + Ht, yDim], Ht],
    ], { pin: true, noFlip: true, lowLift: true, groundParts: ['front'] }); // sol = le fond : il ne décolle pas quand le couvercle se retourne
  }

  // ---------- Boîte à couvercle rabattable (Boîte à rabat), 305 × 202 × 62 mm, contours repris du fichier source ----------
  // Un seul patron : le fond (base 202 × 302 mm, parois de 61 mm avec pattes d'angle) et, articulé sur sa paroi droite, le couvercle (dessus 203,5 × 309,5 mm,
  // parois de 62 mm, petit côté à pattes d'angle et encoche pour le doigt). Les grands côtés du fond se relèvent avec leurs pattes d'angle, puis les petits côtés
  // les recouvrent ; le couvercle se plie ensuite sur lui-même et se rabat sur le fond. Le patron 2D reprend les tracés du PDF.
  function buildFlap(s, art) {
    const L = s.width;
    const Wd = s.depth;
    const Ht = s.height;
    const qy = L / 305;
    const qx = Wd / 202;
    const qh = Ht / 62;
    const k = SCENE_SIZE / Math.max(L + 2 * Ht + 40, 3 * Wd);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pattes d'angle : à plat elles touchent le sol, elles ne se décalent d'une couche qu'une fois repliées (voir fold)
    // carton de 0,5 mm (cotes du patron en mm) : chaque pièce est une dalle épaissie vers l'intérieur, les couches repliées se touchent
    const EP = 0.5;
    const slabOf = makeSlabber(s, k, EP);
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), o);
      pg.add(slabOf(P(n, pts)));
      if (o.only3d) pg.userData.only3d = true;
      n.g.add(pg);
      return pg;
    };
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const layer = (n, ins) => layers.push([n.g.children[n.g.children.length - 1], ins]);
    const cub = (a, b, c, d, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });

    // Fond : base (TB), grands côtés (TLW à gauche, TRW à droite, qui porte le couvercle), petits côtés (TFW, TBW) et pattes d'angle des grands côtés
    // le patron est posé à plat tourné d'un quart de tour : la grande dimension (305 mm) est horizontale, le couvercle en haut
    const rot = new THREE.Group();
    rot.rotation.y = Math.PI / 2;
    content.add(rot);
    const TB = { g: rot, hx: 162, hy: 216.75, sx: qx, sz: qy };
    const TLW = node(TB, 61, 216.75, qh, qy);
    const TRW = node(TB, 263, 216.75, qh, qy);
    const TFW = node(TB, 162, 65.75, qx, qh);
    const TBW = node(TB, 162, 367.75, qx, qh);
    const TCLu = node(TLW, 30, 65.75, qh, qh);
    const TCLd = node(TLW, 30, 367.75, qh, qh);
    const TCRu = node(TRW, 294, 65.75, qh, qh);
    const TCRd = node(TRW, 294, 367.75, qh, qh);
    // Couvercle : dessus (LT) articulé sur TRW, petits côtés (LWu, LWd), grand côté (LRW) à encoche et ses pattes d'angle
    const LT = node(TRW, 325, 216.75, qx, qy);
    const LWu = node(LT, 427, 62, qx, qh);
    const LWd = node(LT, 427, 371.5, qx, qh);
    const LRW = node(LT, 528.5, 216.75, qh, qy);
    const LCRu = node(LRW, 560, 63.5, qh, qh);
    const LCRd = node(LRW, 560, 370, qh, qh);

    add(TB, R(61, 65.75, 263, 367.75), { part: 'front' });
    const pFW = add(TFW, R(62.5, 3.25, 261.5, 64.25), { part: 'side' });
    const pBW = add(TBW, R(62.5, 369.25, 261.5, 430.25), { part: 'side' });
    add(TLW, R(0, 65.75, 61, 367.75), { part: 'side' });
    add(TRW, R(263, 65.75, 325, 367.75), { part: 'side' });
    const pCLu = add(TCLu, [[1.5, 64.25], [1.5, 3.25], [56.3, 3.25], [59.5, 64.33]], { part: 'lid' });
    layer(TCLu, 1);
    const pCLd = add(TCLd, [[1.5, 369.25], [1.5, 430.25], [56.3, 430.25], [59.5, 369.17]], { part: 'lid' });
    layer(TCLd, 1);
    const pCRu = add(TCRu, [[264.5, 64.33], [267.7, 3.25], [320.3, 3.25], [323.5, 64.33]], { part: 'lid' });
    layer(TCRu, 1);
    const pCRd = add(TCRd, [[264.5, 369.17], [267.7, 430.25], [320.3, 430.25], [323.5, 369.17]], { part: 'lid' });
    layer(TCRd, 1);

    add(LT, R(325, 62, 528.5, 371.5), { art: has('front'), part: 'lid' });
    add(LWu, R(326.5, 0, 527, 62), { art: has('back'), part: 'lid' });
    add(LWd, R(326.5, 371.5, 527, 433.5), { art: has('front'), part: 'lid' });
    add(LRW, [[528.5, 63.5], [590.5, 63.5], [590.5, 208.75], ...cub([590.5, 208.75], [586.08, 208.75], [582.5, 212.33], [582.5, 216.75]).slice(1), ...cub([582.5, 216.75], [582.5, 221.17], [586.08, 224.75], [590.5, 224.75]).slice(1), [590.5, 370], [528.5, 370]], { art: has('sideR'), part: 'lid' });
    add(LCRu, [[530, 62.08], [533.2, 1], [589, 1], [589, 62], [590.5, 63.5], [528.5, 63.5]], { part: 'lid' });
    layer(LCRu, 1);
    add(LCRd, [[530, 371.42], [533.2, 432.5], [589, 432.5], [589, 371.5], [590.5, 370], [528.5, 370]], { part: 'lid' });
    layer(LCRd, 1);

    // monté seulement : le patron laisse 1,5 mm de jeu à chaque angle du couvercle, on le comble (sinon on voit dedans par une fente)
    [[TRW, 263, 62, 325, 65.75], [TRW, 263, 367.75, 325, 371.5], [LWu, 325, 0, 326.5, 62], [LWu, 527, 0, 528.5, 62], [LWd, 325, 371.5, 326.5, 433.5], [LWd, 527, 371.5, 528.5, 433.5], [LRW, 528.5, 62, 590.5, 63.5], [LRW, 528.5, 370, 590.5, 371.5]]
      .forEach(([n, x0, y0, x1, y1]) => add(n, R(x0, y0, x1, y1), { part: 'lid', only3d: true, noContour: true }));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const FOLDS = [[61,65.75,61,367.75],[263,367.75,263,65.75],[325,367.75,325,65.75],[528.5,370,528.5,63.5],[261.5,64.25,62.5,64.25],[62.5,369.25,261.5,369.25],[527,62,326.5,62],[326.5,371.5,527,371.5],[61,65.75,0,65.75],[0,367.75,61,367.75],[325,65.75,263,65.75],[263,367.75,325,367.75],[590.5,63.5,528.5,63.5],[528.5,370,590.5,370]];
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // les plis restent visibles pendant le pliage, puis disparaissent une fois la boîte montée
    content.traverse((o) => o.isLine && o.userData.fold && (o.userData.cutKeep = true));

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // grands côtés du fond (avec le couvercle qui les suit), pattes d'angle vers l'intérieur, petits côtés ; puis les parois du couvercle ; enfin le couvercle se rabat
      TLW.g.rotation.z = -step(0.03, 0.16);
      TRW.g.rotation.z = step(0.03, 0.16);
      TCLu.g.rotation.x = step(0.18, 0.28);
      TCRu.g.rotation.x = step(0.18, 0.28);
      TCLd.g.rotation.x = -step(0.18, 0.28);
      TCRd.g.rotation.x = -step(0.18, 0.28);
      TFW.g.rotation.x = step(0.3, 0.42);
      TBW.g.rotation.x = -step(0.3, 0.42);
      LRW.g.rotation.z = step(0.44, 0.54);
      LCRu.g.rotation.x = step(0.56, 0.64);
      LCRd.g.rotation.x = -step(0.56, 0.64);
      LWu.g.rotation.x = step(0.66, 0.74);
      LWd.g.rotation.x = -step(0.66, 0.74);
      layers.forEach(([pg, ins]) => (pg.position.y = ins * EP * k * phase(t, 0.18, 0.64)));
      LT.g.rotation.z = step(0.78, 0.94);
      // jeu de pli de 1,5 mm (petits côtés et pattes d'angle) : repris dès que le pliage commence, sinon on voit un trait à travers ;
      // le patron à plat (t = 0) reste exact, et les petits côtés ne dépassent pas du couvercle
      const jeu = t > 0 ? 1.5 * qh * k : 0;
      [pFW, pCLu, pCRu].forEach((pg) => (pg.position.z = jeu));
      [pBW, pCLd, pCRd].forEach((pg) => (pg.position.z = -jeu));
    }

    // cotes dans le repère tourné : A (largeur) en bas, B (profondeur) à gauche, H (hauteur) en haut
    const yBot = 162 * qx + 40;
    const xLeft = -(216.75 * qy + 40);
    const yTop = -((590.5 - 162) * qx + 40);
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-L / 2, yBot], [L / 2, yBot], L],
      ['B', [xLeft, -Wd / 2], [xLeft, Wd / 2], Wd],
      ['H', [-L / 2, yTop], [-L / 2 + Ht, yTop], Ht],
    ], { pin: true, noFlip: true, lowLift: true });
  }

  // ---------- Boîte à insertion (tuck), 35,6 × 25,6 × 121,6 mm, contours repris du fichier source ----------
  // Étui à quatre faces (avant 35,6 / côté 25,6 / arrière 35,6 / côté 25,1 mm) pris dans un seul patron, avec à gauche une bande de 12,8 mm et une
  // contre-paroi de 35,1 mm qui se replient à l'intérieur (cloison à mi-hauteur). Les deux bouts sont fermés par des rabats antipoussière sur les côtés
  // et par un grand rabat à languette (le rabat de la face arrière) qui rentre dans l'étui. Le patron 2D reprend les tracés du PDF.
  function buildEssence(s, art) {
    const W = s.width;
    const D = s.depth;
    const Ht = s.height;
    const qa = W / 35.6;
    const qb = D / 25.6;
    const qh = Ht / 121.6;
    const k = SCENE_SIZE / Math.max(107 * qa + 64 * qb, 121 * qh + 71 * qb + 20);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const FOLDS = [[109.6,8,113.1,8],[144.2,8,140.7,8],[47.9,35.35,47.9,155.95],[35.1,38.78,35.1,152.52],[83.5,35.35,83.5,155.95],[83.8,35.35,108.03,35.35],[109.1,34.85,109.1,156.45],[108.03,155.95,83.8,155.95],[145.77,35.35,169.8,35.35],[169.8,155.95,145.77,155.95],[144.7,156.45,144.7,34.85],[144.7,34.85,109.1,34.85],[144.7,10,132.85,10],[120.95,10,109.1,10],[109.1,156.45,144.7,156.45],[113.1,181.3,140.7,181.3]];
    // bords des pièces qui sont des plis (donc sans trait de coupe) : un bord est un pli s'il est entièrement porté par un trait de pli du PDF
    const SKIP = [...FOLDS, [120.95, 10, 132.85, 10]];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    // carton de 0,5 mm (cotes du patron en mm) : chaque pièce est une dalle épaissie vers l'intérieur, les couches repliées se touchent
    const EP = 0.5;
    const slabMat = plainMaterials(s).insideMat.clone();
    slabMat.polygonOffset = true;
    slabMat.polygonOffsetFactor = 2;
    slabMat.polygonOffsetUnits = 2;
    const slabOf = (pp) => {
      const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pp.map(([x, z]) => new THREE.Vector2(x * k, -z * k))), { depth: EP * k, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, slabMat);
      m.userData.only3d = true; // à plat seule la feuille est tracée
      m.userData.noCast = true;
      return m;
    };
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, inset: ((o.inset || 0) * EP * k) / 0.006, skipEdges: skipOf(pts) });
      pg.add(slabOf(P(n, pts)));
      n.g.add(pg);
    };
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const cub = (a, b, c, d, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const YB = 191.3;
    const mY = (pts) => pts.map(([x, y]) => [x, YB - y]).reverse(); // symétrie des deux bouts (axe y = 95,65)

    // Pièces : face avant (FA, la base à plat), bande (SB) et contre-paroi (FL) à gauche, côtés (SD1, SD2), face arrière (BK) avec son rabat à languette
    // patron dressé face à la caméra, dans le sens du PDF : le tube est vertical, la contre-paroi à gauche, le bas (rabats « d ») en bas
    const rot = new THREE.Group();
    content.add(rot);
    // base fixe : la face arrière (n° 0 du schéma) ; tout se replie vers la caméra, la face avant imprimée finit devant
    const BK = { g: rot, hx: 126.9, hy: 95.65, sx: qa, sz: qh };
    const SD1 = node(BK, 109.1, 95.65, qb, qh);
    const FA = node(SD1, 83.5, 95.65, qa, qh);
    const SB = node(FA, 47.9, 95.65, qb, qh);
    const FL = node(SB, 35.1, 95.65, qa, qh);
    const SD2 = node(BK, 144.7, 95.65, qb, qh);
    const D1u = node(SD1, 95.65, 35.35, qb, qb);
    const D1d = node(SD1, 95.65, 155.95, qb, qb);
    const D2u = node(SD2, 157.25, 35.35, qb, qb);
    const D2d = node(SD2, 157.25, 155.95, qb, qb);
    const TKu = node(BK, 126.9, 34.85, qa, qb);
    const LPu = node(TKu, 126.9, 10, qa, qb);
    const TKd = node(BK, 126.9, 156.45, qa, qb);
    const LPd = node(TKd, 126.9, 181.3, qa, qb);

    const dust1 = [[83.8, 35.35], [83.8, 31.35], [85.8, 29.35], [88.16, 19.12], ...cub([88.16, 19.12], [88.26, 18.67], [88.67, 18.35], [89.14, 18.35]).slice(1), [105.6, 18.35], [106.6, 32.85], [107.88, 35.16], [108.03, 35.35]];
    const dust2 = [[145.77, 35.35], [145.92, 35.16], [147.2, 32.85], [148.2, 18.35], [164.46, 18.35], ...cub([164.46, 18.35], [164.93, 18.35], [165.34, 18.67], [165.44, 19.12]).slice(1), [167.8, 29.35], [169.8, 31.35], [169.8, 35.35]];
    const lipU = [[109.1, 10], [109.6, 9.13], [109.6, 5], ...cub([109.6, 5], [109.6, 2.24], [111.84, 0], [114.6, 0]).slice(1), [139.2, 0], ...cub([139.2, 0], [141.96, 0], [144.2, 2.24], [144.2, 5]).slice(1), [144.2, 9.13], [144.7, 10], [132.85, 10], [132.35, 9.5], [121.45, 9.5], [120.95, 10]];
    const flapU = [[109.1, 34.85], [144.7, 34.85], [144.7, 10], [132.85, 10], [120.95, 10], [109.1, 10]];
    const flapD = [[109.1, 156.45], [144.7, 156.45], [144.7, 182.05], [141.2, 182.05], [140.7, 181.3], [113.1, 181.3], [112.6, 182.05], [109.1, 182.05]];
    const lipD = [[113.1, 181.3], [140.7, 181.3], [141.2, 182.05], [144.2, 182.05], [144.2, 186.3], ...cub([144.2, 186.3], [144.2, 189.06], [141.96, 191.3], [139.2, 191.3]).slice(1), [114.6, 191.3], ...cub([114.6, 191.3], [111.84, 191.3], [109.6, 189.06], [109.6, 186.3]).slice(1), [109.6, 182.05], [112.6, 182.05]];

    add(FA, R(47.9, 35.35, 83.5, 155.95), { art: has('front'), part: 'front' });
    add(SB, [[35.1, 38.78], [47.9, 35.35], [47.9, 155.95], [35.1, 152.52]], { part: 'glue', inset: 1 });
    add(FL, [[35.1, 38.78], [7, 38.78], ...cub([7, 38.78], [3.14, 38.78], [0, 41.91], [0, 45.78]).slice(1), [0, 145.52], ...cub([0, 145.52], [0, 149.38], [3.14, 152.52], [7, 152.52]).slice(1), [35.1, 152.52]], { part: 'glue', inset: 2 });
    add(SD1, [[83.5, 35.35], [83.8, 35.35], [108.03, 35.35], [108.45, 35.5], [109.1, 35.35], [109.1, 155.95], [108.45, 155.8], [108.03, 155.95], [83.8, 155.95], [83.5, 155.95]], { art: has('sideL'), part: 'side' });
    add(BK, R(109.1, 34.85, 144.7, 156.45), { art: has('back'), part: 'back' });
    add(SD2, [[144.7, 35.35], [145.35, 35.5], [145.77, 35.35], [169.8, 35.35], [169.8, 155.95], [145.77, 155.95], [145.35, 155.8], [144.7, 155.95]], { art: has('sideR'), part: 'side' });
    add(D1u, dust1, { part: 'dust', inset: 1 });
    add(D1d, mY(dust1), { part: 'dust', inset: 1 });
    add(D2u, dust2, { part: 'dust', inset: 1 });
    add(D2d, mY(dust2), { part: 'dust', inset: 1 });
    add(TKu, flapU, { part: 'lid' });
    add(LPu, lipU, { part: 'lid', inset: 1 }); // la languette glisse contre la paroi avant
    add(TKd, flapD, { part: 'lid' });
    add(LPd, lipD, { part: 'lid', inset: 1 });

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // les plis restent visibles pendant le pliage, puis disparaissent une fois la boîte montée
    // plis et traits de coupe sont tracés au-dessus des faces (sinon les bords des pièces de base disparaissent sous elles) pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre du schéma numéroté (0 = face arrière fixe) : 1 et 2 cloison, 3 face avant, 4 et 5 côtés ; 6 à 8 le bas ; 9 à 11 le haut
      FL.g.rotation.z = -step(0.02, 0.1); // 1
      SB.g.rotation.z = -step(0.1, 0.18); // 2
      FA.g.rotation.z = -step(0.18, 0.27); // 3
      SD1.g.rotation.z = -step(0.27, 0.36); // 4
      SD2.g.rotation.z = step(0.36, 0.45); // 5
      D1d.g.rotation.x = D2d.g.rotation.x = -step(0.45, 0.53); // 6
      TKd.g.rotation.x = -step(0.53, 0.61); // 7
      LPd.g.rotation.x = -step(0.61, 0.68); // 8
      D1u.g.rotation.x = D2u.g.rotation.x = step(0.68, 0.77); // 9
      TKu.g.rotation.x = step(0.77, 0.89); // 10
      LPu.g.rotation.x = step(0.89, 0.98); // 11

    }

    // cotes : A (35,6) et B (25,6) sous la face avant et le côté, H (121,6) à gauche du patron
    const xLeft = -(1.5 * W + D + 12.8 * qb + 35.1 * qa + 16); // l'origine est au milieu de la face arrière
    const zBot = 95.65 * qh + 10; // A sous le patron, B au-dessus : les deux étiquettes ne se chevauchent pas
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-W / 2, zBot], [W / 2, zBot], W],
      ['B', [W / 2, -zBot], [W / 2 + D, -zBot], D],
      ['H', [xLeft, -Ht / 2], [xLeft, Ht / 2], Ht],
    ], { pin: true, noFlip: true, lowLift: true });
  }

  // ---------- Boîte hamburger à couvercle (restauration rapide), 95,6 × 103,6 × 65,6 mm, contours repris du fichier source ----------
  // Un seul patron : le fond (base 95,6 × 103,6 mm, parois de 32,8 mm) et, relié par la paroi arrière, le couvercle (dessus 95,6 × 108,6 mm, parois de 32,8 mm).
  // Les parois avant et arrière ont des plis diagonaux : leurs ailettes de coin se replient contre les côtés. La languette du fond (avec sa petite
  // languette de verrouillage) se glisse dans la fente de la paroi avant du couvercle. Le patron 2D reprend les tracés du PDF.
  function buildBurger(s, art) {
    const W = s.width;
    const D = s.depth;
    const Ht = s.height;
    const qa = W / 95.6;
    const qd = D / 103.6;
    const qh = Ht / 65.6;
    const k = SCENE_SIZE / Math.max(177 * qh + 212 * qd + 20, 96 * qa + 76 * qh + 20);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const rotp = (n, u, v) => (n.a ? [u * Math.cos(n.a) - v * Math.sin(n.a), u * Math.sin(n.a) + v * Math.cos(n.a)] : [u, v]);
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    // pièce articulée sur un pli diagonal : son repère est tourné pour que l'axe du pli soit l'axe de rotation (rotation.x)
    const nodeD = (parent, hx, hy, tx, ty, sx, sz, poly) => {
      const dx = (tx - hx) * sx;
      const dz = (ty - hy) * sz;
      const a = Math.atan2(-dz, dx);
      const outer = hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k);
      const al = new THREE.Group();
      al.rotation.y = a;
      outer.add(al);
      const g = new THREE.Group();
      al.add(g);
      // côté de l'ailette par rapport au pli : la rotation vers l'intérieur dépend du signe
      const len = Math.hypot(dx, dz);
      const cx = poly.reduce((t, p) => t + p[0], 0) / poly.length;
      const cy = poly.reduce((t, p) => t + p[1], 0) / poly.length;
      const side = (-(cx - hx) * sx * dz + (cy - hy) * sz * dx) / len;
      return { g, hx, hy, sx, sz, a, sgn: side < 0 ? 1 : -1 };
    };
    const P = (n, pts) => pts.map(([X, Y]) => rotp(n, M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz));
    const polys = [];
    const FOLDS = [[37.8,208.01,133.4,208.01],[133.4,208.01,133.4,311.61],[133.4,311.61,37.8,311.61],[37.8,311.61,37.8,208.01],[133.4,311.61,141.6,344.41],[141.6,344.41,29.6,344.41],[29.6,344.41,37.8,311.61],[37.05,374.21,70.35,374.21],[100.85,374.21,134.15,374.21],[37.8,208.01,29.6,175.21],[29.6,175.21,141.6,175.21],[141.6,175.21,133.4,208.01],[25.2,173.42,37.8,142.41],[37.8,142.41,133.4,142.41],[133.4,142.41,146,173.42],[37.8,142.41,37.8,33.81],[37.8,33.81,69.6,33.81],[101.6,33.81,133.4,33.81],[133.4,33.81,133.4,142.41],[37.8,33.81,24.07,0],[147.14,0,133.4,33.81]];
    // bords des pièces qui sont des plis (donc sans trait de coupe) : un bord est un pli s'il est entièrement porté par un trait de pli du PDF
    const SKIP = [...FOLDS, [69.6, 33.81, 101.6, 33.81], [70.35, 374.21, 100.85, 374.21]];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    // carton de 0,5 mm (les cotes du patron sont en mm) : chaque pièce est une dalle qui s'épaissit vers l'intérieur,
    // et une pièce repliée contre une autre est décalée d'exactement une épaisseur (aucun jour entre les couches)
    const EP = 0.5;
    const slabMat = plainMaterials(s).insideMat.clone();
    slabMat.polygonOffset = true;
    slabMat.polygonOffsetFactor = 2;
    slabMat.polygonOffsetUnits = 2;
    const slabOf = (pp) => {
      const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pp.map(([x, z]) => new THREE.Vector2(x * k, -z * k))), { depth: EP * k, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, slabMat);
      m.userData.only3d = true; // à plat seule la feuille est tracée
      m.userData.noCast = true;
      return m;
    };
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, inset: ((o.inset || 0) * EP * k) / 0.006, skipEdges: skipOf(pts) });
      pg.add(slabOf(P(n, pts)));
      if (o.only3d) pg.userData.only3d = true; // la pièce entière (pas seulement son contour) est absente du patron à plat
      n.g.add(pg);
    };
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const mx = (pts) => pts.map(([x, y]) => [171.2 - x, y]).reverse(); // symétrie par rapport à l'axe du patron (x = 85,6)

    // Pièces : fond (FD), parois gauche/droite (BL, BR), avant (FW) avec languette (T1, T2), arrière (BB) ; couvercle : paroi arrière (LB), dessus (LT), côtés (LL, LR), avant (LF) ; ailettes de coin
    const FD = { g: content, hx: 85.6, hy: 259.81, sx: qa, sz: qd };
    const BL = node(FD, 37.8, 259.81, qh, qd);
    const BR = node(FD, 133.4, 259.81, qh, qd);
    const FW = node(FD, 85.6, 311.61, qa, qh);
    const BB = node(FD, 85.6, 208.01, qa, qh);
    const T1 = node(FW, 85.6, 344.41, qa, qh);
    const T2 = node(T1, 85.6, 374.21, qa, qh);
    const LB = node(BB, 85.6, 175.21, qa, qh);
    const LT = node(LB, 85.6, 142.41, qa, qd);
    const LL = node(LT, 37.8, 88.11, qh, qd);
    const LR = node(LT, 133.4, 88.11, qh, qd);
    const LF = node(LT, 85.6, 33.81, qa, qh);

    const TG = node(LT, 85.6, 33.81, qa, qd); // petite languette découpée par la fente du couvercle
    const fwP = [[37.8, 311.61], [133.4, 311.61], [141.6, 344.41], [29.6, 344.41]];
    const fer = [[133.4, 311.61], [137.52, 315.73], [166.2, 322.9], [166.2, 331.29], [141.6, 344.41]];
    const bbP = [[37.8, 208.01], [133.4, 208.01], [141.6, 175.21], [29.6, 175.21]];
    const bber = [[133.4, 208.01], [137.52, 203.88], [166.2, 196.72], [166.2, 188.33], [141.6, 175.21]];
    const lbP = [[37.8, 142.41], [133.4, 142.41], [146, 173.42], [141.6, 175.21], [29.6, 175.21], [25.2, 173.42]];
    const lber = [[133.4, 142.41], [137.52, 146.53], [166.2, 153.7], [166.2, 158.67], [146, 173.42]];
    // encoche de verrouillage (la fente en U du PDF) découpée dans la paroi avant du couvercle : visible sur la boîte montée
    const lfP = [[37.8, 33.81], [69.6, 33.81], [69.6, 32.31], [70.3, 31.1], [71.1, 30.81], [100.1, 30.81], [100.9, 31.1], [101.6, 32.31], [101.6, 33.81], [133.4, 33.81], [147.14, 0], [24.07, 0]];
    const lfer = [[133.4, 33.81], [147.14, 0], [166.2, 13.92], [166.2, 22.51], [137.52, 29.69]];
    const FEL = nodeD(FW, 37.8, 311.61, 29.6, 344.41, qa, qh, mx(fer));
    const FER = nodeD(FW, 133.4, 311.61, 141.6, 344.41, qa, qh, fer);
    const BEL = nodeD(BB, 37.8, 208.01, 29.6, 175.21, qa, qh, mx(bber));
    const BER = nodeD(BB, 133.4, 208.01, 141.6, 175.21, qa, qh, bber);
    const LEL = nodeD(LB, 37.8, 142.41, 25.2, 173.42, qa, qh, mx(lber));
    const LER = nodeD(LB, 133.4, 142.41, 146, 173.42, qa, qh, lber);
    const FFL = nodeD(LF, 37.8, 33.81, 24.07, 0, qa, qh, mx(lfer));
    const FFR = nodeD(LF, 133.4, 33.81, 147.14, 0, qa, qh, lfer);

    add(FD, R(37.8, 208.01, 133.4, 311.61), { part: 'front' });
    add(FW, fwP, { part: 'side' });
    add(BB, bbP, { art: has('back'), part: 'back' });
    add(BL, [[37.8, 208.01], [5, 199.81], [0, 240.81], [0, 318.56], [5, 319.81], [37.8, 311.61]], { art: has('sideL'), part: 'side' });
    add(BR, mx([[37.8, 208.01], [5, 199.81], [0, 240.81], [0, 318.56], [5, 319.81], [37.8, 311.61]]), { art: has('sideR'), part: 'side' });
    add(T1, [[29.6, 344.41], [141.6, 344.41], [134.15, 374.21], [37.05, 374.21]], { part: 'lid', inset: 1 });
    add(T2, [[37.05, 374.21], [134.15, 374.21], [130.4, 389.21], [40.8, 389.21]], { part: 'lid', inset: 1 });
    add(FEL, mx(fer), { part: 'lid', inset: 1 });
    add(FER, fer, { part: 'lid', inset: 1 });
    add(BEL, mx(bber), { part: 'lid', inset: 1 });
    add(BER, bber, { part: 'lid', inset: 1 });
    add(LB, lbP, { art: has('back'), part: 'lid' });
    add(LT, R(37.8, 33.81, 133.4, 142.41), { art: has('front'), part: 'lid' });
    // petite langue découpée par la fente en U : elle tient au dessus et vient se loger dans la fente de la paroi avant
    add(TG, [[69.6, 33.81], [69.6, 32.31], [70.3, 31.1], [71.1, 30.81], [100.1, 30.81], [100.9, 31.1], [101.6, 32.31], [101.6, 33.81]], { part: 'lid' });
    // côtés du couvercle : contour complet à plat ; monté, on retire la bande de 2,5 qui dépasserait sous la paroi avant (deux petites pointes grises aux angles)
    const llFlat = [[37.8, 33.81], [5, 25.61], [0, 26.86], [0, 149.36], [5, 150.61], [37.8, 142.41]];
    const llUp = [[37.8, 33.81], [5, 25.61], [2.5, 26.24], [2.5, 149.99], [5, 150.61], [37.8, 142.41]];
    add(LL, llFlat, { art: has('sideL'), part: 'lid', only2d: true });
    add(LR, mx(llFlat), { art: has('sideR'), part: 'lid', only2d: true });
    add(LL, llUp, { art: has('sideL'), part: 'lid', only3d: true });
    add(LR, mx(llUp), { art: has('sideR'), part: 'lid', only3d: true });
    add(LF, lfP, { art: has('front'), part: 'lid' });
    add(LEL, mx(lber), { part: 'lid', inset: 1 });
    add(LER, lber, { part: 'lid', inset: 1 });
    add(FFL, mx(lfer), { part: 'lid', inset: 1 });
    add(FFR, lfer, { part: 'lid', inset: 1 });

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // petites fentes en U du PDF (languette de verrouillage) : traits de coupe seuls
    const slit = (n, pts) => {
      const q = P(n, pts);
      n.g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(q.map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), cutMat));
    };
    slit(LT, [[69.6, 33.81], [69.6, 32.31], [70.3, 31.1], [71.1, 30.81], [100.1, 30.81], [100.9, 31.1], [101.6, 32.31], [101.6, 33.81]]);
    slit(T1, [[70.35, 374.21], [70.35, 372.71], [71.05, 371.5], [71.85, 371.21], [99.35, 371.21], [100.15, 371.5], [100.85, 372.71], [100.85, 374.21]]);
    // plis et traits de coupe sont tracés au-dessus des faces (sinon les bords des pièces de base disparaissent sous elles) pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));

    function fold(t) {
      // les parois penchent vers l'extérieur (les plis diagonaux du PDF : 8,2 mm de plus de chaque côté sur 32,8 mm de haut) : large au pli du milieu, comme un pain à hamburger
      const lean = Math.atan(8.2 / 32.8);
      const WA = Math.PI / 2 - lean;
      // ordre du schéma numéroté : 1 avant du couvercle, 2 paroi arrière du couvercle, 3 ailettes du couvercle, 4 côtés du couvercle,
      // 5 paroi arrière du fond, 6 avant du fond, 7 ailettes du fond, 8 côtés du fond, 9 et 10 languette, 11 le couvercle se rabat
      // étapes à la suite sans temps mort ; vitesse moitié linéaire, moitié adoucie (pas d'arrêt entre deux étapes)
      const step = (a, b, ang = Math.PI / 2) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return ang * (0.5 * u + 0.5 * u * u * (3 - 2 * u)); };
      const ears = (list, a, b) => list.forEach((n) => (n.g.rotation.x = n.sgn * step(a, b)));
      LF.g.rotation.x = step(0.01, 0.09, WA);
      LT.g.rotation.x = step(0.09, 0.18, WA); // pli 2 : le dessus se dresse par rapport à sa paroi arrière (sa forme finale)
      ears([FFL, FFR, LEL, LER], 0.18, 0.26);
      // côtés du couvercle plus évasés (≈ 23°) : la paroi avant s'élargit de 13,73 de chaque côté sur 33,81 de haut ;
      // ils recouvrent ainsi les ailettes et le haut des côtés du fond
      const WL = Math.PI / 2 - Math.atan(13.73 / (33.81 * Math.cos(lean))); // l'arête du côté suit alors celle de la paroi avant inclinée
      LL.g.rotation.z = -step(0.26, 0.35, WL);
      LR.g.rotation.z = step(0.26, 0.35, WL);
      // 5 : la paroi arrière du fond se lève et le couvercle, ouvert, vient se poser à plat sur la table (les deux parois arrière ont la même hauteur)
      BB.g.rotation.x = step(0.35, 0.45, WA);
      FW.g.rotation.x = -step(0.45, 0.53, WA);
      ears([FEL, FER, BEL, BER], 0.53, 0.61);
      BL.g.rotation.z = -step(0.61, 0.69, WA);
      BR.g.rotation.z = step(0.61, 0.69, WA);
      // la languette sert d'appui au couvercle : la partie 9 se plie de 30° vers l'intérieur de la boîte, la partie 10 est parallèle au sol (π − angle de la paroi − 30°)
      T1.g.rotation.x = -step(0.69, 0.75, Math.PI / 6);
      T2.g.rotation.x = -step(0.75, 0.81, Math.PI - WA - Math.PI / 6);
      // 11 : le couvercle tourne autour de la charnière arrière
      LB.g.rotation.x = -2 * BB.g.rotation.x + step(0.81, 0.99, 2 * WA + 2 * lean);
      // à la fermeture la languette descend dans l'encoche de la paroi avant (il reste un mince liseré, comme sur la boîte montée d'origine)
      TG.g.rotation.x = step(0.81, 0.99, WA - 0.3);
    }

    // cotes : A (95,6) sous le patron, B (103,6) à gauche, H (65,6) à droite
    const xSide = 47.8 * qa + 37.8 * qh + 22;
    const zBot = 51.8 * qd + 77.6 * qh + 22;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-W / 2, zBot], [W / 2, zBot], W],
      ['B', [-xSide, -D / 2], [-xSide, D / 2], D],
      ['H', [xSide, -Ht / 2], [xSide, Ht / 2], Ht],
    ], { pin: true, noFlip: true, lowLift: true, groundParts: ['front'] }); // sol = le fond : la boîte ne saute pas pendant le pliage
  }

  // ---------- Boîte postale carrée ouverte (300 × 300 × 50 mm), contours repris du fichier source ----------
  // Fond 300 × 300 mm, quatre parois de 50 mm ; la paroi arrière est doublée (bande de pli et rabat rentrant), les parois gauche et droite portent
  // des ailettes d'angle qui se replient contre les parois arrière et avant. Le couvercle est articulé sur la paroi avant, ses côtés rentrent dans
  // la boîte et sa languette (à encoche pour le doigt) se glisse à l'arrière. Le patron 2D reprend les tracés du PDF.
  function buildSquare(s, art) {
    const W = s.width;
    const D = s.depth;
    const Ht = s.height;
    const qx = W / 300;
    const qy = D / 300;
    const qh = Ht / 50;
    const k = SCENE_SIZE / Math.max(593 * qy + 218 * qh + 10, 300 * qx + 97 * qh + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const FOLDS = [[50,63.5,347,63.5],[47.75,68.5,349.25,68.5],[47.75,118.5,349.25,118.5],[348.5,120,348.5,417],[349.25,418.5,47.75,418.5],[48.5,417,48.5,120],[349.25,468.5,47.75,468.5],[347,470,347,762.5],[347,762.5,206,762.5],[191,762.5,50,762.5],[50,762.5,50,470],[0,120,48.5,120],[48.5,417,0,417],[397,417,348.5,417],[348.5,120,397,120]];
    // bords des pièces qui sont des plis (donc sans trait de coupe) : un bord est un pli s'il est entièrement porté par un trait de pli du PDF
    const SKIP = [...FOLDS];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const TH = (0.8 * k) / 0.006; // épaisseur du carton 0,8 mm : une couche (inset 1) = 0,8 mm au lieu de 0,006 unité de scène ; les couches se touchent (dalles de 0,8 mm côté intérieur)
    const slabMat = plainMaterials(s).insideMat.clone();
    slabMat.polygonOffset = true;
    slabMat.polygonOffsetFactor = 2;
    slabMat.polygonOffsetUnits = 2;
    // dalle d'épaisseur : prolonge la feuille de 0,8 mm vers l'intérieur (+y local) ; à plat seule la feuille est tracée
    const slabOf = (pp) => {
      const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pp.map(([x, z]) => new THREE.Vector2(x * k, -z * k))), { depth: 0.8 * k, bevelEnabled: false, curveSegments: 8 });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, slabMat);
      m.userData.only3d = true;
      m.userData.noCast = true;
      return m;
    };
    const mkPanel = (n, pts, o) => {
      const pg = panel(P(n, pts), o);
      pg.add(slabOf(P(n, pts)));
      return pg;
    };
    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(mkPanel(n, pts, { ...o, inset: (o.inset || 0) * TH, skipEdges: skipOf(pts) })));
    const mx = (pts) => pts.map(([x, y]) => [397 - x, y]).reverse(); // symétrie par rapport à l'axe du patron (x = 198,5)
    const cub = (a, b, c, d, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });

    // Pièces : fond (BS), parois gauche/droite (WL, WR) et leurs ailettes, paroi arrière (WB) avec bande (SP) et rabat (LB), paroi avant (FW), couvercle (LD) avec côtés (LSL, LSR) et languette (LP)
    // le patron est posé à plat tourné d'un demi-tour : le couvercle (avec son encoche) en haut, la paroi arrière doublée en bas
    const rot = new THREE.Group();
    rot.rotation.y = Math.PI;
    content.add(rot);
    const BS = { g: rot, hx: 198.5, hy: 268.5, sx: qx, sz: qy };
    const WL = node(BS, 48.5, 268.5, qh, qy);
    const WR = node(BS, 348.5, 268.5, qh, qy);
    const TFL = node(WL, 24, 120, qh, qx);
    const TFR = node(WR, 373, 120, qh, qx);
    const BFL = node(WL, 24, 417, qh, qx);
    const BFR = node(WR, 373, 417, qh, qx);
    const WB = node(BS, 198.5, 118.5, qx, qh);
    const SP = node(WB, 198.5, 68.5, qx, qh);
    const LB = node(SP, 198.5, 63.5, qx, qh);
    const FW = node(BS, 198.5, 418.5, qx, qh);
    const LD = node(FW, 198.5, 468.5, qx, qy);
    const LSL = node(LD, 50, 616, qh, qy);
    const LSR = node(LD, 347, 616, qh, qy);
    const LP = node(LD, 198.5, 762.5, qx, qh);

    const tfl = [[0, 120], [0, 0], [42.75, 0], [47.75, 68.5], [47.75, 118.5], [48.5, 120]];
    const bfl = [[48.5, 417], [0, 417], [0, 468.5], [47.75, 468.5], [47.75, 418.5]];
    const lsr = [[347, 470], [385.63, 484.06], ...cub([385.63, 484.06], [391.56, 486.22], [395.5, 491.85], [395.5, 498.16]).slice(1), [395.5, 734.35], ...cub([395.5, 734.35], [395.5, 740.65], [391.56, 746.28], [385.63, 748.44]).slice(1), [347, 762.5]];
    const lip = [[50, 762.5], [191, 762.5], ...cub([191, 762.5], [191, 766.64], [194.36, 770], [198.5, 770]).slice(1), ...cub([198.5, 770], [202.64, 770], [206, 766.64], [206, 762.5]).slice(1), [347, 762.5], [332.94, 801.13], ...cub([332.94, 801.13], [330.79, 807.06], [325.15, 811], [318.84, 811]).slice(1), [78.16, 811], ...cub([78.16, 811], [71.85, 811], [66.22, 807.06], [64.06, 801.13]).slice(1)];
    const lb = [[50, 63.5], [50, 15.75], [108.5, 15.75], [110, 12], [165.5, 12], [168.5, 15.75], [228.5, 15.75], [230, 12], [285.5, 12], [288.5, 15.75], [347, 15.75], [347, 63.5]];

    add(BS, [[47.75, 118.5], [349.25, 118.5], [348.5, 120], [348.5, 417], [349.25, 418.5], [47.75, 418.5], [48.5, 417], [48.5, 120]], { art: has('front'), part: 'front' });
    add(WL, [[0, 120], [48.5, 120], [48.5, 417], [0, 417]], { art: has('sideL'), part: 'side' });
    add(WR, mx([[0, 120], [48.5, 120], [48.5, 417], [0, 417]]), { art: has('sideR'), part: 'side' });
    add(WB, [[47.75, 68.5], [349.25, 68.5], [349.25, 118.5], [47.75, 118.5]], { art: has('back'), part: 'back' });
    add(FW, [[47.75, 418.5], [349.25, 418.5], [349.25, 468.5], [47.75, 468.5]], { art: has('front'), part: 'side' });
    add(TFL, tfl, { part: 'lid', inset: -0.86 });
    add(TFR, mx(tfl), { part: 'lid', inset: -0.86 });
    add(BFL, bfl, { part: 'lid', inset: -0.86 });
    add(BFR, mx(bfl), { part: 'lid', inset: -0.86 });
    add(SP, [[50, 63.5], [347, 63.5], [349.25, 68.5], [47.75, 68.5]], { part: 'back', inset: 1 });
    add(LB, lb, { part: 'lid', inset: 0.0001 }); // accrochée à la bande SP : sans décalage elle reste raccordée au pli
    add(LD, [[47.75, 468.5], [349.25, 468.5], [347, 470], [347, 762.5], [50, 762.5], [50, 470]], { art: has('front'), part: 'lid' });
    add(LSR, lsr, { part: 'lid', inset: -0.86 });
    add(LSL, mx(lsr), { part: 'lid', inset: -0.86 });
    add(LP, lip, { part: 'lid', inset: 1 });
    // boîte fermée : le dessus du couvercle s'arrête 6 mm avant le bord de la paroi avant (fente) ; bande de 3D seulement qui prolonge le dessus jusqu'au bord
    LD.g.add(mkPanel(LD, [[47.75, 762.5], [349.25, 762.5], [349.25, 768.5], [47.75, 768.5]], { part: 'lid', only3d: true, noContour: true }));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces (sinon les bords des pièces de base disparaissent sous elles) pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // côtés et ailettes d'angle, parois arrière (bande puis rabat rentrant) et avant, côtés du couvercle, puis le couvercle se rabat avec sa languette
      WL.g.rotation.z = -step(0.03, 0.12);
      WR.g.rotation.z = step(0.03, 0.12);
      TFL.g.rotation.x = TFR.g.rotation.x = step(0.13, 0.22);
      BFL.g.rotation.x = BFR.g.rotation.x = -step(0.13, 0.22);
      WB.g.rotation.x = step(0.24, 0.32);
      FW.g.rotation.x = -step(0.24, 0.32);
      SP.g.rotation.x = step(0.33, 0.4);
      LB.g.rotation.x = step(0.4, 0.47);
      LSL.g.rotation.z = -step(0.49, 0.56);
      LSR.g.rotation.z = step(0.49, 0.56);
      LP.g.rotation.x = -step(0.57, 0.64);
      LD.g.rotation.x = -step(0.66, 0.92);
    }

    // cotes dans le repère tourné : A (300) au-dessus du patron, B (300) à droite, H (50) à gauche
    const xSide = 198.5 * qx + 20;
    const zBot = 543 * qy + 40;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-W / 2, -zBot], [W / 2, -zBot], W],
      ['B', [xSide, -D / 2], [xSide, D / 2], D],
      ['H', [-xSide, -Ht / 2], [-xSide, Ht / 2], Ht],
    ], { pin: true, noFlip: true, lowLift: true });
  }

  // ---------- Boîte carrée à couvercle (gâteau, cadeau), 102 × 101 × 25 mm, contours repris du fichier source ----------
  // Deux plateaux en croix, à parois doublées : le fond (base 102 × 101 mm, parois de 25 mm) et le couvercle (dessus 107 × 106 mm, parois de 19 mm). Chaque
  // paroi se prolonge par un rabat qui se replie à l'intérieur et par une languette ; les ailettes d'angle arrondies se rabattent contre les côtés.
  // Le couvercle se retourne ensuite et vient coiffer le fond. Le patron 2D reprend les tracés du PDF.
  function buildCake(s, art) {
    const W = s.width;
    const D = s.depth;
    const Ht = s.height;
    const qa = W / 102;
    const qb = D / 101;
    const qh = Ht / 25;
    const k = SCENE_SIZE / Math.max(455 * Math.max(qa, qh), 222 * Math.max(qb, qh) + 40);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pièces repliées à l'intérieur : à plat elles touchent le sol, elles ne se décalent d'une couche qu'une fois repliées
    const FOLDS = [[60,34.5,161,34.5],[161.5,35,161.5,59.5],[161.5,59.5,59.5,59.5],[160,10,61,10],[59.5,35,59.5,59.5],[59.5,160.5,161.5,160.5],[161,185.5,60,185.5],[61,210,160,210],[59.5,160.5,59.5,185],[161.5,185,161.5,160.5],[59.5,59.5,59.5,160.5],[34.5,59.5,34.5,160.5],[10,60.5,10,159.5],[186.5,59.5,186.5,160.5],[161.5,160.5,161.5,59.5],[211,159.5,211,60.5],[294,38,400,38],[400.5,38.5,400.5,57],[400.5,57,293.5,57],[399,19.5,295,19.5],[293.5,38.5,293.5,57],[293.5,163,293.5,181.5],[400.5,181.5,400.5,163],[293.5,163,400.5,163],[400,182,294,182],[295,200.5,399,200.5],[293.5,57,293.5,163],[274.5,57,274.5,163],[256,58,256,162],[419.5,57,419.5,163],[400.5,163,400.5,57],[438,162,438,58],[161.5,59.5,161.5,59.5]];
    // bords des pièces qui sont des plis (donc sans trait de coupe) : un bord est un pli s'il est entièrement porté par un trait de pli du PDF
    const SKIP = [...FOLDS];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(panel(P(n, pts), { ...o, skipEdges: skipOf(pts) })));
    // décalage d'épaisseur (mm × 0,006) vers l'intérieur : négatif pour les pièces retournées de 180° (leur +y regarde la paroi), sinon elles se superposent à la face visible
    const lay = (n, ins) => layers.push([n.g.children[n.g.children.length - 1], ins]);
    const cub = (a, b, c, d, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    // symétries : fond (axes x = 110,5 et y = 110) et couvercle (axes x = 347 et y = 110)
    const mk = (cx) => (pts) => pts.map(([x, y]) => [2 * cx - x, y]).reverse();
    const mkY = (pts) => pts.map(([x, y]) => [x, 220 - y]).reverse();
    const mxT = mk(110.5);
    const mxL = mk(347);
    // coin arrondi de l'ailette (rayon 4) : (x, y) = point de départ sur le bord vertical, signe selon le côté
    const bar = (xh, xo, y0, y1, r = 4) => {
      const s2 = xo < xh ? -1 : 1;
      return [[xh, y0], [xo - s2 * r, y0], ...cub([xo - s2 * r, y0], [xo - s2 * r + s2 * r * 0.45, y0], [xo, y0 + r * 0.45 + 0 * r], [xo, y0 + r]).slice(1), [xo, y1 - r], ...cub([xo, y1 - r], [xo, y1 - r * 0.45 + 0], [xo - s2 * r + s2 * r * 0.45, y1], [xo - s2 * r, y1]).slice(1), [xh, y1]];
    };

    // Pièces d'un plateau : base (b), parois haut/bas/gauche/droite (t, bt, l, r), leurs rabats (f…) et languettes (lp…), ailettes d'angle (c…)
    const org = { g: content, hx: 231, hy: 110, sx: qa, sz: qb };
    const trays = [];
    function tray(cx, o) {
      // o : [x0, x1, y0, y1] de la base ; wh : hauteur des parois ; fh : rabat ; lh : languette haut/bas ; ls : languette gauche/droite
      const [x0, x1, y0, y1] = o.base;
      const wh = o.wh;
      const fh = o.fh;
      const B = node(org, cx, 110, qa, qb);
      const WT = node(B, cx, y0, qa, qh);
      const WB = node(B, cx, y1, qa, qh);
      const WL = node(B, x0, 110, qh, qb);
      const WR = node(B, x1, 110, qh, qb);
      const FT = node(WT, cx, y0 - wh, qa, qh);
      const FB = node(WB, cx, y1 + wh, qa, qh);
      const FL = node(WL, x0 - wh, 110, qh, qb);
      const FR = node(WR, x1 + wh, 110, qh, qb);
      const LT = node(FT, cx, y0 - wh - fh, qa, qh);
      const LBt = node(FB, cx, y1 + wh + fh, qa, qh);
      const LL = node(FL, x0 - wh - fh, 110, qh, qb);
      const LR = node(FR, x1 + wh + fh, 110, qh, qb);
      const cTL = node(WT, x0, y0 - wh / 2, qb, qh);
      const cTR = node(WT, x1, y0 - wh / 2, qb, qh);
      const cBL = node(WB, x0, y1 + wh / 2, qb, qh);
      const cBR = node(WB, x1, y1 + wh / 2, qb, qh);
      const T = { B, WT, WB, WL, WR, FT, FB, FL, FR, LT, LBt, LL, LR, cTL, cTR, cBL, cBR };
      trays.push(T);
      return T;
    }

    // Fond : base 59,5–161,5 × 59,5–160,5 ; parois de 25 mm, rabats de 24,5 mm, languettes de 10 mm
    const tr = tray(110.5, { base: [59.5, 161.5, 59.5, 160.5], wh: 25, fh: 24.5 });
    const trTop = [[59.5, 59.5], [161.5, 59.5], [161.5, 35], [161, 34.5], [60, 34.5], [59.5, 35]];
    const trFlap = [[60, 34.5], [161, 34.5], [161, 10], [160, 10], [61, 10], [60, 10]];
    const trLip = [[61, 10], [160, 10], [157.88, 0], [63.13, 0]];
    const trSideW = [[59.5, 59.5], [59.5, 160.5], [34.5, 160.5], [34.5, 59.5]];
    const trSideF = [[34.5, 59.5], [34.5, 160.5], [10, 160.5], [10, 159.5], [10, 60.5], [10, 59.5]];
    const trSideLip = [[10, 60.5], [10, 159.5], [0, 149.5], [0, 70.5]];
    const trBar = bar(59.5, 25.5, 35, 59.5);
    add(tr.B, [[59.5, 59.5], [161.5, 59.5], [161.5, 160.5], [59.5, 160.5]], { part: 'front' });
    add(tr.WT, trTop, { part: 'side' });
    add(tr.WB, mkY(trTop), { part: 'side' });
    add(tr.WL, trSideW, { part: 'side' });
    add(tr.WR, mxT(trSideW), { part: 'side' });
    add(tr.FT, trFlap, { part: 'lid', inset: 1, lining: true });
    lay(tr.FT, -2);
    add(tr.FB, mkY(trFlap), { part: 'lid', inset: 1, lining: true });
    lay(tr.FB, -2);
    add(tr.FL, trSideF, { part: 'lid', inset: 1, lining: true });
    lay(tr.FL, -2);
    add(tr.FR, mxT(trSideF), { part: 'lid', inset: 1, lining: true });
    lay(tr.FR, -2);
    add(tr.LT, trLip, { part: 'lid', inset: 2, lining: true });
    lay(tr.LT, -3);
    add(tr.LBt, mkY(trLip), { part: 'lid', inset: 2, lining: true });
    lay(tr.LBt, -3);
    add(tr.LL, trSideLip, { part: 'lid', inset: 2, lining: true });
    lay(tr.LL, -3);
    add(tr.LR, mxT(trSideLip), { part: 'lid', inset: 2, lining: true });
    lay(tr.LR, -3);
    add(tr.cTL, trBar, { part: 'lid', inset: 3, lining: true });
    lay(tr.cTL, 3);
    add(tr.cTR, mxT(trBar), { part: 'lid', inset: 3, lining: true });
    lay(tr.cTR, 3);
    add(tr.cBL, mkY(trBar), { part: 'lid', inset: 3, lining: true });
    lay(tr.cBL, 3);
    add(tr.cBR, mxT(mkY(trBar)), { part: 'lid', inset: 3, lining: true });
    lay(tr.cBR, 3);

    // Couvercle : base 293,5–400,5 × 57–163 ; parois de 19 mm, rabats de 18,5 mm, languettes de 15 mm
    const ld = tray(347, { base: [293.5, 400.5, 57, 163], wh: 19, fh: 18.5 });
    const ldTop = [[293.5, 57], [400.5, 57], [400.5, 38.5], [400, 38], [294, 38], [293.5, 38.5]];
    const ldFlap = [[294, 38], [400, 38], [400, 19.5], [399, 19.5], [295, 19.5], [294, 19.5]];
    const ldLip = [[295, 19.5], [399, 19.5], [395.81, 4.5], [298.19, 4.5]];
    const ldSideW = [[293.5, 57], [293.5, 163], [274.5, 163], [274.5, 57]];
    const ldSideF = [[274.5, 57], [274.5, 163], [256, 162], [256, 58]];
    const ldSideLip = [[256, 58], [256, 162], [241, 147], [241, 73]];
    const ldBar = bar(293.5, 258.5, 38.5, 57);
    add(ld.B, [[293.5, 57], [400.5, 57], [400.5, 163], [293.5, 163]], { art: has('front'), part: 'lid' });
    add(ld.WT, ldTop, { art: has('back'), part: 'lid' });
    add(ld.WB, mkY(ldTop), { art: has('front'), part: 'lid' });
    add(ld.WL, ldSideW, { art: has('sideL'), part: 'lid' });
    add(ld.WR, mxL(ldSideW), { art: has('sideR'), part: 'lid' });
    add(ld.FT, ldFlap, { part: 'lid', inset: 1, lining: true });
    lay(ld.FT, -2);
    add(ld.FB, mkY(ldFlap), { part: 'lid', inset: 1, lining: true });
    lay(ld.FB, -2);
    add(ld.FL, ldSideF, { part: 'lid', inset: 1, lining: true });
    lay(ld.FL, -2);
    add(ld.FR, mxL(ldSideF), { part: 'lid', inset: 1, lining: true });
    lay(ld.FR, -2);
    add(ld.LT, ldLip, { part: 'lid', inset: 2, lining: true });
    lay(ld.LT, -3);
    add(ld.LBt, mkY(ldLip), { part: 'lid', inset: 2, lining: true });
    lay(ld.LBt, -3);
    add(ld.LL, ldSideLip, { part: 'lid', inset: 2, lining: true });
    lay(ld.LL, -3);
    add(ld.LR, mxL(ldSideLip), { part: 'lid', inset: 2, lining: true });
    lay(ld.LR, -3);
    add(ld.cTL, ldBar, { part: 'lid', inset: 3, lining: true });
    lay(ld.cTL, 3);
    add(ld.cTR, mxL(ldBar), { part: 'lid', inset: 3, lining: true });
    lay(ld.cTR, 3);
    add(ld.cBL, mkY(ldBar), { part: 'lid', inset: 3, lining: true });
    lay(ld.cBL, 3);
    add(ld.cBR, mxL(mkY(ldBar)), { part: 'lid', inset: 3, lining: true });
    lay(ld.cBR, 3);

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces (sinon les bords des pièces de base disparaissent sous elles) pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // une fois le couvercle posé, les traits du fond (cachés dessous) ne doivent plus transparaître ; ceux du couvercle disparaissent juste après
    trays[0].B.g.traverse((o) => o.isLine && (o.userData.hideAfter = 0.88));
    trays[1].B.g.traverse((o) => o.isLine && (o.userData.hideAfter = 0.95));
    // les pièces repliées à l'intérieur (ailettes, languettes, rabats) : leur contour disparaît dès qu'elles sont en place (on ne le verrait pas sur une vraie boîte), leurs plis restent pendant le mouvement
    [[['cTL', 'cTR', 'cBL', 'cBR'], 0.1], [['LL', 'LR'], 0.25], [['FL', 'FR'], 0.42], [['LT', 'LBt'], 0.49], [['FT', 'FB'], 0.58]].forEach(([keys, tEnd]) =>
      trays.forEach((T) => keys.forEach((key) => T[key].g.children.forEach((c) => 'part' in c.userData && c.children.forEach((o) => o.isLine && !o.userData.fold && (o.userData.hideAfter = tEnd))))));
    // plateaux pliés : les fentes de coupe des coins (entre ailettes et parois) ne se voient plus, seuls les plis du bord restent jusqu'à la fin
    trays.forEach((T) => T.B.g.traverse((o) => o.isLine && !o.userData.fold && (o.userData.hideAfter = Math.min(o.userData.hideAfter ?? 1, 0.6))));

    // boîte fermée : fines arêtes grises sur les bords extérieurs du fond et du couvercle (sinon le tout se lit comme un bloc blanc sans repère : on ne voit ni la jonction ni les arêtes)
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    const edge = (n, pts) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.002, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      n.g.add(l);
      edges.push(l);
    };
    edge(tr.WT, trTop);
    edge(tr.WB, mkY(trTop));
    edge(tr.WL, trSideW);
    edge(tr.WR, mxT(trSideW));
    edge(ld.B, [[293.5, 57], [400.5, 57], [400.5, 163], [293.5, 163]]);
    edge(ld.WT, ldTop);
    edge(ld.WB, mkY(ldTop));
    edge(ld.WL, ldSideW);
    edge(ld.WR, mxL(ldSideW));

    const lid0 = ld.B.g.position.clone();
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre noté, pour les deux plateaux en même temps : 1 ailettes d'angle ; 2 parois haut et bas ; 3 languettes gauche et droite ;
      // 4 parois gauche et droite ; 5 rabats gauche et droite (à l'intérieur) ; 6 languettes haut et bas ; 7 rabats haut et bas. Puis le couvercle se retourne et vient coiffer le fond.
      // Les languettes se plient dans le sens inverse du rabat : elles restent à l'intérieur de la boîte.
      trays.forEach((T) => {
        T.cTL.g.rotation.z = -step(0.03, 0.1);
        T.cTR.g.rotation.z = step(0.03, 0.1);
        T.cBL.g.rotation.z = -step(0.03, 0.1);
        T.cBR.g.rotation.z = step(0.03, 0.1);
        T.WT.g.rotation.x = step(0.11, 0.18);
        T.WB.g.rotation.x = -step(0.11, 0.18);
        T.LL.g.rotation.z = step(0.19, 0.25);
        T.LR.g.rotation.z = -step(0.19, 0.25);
        T.WL.g.rotation.z = -step(0.26, 0.33);
        T.WR.g.rotation.z = step(0.26, 0.33);
        T.FL.g.rotation.z = -step(0.34, 0.42, Math.PI);
        T.FR.g.rotation.z = step(0.34, 0.42, Math.PI);
        T.LT.g.rotation.x = -step(0.43, 0.49);
        T.LBt.g.rotation.x = step(0.43, 0.49);
        T.FT.g.rotation.x = step(0.5, 0.58, Math.PI);
        T.FB.g.rotation.x = -step(0.5, 0.58, Math.PI);
      });
      edges.forEach((l) => (l.visible = t >= 0.98));
      layers.forEach(([pg, ins]) => (pg.position.y = ins * 0.0012 * phase(t, 0.03, 0.58)));
      // le couvercle se retourne, passe au-dessus du fond puis descend sur lui
      const wall = 25 * qh * k;
      const rise = phase(t, 0.64, 0.76) * (wall + 40 * qh * k) - phase(t, 0.91, 0.98) * 40 * qh * k;
      ld.B.g.rotation.x = step(0.64, 0.76, Math.PI);
      ld.B.g.position.set(lid0.x - phase(t, 0.77, 0.9) * 236.5 * qa * k, lid0.y + rise, lid0.z);
    }

    // cotes : A (102) et B (101) autour du fond, H (25) à droite
    const xT = (110.5 - 231) * qa;
    const zBot = 110 * qb + 26;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [xT - W / 2, zBot], [xT + W / 2, zBot], W],
      ['B', [-231 * qa - 14, -D / 2], [-231 * qa - 14, D / 2], D],
      ['H', [231 * qa + 14, -Ht / 2], [231 * qa + 14, Ht / 2], Ht],
    ], { pin: true, noFlip: true, lowLift: true, groundParts: ['front'] });
  }

  // ---------- Coffret à poignée (étui à deux pans), 302 × 152 × 182 mm, contours repris du fichier source ----------
  // Étui à quatre faces (avant 302 / côté 152 / arrière 302 / côté 151 mm) collé par une patte. Les faces avant et arrière se prolongent en haut par un grand rabat
  // à deux pans (la moitié basse ferme le dessus, la moitié haute forme la poignée à trou) ; les côtés portent un pignon triangulaire fendu. Le fond se ferme par
  // quatre rabats. Le patron 2D reprend les tracés du PDF.
  function buildCarry(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 302;
    const qb = B / 152;
    const qh = H / 182;
    const k = SCENE_SIZE / Math.max(302 * qa + 152 * qb + 152 * qb + 60, 439 * Math.max(qh, qb) + 40);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pièces repliées à l'intérieur : à plat elles touchent le sol, elles ne se décalent d'une couche qu'une fois repliées
    const FOLDS = [[45,151,347,151],[347,151,347,332.7],[346.29,333,45.72,333],[45,332.7,45,151],[348.67,149.5,497.32,149.5],[499,151,499,332.7],[498.29,333,347.72,333],[499,151,801,151],[801,151,801,332.7],[800.29,333,499.72,333],[802.68,149.5,952,149.5],[952,333,801.72,333],[46,75.5,346,75.5],[500,75.5,800,75.5],[620,23,680,23]];
    // bords des pièces qui sont des plis (donc sans trait de coupe) : un bord est un pli s'il est entièrement porté par un trait de pli du PDF
    const SKIP = [...FOLDS];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const add = (n, pts, o = {}) => (polys.push({ n, pts }), n.g.add(panel(P(n, pts), { ...o, skipEdges: skipOf(pts) })));
    const lay = (n, ins) => layers.push([n.g.children[n.g.children.length - 1], ins]);
    const cub = (a, b, c, d, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const slot = (x0, x1, y0, y1, r) => [...cub([x0 + r, y0], [x0 + r * 0.45, y0], [x0, y0 + r * 0.45], [x0, y0 + r], 4), ...cub([x0, y1 - r], [x0, y1 - r * 0.45], [x0 + r * 0.45, y1], [x0 + r, y1], 4), ...cub([x1 - r, y1], [x1 - r * 0.45, y1], [x1, y1 - r * 0.45], [x1, y1 - r], 4), ...cub([x1, y0 + r], [x1, y0 + r * 0.45], [x1 - r * 0.45, y0], [x1 - r, y0], 4)];

    // Pièces : face avant (FR, la base à plat), patte de collage (G), côtés (S1, S2), face arrière (BK) ; haut : grands rabats (FHl, FHu, KHl, KHu) et pignons (TS1, TS2) ; fond : rabats (FB, SB1, KB, SB2)
    const stage = new THREE.Group(); // l'étui se dresse en fin de fermeture (il se plie d'abord à plat, sur place)
    content.add(stage);
    const FR = { g: stage, hx: 196, hy: 242, sx: qa, sz: qh };
    const G = node(FR, 45, 242, qb, qh);
    const S1 = node(FR, 347, 242, qb, qh);
    const BK = node(S1, 499, 242, qa, qh);
    const S2 = node(BK, 801, 242, qb, qh);
    const FHl = node(FR, 196, 151, qa, qb);
    const FHu = node(FHl, 196, 75.5, qa, qb);
    const KHl = node(BK, 650, 151, qa, qb);
    const KHu = node(KHl, 650, 75.5, qa, qb);
    const TS1 = node(S1, 423, 149.5, qb, qb);
    const TS2 = node(S2, 877, 149.5, qb, qb);
    const FB = node(FR, 196, 333, qa, qb);
    const SB1 = node(S1, 423, 333, qb, qb);
    const KB = node(BK, 650, 333, qa, qb);
    const SB2 = node(S2, 877, 333, qb, qb);

    // grand rabat avant : moitié basse (FHl) et moitié haute (FHu, à trou) ; arrière identique, décalé de 454 mm, à fente en U
    const hl = (x) => [[x, 151], [x + 302, 151], [x + 301, 150], [x + 301, 75.5], [x + 1, 75.5], [x + 1, 150]];
    const hu = (x) => [[x + 1, 75.5], [x + 1, 28.5], ...cub([x + 1, 28.5], [x + 1, 21.32], [x + 6.82, 15.5], [x + 14, 15.5], 5), ...cub([x + 14, 15.5], [x + 21.18, 15.5], [x + 27, 21.32], [x + 27, 28.5], 5), [x + 27.93, 28.75], [x + 44.1, 0.75], [x + 45.4, 0], [x + 256.6, 0], [x + 257.9, 0.75], [x + 274.07, 28.75], [x + 275, 28.5], ...cub([x + 275, 28.5], [x + 275, 21.32], [x + 280.82, 15.5], [x + 288, 15.5], 5), ...cub([x + 288, 15.5], [x + 295.18, 15.5], [x + 301, 21.32], [x + 301, 28.5], 5), [x + 301, 75.5]];
    add(FR, [[45, 151], [347, 151], [347, 332.7], [346.29, 333], [45.72, 333], [45, 332.7]], { art: has('front'), part: 'front' });
    add(G, [[45, 151], [0, 163.06], [0, 320.64], [45, 332.7]], { part: 'glue', inset: 1 });
    lay(G, 1);
    add(S1, [[347, 151], [348.67, 149.5], [497.32, 149.5], [499, 151], [499, 332.7], [498.29, 333], [347.72, 333], [347, 332.7]], { art: has('sideL'), part: 'side' });
    add(BK, [[499, 151], [801, 151], [801, 332.7], [800.29, 333], [499.72, 333], [499, 332.7]], { art: has('back'), part: 'back' });
    add(S2, [[801, 151], [802.68, 149.5], [952, 149.5], [952, 333], [801.72, 333], [801, 332.7]], { art: has('sideR'), part: 'side' });
    add(FHl, hl(45), { part: 'lid' });
    add(FHu, hu(45), { part: 'lid', polyHoles: [P(FHu, slot(151, 241, 23, 53, 15))] });
    add(KHl, hl(499), { part: 'lid' });
    const uslot = [...cub([620, 23], [611.72, 23], [605, 29.71], [605, 38], 5), ...cub([605, 38], [605, 46.28], [611.72, 53], [620, 53], 5).slice(1), [680, 53], ...cub([680, 53], [688.28, 53], [695, 46.28], [695, 38], 5).slice(1), ...cub([695, 38], [695, 29.71], [688.28, 23], [680, 23], 5).slice(1)];
    add(KHu, hu(499), { part: 'lid', polyHoles: [P(KHu, uslot)] });
    add(TS1, [[348.67, 149.5], [497.32, 149.5], [498.22, 150.62], ...cub([498.22, 150.62], [498.22, 150.62], [438.66, 75.67], [438.66, 75.67], 1).slice(1), ...cub([438.66, 75.67], [434.87, 70.89], [429.1, 68.11], [423, 68.11], 5).slice(1), ...cub([423, 68.11], [416.9, 68.11], [411.14, 70.89], [407.34, 75.67], 5).slice(1), [347.78, 150.62]], { part: 'lid', inset: 1, polyHoles: [P(TS1, [[424.5, 148], [424.5, 94.61], [423, 93.11], [421.5, 94.61], [421.5, 148], [423, 149.5]])] });
    add(TS2, [[802.68, 149.5], [952, 149.5], [892.66, 75.67], ...cub([892.66, 75.67], [888.87, 70.89], [883.1, 68.11], [877, 68.11], 5).slice(1), ...cub([877, 68.11], [870.9, 68.11], [865.14, 70.89], [861.34, 75.67], 5).slice(1), [801.78, 150.62]], { part: 'lid', inset: 1, polyHoles: [P(TS2, [[878.5, 148], [878.5, 94.61], [877, 93.11], [875.5, 94.61], [875.5, 148], [877, 149.5]])] });
    add(FB, [[45.72, 333], [346.29, 333], [346, 333.7], [346, 439], [278.5, 439], ...cub([278.5, 439], [274.08, 439], [270.5, 435.42], [270.5, 431], 4).slice(1), [270.5, 409], [121.5, 409], [121.5, 431], ...cub([121.5, 431], [121.5, 435.42], [117.92, 439], [113.5, 439], 4).slice(1), [46, 439], [46, 333.7]], { part: 'lid', inset: 1 });
    add(SB1, [[347.72, 333], [498.29, 333], [498, 333.7], [498, 439], [431, 439], ...cub([431, 439], [426.58, 439], [423, 435.42], [423, 431], 4).slice(1), [423, 409.5]], { part: 'lid', inset: 2 });
    add(KB, [[499.72, 333], [800.29, 333], [724, 409], [724, 431], ...cub([724, 431], [724, 435.42], [720.42, 439], [716, 439], 4).slice(1), [584, 439], ...cub([584, 439], [579.58, 439], [576, 435.42], [576, 431], 4).slice(1), [576, 409]], { part: 'lid', inset: 2 });
    add(SB2, [[801.72, 333], [952, 333], [877, 409.5], [877, 431], ...cub([877, 431], [877, 435.42], [873.42, 439], [869, 439], 4).slice(1), [802, 439], [802, 333.7]], { part: 'lid', inset: 1 });
    [SB1, KB].forEach((n) => lay(n, 2));
    [FB, SB2].forEach((n) => lay(n, 1));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));

    // étui fermé : fines arêtes grises sur les faces visibles (sinon le tout se lit comme un bloc blanc sans repère)
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    const outer = [FR, S1, BK, S2, FHl, FHu, KHl, KHu, TS1, TS2];
    polys.filter((p) => outer.includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.002, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      n.g.add(l);
      edges.push(l);
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // 1 patte de collage ; 2 à 4 les côtés et la face arrière se rabattent autour de la face avant ; l'étui se dresse ; fond : côtés, arrière, avant ;
      // dessus : moitiés basses des grands rabats (elles ferment le dessus), moitiés hautes (elles forment la poignée), puis en dernier les pignons
      G.g.rotation.z = -step(0.02, 0.07);
      S1.g.rotation.z = step(0.08, 0.14);
      BK.g.rotation.z = step(0.14, 0.2);
      S2.g.rotation.z = step(0.2, 0.26);
      stage.rotation.x = step(0.28, 0.4);
      SB1.g.rotation.x = SB2.g.rotation.x = -step(0.42, 0.48);
      KB.g.rotation.x = -step(0.49, 0.55);
      FB.g.rotation.x = -step(0.56, 0.62);
      FHl.g.rotation.x = KHl.g.rotation.x = step(0.64, 0.71);
      FHu.g.rotation.x = KHu.g.rotation.x = -step(0.72, 0.8);
      TS1.g.rotation.x = TS2.g.rotation.x = step(0.82, 0.9, Math.PI / 6); // arête du pignon parallèle au flanc incliné de la poignée (atan(16,2 / 28) = 30°)
      edges.forEach((l) => (l.visible = t >= 0.98));
      layers.forEach(([pg, ins]) => (pg.position.y = ins * 0.006 * phase(t, 0.02, 0.88)));
    }

    // cotes : A (302) et B (152) sous le patron, H (182) à droite
    const zBot = 197 * Math.max(qh, qb) + 22;
    const xR = 756 * Math.max(qa, qb) + 22;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-151 * qa, zBot], [151 * qa, zBot], A],
      ['B', [151 * qa, zBot], [151 * qa + B, zBot], B],
      ['H', [xR, -H / 2], [xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true });
  }

  // ---------- Présentoir de comptoir à dos haut (311 × 207,5 × 102 mm), contours repris du fichier source ----------
  // Fond 311 × 207,5 mm ; paroi arrière de 102 mm prolongée par un dos haut (panneau doublé, avec rabat arrondi qui se glisse derrière) et deux ailettes d'angle ;
  // parois latérales en pente (102 mm à l'arrière, 51 mm à l'avant) à rebord doublé ; paroi avant de 51 mm doublée, avec deux ailettes d'angle. Le patron 2D reprend les tracés du PDF.
  function buildRetail(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 311;
    const qb = B / 207.5;
    const qh = H / 102;
    const k = SCENE_SIZE / Math.max(311 * qa + 2 * 195 * qh + 10, 406.5 * qh + 207.5 * qb + 110 * qh + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const rotp = (n, u, v) => (n.a ? [u * Math.cos(n.a) - v * Math.sin(n.a), u * Math.sin(n.a) + v * Math.cos(n.a)] : [u, v]);
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    // pièce articulée sur un pli diagonal : son repère est tourné pour que l'axe du pli soit l'axe de rotation (rotation.x)
    const nodeD = (parent, hx, hy, tx, ty, sx, sz, poly) => {
      const dx = (tx - hx) * sx;
      const dz = (ty - hy) * sz;
      const a = Math.atan2(-dz, dx);
      const outer = hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k);
      const al = new THREE.Group();
      al.rotation.y = a;
      outer.add(al);
      const g = new THREE.Group();
      al.add(g);
      const len = Math.hypot(dx, dz);
      const cx = poly.reduce((t, p) => t + p[0], 0) / poly.length;
      const cy = poly.reduce((t, p) => t + p[1], 0) / poly.length;
      const side = (-(cx - hx) * sx * dz + (cy - hy) * sz * dx) / len;
      return { g, hx, hy, sx, sz, a, sgn: side < 0 ? 1 : -1 };
    };
    const P = (n, pts) => pts.map(([X, Y]) => rotp(n, M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz));
    const polys = [];
    const layers = []; // pièces repliées à l'intérieur : à plat elles touchent le sol, elles ne se décalent d'une couche qu'une fois repliées
    const FOLDS = [[88.06,408.7,138.57,613.2],[92.67,406.5,143.67,613],[194.67,406.5,194.67,475.25],[194.67,544.25,194.67,614],[193.67,613,144.67,613],[194.67,406.5,505.67,406.5],[505.67,406.5,505.67,475.25],[505.67,544.25,505.67,614],[505.67,614,443.17,614],[381.17,614,319.17,614],[257.17,614,194.67,614],[505.67,665,194.67,665],[504.17,670,196.17,670],[555.67,613,506.67,613],[505.67,614,505.67,544.25],[556.67,613,607.67,406.5],[561.77,613.2,612.28,408.7],[195.67,303,504.67,303],[504.67,306,504.67,405.5],[195.67,405.5,195.67,306],[195.67,202.5,234.67,202.5],[465.67,202.5,504.67,202.5],[195.67,199.5,234.67,199.5],[465.67,199.5,504.67,199.5],[201.17,102,499.17,102]];
    // bords des pièces qui sont des plis (donc sans trait de coupe) : un bord est un pli s'il est entièrement porté par un trait de pli du PDF
    // jonctions sans trait dans le PDF (plis interrompus ou pièces d'un seul tenant) : ni coupe ni pli
    const SKIP = [...FOLDS, [195.67, 198, 504.67, 198], [194.67, 406.5, 194.67, 614], [505.67, 406.5, 505.67, 614], [194.67, 614, 505.67, 614]];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map(); // groupe de la face de chaque pièce : les traits y sont placés pour suivre son décalage de couche
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts, only2d: !!o.only2d });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n) && !o.only2d && !o.only3d) panelOf.set(n, pg);
    };
        const lay = (n, ins, a = 0.03, b = 0.85) => layers.push([n.g.children[n.g.children.length - 1], ins, a, b]); // a, b : moment du pliage de la pièce (le décalage de couche n'apparaît qu'à ce moment)
    const mx = (pts) => pts.map(([x, y]) => [700.34 - x, y]).reverse(); // symétrie par rapport à l'axe du patron (x = 350,17)
    const cub = (a, b, c, d, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });

    // Pièces : fond (FL), paroi arrière (BW), dos haut (P2 puis P1 replié derrière, rabat F0), ailettes d'angle arrière (GL, GR), parois latérales (SL, SR) et rebords (RL, RR),
    // paroi avant (FW) doublée (FW2), ailettes d'angle avant (FCL, FCR)
    const FL = { g: content, hx: 350.17, hy: 510.25, sx: qa, sz: qb };
    const BW = node(FL, 350.17, 406.5, qa, qh);
    const P2 = node(BW, 350.17, 303, qa, qh);
    const P1 = node(P2, 350.17, 198, qa, qh);
    const F0 = node(P1, 350.17, 102, qa, qh);
    const SR = node(FL, 505.67, 406.5, qh, qb);
    const SL = node(FL, 194.67, 406.5, qh, qb);
    const gr = [[504.67, 306], [607.67, 331.44], [607.67, 403.5], [507.67, 403.5], [505.26, 404.59], [504.67, 405.5]];
    const sr = [[505.67, 406.5], [607.67, 406.5], [556.67, 613], [505.67, 613]];
    const rr = [[607.67, 406.5], [612.28, 408.7], [700.34, 455.02], [668.8, 514.98], [671.42, 518.05], [640.69, 576.47], [636.68, 576.05], [605.13, 636.01], [561.77, 613.2], [556.67, 613]];
    const fcr = [[506.67, 613], [555.67, 613], [555.67, 719], [508.67, 719], [508.67, 616], [507.58, 613.59]];
    const RR = nodeD(SR, 607.67, 406.5, 556.67, 613, qh, qb, rr);
    const RL = nodeD(SL, 92.67, 406.5, 143.67, 613, qh, qb, mx(rr));
    const GR = node(BW, 504.67, 306, qh, qh);
    const GL = node(BW, 195.67, 306, qh, qh);
    const FW = node(FL, 350.17, 614, qa, qh);
    const FW2 = node(FW, 350.17, 665, qa, qh);
    const FCR = node(SR, 531, 613, qh, qh);
    const FCL = node(SL, 169.34, 613, qh, qh);

    const f0 = [[201.17, 102], [201.17, 26], ...cub([201.17, 26], [201.17, 11.64], [212.81, 0], [227.17, 0]).slice(1), [473.17, 0], ...cub([473.17, 0], [487.53, 0], [499.17, 11.64], [499.17, 26]).slice(1), [499.17, 102]];
    // languette en demi-lune du dos : découpée dans le dos (arc = trait de coupe), elle reste attachée au pli de la partie haute (P1) ; une fois P1 replié à 180°, elle dépasse en arche
    const arc = cub([234.67, 202.5], [305, 247.83], [395.34, 247.83], [465.67, 202.5], 14);
    const tongue = [[234.67, 198], ...arc, [465.67, 198]];
    const notch = [[195.67, 198], [234.67, 198], ...arc, [465.67, 198], [504.67, 198], [504.67, 303], [195.67, 303]];
    const fw2 = [[194.67, 665], [196.17, 670], [196.17, 719], [257.17, 719], [258.67, 722.75], [317.67, 722.75], [319.17, 719], [381.17, 719], [382.67, 722.75], [441.67, 722.75], [443.17, 719], [504.17, 719], [504.17, 670], [505.67, 665]];

    // quatre fentes de verrouillage de 5 mm dans le fond (le long des parois latérales et du pli avant), découpées dans le PDF
    const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const slots = [rect(194.72, 475.25, 199.67, 544.25), rect(500.67, 475.25, 505.62, 544.25), rect(257.17, 609.05, 319.17, 613.95), rect(381.17, 609.05, 443.17, 613.95)];
    add(FL, [[194.67, 406.5], [505.67, 406.5], [505.67, 614], [194.67, 614]], { art: has('front'), part: 'front', polyHoles: slots.map((r) => P(FL, r)) });
    add(BW, [[195.67, 303], [504.67, 303], [504.67, 406.5], [195.67, 406.5]], { art: has('back'), part: 'back' });
    // en 3D le dos est plein (la languette découpée le comble avant son pliage, puis reste derrière) ; le patron à plat porte l'encoche
    add(P2, [[195.67, 198], [504.67, 198], [504.67, 303], [195.67, 303]], { art: has('back'), part: 'back', only3d: true });
    add(P2, notch, { art: has('back'), part: 'back', only2d: true });
    add(P1, [[195.67, 103.47], [201.17, 102], [499.17, 102], [504.67, 103.47], [504.67, 198], [195.67, 198]], { part: 'lid', inset: 1, lining: true });
    lay(P1, -2, 0.75, 0.85);
    add(P1, tongue, { part: 'lid', inset: 1, lining: true });
    lay(P1, -2, 0.75, 0.85);
    add(F0, f0, { part: 'lid', inset: 1, lining: true });
    lay(F0, -3, 0.75, 0.85);
    add(SR, sr, { art: has('sideR'), part: 'side' });
    add(SL, mx(sr), { art: has('sideL'), part: 'side' });
    add(RR, rr, { part: 'lid', inset: 1, lining: true });
    lay(RR, -2, 0.34, 0.44);
    add(RL, mx(rr), { part: 'lid', inset: 1, lining: true });
    lay(RL, -2, 0.34, 0.44);
    add(GR, gr, { part: 'lid', inset: 1, lining: true });
    lay(GR, 1, 0.14, 0.21);
    add(GL, mx(gr), { part: 'lid', inset: 1, lining: true });
    lay(GL, 1, 0.14, 0.21);
    add(FW, [[194.67, 614], [505.67, 614], [505.67, 665], [194.67, 665]], { art: has('front'), part: 'front' });
    add(FW2, fw2, { part: 'lid', inset: 1, lining: true });
    lay(FW2, -2, 0.65, 0.73);
    add(FCR, fcr, { part: 'lid', inset: 1, lining: true });
    lay(FCR, 2, 0.46, 0.53);
    add(FCL, mx(fcr), { part: 'lid', inset: 1, lining: true });
    lay(FCL, 2, 0.46, 0.53);

    // pièces repliées à l'intérieur : elles ne projettent pas d'ombre (sinon elles tachent de gris les parois qu'elles doublent)
    [RR, RL, GR, GL, FW2, FCR, FCL, P1].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // les traits (coupes, plis) d'une pièce qui vient de se replier à l'intérieur ne se voient plus : une fois pliée, ce n'est plus qu'un bord de papier
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [[GR, 0.18], [GL, 0.18], [RR, 0.39], [RL, 0.39], [FCR, 0.5], [FCL, 0.5], [FW2, 0.69], [P1, 0.8]].forEach(([n, t]) => hideAt(n, t));
    panelOf.get(FL).traverse((o) => o.isLine && o.userData.innerContour && (o.userData.hideAfter = 0.6)); // fentes du fond, recouvertes par la paroi avant

    // présentoir fermé : fines arêtes grises sur les faces visibles (sinon le tout se lit comme un bloc blanc sans repère)
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    const outer = [FW, SR, SL, BW, P2, P1, F0, RR, RL, FW2];
    polys.filter((p) => outer.includes(p.n) && !p.only2d).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, 0.0006, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre : 1 paroi arrière (avec le dos), 2 ailettes d'angle arrière, 3 parois latérales, 4 rebords des parois latérales, 5 ailettes d'angle avant,
      // 6 paroi avant, 7 doublure de la paroi avant, 8 dos haut replié (avec son rabat)
      BW.g.rotation.x = step(0.03, 0.12);
      GR.g.rotation.z = step(0.14, 0.21);
      GL.g.rotation.z = -step(0.14, 0.21);
      SR.g.rotation.z = step(0.23, 0.32);
      SL.g.rotation.z = -step(0.23, 0.32);
      RR.g.rotation.x = RR.sgn * step(0.34, 0.44, Math.PI);
      RL.g.rotation.x = RL.sgn * step(0.34, 0.44, Math.PI);
      FCR.g.rotation.x = FCL.g.rotation.x = -step(0.46, 0.53);
      FW.g.rotation.x = -step(0.55, 0.63);
      FW2.g.rotation.x = -step(0.65, 0.73, Math.PI);
      P1.g.rotation.x = step(0.75, 0.85, Math.PI);
      edges.forEach((l) => (l.visible = t >= 0.98));
      layers.forEach(([pg, ins, a, b]) => (pg.position.y = ins * 0.0025 * phase(t, a, b)));
    }

    // cotes : A (311) sous le patron, B (207,5) à droite, H (102) à gauche
    const zBot = 215 * qh + 25;
    const xR = 155.5 * qa + 195 * qh + 25;
    // Le plancher repose au sol : les rabats doublés des côtés qui pendent sous le plancher passent sous le sol, on ne les voit pas (plan de coupe horizontal au niveau du sol).
    const groundClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    content.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      o.material.clippingPlanes = [groundClip];
    });
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -207 * qh], [-xR, -104.5 * qh], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true, noLines: true, groundParts: ['front'] });
  }

  // ---------- Boîte cadeau haute à fond automatique (80 × 80 × 204 mm), contours repris du fichier source ----------
  // Étui à quatre faces (80 / 80 / 80 / 79,5 mm, hauteur 204 mm) collé par une patte. Dessus : deux petits rabats latéraux, puis un grand rabat à languette
  // qui ferme la caisse. Fond : quatre rabats qui s'emboîtent (le rabat arrière à languette se loge dans l'encoche du rabat avant). Le patron 2D reprend les tracés du PDF.
  function buildGift(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 80;
    const qb = B / 80;
    const qh = H / 204;
    const k = SCENE_SIZE / Math.max(16 * qb + 160 * qa + 160 * qb + 10, (92 + 60) * qb + 204 * qh + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pièces repliées à l'intérieur : décalage de couche, appliqué au moment de leur pliage
    const FOLDS = [[16,92.25,96,92.25],[96,92.25,96,296.05],[95.6,296.25,16.4,296.25],[16,296.05,16,92.75],[97.07,92.75,175.7,92.75],[176,92.75,176,296.05],[175.6,296.25,96.4,296.25],[256,92.75,256,296.05],[255.6,296.25,176.4,296.25],[256.3,92.75,335.5,92.75],[335.5,296.25,256.4,296.25],[24,13,88,13]];
    // jonctions sans trait de coupe : plis et bord du rabat à languette (les fentes d'extrémité sont des coupes du PDF, ici simplifiées)
    const SKIP = [...FOLDS, [16.5, 12.25, 95.5, 12.25]];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map(); // groupe de la face de chaque pièce : les traits y sont placés pour suivre son décalage de couche
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const lay = (n, ins, a, b) => layers.push([panelOf.get(n), ins, a, b]);
    const cub = (a, b, c, d, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const mx = (pts) => pts.map(([x, y]) => [432 - x, y]).reverse(); // symétrie par rapport à l'axe du côté 3 (x = 216)

    // Pièces : face 1 (P1, base), patte de collage (G), faces 2, 3, 4 (P2, P3, P4) ; dessus : grand rabat (T1) et sa languette (TT), petits rabats (T2, T4) ; fond : B1 à B4
    const stage = new THREE.Group(); // l'étui se dresse après avoir été plié à plat, sur place
    content.add(stage);
    const P1 = { g: stage, hx: 56, hy: 194.25, sx: qa, sz: qh };
    const G = node(P1, 16, 194.25, qb, qh);
    const P2 = node(P1, 96, 194.25, qb, qh);
    const P3 = node(P2, 176, 194.25, qa, qh);
    const P4 = node(P3, 256, 194.25, qb, qh);
    const T1 = node(P1, 56, 92.25, qa, qb);
    const TT = node(T1, 56, 12.25, qa, qb);
    const T2 = node(P2, 136, 92.75, qb, qb);
    const T4 = node(P4, 296, 92.75, qb, qb);
    const B1 = node(P1, 56, 296.25, qa, qb);
    const B2 = node(P2, 136, 296.25, qb, qb);
    const B3 = node(P3, 216, 296.25, qa, qb);
    const B4 = node(P4, 296, 296.25, qb, qb);

    const t2 = [[97.07, 92.75], [99.5, 89.25], [100.5, 52.75], [156.8, 52.75], ...cub([156.8, 52.75], [161.92, 52.75], [166.36, 56.29], [167.51, 61.28], 4).slice(1), [172.7, 83.75], [175.7, 86.75], [175.7, 92.75]];
    const b1 = [[16.5, 296.55], [16.5, 356.25], [37.5, 356.25], ...cub([37.5, 356.25], [40.26, 356.25], [42.5, 354.01], [42.5, 351.25], 3).slice(1), [42.5, 336.25], [69.5, 336.25], [69.5, 351.25], ...cub([69.5, 351.25], [69.5, 354.01], [71.74, 356.25], [74.5, 356.25], 3).slice(1), [95.5, 356.25], [95.5, 296.55]];
    const b2 = [[96.4, 296.25], [136, 322.75], [136, 328.75], ...cub([136, 328.75], [136, 331.51], [138.24, 333.75], [141, 333.75], 3).slice(1), [175.5, 333.75], [175.5, 296.55], [175.6, 296.25]];
    const b3 = [[176.4, 296.25], [202.75, 336.25], [202.75, 351.25], ...cub([202.75, 351.25], [202.75, 354.01], [204.99, 356.25], [207.75, 356.25], 3).slice(1), [224.25, 356.25], ...cub([224.25, 356.25], [227.01, 356.25], [229.25, 354.01], [229.25, 351.25], 3).slice(1), [229.25, 336.25], [255.6, 296.25]];
    const tt = [[16.5, 12.25], [16.5, 7], ...cub([16.5, 7], [16.5, 3.14], [19.64, 0], [23.5, 0], 4).slice(1), [88.5, 0], ...cub([88.5, 0], [92.37, 0], [95.5, 3.14], [95.5, 7], 4).slice(1), [95.5, 12.25]];
    // encoche d'un doigt en demi-cercle au bord haut du côté 3
    const notch = [[176, 92.25], [207, 92.75], ...cub([207, 92.75], [207, 97.72], [211.03, 101.75], [216, 101.75], 5).slice(1), ...cub([216, 101.75], [220.97, 101.75], [225, 97.72], [225, 92.75], 5).slice(1), [256, 92.25]];

    // calendrier : [nom, durée relative] ; chaque étape démarre avant la fin de la précédente (aucun arrêt entre deux mouvements)
    const W_ = {};
    let at = 0, end = 0;
    for (const [name, len] of [['G', 0.6], ['P2', 1], ['P3', 1], ['P4', 1], ['up', 1.6], ['B24', 1], ['B1', 1], ['B3', 1], ['T24', 0.9], ['T1', 1.6], ['TT', 1]]) {
      W_[name] = [at, at + len];
      end = at + len;
      at += len * 0.7;
    }
    Object.values(W_).forEach((w) => { w[0] /= end; w[1] /= end; });
    add(P1, [[16, 92.25], [96, 92.25], [96, 296.25], [16, 296.25]], { art: has('front'), part: 'front' });
    add(G, [[16, 92.75], [0, 97.04], [0, 291.76], [16, 296.05]], { part: 'glue', inset: 1, lining: true });
    lay(G, 1, ...W_.G);
    add(P2, [[96, 92.25], [176, 92.25], [176, 296.25], [96, 296.25]], { art: has('sideR'), part: 'side' });
    add(P3, [...notch, [256, 296.25], [176, 296.25]], { art: has('back'), part: 'back' });
    add(P4, [[256, 92.25], [335.5, 92.25], [335.5, 296.25], [256, 296.25]], { art: has('sideL'), part: 'side' });
    add(T1, [[16, 92.25], [16, 12.25], [96, 12.25], [96, 92.25]], { part: 'lid' });
    add(TT, tt, { part: 'lid', inset: -1, lining: true }); // la languette entre dans la boîte : décalée vers l'intérieur
    lay(TT, 2, ...W_.TT);
    add(T2, t2, { part: 'lid', inset: 1, lining: true });
    lay(T2, 1, ...W_.T24);
    add(T4, mx(t2), { part: 'lid', inset: 1, lining: true });
    lay(T4, 1, ...W_.T24);
    add(B1, b1, { part: 'lid', inset: 1, lining: true });
    lay(B1, 3, ...W_.B1);
    add(B2, b2, { part: 'lid', inset: 1, lining: true });
    lay(B2, 1, ...W_.B24);
    add(B3, b3, { part: 'lid', inset: 1, lining: true });
    lay(B3, 4, ...W_.B3);
    add(B4, mx(b2), { part: 'lid', inset: 1, lining: true });
    lay(B4, 1, ...W_.B24);
    [G, T2, T4, B1, B2, B3, B4, TT].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // une fois replié à l'intérieur ou dessous, un rabat n'est plus qu'un bord de papier : ses traits ne se voient plus
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [[G, W_.G[1]], [T2, W_.T24[1]], [T4, W_.T24[1]], [B1, W_.B1[1]], [B2, W_.B24[1]], [B3, W_.B3[1]], [B4, W_.B24[1]], [TT, W_.TT[1]]].forEach(([n, t]) => hideAt(n, t));

    // caisse fermée : fines arêtes grises sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    const outer = [P1, P2, P3, P4, T1];
    polys.filter((p) => outer.includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, 0.0006, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    function fold(t) {
      // vitesse jamais nulle au milieu de l'animation : moitié linéaire, moitié adoucie
      const prog = ([a, b]) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return 0.5 * u + 0.5 * u * u * (3 - 2 * u); };
      const step = (name, ang = Math.PI / 2) => ang * prog(W_[name]);
      // 1 patte de collage, faces 2 à 4 ; l'étui se dresse ; fond : petits rabats, rabat avant, rabat arrière à languette ; dessus : petits rabats, grand rabat, languette
      G.g.rotation.z = -step('G');
      P2.g.rotation.z = step('P2');
      P3.g.rotation.z = step('P3');
      P4.g.rotation.z = step('P4');
      stage.rotation.x = step('up');
      B2.g.rotation.x = B4.g.rotation.x = -step('B24');
      B1.g.rotation.x = -step('B1');
      B3.g.rotation.x = -step('B3');
      T2.g.rotation.x = T4.g.rotation.x = step('T24');
      T1.g.rotation.x = step('T1');
      TT.g.rotation.x = step('TT');
      edges.forEach((l) => (l.visible = t >= 0.98));
      layers.forEach(([pg, ins, a, b]) => (pg.position.y = ins * 0.0025 * prog([a, b])));
    }

    // cotes : A (80) et B (80) sous le patron, H (204) à droite
    const zBot = 162 * qb + 24;
    const xR = A / 2 + B + A + B + 22;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [A / 2, zBot], [A / 2 + B, zBot], B],
      ['H', [xR, -H / 2], [xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true, groundParts: ['front'] }); // sol = bas de la face avant : les rabats du fond encore ouverts ne soulèvent pas la boîte
  }

  // ---------- Caisse carrée à fond automatique (250 × 250 × 130 mm), contours repris du fichier source ----------
  // Étui à quatre faces (250 / 250 / 250 / 249,5 mm, hauteur 130 mm) collé par une patte. Dessus : deux petits rabats latéraux, puis un grand rabat à languette
  // qui ferme la caisse. Fond : quatre rabats qui s'emboîtent (le rabat arrière à languette se loge dans l'encoche du rabat avant). Le patron 2D reprend les tracés du PDF.
  function buildSqBox(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 250;
    const qb = B / 250;
    const qh = H / 130;
    const k = SCENE_SIZE / Math.max(45 * qb + 500 * qa + 500 * qb + 10, (250 + 147) * qb + 130 * qh + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pièces repliées à l'intérieur : décalage de couche, appliqué au moment de leur pliage
    const FOLDS = [[45,274.25,295,274.25],[295,274.25,295,404.05],[294.6,404.25,45.4,404.25],[45,404.05,45,274.75],[296.07,274.75,544.7,274.75],[545,274.75,545,404.05],[544.6,404.25,295.45,404.25],[795,274.75,795,404.05],[794.6,404.25,545.4,404.25],[795.3,274.75,1044.5,274.75],[1044.5,404.25,795.4,404.25],[56,25,284,25]];
    // jonctions sans trait de coupe : plis et bord du rabat à languette (les fentes d'extrémité sont des coupes du PDF, ici simplifiées)
    const SKIP = [...FOLDS, [45.5, 24.25, 294.5, 24.25]];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map(); // groupe de la face de chaque pièce : les traits y sont placés pour suivre son décalage de couche
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const lay = (n, ins, a, b) => layers.push([panelOf.get(n), ins, a, b]);
    const cub = (a, b, c, d, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const mx = (pts) => pts.map(([x, y]) => [1340 - x, y]).reverse(); // symétrie par rapport à l'axe du côté 3 (x = 670)

    // Pièces : face 1 (P1, base), patte de collage (G), faces 2, 3, 4 (P2, P3, P4) ; dessus : grand rabat (T1) et sa languette (TT), petits rabats (T2, T4) ; fond : B1 à B4
    const stage = new THREE.Group(); // l'étui se dresse après avoir été plié à plat, sur place
    content.add(stage);
    const P1 = { g: stage, hx: 170, hy: 339.25, sx: qa, sz: qh };
    const G = node(P1, 45, 339.25, qb, qh);
    const P2 = node(P1, 295, 339.25, qb, qh);
    const P3 = node(P2, 545, 339.25, qa, qh);
    const P4 = node(P3, 795, 339.25, qb, qh);
    const T1 = node(P1, 170, 274.25, qa, qb);
    const TT = node(T1, 170, 24.25, qa, qb);
    const T2 = node(P2, 420, 274.75, qb, qb);
    const T4 = node(P4, 920, 274.75, qb, qb);
    const B1 = node(P1, 170, 404.25, qa, qb);
    const B2 = node(P2, 420, 404.25, qb, qb);
    const B3 = node(P3, 670, 404.25, qa, qb);
    const B4 = node(P4, 920, 404.25, qb, qb);

    const t2 = [[296.07, 274.75], [298.5, 271.25], [299.5, 149.75], [488.57, 149.75], ...cub([488.57, 149.75], [504.4, 149.75], [518.14, 160.68], [521.7, 176.1]).slice(1), [541.7, 262.75], [544.7, 265.75], [544.7, 274.75]];
    const b1 = [[45.5, 404.55], [45.5, 551.25], [122, 551.25], ...cub([122, 551.25], [125.31, 551.25], [128, 548.56], [128, 545.25], 3).slice(1), [128, 529.25], [212, 529.25], [212, 545.25], ...cub([212, 545.25], [212, 548.56], [214.69, 551.25], [218, 551.25], 3).slice(1), [294.5, 551.25], [294.5, 404.55]];
    const b2 = [[295.45, 404.25], [420, 487.25], [412.92, 513.7], [413.95, 518.9], [418.71, 521.25], [544.5, 521.25], [544.5, 404.55], [544.6, 404.25]];
    const b3 = [[545.4, 404.25], [628.25, 529.25], [628.25, 545.25], ...cub([628.25, 545.25], [628.25, 548.56], [630.94, 551.25], [634.25, 551.25], 3).slice(1), [705.75, 551.25], ...cub([705.75, 551.25], [709.07, 551.25], [711.75, 548.56], [711.75, 545.25], 3).slice(1), [711.75, 529.25], [794.6, 404.25]];
    const tt = [[45.5, 24.25], [45.5, 13], ...cub([45.5, 13], [45.5, 5.82], [51.32, 0], [58.5, 0], 4).slice(1), [281.5, 0], ...cub([281.5, 0], [288.68, 0], [294.5, 5.82], [294.5, 13], 4).slice(1), [294.5, 24.25]];

    add(P1, [[45, 274.25], [295, 274.25], [295, 404.25], [45, 404.25]], { art: has('front'), part: 'front' });
    add(G, [[45, 274.75], [0, 286.81], [0, 391.99], [45, 404.05]], { part: 'glue', inset: 1, lining: true });
    lay(G, 1, 0.02, 0.07);
    add(P2, [[295, 274.25], [545, 274.25], [545, 404.25], [295, 404.25]], { art: has('sideR'), part: 'side' });
    add(P3, [[545, 274.25], [795, 274.25], [795, 404.25], [545, 404.25]], { art: has('back'), part: 'back' });
    add(P4, [[795, 274.25], [1044.5, 274.25], [1044.5, 404.25], [795, 404.25]], { art: has('sideL'), part: 'side' });
    add(T1, [[45, 274.25], [45, 24.25], [295, 24.25], [295, 274.25]], { part: 'lid' });
    add(TT, tt, { part: 'lid', inset: -1, lining: true }); // la languette entre dans la boîte : décalée vers l'intérieur
    lay(TT, 2, 0.85, 0.92);
    add(T2, t2, { part: 'lid', inset: 1, lining: true });
    lay(T2, 1, 0.65, 0.7);
    add(T4, mx(t2), { part: 'lid', inset: 1, lining: true });
    lay(T4, 1, 0.65, 0.7);
    add(B1, b1, { part: 'lid', inset: 1, lining: true });
    lay(B1, 3, 0.5, 0.56);
    add(B2, b2, { part: 'lid', inset: 1, lining: true });
    lay(B2, 1, 0.43, 0.49);
    add(B3, b3, { part: 'lid', inset: 1, lining: true });
    lay(B3, 4, 0.57, 0.63);
    add(B4, mx(b2), { part: 'lid', inset: 1, lining: true });
    lay(B4, 1, 0.43, 0.49);
    [G, T2, T4, B1, B2, B3, B4, TT].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // une fois replié à l'intérieur ou dessous, un rabat n'est plus qu'un bord de papier : ses traits ne se voient plus
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [[G, 0.1], [T2, 0.68], [T4, 0.68], [B1, 0.53], [B2, 0.46], [B3, 0.6], [B4, 0.46], [TT, 0.9]].forEach(([n, t]) => hideAt(n, t));

    // caisse fermée : fines arêtes grises sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    const outer = [P1, P2, P3, P4, T1];
    polys.filter((p) => outer.includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, 0.0006, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // 1 patte de collage, faces 2 à 4 ; l'étui se dresse ; fond : petits rabats, rabat avant, rabat arrière à languette ; dessus : petits rabats, grand rabat, languette
      G.g.rotation.z = -step(0.02, 0.07);
      P2.g.rotation.z = step(0.08, 0.14);
      P3.g.rotation.z = step(0.14, 0.2);
      P4.g.rotation.z = step(0.2, 0.26);
      stage.rotation.x = step(0.28, 0.4);
      B2.g.rotation.x = B4.g.rotation.x = -step(0.43, 0.49);
      B1.g.rotation.x = -step(0.5, 0.56);
      B3.g.rotation.x = -step(0.57, 0.63);
      T2.g.rotation.x = T4.g.rotation.x = step(0.65, 0.7);
      T1.g.rotation.x = step(0.72, 0.84);
      TT.g.rotation.x = step(0.85, 0.92);
      edges.forEach((l) => (l.visible = t >= 0.98));
      layers.forEach(([pg, ins, a, b]) => (pg.position.y = ins * 0.0025 * phase(t, a, b)));
    }

    // cotes : A (250) et B (250) sous le patron, H (130) à droite
    const zBot = 212 * qb + 24;
    const xR = A / 2 + B + A + B + 22;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [A / 2, zBot], [A / 2 + B, zBot], B],
      ['H', [xR, -H / 2], [xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

  // ---------- Boîte pâtisserie à fenêtre (200 × 150 × 51 mm), contours repris du fichier source ----------
  // Plateau de 200 × 150 mm à parois de 51 mm (côtés doublés, arrière et avant à ailettes d'angle), couvercle à fenêtre articulé sur la paroi arrière, doublé d'un volet
  // et d'une languette qui se loge dans la fente de la paroi avant ; la paroi avant se prolonge par une plaque qui se replie à l'intérieur en présentoir surélevé
  // (24 mm, sur deux pattes latérales et une patte arrière). Le patron 2D reprend les tracés du PDF.
  function buildBakery(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 200;
    const qb = B / 150;
    const qh = H / 51;
    const k = SCENE_SIZE / Math.max(200 * qa + 2 * Math.max(100 * qh, 105 * qb) + 10, 598 * qb + 151 * qh + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pièces repliées à l'intérieur : décalage de couche, appliqué au moment de leur pliage
    const FOLDS = [[104.8,349,304.8,349],[304.8,349,304.8,499],[304.8,499,104.8,499],[104.8,499,104.8,349],[105.3,348.5,105.3,298.5],[105.3,298,304.3,298],[304.3,298.5,304.3,348.5],[304.3,148.5,229.8,148.5],[179.8,148.5,105.3,148.5],[179.8,148.5,229.8,148.5],[304.3,499.5,304.3,549.2],[304.3,549.2,231.8,549.2],[177.8,549.2,105.3,549.2],[105.3,549.2,105.3,499.5],[303.5,575.2,106.1,575.2],[303.5,575.7,303.5,724.4],[303.5,724.4,106.1,724.4],[106.1,724.4,106.1,575.7],[54.6,499,54.6,349],[355,349,355,499]];
    // jonctions sans trait de coupe : plis, pli de la fente de la paroi avant
    const SKIP = [...FOLDS, [178, 549.2, 232, 549.2]];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map(); // groupe de la face de chaque pièce : les traits y sont placés pour suivre son décalage de couche
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const lay = (n, ins, a, b) => layers.push([panelOf.get(n), ins, a, b]);
    const cub = (a, b, c, d, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const mx = (pts) => pts.map(([x, y]) => [409.6 - x, y]).reverse(); // symétrie par rapport à l'axe du plateau (x = 204,8)
    const rrect = (x0, y0, x1, y1, r) => [...cub([x0 + r, y0], [x0 + r * 0.45, y0], [x0, y0 + r * 0.45], [x0, y0 + r], 14), ...cub([x0, y1 - r], [x0, y1 - r * 0.45], [x0 + r * 0.45, y1], [x0 + r, y1], 14), ...cub([x1 - r, y1], [x1 - r * 0.45, y1], [x1, y1 - r * 0.45], [x1, y1 - r], 14), ...cub([x1, y0 + r], [x1, y0 + r * 0.45], [x1 - r * 0.45, y0], [x1 - r, y0], 14)];

    // Pièces : plateau (BS), parois latérales doublées (WL1/WL2, WR1/WR2), paroi arrière (BW) et ailettes (BWL, BWR), couvercle à fenêtre (L1) avec volet (L2) et languette (TB),
    // paroi avant (FW) et ailettes (FWL, FWR), rabat (FL) et plaque présentoir (LN) avec pattes (LNL, LNR, LNT)
    const BS = { g: content, hx: 204.8, hy: 424, sx: qa, sz: qb };
    const WL1 = node(BS, 104.8, 424, qh, qb);
    const WL2 = node(WL1, 54.6, 424, qh, qb);
    const WR1 = node(BS, 304.8, 424, qh, qb);
    const WR2 = node(WR1, 355, 424, qh, qb);
    const BW = node(BS, 204.8, 349, qa, qh);
    const BWL = node(BW, 105.3, 323, qb, qh);
    const BWR = node(BW, 304.3, 323, qb, qh);
    const L1 = node(BW, 204.8, 298, qa, qb);
    const L2 = node(L1, 204.8, 148.5, qa, qb);
    const TB = node(L1, 204.8, 148.5, qa, qb);
    const FW = node(BS, 204.8, 499, qa, qh);
    const FWL = node(FW, 105.3, 525, qb, qh);
    const FWR = node(FW, 304.3, 525, qb, qh);
    const FL = node(FW, 204.8, 549.2, qa, qh);
    const LN = node(FL, 204.8, 575.2, qa, qb);
    const LNL = node(LN, 106.1, 650, qh, qb);
    const LNR = node(LN, 303.5, 650, qh, qb);
    const LNT = node(LN, 204.8, 724.4, qa, qh);

    const bwr = [[304.3, 298.5], [307.8, 299.3], [360.3, 299.3], [378.7, 324.4], [379.6, 324.1], [379.6, 314.3], ...cub([379.6, 314.3], [379.6, 306.02], [386.32, 299.3], [394.6, 299.3]).slice(1), ...cub([394.6, 299.3], [402.89, 299.3], [409.6, 306.02], [409.6, 314.3]).slice(1), [409.6, 338], ...cub([409.6, 338], [409.6, 342.42], [406.02, 346], [401.6, 346]).slice(1), [307.8, 346], [304.53, 348.08], [304.3, 348.5]];
    const fwr = [[304.3, 499.5], [304.53, 499.92], [307.8, 502], [360.3, 502], [378.72, 524.12], [379.6, 523.8], [379.6, 517], ...cub([379.6, 517], [379.6, 508.72], [386.32, 502], [394.6, 502]).slice(1), ...cub([394.6, 502], [402.89, 502], [409.6, 508.72], [409.6, 517]).slice(1), [409.6, 540.7], ...cub([409.6, 540.7], [409.6, 545.12], [406.02, 548.7], [401.6, 548.7]).slice(1), [307.8, 548.7], [304.3, 549.2]];
    const tb = [[179.8, 148.5], [177.8, 147], [181.06, 130], ...cub([181.06, 130], [181.78, 126.22], [185.08, 123.5], [188.92, 123.5], 3).slice(1), [220.69, 123.5], ...cub([220.69, 123.5], [224.53, 123.5], [227.82, 126.22], [228.54, 130], 3).slice(1), [231.8, 147], [229.8, 148.5]];
    // volet : sa fenêtre rejoint l'encoche de la languette
    const l2 = [[105.3, 148.5], [179.8, 148.5], [177.8, 147], [181.06, 130], [183.92, 125.25], [136.8, 125.25], [136.8, 22.25], [272.8, 22.25], [272.8, 125.25], [225.68, 125.25], [228.54, 130], [231.8, 147], [229.8, 148.5], [304.3, 148.5], [303.8, 145.5], [303.8, 0], [105.8, 0], [105.8, 145.5]];

    add(BS, [[104.8, 349], [304.8, 349], [304.8, 499], [104.8, 499]], { part: 'lid' });
    add(WL1, [[104.8, 349], [54.6, 349], [54.6, 499], [104.8, 499]], { art: has('sideL'), part: 'side' });
    add(WL2, [[54.6, 349], [52.1, 349.5], [4.9, 349.5], [4.9, 498.5], [52.1, 498.5], [54.6, 499]], { part: 'lid', inset: 1, lining: true });
    lay(WL2, 1, 0.32, 0.4);
    add(WR1, [[304.8, 349], [355, 349], [355, 499], [304.8, 499]], { art: has('sideR'), part: 'side' });
    add(WR2, mx([[54.6, 349], [52.1, 349.5], [4.9, 349.5], [4.9, 498.5], [52.1, 498.5], [54.6, 499]]), { part: 'lid', inset: 1, lining: true });
    lay(WR2, 1, 0.32, 0.4);
    add(BW, [[105.3, 349], [304.3, 349], [304.3, 298], [105.3, 298]], { art: has('back'), part: 'back' });
    add(BWR, bwr, { part: 'lid', inset: 1, lining: true });
    lay(BWR, 1, 0.03, 0.1);
    add(BWL, mx(bwr), { part: 'lid', inset: 1, lining: true });
    lay(BWL, 1, 0.03, 0.1);
    add(L1, [[105.3, 298], [304.3, 298], [304.3, 148.5], [105.3, 148.5]], { part: 'lid', polyHoles: [P(L1, rrect(138.3, 173.25, 271.3, 273.25, 13))] });
    add(L2, l2, { part: 'lid', inset: 1, lining: true });
    lay(L2, -1, 0.68, 0.76);
    add(TB, tb, { part: 'lid', inset: 1 }); // languette visible devant la paroi avant : face imprimée comme le reste (et non carton brut)
    lay(TB, -1, 0.9, 0.96);
    add(FW, [[105.3, 499], [304.3, 499], [304.3, 549.2], [105.3, 549.2]], { art: has('front'), part: 'front' });
    add(FWR, fwr, { part: 'lid', inset: 1, lining: true });
    lay(FWR, 1, 0.03, 0.1);
    add(FWL, mx(fwr), { part: 'lid', inset: 1, lining: true });
    lay(FWL, 1, 0.03, 0.1);
    add(FL, [[105.3, 549.2], [304.3, 549.2], [303.5, 549.7], [303.5, 575.2], [106.1, 575.2], [106.1, 549.7]], { part: 'lid', inset: 1, lining: true, polyHoles: [P(FL, [[178.8, 550], [230.8, 550], [230.8, 551.2], [178.8, 551.2]])] });
    lay(FL, -1, 0.56, 0.64);
    add(LN, [[106.1, 575.2], [303.5, 575.2], [303.5, 724.4], [106.1, 724.4]], { part: 'lid', inset: 1, lining: true });
    lay(LN, -1, 0.56, 0.64);
    add(LNR, [[303.5, 575.7], [327.2, 582.05], [327.2, 718.05], [303.5, 724.4]], { part: 'lid', inset: 1, lining: true });
    lay(LNR, -1, 0.42, 0.5);
    add(LNL, mx([[303.5, 575.7], [327.2, 582.05], [327.2, 718.05], [303.5, 724.4]]), { part: 'lid', inset: 1, lining: true });
    lay(LNL, -1, 0.42, 0.5);
    add(LNT, [[106.1, 724.4], [112.45, 748.1], [297.15, 748.1], [303.5, 724.4]], { part: 'lid', inset: 1, lining: true });
    lay(LNT, -1, 0.42, 0.5);
    [WL2, WR2, BWL, BWR, L2, TB, FWL, FWR, FL, LN, LNL, LNR, LNT].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // une fois replié à l'intérieur ou dessous, un rabat n'est plus qu'un bord de papier : ses traits ne se voient plus
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [[BWL, 0.07], [BWR, 0.07], [FWL, 0.07], [FWR, 0.07], [WL2, 0.36], [WR2, 0.36], [LNL, 0.46], [LNR, 0.46], [LNT, 0.46], [FL, 0.6], [LN, 0.6], [L2, 0.72]].forEach(([n, t]) => hideAt(n, t));

    // boîte fermée : fines arêtes grises sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    const outer = [WL1, WR1, BW, L1, FW];
    polys.filter((p) => outer.includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, 0.0006, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre : 1 ailettes d'angle, 2 paroi arrière, 3 côtés et paroi avant, 4 doublure des côtés, 5 rabat avant et pattes de la plaque, 6 plaque présentoir, 7 volet du couvercle, 8 couvercle et languette
      BWL.g.rotation.z = -step(0.03, 0.1);
      BWR.g.rotation.z = step(0.03, 0.1);
      FWL.g.rotation.z = -step(0.03, 0.1);
      FWR.g.rotation.z = step(0.03, 0.1);
      BW.g.rotation.x = step(0.12, 0.2);
      WL1.g.rotation.z = -step(0.22, 0.3);
      WR1.g.rotation.z = step(0.22, 0.3);
      FW.g.rotation.x = -step(0.22, 0.3);
      WL2.g.rotation.z = -step(0.32, 0.4, Math.PI);
      WR2.g.rotation.z = step(0.32, 0.4, Math.PI);
      
      LNL.g.rotation.z = -step(0.42, 0.5);
      LNR.g.rotation.z = step(0.42, 0.5);
      LNT.g.rotation.x = -step(0.42, 0.5);
      FL.g.rotation.x = -step(0.56, 0.64, Math.PI); // rabat et plaque se replient ensemble : la plaque ne pend jamais
      LN.g.rotation.x = step(0.56, 0.64);
      L2.g.rotation.x = step(0.68, 0.76, Math.PI);
      L1.g.rotation.x = step(0.8, 0.9);
      TB.g.rotation.x = step(0.9, 0.96);
      edges.forEach((l) => (l.visible = t >= 0.98));
      layers.forEach(([pg, ins, a, b]) => (pg.position.y = ins * 0.0025 * phase(t, a, b)));
    }

    // cotes : A (200) sous le patron, B (150) à droite du plateau, H (51) sur la paroi arrière
    const zBot = 324 * Math.max(qb, qh) + 24;
    const xR = A / 2 + 100 * qh + 22;
    const xH = A / 2 + 105 * qb + 22;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xH, -126 * qh], [-xH, -75 * qh], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

  // ---------- Tiroir à fourreau (200,6 × 110,6 × 51 mm), contours repris du fichier source ----------
  // Deux pièces : un tiroir (fond 200,6 × 110,6 mm, quatre parois de 50 mm doublées : liseré replié, doublure, languette ; ailettes d'angle) et un fourreau (tube à quatre
  // faces de 112,6 / 53 mm, collé par une patte) dans lequel le tiroir coulisse. Le patron 2D reprend les tracés du PDF (tiroir et fourreau côte à côte).
  function buildDrawer(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 200.6;
    const qb = B / 110.6;
    const qh = H / 51;
    const k = SCENE_SIZE / (677 * Math.max(qa, qb, qh) + 20);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const rotp = (n, u, v) => (n.a ? [u * Math.cos(n.a) - v * Math.sin(n.a), u * Math.sin(n.a) + v * Math.cos(n.a)] : [u, v]);
    const P = (n, pts) => pts.map(([X, Y]) => rotp(n, M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz));
    // pièce articulée sur un pli diagonal : son repère est tourné pour que l'axe du pli soit l'axe de rotation (rotation.x)
    const nodeD = (parent, hx, hy, tx, ty, sx, sz, poly) => {
      const dx = (tx - hx) * sx;
      const dz = (ty - hy) * sz;
      const a = Math.atan2(-dz, dx);
      const outer = hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k);
      const al = new THREE.Group();
      al.rotation.y = a;
      outer.add(al);
      const g = new THREE.Group();
      al.add(g);
      const len = Math.hypot(dx, dz);
      const cx = poly.reduce((t, p) => t + p[0], 0) / poly.length;
      const cy = poly.reduce((t, p) => t + p[1], 0) / poly.length;
      const side = (-(cx - hx) * sx * dz + (cy - hy) * sz * dx) / len;
      return { g, hx, hy, sx, sz, a, sgn: side < 0 ? 1 : -1 };
    };
    const polys = [];
    // les quatre diagonales d'angle sont des plis (et non des coupes), de la pointe de l'ailette jusqu'au coin du fond
    const FOLDS = [...[[126.5,125.5,327.1,125.5],[327.1,125.5,327.1,236.1],[327.1,236.1,126.5,236.1],[126.5,236.1,126.5,125.5],[75.5,236.1,75.5,125.5],[65.5,225.6,65.5,136],[15,225.1,15,136.5],[378.1,125.5,378.1,236.1],[388.1,136,388.1,225.6],[438.6,136.5,438.6,225.1],[136,65,317.6,65],[136,65,136,15.5],[136.5,15,317.1,15],[317.6,15.5,317.6,65],[317.6,296.6,136,296.6],[317.6,296.6,317.6,346.1],[317.1,346.6,136.5,346.6],[136,346.1,136,296.6],[473.6,124.5,676.7,124.5],[676.7,237.1,473.6,237.1],[676.7,290.1,473.6,290.1],[676.7,402.7,473.6,402.7],[127,125.5,127,75],[127,75,326.6,75],[326.6,75,326.6,125.5],[101.75,100.25,77.38,75.88],[127,125.5,76.5,125.5],[376.22,75.88,351.85,100.25],[377.1,125.5,326.6,125.5],[326.6,236.1,326.6,286.6],[326.6,286.6,127,286.6],[127,286.6,127,236.1],[77.38,285.72,101.75,261.35],[76.5,236.1,127,236.1],[351.85,261.35,376.22,285.72],[326.6,236.1,377.1,236.1],[575.15,180.8,575.15,180.8]], [127, 125.5, 101.75, 100.25], [326.6, 125.5, 351.85, 100.25], [127, 236.1, 101.75, 261.35], [326.6, 236.1, 351.85, 261.35]];
    // diagonales des ailettes d'angle (pointe de l'ailette jusqu'au coin du fond) : plis partagés par les deux triangles
    const SKIP = [...FOLDS, ...[[77.9, 76.6, 127, 125.5]].flatMap(([a, b, c, d]) => [[a, b, c, d], [453.6 - a, b, 453.6 - c, d], [a, 361.6 - b, c, 361.6 - d], [453.6 - a, 361.6 - b, 453.6 - c, 361.6 - d]])];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map(); // groupe de la face de chaque pièce : les traits y sont placés pour suivre son décalage de couche
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const cub = (a, b, c, d, n = 3) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const mxx = (pts) => pts.map(([x, y]) => [453.6 - x, y]).reverse(); // symétrie droite / gauche du tiroir (x = 226,8)
    const myy = (pts) => pts.map(([x, y]) => [x, 361.6 - y]).reverse(); // symétrie haut / bas du tiroir (y = 180,8)
    const mx2 = (x) => 453.6 - x;
    const my2 = (y) => 361.6 - y;

    // Tiroir : fond (FL), parois haute (WT) et basse (WB), gauche (WLF) et droite (WRT), ailettes d'angle, puis liseré (LP), doublure (LI), languette (TB), ailerons (WG)
    const FL = { g: content, hx: 226.8, hy: 180.8, sx: qa, sz: qb };
    const polysAll = {};
    const kids = []; // [pièce, signe, angle, début, fin, axe]

    // --- haut / bas (symétriques) ---
    const topSet = (bottom, Lf, Rt) => {
      const Y = bottom ? my2 : (y) => y;
      const R = (pts) => (bottom ? myy(pts) : pts);
      const nm = bottom ? 'B' : 'T';
      const wall = node(FL, 226.8, Y(125.5), qa, qh);
      const lip = node(wall, 226.8, Y(75), qa, qh);
      const lin = node(lip, 226.8, Y(64.5), qa, qh);
      const tab = node(lin, 226.8, Y(15.5), qa, qh);
      const wgl = node(lin, 136, Y(40), qb, qh);
      const wgr = node(lin, 317.6, Y(40), qb, qh);
      // ailette d'angle = deux triangles articulés l'un sur la paroi haute (ou basse), l'autre sur la paroi latérale, réunis par la diagonale
      const cfal = node(wall, 127, Y(100), qh, qh);
      const cfar = node(wall, 326.6, Y(100), qh, qh);
      const cbPts = [[127, 125.5], [76.5, 125.5], [76.5, 78], [77.9, 76.6]];
      // le deuxième triangle est articulé sur la diagonale du premier : le pli reste continu pendant tout le mouvement
      const cfbl = nodeD(cfal, 127, Y(125.5), 77.9, Y(76.6), qh, qh, R(cbPts));
      const cfbr = nodeD(cfar, 326.6, Y(125.5), 375.7, Y(76.6), qh, qh, R(mxx(cbPts)));
      add(wall, R([[127, 125.5], [326.6, 125.5], [326.6, 75], [127, 75]]), { art: has(bottom ? 'back' : 'front'), part: bottom ? 'back' : 'front' });
      add(lip, R([[127, 75], [326.6, 75], [326.6, 64.5], [127, 64.5]]), { part: 'lid', inset: 1, lining: true });
      add(lin, R([[136, 65], [317.6, 65], [317.6, 15.5], [136, 15.5]]), { part: 'lid', inset: 1, lining: true });
      add(tab, R([[136.5, 15], [317.1, 15], [311.64, 0], [141.96, 0]]), { part: 'lid', inset: 1, lining: true });
      const wing = [[136, 65], [127, 64.5], [79.4, 64.5], [75.4, 60.5], [75.4, 25], [78.4, 22], [87.4, 22], [90.4, 25], [90.4, 39.5], [91.35, 39.71], [102, 15.5], [136, 15.5]];
      add(wgl, R(wing), { part: 'lid', inset: 1, lining: true });
      add(wgr, R(mxx(wing)), { part: 'lid', inset: 1, lining: true });
      const cf = [[127, 75], [79.5, 75], [76.5, 78], [76.5, 125.5], [127, 125.5]];
      const ca = [[127, 125.5], [127, 75], [79.5, 75], [77.9, 76.6]]; // les deux triangles partagent exactement la diagonale (aucune fente entre eux)
      const cb = [[127, 125.5], [76.5, 125.5], [76.5, 78], [77.9, 76.6]];
      add(cfal, R(ca), { part: 'lid', inset: -2, lining: true }); // retourné de 180° : décalé vers l'intérieur de la boîte
      add(cfar, R(mxx(ca)), { part: 'lid', inset: -2, lining: true });
      add(cfbl, R(cb), { part: 'lid', inset: 1, lining: true });
      add(cfbr, R(mxx(cb)), { part: 'lid', inset: 1, lining: true });
      return { wall, lip, lin, tab, wgl, wgr, cfal, cfar, cfbl, cfbr, nm };
    };
    // --- gauche / droite (symétriques) ---
    const sideSet = (right) => {
      const X = right ? mx2 : (x) => x;
      const R = (pts) => (right ? mxx(pts) : pts);
      const wall = node(FL, X(126.5), 180.8, qh, qb);
      const lip = node(wall, X(75.5), 180.8, qh, qb);
      const lin = node(lip, X(65.5), 180.8, qh, qb);
      const tab = node(lin, X(15), 180.8, qh, qb);
      add(wall, R([[126.5, 125.5], [76.5, 125.5], [75.5, 125.5], [75.5, 236.1], [76.5, 236.1], [126.5, 236.1]]), { art: has(right ? 'sideR' : 'sideL'), part: 'side' });
      add(lip, R([[75.5, 125.5], [65.5, 136], [65.5, 225.6], [75.5, 236.1]]), { part: 'lid', inset: 1, lining: true });
      add(lin, R([[65.5, 136], [65.5, 225.6], [15, 225.1], [15, 136.5]]), { part: 'lid', inset: 1, lining: true });
      add(tab, R([[15, 136.5], [15, 225.1], [0, 210.1], [0, 151.5]]), { part: 'lid', inset: 1, lining: true });
      return { wall, lip, lin, tab };
    };
    const FLRoot = (add(FL, [[126.5, 125.5], [327.1, 125.5], [327.1, 236.1], [126.5, 236.1]], { part: 'ground' }), FL); // 'ground' : le sol est le fond du tiroir (un rabat qui passe sous le plancher en se pliant ne doit pas soulever toute la boîte)
    const Lf = sideSet(false);
    const Rt = sideSet(true);
    const T = topSet(false, Lf, Rt);
    const Bt = topSet(true, Lf, Rt);

    // Fourreau : face large SB (à plat, base), patte SA, face étroite SC, face large SD et patte de collage ST
    const SLV = hinge(content, (575.15 - 226.8) * qa, 0, k);
    const SB = { g: SLV, hx: 575.15, hy: 180.8, sx: qa, sz: qb };
    const SA = node(SB, 575.15, 124.5, qa, qh);
    const SC = node(SB, 575.15, 237.1, qa, qh);
    const SD = node(SC, 575.15, 290.1, qa, qb);
    const ST = node(SD, 575.15, 402.7, qa, qh);
    add(SB, [[473.6, 124.5], [676.7, 124.5], [676.7, 237.1], [473.6, 237.1]], { part: 'lid' });
    add(SA, [[473.6, 124.5], [676.7, 124.5], [676.7, 72], [473.6, 72]], { part: 'back' });
    add(SC, [[473.6, 237.1], [676.7, 237.1], [676.7, 290.1], [473.6, 290.1]], { part: 'side' });
    add(SD, [[473.6, 290.1], [676.7, 290.1], [676.7, 402.7], [473.6, 402.7]], { art: has('front'), part: 'front' });
    add(ST, [[473.6, 402.7], [676.7, 402.7], [672.41, 418.7], [477.89, 418.7]], { part: 'lid', inset: 1, lining: true });

    Object.entries({ T, B: Bt, L: Lf, R: Rt }).forEach(([nm, S]) => Object.entries(S).forEach(([key, n]) => n && n.g && (n.g.name = nm + '.' + key)));
    // fentes de coupe du patron (ailettes d'angle) : traits seuls
    const cutMat2 = new THREE.LineBasicMaterial({ color: 0x12172a, transparent: true, opacity: 0.4 });
    const slit = (n, pts) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k));
      FL.g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(q), cutMat2));
    };
    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // une fois replié à l'intérieur, un rabat n'est plus qu'un bord de papier : ses traits ne se voient plus
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [T, Bt].forEach((S) => { hideAt(S.cfal, 0.12); hideAt(S.cfar, 0.12); hideAt(S.cfbl, 0.12); hideAt(S.cfbr, 0.12); hideAt(S.wgl, 0.31); hideAt(S.wgr, 0.31); hideAt(S.lip, 0.44); hideAt(S.lin, 0.48); hideAt(S.tab, 0.51); });
    [Lf, Rt].forEach((S) => { hideAt(S.lip, 0.58); hideAt(S.lin, 0.65); hideAt(S.tab, 0.7); });
    hideAt(ST, 0.83);
    [T, Bt, Lf, Rt].forEach((S) => Object.values(S).forEach((n) => n && n.g && n !== S.wall && n.g.traverse((o) => o.isMesh && (o.userData.noCast = true))));

    // tiroir et fourreau montés : fines arêtes grises sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    const outer = [T.wall, Bt.wall, Lf.wall, Rt.wall, SB, SC, SD, SA];
    polys.filter((p) => outer.includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, 0.0006, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    // le tiroir ressort du fourreau de 60 mm
    const slideX = 60 * qa * k;
    const base = (575.15 - 226.8) * qa * k;
    const SIDE_SIGN = -1;
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // tiroir : parois haute et basse, gauche et droite, ailettes d'angle, liserés, doublures, languettes, ailerons ; fourreau : faces, patte ; le fourreau coulisse sur le tiroir
      // ordre de la vidéo : les ailettes d'angle se lèvent en tentes (dès le début), les parois haute et basse se relèvent, les ailerons partent à 90° vers l'extérieur,
      // les parois gauche et droite se relèvent (les ailettes viennent se plaquer contre la paroi haute / basse), puis liserés à l'horizontale, doublures à la verticale, côtés
      T.cfal.g.rotation.z = -step(0.04, 0.2, Math.PI);
      T.cfar.g.rotation.z = step(0.04, 0.2, Math.PI);
      Bt.cfal.g.rotation.z = -step(0.04, 0.2, Math.PI);
      Bt.cfar.g.rotation.z = step(0.04, 0.2, Math.PI);
      [T, Bt].forEach((S) => { S.cfbl.g.rotation.x = S.cfbl.sgn * step(0.04, 0.2, Math.PI); S.cfbr.g.rotation.x = S.cfbr.sgn * step(0.04, 0.2, Math.PI); });
      // les huit pièces (quatre parois, quatre ailettes d'angle) se plient en même temps vers l'intérieur
      T.wall.g.rotation.x = step(0.04, 0.2);
      Bt.wall.g.rotation.x = -step(0.04, 0.2);
      // les ailerons partent à 90° vers l'extérieur, puis continuent de 90° dans le même sens : ils se plaquent à 180° contre la face imprimée de la doublure
      // ailerons (parties 1 et 2) : ils se plient de 90° vers la face imprimée (0,28–0,33) pendant que le liseré est couché à plat vers l'extérieur ; ils restent à 90° : une fois la doublure retournée, ils se retrouvent parallèles à la paroi latérale (partie 2), à ras d'elle, et non contre la doublure (partie 3)
      T.wgl.g.rotation.z = step(0.28, 0.33);
      T.wgr.g.rotation.z = -step(0.28, 0.33);
      Bt.wgl.g.rotation.z = step(0.28, 0.33);
      Bt.wgr.g.rotation.z = -step(0.28, 0.33);
      Lf.wall.g.rotation.z = -step(0.04, 0.2);
      Rt.wall.g.rotation.z = step(0.04, 0.2);
      // liseré haut et bas : couché à plat vers l'extérieur (pic. 1), redressé, puis rabattu vers l'intérieur ; doublure et languette descendent ensuite
      T.lip.g.rotation.x = -step(0.22, 0.27) + step(0.34, 0.4) + step(0.4, 0.45);
      Bt.lip.g.rotation.x = step(0.22, 0.27) - step(0.34, 0.4) - step(0.4, 0.45);
      T.lin.g.rotation.x = step(0.46, 0.5);
      Bt.lin.g.rotation.x = -step(0.46, 0.5);
      T.tab.g.rotation.x = -step(0.5, 0.52);
      Bt.tab.g.rotation.x = step(0.5, 0.52);
      // côtés gauche et droit (vidéo, de 2,2 s à 3,4 s) : le liseré (avec la doublure) se couche vers l'extérieur (2,2 s), se redresse (2,5 s), se rabat par-dessus la boîte (2,9 s)
      // à plat vers l'intérieur (c'est le liseré du bord), puis la doublure descend le long de la paroi, à l'intérieur (3,1 s à 3,4 s) : état final, comme pour le haut et le bas
      Lf.lip.g.rotation.z = step(0.4, 0.44) - step(0.46, 0.52) - step(0.54, 0.6);
      Rt.lip.g.rotation.z = -(step(0.4, 0.44) - step(0.46, 0.52) - step(0.54, 0.6));
      Lf.lin.g.rotation.z = -step(0.62, 0.68);
      Rt.lin.g.rotation.z = step(0.62, 0.68);
      Lf.tab.g.rotation.z = step(0.68, 0.71); // la languette se replie sur le fond (elle ne dépasse plus sous la boîte)
      Rt.tab.g.rotation.z = -step(0.68, 0.71);
      SC.g.rotation.x = -step(0.72, 0.77);
      SA.g.rotation.x = step(0.72, 0.77);
      SD.g.rotation.x = -step(0.77, 0.81);
      ST.g.rotation.x = -step(0.81, 0.85);
      SLV.position.x = base + (slideX - base) * phase(t, 0.88, 0.98);
      SLV.position.y = -0.004 * phase(t, 0.88, 0.98);
      // produit fini : plus de marche à l'intérieur du tiroir (languettes posées sur le fond, ailettes d'angle qui dépassent) ; le liseré (bord du haut) reste ; doublures, ailerons, languettes et ailettes d'angle masqués : intérieur lisse comme sur la capture de référence
      const fin = t >= 0.98;
      [T, Bt].forEach((S) => [S.cfal, S.cfar, S.cfbl, S.cfbr, S.tab, S.lin, S.wgl, S.wgr].forEach((n) => (panelOf.get(n).visible = !fin)));
      [Lf, Rt].forEach((S) => [S.tab, S.lin].forEach((n) => (panelOf.get(n).visible = !fin)));
      // le liseré affleure le haut des parois (vu de côté : même hauteur, ni rainure ni marche)
      // haut plat : parois longues à la hauteur des parois courtes (51 mm au lieu de 50,5 dans le PDF), liserés posés 0,05 au-dessus du bord des parois (et ceux du haut/bas au-dessus de ceux des côtés) : aucun bord ni coin coplanaire, donc pas de scintillement
      [T, Bt].forEach((S) => (S.wall.g.position.y = 0.0016 * phase(t, 0.04, 0.2)));
      [T, Bt].forEach((S) => (panelOf.get(S.lip).position.y = 0.006 - 0.0065 * phase(t, 0.45, 0.5)));
      [Lf, Rt].forEach((S) => (panelOf.get(S.lip).position.y = 0.006 - 0.0063 * phase(t, 0.45, 0.5)));
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (200,6) sous le tiroir, B (110,6) à droite, H (51) à gauche
    const zBot = 181 * Math.max(qb, qh) + 24;
    const xR = 227 * Math.max(qa, qh) + 24;
    const built = finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true, groundParts: ['ground'], endScale: 3 });
    // volume invisible = emprise du patron à plat : le cadrage automatique de la caméra reste le même à plat, pendant le pliage et monté (aucun zoom, pliage et dépliage exactement inverses)
    const flatBox = new THREE.Box3().setFromObject(built.group);
    const flatSize = flatBox.getSize(new THREE.Vector3());
    const frame = new THREE.Mesh(new THREE.BoxGeometry(flatSize.x, 0.01, flatSize.z), new THREE.MeshBasicMaterial({ visible: false }));
    frame.position.copy(flatBox.getCenter(new THREE.Vector3()));
    frame.castShadow = frame.receiveShadow = false;
    built.group.add(frame);
    return built;
  }

  // ---------- Boîte à biscuits à fenêtre, fermeture à languette (120,6 × 60,6 × 161,1 mm), contours repris du fichier source ----------
  // Étui à quatre faces (120,6 / 60,6 / 120,6 / 60,1 mm, hauteur 161,1 mm) collé par une patte. Face avant à fenêtre arrondie. Fond : deux petits rabats,
  // rabat arrière à encoche, rabat avant à languette. Dessus : deux petits rabats puis grand rabat à languette qui rentre dans la boîte. Le patron 2D reprend les tracés du PDF.
  function buildCookie(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 120.6;
    const qb = B / 60.6;
    const qh = H / 161.1;
    const k = SCENE_SIZE / Math.max((16 + 60.6 + 60.1) * qb + 241.2 * qa + 10, (75 + 46.5) * qb + 161.1 * qh + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = -1; // patron du PDF en miroir (gauche et droite échangées), plié sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const layers = []; // pièces repliées à l'intérieur : décalage de couche, appliqué au moment de leur pliage
    const FOLDS = [[205.2,15,309.8,15],[136.6,75.35,136.6,235.75],[136.2,235.95,16.4,235.95],[16,235.75,16,75.35],[197.2,74.85,317.8,74.85],[317.8,74.85,317.8,235.75],[317.4,235.95,197.6,235.95],[197.2,235.75,197.2,74.85],[318.87,75.35,377.9,75.35],[377.9,235.95,318.2,235.95],[136.9,75.35,196.14,75.35],[196.8,235.95,137,235.95]];
    const SKIP = FOLDS;
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.01 || t > 1.01) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.25; // les plis du PDF sont décalés de 0,2 mm du bord des faces
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map();
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const lay = (n, ins, a, b) => layers.push([panelOf.get(n), ins, a, b]);
    const cub = (a, b, c, d, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const rrect = (x0, y0, x1, y1, r) => [...cub([x0 + r, y0], [x0 + r * 0.45, y0], [x0, y0 + r * 0.45], [x0, y0 + r], 16), ...cub([x0, y1 - r], [x0, y1 - r * 0.45], [x0 + r * 0.45, y1], [x0 + r, y1], 16), ...cub([x1 - r, y1], [x1 - r * 0.45, y1], [x1, y1 - r * 0.45], [x1, y1 - r], 16), ...cub([x1, y0 + r], [x1, y0 + r * 0.45], [x1 - r * 0.45, y0], [x1 - r, y0], 16)];

    // Pièces : face avant à fenêtre (P3, base), faces latérales P2 et P4, face arrière P1, patte de collage G ; dessus : grand rabat (L) et languette (TT), petits rabats T2, T4 ; fond : B1 à B4
    const stage = new THREE.Group(); // l'étui se dresse après avoir été plié à plat, sur place
    content.add(stage);
    const P1 = { g: stage, hx: 257.5, hy: 155.55, sx: qa, sz: qh }; // origine du patron au centre de la face à fenêtre (comme avant) : les cotes restent à leur place // base : la face à fenêtre ; les faces se plient vers le dessous (face imprimée dessus), la boîte se dresse devant la caméra sans tourner
    const G = node(P1, 16, 155.55, qb, qh);
    const P2 = node(P1, 136.6, 155.55, qb, qh);
    const P3 = node(P2, 197.2, 155.55, qa, qh);
    const P4 = node(P3, 317.8, 155.55, qb, qh);
    const L = node(P3, 257.5, 74.85, qa, qb);
    const TT = node(L, 257.5, 15, qa, qb);
    const T2 = node(P2, 166.5, 75.35, qb, qb);
    const T4 = node(P4, 348.4, 75.35, qb, qb);
    const B1 = node(P1, 76.3, 235.75, qa, qb);
    const B2 = node(P2, 166.9, 235.75, qb, qb);
    const B3 = node(P3, 257.5, 235.75, qa, qb);
    const B4 = node(P4, 348, 235.75, qb, qb);

    const t2 = [[136.9, 75.35], [136.9, 69.35], [139.9, 66.35], [144.98, 44.33], ...cub([144.98, 44.33], [145.93, 40.24], [149.56, 37.35], [153.75, 37.35]).slice(1), [192.7, 37.35], [193.7, 71.85], [196.01, 75.22], [196.14, 75.35]];
    const t4 = [[318.87, 75.35], [318.99, 75.22], [321.3, 71.85], [322.3, 37.35], [361.05, 37.35], ...cub([361.05, 37.35], [365.24, 37.35], [368.87, 40.24], [369.82, 44.33]).slice(1), [374.9, 66.35], [377.9, 69.35], [377.9, 75.35]];
    const lid = [[197.2, 74.85], [197.2, 14.25], [197.7, 14.25], [204.7, 14.25], [205.2, 15], [309.8, 15], [310.3, 14.25], [317.3, 14.25], [317.8, 14.25], [317.8, 74.85]];
    const tab = [[205.2, 15], [204.7, 14.25], [197.7, 14.25], [197.7, 8], ...cub([197.7, 8], [197.7, 3.58], [201.28, 0], [205.7, 0]).slice(1), [309.3, 0], ...cub([309.3, 0], [313.72, 0], [317.3, 3.58], [317.3, 8]).slice(1), [317.3, 14.25], [310.3, 14.25], [309.8, 15]];
    const b1 = [[16.4, 235.75], [16.5, 282.25], [42.5, 282.25], ...cub([42.5, 282.25], [44.71, 282.25], [46.5, 280.46], [46.5, 278.25], 3).slice(1), [46.5, 266.25], [106.1, 266.25], [106.1, 278.25], ...cub([106.1, 278.25], [106.1, 280.46], [107.89, 282.25], [110.1, 282.25], 3).slice(1), [136.1, 282.25], [136.2, 235.75]];
    const b2 = [[137, 235.75], [166.9, 266.45], [164.02, 277.21], ...cub([164.02, 277.21], [163.7, 278.42], [163.95, 279.7], [164.71, 280.68], 3).slice(1), ...cub([164.71, 280.68], [165.46, 281.67], [166.64, 282.25], [167.88, 282.25], 3).slice(1), [196.7, 282.25], [196.8, 235.75]];
    const b3 = [[197.6, 235.75], [227.95, 266.25], [227.95, 278.25], ...cub([227.95, 278.25], [227.95, 280.46], [229.74, 282.25], [231.95, 282.25], 3).slice(1), [283.05, 282.25], ...cub([283.05, 282.25], [285.26, 282.25], [287.05, 280.46], [287.05, 278.25], 3).slice(1), [287.05, 266.25], [317.4, 235.75]];
    const b4 = [[318.2, 235.75], [318.3, 282.25], [347.12, 282.25], ...cub([347.12, 282.25], [348.36, 282.25], [349.54, 281.67], [350.29, 280.68], 3).slice(1), ...cub([350.29, 280.68], [351.05, 279.7], [351.31, 278.42], [350.99, 277.21], 3).slice(1), [348.1, 266.45], [377.9, 235.75]];

    add(P3, [[197.2, 74.85], [317.8, 74.85], [317.8, 235.75], [197.2, 235.75]], { art: has('front'), part: 'front', polyHoles: [P(P3, rrect(227.35, 115.13, 287.65, 195.68, 10))] });
    add(P2, [[136.6, 75.35], [197.2, 75.35], [197.2, 235.75], [136.6, 235.75]], { art: has('sideL'), part: 'side' });
    add(P1, [[16, 75.35], [136.6, 75.35], [136.6, 235.75], [16, 235.75]], { art: has('back'), part: 'back' });
    add(P4, [[317.8, 75.35], [377.9, 75.35], [377.9, 235.75], [317.8, 235.75]], { art: has('sideR'), part: 'side' });
    add(G, [[16, 75.35], [0, 79.64], [0, 231.46], [16, 235.75]], { part: 'glue', inset: 1, lining: true });
    lay(G, 1, 0.02, 0.08);
    add(L, lid, { part: 'lid' });
    add(TT, tab, { part: 'lid', inset: -1, lining: true }); // la languette entre dans la boîte : décalée vers l'intérieur
    lay(TT, 2, 0.85, 0.92);
    add(T2, t2, { part: 'lid', inset: 1, lining: true });
    lay(T2, 1, 0.65, 0.7);
    add(T4, t4, { part: 'lid', inset: 1, lining: true });
    lay(T4, 1, 0.65, 0.7);
    add(B1, b1, { part: 'lid', inset: 1, lining: true });
    lay(B1, 3, 0.44, 0.5);
    add(B2, b2, { part: 'lid', inset: 1, lining: true });
    lay(B2, 1, 0.5, 0.56);
    add(B3, b3, { part: 'lid', inset: 1, lining: true });
    lay(B3, 4, 0.56, 0.62);
    add(B4, b4, { part: 'lid', inset: 1, lining: true });
    lay(B4, 1, 0.5, 0.56);
    [G, T2, T4, B1, B2, B3, B4, TT].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // une fois replié à l'intérieur ou dessous, un rabat n'est plus qu'un bord de papier : ses traits ne se voient plus
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [[G, 0.08], [T2, 0.7], [T4, 0.7], [B1, 0.5], [B2, 0.56], [B3, 0.62], [B4, 0.56], [TT, 0.92]].forEach(([n, t]) => hideAt(n, t));

    // boîte fermée : fines arêtes grises sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    const outer = [P1, P2, P3, P4, L];
    polys.filter((p) => outer.includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, 0.0006, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // faces latérales, face arrière, patte de collage ; l'étui se dresse ; fond : petits rabats, rabat arrière, rabat avant à languette ; dessus : petits rabats, grand rabat, languette
      G.g.rotation.z = step(0.02, 0.08);
      P2.g.rotation.z = -step(0.08, 0.15);
      P3.g.rotation.z = -step(0.15, 0.22);
      P4.g.rotation.z = -step(0.22, 0.29);
      stage.rotation.x = 0; // le patron est dressé par finish() (mode patron dressé) dès la première image
      B1.g.rotation.x = -step(0.44, 0.5);
      B2.g.rotation.x = B4.g.rotation.x = -step(0.5, 0.56);
      B3.g.rotation.x = -step(0.56, 0.62);
      T2.g.rotation.x = T4.g.rotation.x = step(0.65, 0.7);
      L.g.rotation.x = step(0.72, 0.84);
      TT.g.rotation.x = step(0.85, 0.92);
      edges.forEach((l) => (l.visible = t >= 0.98));
      layers.forEach(([pg, ins, a, b]) => (pg.position.y = ins * 0.0025 * phase(t, a, b)));
    }

    // cotes : A (120,6) et B (60,6) sous le patron, H (161,1) à droite
    const zBot = 80.4 * qh + 46.5 * qb + 22;
    const xR = -A / 2 - (60.1 + 22) * qb;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [A / 2, zBot], [A / 2 + B, zBot], B],
      ['H', [xR, -H / 2], [xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

  // ---------- Boîte tiroir à fourreau (201,6 × 101,6 × 50,6 mm), contours repris du fichier source ----------
  // Deux pièces : un tiroir (fond 201,6 × 101,6 mm, quatre parois de 50 mm doublées : doublure et languette ; ailettes d'angle) et un fourreau (tube à quatre
  // faces de 103,6 / 52 mm, collé par une patte) dans lequel le tiroir coulisse. Le patron 2D reprend les tracés du PDF (tiroir et fourreau côte à côte).
  function buildDrawerBox(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 201.6;
    const qb = B / 101.6;
    const qh = H / 50.6;
    const k = SCENE_SIZE / (657 * Math.max(qa, qb, qh) + 20);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const rotp = (n, u, v) => (n.a ? [u * Math.cos(n.a) - v * Math.sin(n.a), u * Math.sin(n.a) + v * Math.cos(n.a)] : [u, v]);
    const P = (n, pts) => pts.map(([X, Y]) => rotp(n, M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz));
    // pièce articulée sur un pli diagonal : son repère est tourné pour que l'axe du pli soit l'axe de rotation (rotation.x)
    const nodeD = (parent, hx, hy, tx, ty, sx, sz, poly) => {
      const dx = (tx - hx) * sx;
      const dz = (ty - hy) * sz;
      const a = Math.atan2(-dz, dx);
      const outer = hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k);
      const al = new THREE.Group();
      al.rotation.y = a;
      outer.add(al);
      const g = new THREE.Group();
      al.add(g);
      const len = Math.hypot(dx, dz);
      const cx = poly.reduce((t, p) => t + p[0], 0) / poly.length;
      const cy = poly.reduce((t, p) => t + p[1], 0) / poly.length;
      const side = (-(cx - hx) * sx * dz + (cy - hy) * sz * dx) / len;
      return { g, hx, hy, sx, sz, a, sgn: side < 0 ? 1 : -1 };
    };
    const polys = [];
    const FOLDS = [[115.7,209.3,317.3,209.3],[317.3,209.3,317.3,310.9],[317.3,310.9,115.7,310.9],[115.7,310.9,115.7,209.3],[115.7,209.3,115.7,159.2],[116,158.7,317,158.7],[317.3,159.2,317.3,209.3],[317.3,310.9,317.3,361],[317,361.5,116,361.5],[115.7,361,115.7,310.9],[65.1,309.6,65.1,210.6],[367.9,210.6,367.9,309.6],[98.73,192.33,82.47,176.06],[115.7,209.3,65.6,209.3],[350.53,176.06,334.27,192.33],[367.4,209.3,317.3,209.3],[82.47,344.13,98.73,327.87],[65.6,310.9,115.7,310.9],[334.27,327.87,350.53,344.13],[317.3,310.9,367.4,310.9],[453,208.3,656.6,208.3],[656.6,311.9,453,311.9],[453,155.7,656.6,155.7],[453,52.1,656.6,52.1],[117.3,108.6,315.7,108.6],[117.3,411.6,315.7,411.6],[15,211.4,15,308.8],[418,211.4,418,308.8]];
    // les quatre diagonales d'angle sont des plis (et non des coupes), de la pointe de l'ailette jusqu'au coin du fond
    const SKIP = [...FOLDS, [115.7, 209.3, 82.47, 176.06], [317.3, 209.3, 350.53, 176.06], [115.7, 310.9, 82.47, 344.13], [317.3, 310.9, 350.53, 344.13]];
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map(); // groupe de la face de chaque pièce : les traits y sont placés pour suivre son décalage de couche
    const DRAWER_T = 2 * k; // paroi du tiroir : double couche (2 mm)
    const SLEEVE_T = k; // fourreau : simple couche (1 mm)
    const thickMat = new THREE.MeshStandardMaterial({ color: 0xf3f1ec, roughness: 0.9 });
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      // épaisseur du carton (comme sur la boîte réelle, pendant tout le pliage et le dépliage) : doublure à 2 mm de la paroi (paroi doublée),
      // fourreau en simple couche (1 mm) ; la tranche du pli est un petit bloc de carton brut qui suit la pièce
      pg.position.y = o.sleeveGlue ? SLEEVE_T : o.inset === 1 ? -DRAWER_T : pg.position.y * 0.25; // patte de collage du fourreau : à l'intérieur du fourreau, contre la face (1 mm)
      if (o.hinge) {
        const [p0, p1] = P(n, o.hinge).map(([u, v]) => [u * k, v * k]);
        const dx = Math.abs(p1[0] - p0[0]) || 0.0005;
        const dz = Math.abs(p1[1] - p0[1]) || 0.0005;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(dx, DRAWER_T, dz), thickMat);
        cap.position.set((p0[0] + p1[0]) / 2, -DRAWER_T / 2, (p0[1] + p1[1]) / 2);
        cap.userData.cap = true;
        n.g.add(cap);
      }
      if (o.ends) {
        const Q = P(n, pts).map(([u, v]) => [u * k, v * k]);
        const u0 = Math.min(...Q.map((q) => q[0])), u1 = Math.max(...Q.map((q) => q[0])), v0 = Math.min(...Q.map((q) => q[1])), v1 = Math.max(...Q.map((q) => q[1]));
        [u0, u1].forEach((u, j) => {
          const e = new THREE.Mesh(new THREE.BoxGeometry(0.0006, SLEEVE_T, v1 - v0), thickMat);
          e.position.set(u + (j ? -0.0003 : 0.0003), SLEEVE_T / 2, (v0 + v1) / 2);
          n.g.add(e);
        });
      }
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const cub = (a, b, c, d, n = 3) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const mxx = (pts) => pts.map(([x, y]) => [433 - x, y]).reverse(); // symétrie droite / gauche du tiroir (x = 216,5)
    const myy = (pts) => pts.map(([x, y]) => [x, 520.2 - y]).reverse(); // symétrie haut / bas du tiroir (y = 260,1)
    const mx2 = (x) => 433 - x;
    const my2 = (y) => 520.2 - y;

    // Tiroir : fond (FL), parois haute (WT) et basse (WB), gauche (WLF) et droite (WRT), ailettes d'angle, puis doublure (LI) et languette (TB)
    const FL = { g: content, hx: 216.5, hy: 260.1, sx: qa, sz: qb };

    // --- haut / bas (symétriques) ---
    const topSet = (bottom) => {
      const Y = bottom ? my2 : (y) => y;
      const R = (pts) => (bottom ? myy(pts) : pts);
      const nm = bottom ? 'B' : 'T';
      const wall = node(FL, 216.5, Y(209.3), qa, qh);
      const lin = node(wall, 216.5, Y(158.7), qa, qh);
      const tab = node(lin, 216.5, Y(108.6), qa, qh);
      // ailette d'angle = deux triangles articulés l'un sur la paroi haute (ou basse), l'autre sur la paroi latérale, réunis par la diagonale
      const cfal = node(wall, 115.7, Y(184.25), qh, qh);
      const cfar = node(wall, 317.3, Y(184.25), qh, qh);
      const cbPts = [[115.7, 209.3], [82.47, 176.06], [73.14, 176.06], [71.17, 177.72], [65.6, 209.3]];
      // le deuxième triangle est articulé sur la diagonale du premier : le pli reste continu pendant tout le mouvement
      const cfbl = nodeD(cfal, 115.7, Y(209.3), 82.47, Y(176.06), qh, qh, R(cbPts));
      const cfbr = nodeD(cfar, 317.3, Y(209.3), 350.53, Y(176.06), qh, qh, R(mxx(cbPts)));
      add(wall, R([[115.7, 209.3], [317.3, 209.3], [317.3, 159.2], [317, 158.7], [116, 158.7], [115.7, 159.2]]), { art: has(bottom ? 'back' : 'front'), part: bottom ? 'back' : 'front' });
      add(lin, R([[116, 158.7], [317, 158.7], [317, 134.6], [315.7, 134.3], [315.7, 108.6], [117.3, 108.6], [117.3, 134.3], [116, 134.6]]), { part: 'lid', inset: 1, lining: true, hinge: R([[116, 158.7], [317, 158.7]]) });
      add(tab, R([[117.3, 108.6], [117.3, 107.3], [132.3, 101.84], [132.3, 93.6], [300.7, 93.6], [300.7, 101.84], [315.7, 107.3], [315.7, 108.6]]), { part: 'lid', inset: 1, lining: true });
      const ca = [[115.7, 209.3], [115.7, 159.2], [84.12, 164.77], [82.47, 166.74], [82.47, 176.06]]; // les deux triangles partagent exactement la diagonale (aucune fente entre eux)
      add(cfal, R(ca), { part: 'lid', inset: -2, lining: true }); // retourné de 180° : décalé vers l'intérieur de la boîte
      add(cfar, R(mxx(ca)), { part: 'lid', inset: -2, lining: true });
      add(cfbl, R(cbPts), { part: 'lid', inset: 1, lining: true });
      add(cfbr, R(mxx(cbPts)), { part: 'lid', inset: 1, lining: true });
      return { wall, lin, tab, cfal, cfar, cfbl, cfbr, nm };
    };
    // --- gauche / droite (symétriques) ---
    const sideSet = (right) => {
      const X = right ? mx2 : (x) => x;
      const R = (pts) => (right ? mxx(pts) : pts);
      const wall = node(FL, X(115.7), 260.1, qh, qb);
      const lin = node(wall, X(65.1), 260.1, qh, qb);
      const tab = node(lin, X(15), 260.1, qh, qb);
      add(wall, R([[115.7, 209.3], [65.6, 209.3], [65.6, 210.1], [65.1, 210.6], [65.1, 309.6], [65.6, 310.1], [65.6, 310.9], [115.7, 310.9]]), { art: has(right ? 'sideR' : 'sideL'), part: 'side' });
      add(lin, R([[65.1, 210.6], [39.1, 210.6], [38.8, 209.6], [15, 209.6], [15, 310.6], [38.8, 310.6], [39.1, 309.6], [65.1, 309.6]]), { part: 'lid', inset: 1, lining: true, hinge: R([[65.1, 210.6], [65.1, 309.6]]) });
      add(tab, R([[15, 211.4], [0, 216.86], [0, 303.34], [15, 308.8]]), { part: 'lid', inset: 1, lining: true });
      return { wall, lin, tab };
    };
    const FLRoot = (add(FL, [[115.7, 209.3], [317.3, 209.3], [317.3, 310.9], [115.7, 310.9]], { part: 'ground' }), FL); // 'ground' : le sol est le fond du tiroir (un rabat qui passe sous le plancher en se pliant ne doit pas soulever toute la boîte)
    const Lf = sideSet(false);
    const Rt = sideSet(true);
    const T = topSet(false);
    const Bt = topSet(true);

    // Fourreau : face large SB (à plat, base), patte SA, face étroite SC, face large SD et patte de collage ST
    const SLV = hinge(content, (554.8 - 216.5) * qa, 0, k);
    const SB = { g: SLV, hx: 554.8, hy: 103.9, sx: qa, sz: qb };
    const SA = node(SB, 554.8, 52.1, qa, qh);
    const SC = node(SB, 554.8, 155.7, qa, qh);
    const SD = node(SC, 554.8, 208.3, qa, qb);
    const ST = node(SD, 554.8, 311.9, qa, qh);
    add(SB, [[453, 52.1], [656.6, 52.1], [656.6, 155.7], [453, 155.7]], { part: 'lid', ends: true });
    add(SA, [[453, 52.1], [656.6, 52.1], [656.6, 0], [453, 0]], { part: 'back', ends: true });
    add(SC, [[453, 155.7], [656.6, 155.7], [656.6, 208.3], [453, 208.3]], { part: 'side', ends: true });
    add(SD, [[453, 208.3], [656.6, 208.3], [656.6, 311.9], [453, 311.9]], { art: has('front'), part: 'front', ends: true });
    add(ST, [[453, 311.9], [656.6, 311.9], [652.31, 327.9], [457.28, 327.9]], { part: 'lid', inset: 1, lining: true, sleeveGlue: true });

    // le fourreau ne reçoit pas l'ombre du tiroir qui se trouve juste derrière ses faces (sinon une partie de la face paraît plus sombre)
    SLV.traverse((o) => { if (o.isMesh) o.receiveShadow = false; });
    Object.entries({ SB, SA, SC, SD, ST }).forEach(([nm, n]) => (n.g.name = 'S.' + nm));
    Object.entries({ T, B: Bt, L: Lf, R: Rt }).forEach(([nm, S]) => Object.entries(S).forEach(([key, n]) => n && n.g && (n.g.name = nm + '.' + key)));
    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // une fois replié à l'intérieur, un rabat n'est plus qu'un bord de papier : ses traits ne se voient plus
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [T, Bt].forEach((S) => { hideAt(S.cfal, 0.12); hideAt(S.cfar, 0.12); hideAt(S.cfbl, 0.12); hideAt(S.cfbr, 0.12); hideAt(S.lin, 0.58); hideAt(S.tab, 0.6); });
    [Lf, Rt].forEach((S) => { hideAt(S.lin, 0.38); hideAt(S.tab, 0.4); });
    hideAt(ST, 0.74);
    [T, Bt, Lf, Rt].forEach((S) => Object.values(S).forEach((n) => n && n.g && n !== S.wall && n.g.traverse((o) => o.isMesh && (o.userData.noCast = true))));

    // tiroir et fourreau montés : fines arêtes grises sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x5f6675 }); // arêtes du tiroir fini : traits sombres et nets
    const edges = [];
    const outer = [T.wall, Bt.wall, Lf.wall, Rt.wall, SB, SC, SD, SA]; // arêtes aussi à l’intérieur du tiroir (doublures, fond) pour lire sa profondeur
    // chaque arête est tracée des deux côtés de la face (au-dessus et en dessous) : aucune arête de coin ne reste cachée derrière sa propre face ;
    // le bord de l'extrémité ouverte du fourreau (face du dessus, côté droit) n'est pas tracé
    polys.filter((p) => outer.includes(p.n)).forEach(({ n, pts }) => {
      const isSleeve = [SB, SA, SC, SD].includes(n);
      const off = 0.003;
      [-off].forEach((yy) => {
        const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, yy, z * k));
        const segs = [];
        q.forEach((p0, i) => { if (!([SB, SA, SC, SD].includes(n) && i === 1)) segs.push(p0, q[(i + 1) % q.length]); });
        const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs), edgeMat);
        l.name = 'edge.' + ['SB', 'SA', 'SC', 'SD'].filter((_, j) => n === [SB, SA, SC, SD][j]).join();
        l.visible = false;
        l.userData.drawerEdge = !isSleeve;
        (panelOf.get(n) || n.g).add(l);
        edges.push(l);
      });
    });

    // le tiroir ressort du fourreau de 40 mm
    const slideX = 40 * qa * k;
    const base = (554.8 - 216.5) * qa * k;
    let cornerLine = null;
    // arête verticale du coin avant gauche du tiroir : posée à 1 mm en dehors du coin, elle reste visible quel que soit le zoom
    {
      const cx = (115.7 - 216.5) * qa * k - 0.003;
      const cz = 50.8 * qb * k + 0.005;
      const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(cx, 0.0067, cz), new THREE.Vector3(cx, 50.6 * qh * k + 0.0048, cz)]), edgeMat);
      l.visible = false;
      content.add(l);
      edges.push(l);
      cornerLine = l;
    }
    // les arêtes du tiroir recouvertes par le fourreau sont coupées une fois pour toutes (état final) : la profondeur de l'écran ne les laisse plus percer quand on dézoome
    const slideEnd = slideX - 101.8 * qa * k; // extrémité gauche du fourreau, dans le repère du patron
    let clipped = false;
    const clipDrawerEdges = () => {
      content.updateMatrixWorld(true);
      let yLo = Infinity;
      let yHi = -Infinity;
      const inv = new THREE.Matrix4().copy(content.matrixWorld).invert();
      edges.filter((l) => l.userData.drawerEdge).forEach((l) => {
        const m = new THREE.Matrix4().multiplyMatrices(inv, l.matrixWorld);
        const mi = new THREE.Matrix4().copy(m).invert();
        const pos = l.geometry.attributes.position;
        const out = [];
        for (let i = 0; i + 1 < pos.count; i += 2) {
          let a = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m);
          let b = new THREE.Vector3().fromBufferAttribute(pos, i + 1).applyMatrix4(m);
          const cornerX = (115.7 - 216.5) * qa * k;
          const cornerZ = 50.8 * qb * k;
          // les arêtes verticales du coin avant gauche sont remplacées par le trait unique tracé plus haut (pas de double trait)
          if (Math.abs(a.y - b.y) > 0.05 && Math.hypot(a.x - cornerX, a.z - cornerZ) < 0.01 && Math.hypot(b.x - cornerX, b.z - cornerZ) < 0.01) {
            yLo = Math.min(yLo, a.y, b.y);
            yHi = Math.max(yHi, a.y, b.y);
            continue;
          }
          if (a.x > b.x) [a, b] = [b, a];
          if (a.x >= slideEnd) continue;
          if (b.x > slideEnd) b = a.clone().lerp(b, (slideEnd - a.x) / (b.x - a.x));
          out.push(a.applyMatrix4(mi), b.applyMatrix4(mi));
        }
        l.geometry.dispose();
        l.geometry = new THREE.BufferGeometry().setFromPoints(out);
      });
      // le trait du coin va exactement du fond au bord supérieur de la paroi (pas de pointe)
      if (cornerLine && yHi > yLo) {
        const q = cornerLine.geometry.attributes.position;
        cornerLine.geometry.setFromPoints([new THREE.Vector3(q.getX(0), yLo, q.getZ(0)), new THREE.Vector3(q.getX(0), yHi, q.getZ(0))]);
      }
      clipped = true;
    };
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // tiroir : ailettes d'angle et quatre parois se lèvent ensemble, doublures retournées vers l'intérieur (haut et bas, puis côtés), languettes sur le fond ;
      // fourreau : faces, patte ; le fourreau coulisse sur le tiroir
      T.cfal.g.rotation.z = -step(0.04, 0.2, Math.PI);
      T.cfar.g.rotation.z = step(0.04, 0.2, Math.PI);
      Bt.cfal.g.rotation.z = -step(0.04, 0.2, Math.PI);
      Bt.cfar.g.rotation.z = step(0.04, 0.2, Math.PI);
      [T, Bt].forEach((S) => { S.cfbl.g.rotation.x = S.cfbl.sgn * step(0.04, 0.2, Math.PI); S.cfbr.g.rotation.x = S.cfbr.sgn * step(0.04, 0.2, Math.PI); });
      T.wall.g.rotation.x = step(0.04, 0.2);
      Bt.wall.g.rotation.x = -step(0.04, 0.2);
      Lf.wall.g.rotation.z = -step(0.04, 0.2);
      Rt.wall.g.rotation.z = step(0.04, 0.2);
      // ordre du schéma : 1 parois et ailettes, 2 doublures gauche et droite avec leurs languettes, 3 doublures haut et bas avec leurs languettes
      // les languettes restent parallèles au sol pendant tout le mouvement : elles se contre-tournent de la rotation de la paroi et de la doublure,
      // se retournent par-dessus quand la doublure est couchée à l'horizontale, et finissent à plat sur le fond, vers l'intérieur
      const W = step(0.04, 0.2);
      const lining = (a, b) => {
        const m = a + (b - a) * 0.35;
        const m2 = a + (b - a) * 0.65;
        const L = step(a, m) + step(m2, b);
        const P = step(m, m2, Math.PI);
        return [L, P - W - L];
      };
      const [Ls, Ts] = lining(0.22, 0.38);
      const [Lt, Tt] = lining(0.42, 0.58);
      Lf.lin.g.rotation.z = -Ls;
      Rt.lin.g.rotation.z = Ls;
      Lf.tab.g.rotation.z = -Ts;
      Rt.tab.g.rotation.z = Ts;
      T.lin.g.rotation.x = Lt;
      Bt.lin.g.rotation.x = -Lt;
      T.tab.g.rotation.x = Tt;
      Bt.tab.g.rotation.x = -Tt;
      // les languettes finissent à plat DESSUS le fond (leur face est retournée : on les relève de l'épaisseur voulue)
      [[Lf, 0.38], [Rt, 0.38], [T, 0.58], [Bt, 0.58]].forEach(([S, b]) => { panelOf.get(S.tab).position.y = -0.3 * 0.0025 * phase(t, b - 0.05, b); });
      SC.g.rotation.x = -step(0.62, 0.67);
      SA.g.rotation.x = step(0.62, 0.67);
      SD.g.rotation.x = -step(0.67, 0.71);
      ST.g.rotation.x = -step(0.71, 0.75);
      // le fourreau s'élargit légèrement une fois refermé pour envelopper le tiroir (la face du tiroir ne doit pas dépasser du fourreau)
      const grow = phase(t, 0.62, 0.75);
      SLV.scale.set(1, 1 + 0.04 * grow, 1 + 0.05 * grow);
      SLV.position.x = base + (slideX - base) * phase(t, 0.8, 0.95);
      SLV.position.y = -0.004 * phase(t, 0.8, 0.95);
      // les ailettes d'angle, prises entre la paroi et la doublure, disparaissent une fois les doublures rabattues (dans la boîte réelle, elles sont collées dessous)
      [T, Bt].forEach((S) => [S.cfal, S.cfar, S.cfbl, S.cfbr].forEach((n) => (n.g.visible = t < 0.6)));
      if (t >= 0.98 && !clipped) clipDrawerEdges();
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (201,6) sous le tiroir, B (101,6) à droite, H (50,6) à gauche
    const zBot = 167 * Math.max(qb, qh) + 24;
    const xR = 217 * Math.max(qa, qh) + 24;
    const built = finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true, groundParts: ['ground'], endScale: 3 });
    // volume invisible = emprise du patron à plat : le cadrage automatique de la caméra reste le même à plat, pendant le pliage et monté (aucun zoom, pliage et dépliage exactement inverses)
    const flatBox = new THREE.Box3().setFromObject(built.group);
    const flatSize = flatBox.getSize(new THREE.Vector3());
    const frame = new THREE.Mesh(new THREE.BoxGeometry(flatSize.x, 0.01, flatSize.z), new THREE.MeshBasicMaterial({ visible: false }));
    frame.position.copy(flatBox.getCenter(new THREE.Vector3()));
    frame.castShadow = frame.receiveShadow = false;
    built.group.add(frame);
    return built;
  }

  // ---------- Boîte de jeu à couvercle (361 × 261 × 52 mm), contours repris du fichier source ----------
  // Deux pièces identiques dans leur principe : un fond (plateau 361 × 261 mm, quatre parois de 52 mm doublées : liseré, doublure, languette ; ailerons sur les doublures haute et basse ;
  // rabats d'angle) et un couvercle un peu plus grand (375 × 275 × 55 mm) qui vient se retourner par-dessus. Le patron 2D reprend les tracés du PDF (fond et couvercle côte à côte).
  function buildGameBox(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 361;
    const qb = B / 261;
    const qh = H / 52;
    const k = SCENE_SIZE / (1258 * Math.max(qa, qb, qh) + 20);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const FOLDS = [[122.5,135.5,483.5,135.5],[483.5,396.5,122.5,396.5],[122.5,83.5,483.5,83.5],[123.5,77.5,123.5,28],[482.5,28,482.5,77.5],[478.5,28,127.5,28],[483.5,448.5,122.5,448.5],[482.5,454.5,482.5,504],[123.5,504,123.5,454.5],[127.5,504,478.5,504],[122.5,135.5,122.5,396.5],[70.5,396.5,70.5,135.5],[535.5,135.5,535.5,396.5],[483.5,396.5,483.5,135.5],[15,140.5,15,391.5],[591,391.5,591,140.5],[121.5,136.5,72,136.5],[534,136.5,484.5,136.5],[72,395.5,121.5,395.5],[484.5,395.5,534,395.5],[127.5,78.5,478.5,78.5],[65.5,391.5,65.5,140.5],[540.5,140.5,540.5,391.5],[478.5,453.5,127.5,453.5],[754.5,128.5,1129.5,128.5],[1129.5,403.5,754.5,403.5],[754.5,73.5,1129.5,73.5],[755.5,67.5,755.5,15],[1128.5,15,1128.5,67.5],[1124.5,15,759.5,15],[1129.5,458.5,754.5,458.5],[1128.5,464.5,1128.5,517],[755.5,517,755.5,464.5],[759.5,517,1124.5,517],[754.5,128.5,754.5,403.5],[699.5,403.5,699.5,128.5],[1184.5,128.5,1184.5,403.5],[1129.5,403.5,1129.5,128.5],[641,133.5,641,398.5],[1243,398.5,1243,133.5],[753.5,129.5,701,129.5],[1183,129.5,1130.5,129.5],[701,402.5,753.5,402.5],[1130.5,402.5,1183,402.5],[759.5,68.5,1124.5,68.5],[694.5,398.5,694.5,133.5],[1189.5,133.5,1189.5,398.5],[1124.5,463.5,759.5,463.5],[622.5,135.5,622.5,135.5]];
    const SKIP = FOLDS;
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map(); // groupe de la face de chaque pièce : les traits y sont placés pour suivre son décalage de couche
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      // couches de carton minces : liseré à fleur du bord de la paroi (même hauteur), doublures et languettes plaquées côté intérieur (pas de marche entre les couches)
      if (o.lip) pg.position.y = -0.0003;
      else if (o.inset === 1) pg.position.y = -0.0015;
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };

    // Un plateau (fond ou couvercle) : fx0..fx1 × fy0..fy1 = fond, wh = hauteur de paroi ; tous les autres contours se déduisent de ces quatre valeurs et de wh
    const tray = (parent, fx0, fy0, fx1, fy1, wh, ca, cb, ch, arts) => {
      const cx = (fx0 + fx1) / 2;
      const cy = (fy0 + fy1) / 2;
      const wallTop = fy0 - wh;
      const lipTop = wallTop - 5;
      const linTop = lipTop - (wh - 1.5);
      const tabTop = linTop - 15;
      const outer = fx0 - wh;
      const lipX = outer - 5;
      const tabX = lipX - (wh - 1.5);
      const FLn = parent;
      const mxX = (x) => fx0 + fx1 - x;
      const myY = (y) => fy0 + fy1 - y;
      const mxx = (pts) => pts.map(([x, y]) => [mxX(x), y]).reverse();
      const myy = (pts) => pts.map(([x, y]) => [x, myY(y)]).reverse();
      add(FLn, [[fx0, fy0], [fx1, fy0], [fx1, fy1], [fx0, fy1]], { part: 'lid' });

      const topSet = (bottom) => {
        const Y = bottom ? myY : (y) => y;
        const R = (pts) => (bottom ? myy(pts) : pts);
        const wall = node(FLn, cx, Y(fy0), ca, ch);
        const lip = node(wall, cx, Y(wallTop), ca, ch);
        const lin = node(lip, cx, Y(lipTop), ca, ch);
        const tab = node(lin, cx, Y(linTop), ca, ch);
        const wgl = node(lin, fx0 + 1, Y((linTop + lipTop - 1) / 2), ch, ch);
        const wgr = node(lin, fx1 - 1, Y((linTop + lipTop - 1) / 2), ch, ch);
        add(wall, R([[fx0, fy0], [fx1, fy0], [fx1, wallTop], [fx0, wallTop]]), { art: has(bottom ? 'back' : 'front') && arts, part: bottom ? 'back' : 'front' });
        add(lip, R([[fx0, wallTop], [fx0 + 5, lipTop], [fx1 - 5, lipTop], [fx1, wallTop]]), { part: 'lid', inset: 1, lining: true, lip: true });
        add(lin, R([[fx0 + 5, lipTop], [fx0 + 1, lipTop - 1], [fx0 + 1, linTop], [fx0 + 5, linTop], [fx1 - 5, linTop], [fx1 - 1, linTop], [fx1 - 1, lipTop - 1], [fx1 - 5, lipTop]]), { part: 'lid', inset: 1, lining: true });
        add(tab, R([[fx0 + 5, linTop], [fx0 + 20, tabTop], [fx1 - 20, tabTop], [fx1 - 5, linTop]]), { part: 'lid', inset: 1, lining: true });
        const wing = [[fx0 + 1, lipTop - 1], [fx0 + 1 - wh, lipTop - 1], [fx0 + 1 - wh, linTop], [fx0 + 1, linTop]];
        add(wgl, R(wing), { part: 'lid', inset: 1, lining: true });
        add(wgr, R(mxx(wing)), { part: 'lid', inset: 1, lining: true });
        return { wall, lip, lin, tab, wgl, wgr };
      };
      const sideSet = (right) => {
        const X = right ? mxX : (x) => x;
        const R = (pts) => (right ? mxx(pts) : pts);
        const wall = node(FLn, X(fx0), cy, ch, cb);
        const lip = node(wall, X(outer), cy, ch, cb);
        const lin = node(lip, X(lipX), cy, ch, cb);
        const tab = node(lin, X(tabX), cy, ch, cb);
        const o1 = outer + 1.5;
        const cfx = (o1 + fx0 - 1) / 2;
        const cfT = node(wall, X(cfx), fy0 + 1, ch, ch);
        const cfB = node(wall, X(cfx), fy1 - 1, ch, ch);
        add(wall, R([[fx0, fy0], [fx0 - 1, fy0 + 1], [o1, fy0 + 1], [outer, fy0], [outer, fy1], [o1, fy1 - 1], [fx0 - 1, fy1 - 1], [fx0, fy1]]), { art: has(right ? 'sideR' : 'sideL') && arts, part: 'side' });
        add(lip, R([[outer, fy0], [lipX, fy0 + 5], [lipX, fy1 - 5], [outer, fy1]]), { part: 'lid', inset: 1, lining: true, lip: true });
        add(lin, R([[lipX, fy0 + 5], [tabX, fy0 + 5], [tabX, fy1 - 5], [lipX, fy1 - 5]]), { part: 'lid', inset: 1, lining: true });
        add(tab, R([[tabX, fy0 + 5], [tabX - 15, fy0 + 20], [tabX - 15, fy1 - 20], [tabX, fy1 - 5]]), { part: 'lid', inset: 1, lining: true });
        const cf = [[o1, fy0 + 1], [o1, wallTop], [fx0 - 3, wallTop], [fx0 - 3, fy0 - 3], [fx0 - 2, fy0 + 0.3], [fx0 - 1, fy0 + 1]];
        add(cfT, R(cf), { part: 'lid', inset: 1, lining: true });
        add(cfB, R(myy(cf)), { part: 'lid', inset: 1, lining: true });
        return { wall, lip, lin, tab, cfT, cfB };
      };
      const Lf = sideSet(false);
      const Rt = sideSet(true);
      const T = topSet(false);
      const Bt = topSet(true);
      return { FL: FLn, Lf, Rt, T, Bt };
    };

    // Fond (plateau de gauche) : fixe ; couvercle (plateau de droite) : porté par un groupe qui le retourne par-dessus le fond
    const FLt = { g: content, hx: 303, hy: 266, sx: qa, sz: qb };
    const bodyT = tray(FLt, 122.5, 135.5, 483.5, 396.5, 52, qa, qb, qh, true);
    const ka = 375 / 361;
    const kb = 275 / 261;
    const kh = 55 / 52;
    const LID = hinge(content, (941.8 - 303) * qa, 0, k);
    const FLl = { g: LID, hx: 941.8, hy: 266, sx: qa * ka, sz: qb * kb };
    const bodyL = tray(FLl, 754.5, 128.5, 1129.5, 403.5, 55, qa * ka, qb * kb, qh * kh, false);
    // le couvercle : un plateau de plus (dessus visible en blanc)

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    // une fois replié à l'intérieur, un rabat n'est plus qu'un bord de papier : ses traits ne se voient plus
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [bodyT, bodyL].forEach((b) => {
      [b.T, b.Bt].forEach((S) => { hideAt(S.wgl, 0.36); hideAt(S.wgr, 0.36); hideAt(S.lip, 0.44); hideAt(S.lin, 0.5); hideAt(S.tab, 0.53); });
      [b.Lf, b.Rt].forEach((S) => { hideAt(S.lip, 0.58); hideAt(S.lin, 0.64); hideAt(S.tab, 0.67); hideAt(S.cfT, 0.3); hideAt(S.cfB, 0.3); });
      [b.T, b.Bt, b.Lf, b.Rt].forEach((S) => Object.values(S).forEach((n) => n && n.g && n !== S.wall && n.g.traverse((o) => o.isMesh && (o.userData.noCast = true))));
    });
    [bodyT, bodyL].forEach((b, i) => {
      [b.T, b.Bt, b.Lf, b.Rt].forEach((S, j) => Object.entries(S).forEach(([key, n]) => n && n.g && (n.g.name = ['t', 'l'][i] + '.' + ['T', 'B', 'L', 'R'][j] + '.' + key)));
    });

    // boîte fermée : fines arêtes sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    const outerPieces = [bodyL.T.wall, bodyL.Bt.wall, bodyL.Lf.wall, bodyL.Rt.wall]; // seul le couvercle (le fond est dessous) : arêtes peu nombreuses et claires
    polys.filter((p) => outerPieces.includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.003, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    const WING = -0.008;
    const lidBase = (941.8 - 303) * qa * k;
    const yFinal = 55 * qh * k + 0.004; // le couvercle retourné repose sur le fond, ses parois descendent autour
    const liftY = 200 * Math.max(qb, qh) * k; // hauteur de passage pendant le retournement
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre de la vidéo : parois gauche et droite, rabats d'angle ; parois haute et basse, ailerons ; liserés, doublures, languettes (haut et bas, puis côtés) ; le couvercle se retourne sur le fond
      [bodyT, bodyL].forEach((b) => {
        // les rabats d'angle se dressent à plat (vers le haut) avant que les parois latérales ne se lèvent : en les emportant, ils restent du côté intérieur de la boîte pendant tout le mouvement
        [b.Lf, b.Rt].forEach((S) => { S.cfT.g.rotation.x = step(0.02, 0.07); S.cfB.g.rotation.x = -step(0.02, 0.07); });
        b.Lf.wall.g.rotation.z = -step(0.09, 0.18);
        b.Rt.wall.g.rotation.z = step(0.09, 0.18);
        b.T.wall.g.rotation.x = step(0.2, 0.28);
        b.Bt.wall.g.rotation.x = -step(0.2, 0.28);
        [b.T, b.Bt].forEach((S) => { S.wgl.g.rotation.z = step(0.3, 0.35); S.wgr.g.rotation.z = -step(0.3, 0.35); });
        b.T.lip.g.rotation.x = step(0.36, 0.4);
        b.Bt.lip.g.rotation.x = -step(0.36, 0.4);
        b.T.lin.g.rotation.x = step(0.4, 0.46);
        b.Bt.lin.g.rotation.x = -step(0.4, 0.46);
        b.T.tab.g.rotation.x = -step(0.46, 0.49);
        b.Bt.tab.g.rotation.x = step(0.46, 0.49);
        b.Lf.lip.g.rotation.z = -step(0.5, 0.54);
        b.Rt.lip.g.rotation.z = step(0.5, 0.54);
        b.Lf.lin.g.rotation.z = -step(0.54, 0.6);
        b.Rt.lin.g.rotation.z = step(0.54, 0.6);
        b.Lf.tab.g.rotation.z = step(0.6, 0.63);
        b.Rt.tab.g.rotation.z = -step(0.6, 0.63);
      });
      // les ailerons, à plat contre la paroi latérale, sont décalés vers l'intérieur : sinon ils se confondent avec la face extérieure de la paroi (teinte différente aux extrémités)
      [bodyT, bodyL].forEach((b) => [b.T, b.Bt].forEach((S) => { panelOf.get(S.wgl).position.y = WING * phase(t, 0.3, 0.36); panelOf.get(S.wgr).position.y = WING * phase(t, 0.3, 0.36); }));
      // les languettes finissent à plat DESSUS le fond, côté intérieur (leur face est retournée : on les relève pour qu'elles ne passent pas sous le fond)
      [bodyT, bodyL].forEach((b) => { [[b.T, 0.49], [b.Bt, 0.49], [b.Lf, 0.63], [b.Rt, 0.63]].forEach(([S, e]) => { panelOf.get(S.tab).position.y = -1 * 0.0025 * phase(t, e - 0.04, e); }); });
      // le couvercle glisse au-dessus du fond, se retourne et se pose
      const slide = phase(t, 0.68, 0.8);
      const flip = phase(t, 0.8, 0.9);
      const drop = phase(t, 0.9, 0.97);
      LID.position.x = lidBase * (1 - slide);
      LID.position.y = (yFinal + liftY) * slide - liftY * drop;
      LID.rotation.x = Math.PI * flip;
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (361) sous le fond, B (261) à droite, H (52) à gauche
    const zBot = 133 * Math.max(qb, qh) + 40 * Math.max(qb, qh) + 24;
    const xR = 181 * Math.max(qa, qh) + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

  // ---------- Plateau alimentaire en papier (120 × 75 × 35 mm), contours repris du fichier source ----------
  // Une seule feuille : fond 120 × 75 mm, deux parois trapézoïdales (haute et basse) et deux parois latérales ; quatre oreilles d'angle arrondies, articulées sur les parois haute et basse
  // par un pli diagonal, qui se rabattent contre les parois latérales. Les parois sont inclinées vers l'extérieur (le haut est plus large que le fond). Le patron 2D reprend les tracés du PDF.
  function buildFoodTray(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 120;
    const qb = B / 75;
    const qh = H / 35;
    const k = SCENE_SIZE / (190 * Math.max(qa, qb, qh) + 40);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const rotp = (n, u, v) => (n.a ? [u * Math.cos(n.a) - v * Math.sin(n.a), u * Math.sin(n.a) + v * Math.cos(n.a)] : [u, v]);
    const P = (n, pts) => pts.map(([X, Y]) => rotp(n, M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz));
    // pièce articulée sur un pli diagonal : son repère est tourné pour que l'axe du pli soit l'axe de rotation (rotation.x)
    const nodeD = (parent, hx, hy, tx, ty, sx, sz, poly) => {
      const dx = (tx - hx) * sx;
      const dz = (ty - hy) * sz;
      const a = Math.atan2(-dz, dx);
      const outer = hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k);
      const al = new THREE.Group();
      al.rotation.y = a;
      outer.add(al);
      const g = new THREE.Group();
      al.add(g);
      const len = Math.hypot(dx, dz);
      const cx = poly.reduce((t, p) => t + p[0], 0) / poly.length;
      const cy = poly.reduce((t, p) => t + p[1], 0) / poly.length;
      const side = (-(cx - hx) * sx * dz + (cy - hy) * sz * dx) / len;
      return { g, hx, hy, sx, sz, a, sgn: side < 0 ? 1 : -1 };
    };
    const polys = [];
    const FOLDS = [[35,35,155,35],[155,35,155,110],[155,110,35,110],[35,110,35,35],[26.27,0,35,35],[155,35,163.73,0],[35,110,26.27,145],[163.73,145,155,110]];
    const SKIP = FOLDS;
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map();
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const cub = (a, b, c, d, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const mxx = (pts) => pts.map(([x, y]) => [190 - x, y]).reverse(); // symétrie droite / gauche (x = 95)
    const myy = (pts) => pts.map(([x, y]) => [x, 145 - y]).reverse(); // symétrie haut / bas (y = 72,5)

    // Pièces : fond (FL), parois haute (T) et basse (Bt), gauche (Lf) et droite (Rt), quatre oreilles
    const FL = { g: content, hx: 95, hy: 72.5, sx: qa, sz: qb };
    const Tw = node(FL, 95, 35, qa, qh);
    const Bw = node(FL, 95, 110, qa, qh);
    const Lw = node(FL, 35, 72.5, qh, qb);
    const Rw = node(FL, 155, 72.5, qh, qb);
    const ear = [[35, 35], [26.27, 0], [18.82, 24.31], [18.35, 21.35], ...cub([18.35, 21.35], [18.04, 19.38], [16.96, 17.62], [15.35, 16.45]).slice(1), ...cub([15.35, 16.45], [13.74, 15.28], [11.73, 14.8], [9.77, 15.11]).slice(1), ...cub([9.77, 15.11], [5.68, 15.76], [2.89, 19.6], [3.53, 23.69]).slice(1), [4.47, 29.62]];
    const earPts = { TL: ear, TR: mxx(ear), BL: myy(ear), BR: myy(mxx(ear)) };
    const earTL = nodeD(Tw, 35, 35, 26.27, 0, qa, qh, earPts.TL);
    const earTR = nodeD(Tw, 155, 35, 163.73, 0, qa, qh, earPts.TR);
    const earBL = nodeD(Bw, 35, 110, 26.27, 145, qa, qh, earPts.BL);
    const earBR = nodeD(Bw, 155, 110, 163.73, 145, qa, qh, earPts.BR);

    add(FL, [[35, 35], [155, 35], [155, 110], [35, 110]], { part: 'lid' });
    add(Tw, [[35, 35], [155, 35], [163.73, 0], [26.27, 0]], { art: has('front'), part: 'front' });
    add(Bw, [[35, 110], [155, 110], [163.73, 145], [26.27, 145]], { art: has('back'), part: 'back' });
    add(Lw, [[35, 35], [4.47, 29.62], [0, 28.83], [0, 116.17], [4.47, 115.38], [35, 110]], { art: has('sideL'), part: 'side' });
    const notch = [[190, 63.5], ...cub([190, 63.5], [190, 64.6], [189.1, 65.5], [188, 65.5], 2).slice(1), [184, 65.5], ...cub([184, 65.5], [180.14, 65.5], [177, 68.64], [177, 72.5], 4).slice(1), ...cub([177, 72.5], [177, 76.37], [180.14, 79.5], [184, 79.5], 4).slice(1), [188, 79.5], ...cub([188, 79.5], [189.1, 79.5], [190, 80.4], [190, 81.5], 2).slice(1)];
    add(Rw, [[155, 35], [185.53, 29.62], [190, 28.83], ...notch, [190, 116.17], [185.53, 115.38], [155, 110]], { art: has('sideR'), part: 'side' });
    add(earTL, earPts.TL, { part: 'lid', inset: 1, lining: true });
    add(earTR, earPts.TR, { part: 'lid', inset: 1, lining: true });
    add(earBL, earPts.BL, { part: 'lid', inset: 1, lining: true });
    add(earBR, earPts.BR, { part: 'lid', inset: 1, lining: true });
    [earTL, earTR, earBL, earBR].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [earTL, earTR, earBL, earBR].forEach((n) => hideAt(n, 0.66));

    // plateau fini : fines arêtes claires sur les parois
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    polys.filter((p) => [Tw, Bw, Lw, Rw].includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.003, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    // inclinaison des parois : les angles des parois haute/basse (alpha) et latérales (beta) sont ceux pour lesquels l'arête oblique de la paroi haute (pli diagonal) et l'arête de coin
    // de la paroi latérale sont parallèles : les quatre coins se referment exactement, sans fente
    const ea = 8.73 * qa;
    const eb = 35 * qh;
    const ec = 30.53 * qh;
    const ed = 5.38 * qb;
    const K1 = ((ea * ed) / (eb * ec)) ** 2;
    const K2 = (ed / ec) ** 2;
    const cosA2 = (K1 + K2) / (1 + K2);
    const wallAngT = Math.acos(Math.sqrt(cosA2));
    const wallAngL = Math.acos(Math.min(1, (ea * ed) / (eb * ec * Math.sqrt(cosA2))));
    const earAng = Math.acos(Math.cos(wallAngT) * Math.cos(wallAngL));
    const EAR_DIR = 1; // sens de la rotation des oreilles : elles viennent se plaquer contre les parois latérales
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre de la vidéo : parois gauche et droite, parois haute et basse (les oreilles partent avec elles), puis les oreilles se rabattent contre les parois latérales
      Lw.g.rotation.z = -step(0.04, 0.2, wallAngL);
      Rw.g.rotation.z = step(0.04, 0.2, wallAngL);
      Tw.g.rotation.x = step(0.24, 0.42, wallAngT);
      Bw.g.rotation.x = -step(0.24, 0.42, wallAngT);
      earTL.g.rotation.x = EAR_DIR * earTL.sgn * step(0.46, 0.64, earAng);
      earTR.g.rotation.x = EAR_DIR * earTR.sgn * step(0.46, 0.64, earAng);
      earBL.g.rotation.x = EAR_DIR * earBL.sgn * step(0.46, 0.64, earAng);
      earBR.g.rotation.x = EAR_DIR * earBR.sgn * step(0.46, 0.64, earAng);
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (120) sous le plateau, B (75) à droite, H (35) à gauche
    const zBot = 73 * Math.max(qb, qh) + 24;
    const xR = 95 * Math.max(qa, qh) + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

  // ---------- Boîte à rabats croisés (306 × 201 × 61 mm), contours repris du fichier source ----------
  // Fond 201 × 306 mm ; quatre parois de 61 mm ; deux grandes ailes en S (une par côté long) qui se rabattent sur le dessus et s'emboîtent ; un rabat à dents devant et derrière
  // (liseré de 5 mm puis rabat de 58 mm) ; quatre montants d'angle qui se plient contre les parois haute et basse. Le patron 2D reprend les tracés du PDF.
  function buildFlipBox(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 201;
    const qb = B / 306;
    const qh = H / 61;
    const k = SCENE_SIZE / (624 * Math.max(qa, qb, qh) + 40);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const FOLDS = [[211.5,67.5,412.5,67.5],[412.5,495.5,211.5,495.5],[211.5,128.5,412.5,128.5],[412.5,128.5,412.5,434.5],[412.5,434.5,211.5,434.5],[211.5,434.5,211.5,128.5],[151.5,130,210,130],[210,433,151.5,433],[150.5,429.5,150.5,133.5],[473.5,133.5,473.5,429.5],[472.5,433,414,433],[414,130,472.5,130],[50,133.5,150.5,133.5],[150.5,429.5,50,429.5],[574,429.5,473.5,429.5],[473.5,133.5,574,133.5],[213,62.5,411,62.5],[411,500.5,213,500.5]];
    const SKIP = FOLDS;
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map();
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      pg.position.y *= 0.25; // couches de carton minces (rabats, liserés, ailes) : pas de marches visibles entre les épaisseurs
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const cub = (a, b, c, d, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const mx = (pts) => pts.map(([x, y]) => [624 - x, y]).reverse(); // symétrie droite / gauche (x = 312)
    const my = (pts) => pts.map(([x, y]) => [x, 563 - y]).reverse(); // symétrie haut / bas (y = 281,5)
    const rot180 = (pts) => pts.map(([x, y]) => [624 - x, 563 - y]); // l'aile droite est l'aile gauche tournée de 180°

    // fond (FL), parois haute (Tw) et basse (Bw), gauche (Lw) et droite (Rw), ailes (WL, WR), montants d'angle, languettes d'aile, rabats haut et bas
    const FL = { g: content, hx: 312, hy: 281.5, sx: qa, sz: qb };
    const Tw = node(FL, 312, 128.5, qa, qh);
    const Bw = node(FL, 312, 434.5, qa, qh);
    const Lw = node(FL, 211.5, 281.5, qh, qb);
    const Rw = node(FL, 412.5, 281.5, qh, qb);
    const WL = node(Lw, 150.5, 281.5, qa, qb);
    const WR = node(Rw, 473.5, 281.5, qa, qb);
    const post = [[151.5, 130], [208.5, 130], [208.5, 31], [151.5, 31]];
    const postTL = node(Lw, 180, 130, qh, qh);
    const postBL = node(Lw, 180, 433, qh, qh);
    const postTR = node(Rw, 444, 130, qh, qh);
    const postBR = node(Rw, 444, 433, qh, qh);
    const lipT = node(Tw, 312, 67.5, qa, qh);
    const flapT = node(lipT, 312, 62.5, qa, qh);
    const lipB = node(Bw, 312, 495.5, qa, qh);
    const flapB = node(lipB, 312, 500.5, qa, qh);
    const tabLT = node(WL, 100, 133.5, qa, qh);
    const tabLB = node(WL, 100, 429.5, qa, qh);
    const tabRT = node(WR, 524, 133.5, qa, qh);
    const tabRB = node(WR, 524, 429.5, qa, qh);

    const wingL = [[150.5, 133.5], [150.5, 429.5], [50, 429.5], ...cub([50, 429.5], [19.79, 417.35], [0, 388.06], [0, 355.5]).slice(1), ...cub([0, 355.5], [0, 322.94], [19.79, 293.65], [50, 281.5]).slice(1), ...cub([50, 281.5], [80.21, 269.35], [100, 240.06], [100, 207.5]).slice(1), ...cub([100, 207.5], [100, 174.94], [80.21, 145.65], [50, 133.5]).slice(1)];
    const tabL = [[50, 133.5], [68.1, 80.58], ...cub([68.1, 80.58], [69.54, 76.63], [73.29, 74], [77.5, 74], 3).slice(1), [123, 74], ...cub([123, 74], [127.21, 74], [130.96, 76.63], [132.4, 80.58], 3).slice(1), [149.56, 132.84], [150.5, 133.5]];
    const flapPts = [[213, 62.5], [213, 3.75], [252, 3.75], [253.5, 0], [289, 0], [292, 3.75], [332, 3.75], [333.5, 0], [369, 0], [372, 3.75], [411, 3.75], [411, 62.5]];
    const lipPts = [[211.5, 67.5], [213, 62.5], [411, 62.5], [412.5, 67.5]];

    // fentes du double verrou : quatre fentes de 40 × 5 mm dans le fond, le long des plis haut et bas (les dents des rabats s'y engagent) ; ce sont des rectangles « re » du PDF
    const slot = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const slots = [slot(252, 128.5, 292, 133.5), slot(332, 128.5, 372, 133.5), slot(252, 429.5, 292, 434.5), slot(332, 429.5, 372, 434.5)];
    add(FL, [[211.5, 128.5], [412.5, 128.5], [412.5, 434.5], [211.5, 434.5]], { part: 'lid', polyHoles: slots.map((q) => P(FL, q)) });
    add(Tw, [[211.5, 128.5], [412.5, 128.5], [412.5, 67.5], [211.5, 67.5]], { art: has('front'), part: 'front' });
    add(Bw, my([[211.5, 128.5], [412.5, 128.5], [412.5, 67.5], [211.5, 67.5]]), { art: has('back'), part: 'back' });
    const wallSide = [[211.5, 128.5], [210, 130], [151.5, 130], [151.5, 132.5], [150.5, 133.5], [150.5, 429.5], [151.5, 430.5], [151.5, 433], [210, 433], [211.5, 434.5]];
    add(Lw, wallSide, { art: has('sideL'), part: 'side' });
    add(Rw, mx(wallSide), { art: has('sideR'), part: 'side' });
    add(postTL, post, { part: 'lid', inset: 1, lining: true });
    add(postBL, my(post), { part: 'lid', inset: 1, lining: true });
    add(postTR, mx(post), { part: 'lid', inset: 1, lining: true });
    add(postBR, mx(my(post)), { part: 'lid', inset: 1, lining: true });
    add(WL, wingL, { part: 'lid', inset: 1, lining: true });
    add(WR, rot180(wingL), { part: 'lid', inset: 1, lining: true });
    add(tabLT, tabL, { part: 'lid', inset: 1, lining: true });
    add(tabLB, my(tabL), { part: 'lid', inset: 1, lining: true });
    add(tabRT, mx(tabL), { part: 'lid', inset: 1, lining: true });
    add(tabRB, mx(my(tabL)), { part: 'lid', inset: 1, lining: true });
    add(lipT, lipPts, { part: 'lid', inset: 1, lining: true });
    add(flapT, flapPts, { part: 'lid', inset: 1, lining: true });
    add(lipB, my(lipPts), { part: 'lid', inset: 1, lining: true });
    add(flapB, my(flapPts), { part: 'lid', inset: 1, lining: true });
    const small = [postTL, postBL, postTR, postBR, WL, WR, tabLT, tabLB, tabRT, tabRB, lipT, flapT, lipB, flapB];
    small.forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [postTL, postBL, postTR, postBR].forEach((n) => hideAt(n, 0.3));
    [tabLT, tabLB, tabRT, tabRB].forEach((n) => hideAt(n, 0.78));

    // boîte fermée : fines arêtes claires sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    polys.filter((p) => [Tw, Bw, Lw, Rw, WL, WR, flapT, flapB].includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.003, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre du schéma : 1 montants d'angle, 2 parois gauche et droite, 3 parois haute et basse, 4 rabats à dents, 5 languettes des ailes, 6 ailes
      [[postTL, 1], [postTR, 1], [postBL, -1], [postBR, -1]].forEach(([p, sg]) => (p.g.rotation.x = sg * step(0.02, 0.07)));
      Lw.g.rotation.z = -step(0.09, 0.18);
      Rw.g.rotation.z = step(0.09, 0.18);
      Tw.g.rotation.x = step(0.22, 0.3);
      Bw.g.rotation.x = -step(0.22, 0.3);
      // 4 : liseré puis rabat à dents, rabattus à l'intérieur le long des parois haute et basse (les dents entrent dans les fentes du fond)
      lipT.g.rotation.x = step(0.34, 0.38);
      lipB.g.rotation.x = -step(0.34, 0.38);
      flapT.g.rotation.x = step(0.38, 0.46);
      flapB.g.rotation.x = -step(0.38, 0.46);
      // 5 : languettes des ailes, puis 6 : les ailes se rabattent sur le dessus en les emportant (elles descendent le long des parois haute et basse)
      tabLT.g.rotation.x = step(0.5, 0.56);
      tabRT.g.rotation.x = step(0.5, 0.56);
      tabLB.g.rotation.x = -step(0.5, 0.56);
      tabRB.g.rotation.x = -step(0.5, 0.56);
      WL.g.rotation.z = -step(0.6, 0.76);
      WR.g.rotation.z = step(0.6, 0.76);
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (201) sous la boîte, B (306) à droite, H (61) à gauche
    const zBot = 282 * Math.max(qb, qh) + 24;
    const xR = 312 * Math.max(qa, qh) + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

  // ---------- Coffret à bijoux à deux ailes (130 × 100 × 45 mm utiles), contours repris du fichier source ----------
  // Une feuille : fond 138,7 × 105,6 mm, deux petites parois (devant et derrière), deux parois latérales de 49 mm ; à l'extrémité de chaque paroi latérale, une aile de 68 mm qui se rabat sur le dessus
  // (les deux ailes se rejoignent au milieu) ; chaque aile a deux parois d'extrémité de 49 mm avec liseré, rabat et languette, et des rabats de bord à gauche (droite). Le patron 2D reprend les tracés du PDF.
  function buildJewel(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 138.7;
    const qb = B / 105.6;
    const qh = H / 48.9;
    const k = SCENE_SIZE / (407.1 * Math.max(qa, qb, qh) + 40);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const FOLDS = [[134.2,66,272.9,66],[272.9,66,272.9,171.6],[272.9,171.6,134.2,171.6],[134.2,171.6,134.2,66],[134.2,63.9,272.9,63.9],[272.9,173.7,134.2,173.7],[321.8,66,321.8,171.6],[321.8,66,390,66],[390,66,390,171.6],[390,171.6,321.8,171.6],[321.8,17.1,390,17.1],[390,17.1,390,66],[321.8,66,321.8,17.1],[322.49,15.15,390,15.15],[321.8,220.5,321.8,171.6],[390,171.6,390,220.5],[390,220.5,321.8,220.5],[390,222.45,322.49,222.45],[85.3,171.6,85.3,66],[85.3,171.6,17.1,171.6],[17.1,171.6,17.1,66],[17.1,66,85.3,66],[85.3,17.1,85.3,66],[17.1,66,17.1,17.1],[17.1,17.1,85.3,17.1],[17.1,15.15,84.61,15.15],[85.3,220.5,17.1,220.5],[17.1,220.5,17.1,171.6],[85.3,171.6,85.3,220.5],[84.61,222.45,17.1,222.45],[15,170.28,15,67.32],[15,64.67,15,17.1],[15,220.5,15,172.92],[392.1,67.32,392.1,170.28],[392.1,17.1,392.1,64.67],[392.1,172.92,392.1,220.5],[137.6,66,137.6,171.6],[269.5,66,269.5,171.6]];
    const SKIP = FOLDS;
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.06;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map();
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      pg.position.y *= 0.12; // couches de carton très minces : un seul bord visible à chaque arête (pas de double arête)
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const mxx = (pts) => pts.map(([x, y]) => [407.1 - x, y]).reverse(); // symétrie droite / gauche (x = 203,55)
    const myy = (pts) => pts.map(([x, y]) => [x, 237.6 - y]).reverse(); // symétrie haut / bas (y = 118,8)

    // fond (FL), petites parois (Tw, Bw), parois latérales (SL, SR), ailes (LL, LR) et, sur chaque aile, parois d'extrémité (EWT, EWB), liserés, rabats, languettes, bords
    const FL = { g: content, hx: 203.55, hy: 118.8, sx: qa, sz: qb };
    const Tw = node(FL, 203.55, 66, qa, qh);
    const Bw = node(FL, 203.55, 171.6, qa, qh);
    add(FL, [[134.2, 66], [272.9, 66], [272.9, 171.6], [134.2, 171.6]], { part: 'lid' });
    add(Tw, [[134.2, 66], [272.9, 66], [272.9, 48.9], [134.2, 48.9]], { art: has('front'), part: 'front' });
    add(Bw, myy([[134.2, 66], [272.9, 66], [272.9, 48.9], [134.2, 48.9]]), { art: has('back'), part: 'back' });

    // épaisseur du carton (2 mm) : une dalle sous chaque grande face (aile, paroi latérale, parois d'extrémité), du côté extérieur de la face, avec ses arêtes
    const slabMat = new THREE.MeshStandardMaterial({ color: 0xf7f6f1, roughness: 0.85 });
    const slabEdge = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    // boîte propre (comme dans la vidéo de référence) : pas de dalles d'épaisseur sous les faces, donc aucune marche ni double arête
    const THICK_SLABS = true; // dalle de 2 mm sous chaque face, côté INTÉRIEUR, dans la même matière que le coffret intérieur : l'épaisseur des ailes se lit comme celle du coffret du milieu
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xf7f6f1, roughness: 0.85 }); // matière unique du coffret intérieur, reprise pour l'épaisseur des ailes
    const slabMaterial = () => innerMat;
    // free : bord libre de la face ('x0' ou 'y0', avant symétrie) ; la dalle y reste à fleur de la feuille (pas de marche), alors que sur les autres bords elle reste en retrait du plan de la face voisine (sinon bande claire sur la paroi)
    const thick = (n, x0, y0, x1, y1, right, bottom, lining = false, free = null) => {
      if (!THICK_SLABS) return;
      const xa = right ? 407.1 - x1 : x0;
      const xb = right ? 407.1 - x0 : x1;
      const ya = bottom ? 237.6 - y1 : y0;
      const yb = bottom ? 237.6 - y0 : y1;
      const e = 0.004;
      const freeXa = free === 'x0' && !right || free === 'x1' && right;
      const freeXb = free === 'x0' && right || free === 'x1' && !right;
      const freeYa = free === 'y0' && !bottom || free === 'y1' && bottom;
      const freeYb = free === 'y0' && bottom || free === 'y1' && !bottom;
      const sxa = freeXa ? 0 : e;
      const sxb = freeXb ? 0 : e;
      const sya = freeYa ? 0 : e;
      const syb = freeYb ? 0 : e;
      const w = (xb - xa) * n.sx * k - sxa - sxb;
      const d = (yb - ya) * n.sz * k - sya - syb;
      const th = 2 * k;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, th, d), slabMaterial(lining));
      m.position.set(((xa + xb) / 2 - n.hx) * n.sx * k + (sxa - sxb) / 2, th / 2 + 0.0009, ((ya + yb) / 2 - n.hy) * n.sz * k + (sya - syb) / 2);
      m.castShadow = true;
      m.receiveShadow = true;
      n.g.add(m);
    };
    const leaf = (right) => {
      const X = right ? (x) => 407.1 - x : (x) => x;
      const R = (pts) => (right ? mxx(pts) : pts);
      const Rb = (pts) => (right ? mxx(myy(pts)) : myy(pts));
      const side = node(FL, X(134.2), 118.8, qh, qb);
      add(side, R([[134.2, 66], [134.2, 171.6], [85.3, 171.6], [85.3, 66]]), { art: has(right ? 'sideR' : 'sideL'), part: 'side' });
      thick(side, 85.3, 66, 134.2, 171.6, right, false);
      const lf = node(side, X(85.3), 118.8, qa, qb);
      add(lf, R([[85.3, 66], [85.3, 171.6], [17.1, 171.6], [17.1, 66]]), { part: 'lid', inset: 1, lining: true });
      thick(lf, 17.1, 66, 85.3, 171.6, right, false, true, 'x0');
      // bords gauche (droite) de l'aile : liseré et rabat du milieu
      const lpm = node(lf, X(17.1), 118.8, qa, qb);
      add(lpm, R([[17.1, 66], [17.1, 171.6], [15, 170.28], [15, 67.32]]), { part: 'lid', inset: 1, lining: true });
      const fm = node(lpm, X(15), 118.8, qa, qb);
      add(fm, R([[15, 67.32], [14.1, 68], [0, 68], [0, 169.6], [14.1, 169.6], [15, 170.28]]), { part: 'lid', inset: 1, lining: true });
      // parois d'extrémité haute et basse de l'aile
      const set = (bottom) => {
        const Y = bottom ? (y) => 237.6 - y : (y) => y;
        const RR = bottom ? Rb : R;
        const ew = node(lf, X(51.2), Y(66), qa, qh);
        const lip = node(ew, X(51.2), Y(17.1), qa, qh);
        const flap = node(lip, X(51.2), Y(15.15), qa, qh);
        const tab = node(ew, X(85.3), Y(41.5), qh, qh);
        const lp = node(ew, X(17.1), Y(41.5), qa, qh);
        const corner = node(lp, X(15), Y(41), qa, qh);
        add(ew, RR([[85.3, 66], [17.1, 66], [17.1, 17.1], [85.3, 17.1]]), { part: 'lid', inset: 1, lining: true });
        thick(ew, 17.1, 17.1, 85.3, 66, right, bottom, true, 'x0');
        add(lip, RR([[17.1, 17.1], [85.3, 17.1], [84.3, 15.15], [17.1, 15.15]]), { part: 'lid', inset: 1, lining: true });
        add(flap, RR([[17.1, 15.15], [84.61, 15.15], [84.3, 14.5], [84.3, 0], [28.59, 0], [17.1, 11.49]]), { part: 'lid', inset: 1, lining: true });
        add(tab, RR([[85.3, 17.1], [100.3, 21.12], [100.3, 61.35], [86.54, 65.03], [85.3, 66]]), { part: 'lid', inset: 1, lining: true });
        add(lp, RR([[17.1, 17.1], [17.1, 66], [15, 64.67], [15, 17.1]]), { part: 'lid', inset: 1, lining: true });
        add(corner, RR([[15, 17.1], [15, 64.67], [14.1, 64], [0, 64], [0, 28.59], [11.49, 17.1]]), { part: 'lid', inset: 1, lining: true });
        return { ew, lip, flap, tab, lp, corner };
      };
      return { side, lf, lpm, fm, T: set(false), B: set(true) };
    };
    const LL = leaf(false);
    const LR = leaf(true);

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    const small = [];
    [LL, LR].forEach((L) => {
      small.push(L.lpm, L.fm);
      [L.T, L.B].forEach((S) => small.push(S.lip, S.flap, S.tab, S.lp, S.corner));
    });
    small.forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    small.forEach((n) => hideAt(n, 0.58));
    // coffret monté : les épaisseurs intérieures (liserés, rabats, languettes, bords) sont collées derrière les parois et ne se voient pas ; seules les parois extérieures restent (boîte propre, comme dans la vidéo de référence)
    small.forEach((n) => panelOf.get(n) && (panelOf.get(n).visible = false));

    // coffret fermé : fines arêtes claires sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    polys.filter((p) => [Tw, Bw, LL.side, LR.side, LL.lf, LR.lf, LL.T.ew, LL.B.ew, LR.T.ew, LR.B.ew].includes(p.n)).forEach(({ n, pts }) => {
      const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, -0.003, z * k));
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
      l.visible = false;
      (panelOf.get(n) || n.g).add(l);
      edges.push(l);
    });

    // coffret intérieur (pages « 内盒 » du PDF : 130 × 100 × 45 mm, carton gris de 2 mm) posé au centre du fond : on le voit au départ ; il disparaît sous les ailes à la fin
    const slab = (w, h, d, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w * k, h * k, d * k), innerMat);
      m.position.set(x * k, 0.0075 + (y + h / 2) * k, z * k);
      m.castShadow = true;
      m.receiveShadow = true;
      content.add(m);

    };
    {
      const iw = 130 * qa;
      const id = 100 * qb;
      const ih = 45 * qh;
      const th = 2;
      slab(iw, th, id, 0, 0, 0);
      slab(iw, ih, th, 0, 0, -(id - th) / 2);
      slab(iw, ih, th, 0, 0, (id - th) / 2);
      slab(th, ih, id - 2 * th, -(iw - th) / 2, 0, 0);
      slab(th, ih, id - 2 * th, (iw - th) / 2, 0, 0);
    }
    // Départ de la vidéo : le coffret est déjà monté (parois, parois d'extrémité, liserés, rabats, languettes et bords en place) et les deux ailes sont ouvertes,
    // debout à côté du coffret ; elles s'ouvrent vers l'extérieur, puis se rabattent sur le dessus et se rejoignent au milieu.
    const Q = Math.PI / 2;
    Tw.g.rotation.x = Q;
    Bw.g.rotation.x = -Q;
    [[LL, -1], [LR, 1]].forEach(([L, sg]) => {
      L.T.ew.g.rotation.x = Q;
      L.B.ew.g.rotation.x = -Q;
      L.T.lip.g.rotation.x = Q;
      L.B.lip.g.rotation.x = -Q;
      L.T.flap.g.rotation.x = Q;
      L.B.flap.g.rotation.x = -Q;
      L.T.tab.g.rotation.z = -sg * Q;
      L.B.tab.g.rotation.z = -sg * Q;
      L.lpm.g.rotation.z = sg * Q;
      L.fm.g.rotation.z = sg * Q;
      L.T.lp.g.rotation.z = sg * Q;
      L.B.lp.g.rotation.z = sg * Q;
      L.T.corner.g.rotation.z = sg * Q;
      L.B.corner.g.rotation.z = sg * Q;
    });
    // le coffret monté n'a plus de traits de pli ni de coupe apparents (comme dans la vidéo)
    content.traverse((o) => o.isLine && (o.userData.hideAfter = -1));
    function fold(t) {
      // vidéo : un seul mouvement continu. Chaque aile (boîte en U posée sur sa paroi latérale à plat) bascule vers l'intérieur de 90° autour de l'arête du fond :
      // la paroi latérale se dresse, l'aile passe à l'horizontale au-dessus du coffret et les deux ailes se rejoignent au milieu.
      const close = phase(t, 0, 0.96);
      [[LL, -1], [LR, 1]].forEach(([L, sg]) => {
        L.side.g.rotation.z = sg * Q * close;
        L.lf.g.rotation.z = sg * Q;
      });
      // les petites parois du fond (17 mm) sont cachées par le coffret intérieur au départ et par les parois d'extrémité des ailes à la fin : on ne les montre pas
      Tw.g.visible = false;
      Bw.g.visible = false;
      edges.forEach((l) => (l.visible = false)); // aucun trait : la forme se lit par le rendu (ombres et lumière), pas par des contours
    }

    // cotes : A (138,7) sous le coffret, B (105,6) à droite, H (48,9) à gauche
    const zBot = 120 * Math.max(qb, qh) + 24;
    const xR = 205 * Math.max(qa, qh) + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

  // ---------- Boîte pignon à fenêtre et poignée (300 × 150 × 180 mm), contours repris du fichier source ----------
  // Étui à quatre faces (300 / 150 / 300 / 150 mm, hauteur 180 mm) collé par une patte, fond automatique à quatre rabats. Dessus : deux épaules inclinées avec leur poignée (trou à doigts) sur les grandes faces,
  // deux pignons triangulaires sur les petites faces. Fenêtre arrondie 240 × 120 mm dans la deuxième grande face. Le patron 2D reprend les tracés du PDF.
  function buildGableWin(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const qa = A / 300;
    const qb = B / 150;
    const qh = H / 180;
    const k = SCENE_SIZE / Math.max(944.5 * Math.max(qa, qb) + 10, 446.6 * Math.max(qh, qb) + 10);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = 1; // le patron garde son orientation et se plie sur place (voir finish, noFlip)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const polys = [];
    const FOLDS = [[45,161.6,345,161.6],[345,161.6,345,341.4],[344.6,341.6,45.4,341.6],[45,341.4,45,161.6],[345,161.6,495,161.6],[495,161.6,495,341.4],[494.6,341.6,345.4,341.6],[495,161.6,795,161.6],[795,161.6,795,341.4],[794.6,341.6,495.4,341.6],[795,161.6,944.5,161.6],[944.5,341.6,795.4,341.6],[70,75,145,75],[245,75,320,75],[520,75,595,75],[695,75,770,75]];
    const SKIP = FOLDS;
    const onSeg = ([x, y], [x0, y0, x1, y1]) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? ((x - x0) * dx + (y - y0) * dy) / l2 : 0;
      if (t < -0.001 || t > 1.001) return false;
      return Math.hypot(x0 + t * dx - x, y0 + t * dy - y) < 0.3;
    };
    const skipOf = (pts) => pts.map((p, i) => (SKIP.some((f) => onSeg(p, f) && onSeg(pts[(i + 1) % pts.length], f)) ? i : -1)).filter((i) => i >= 0);
    const panelOf = new Map();
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), { ...o, skipEdges: skipOf(pts) });
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };
    const cub = (a, b, c, d, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const off = (pts, dx) => pts.map(([x, y]) => [x + dx, y]);

    // faces : P1 (grande, base), P2 (petite), P3 (grande, à fenêtre), P4 (petite), patte de collage G ; dessus : épaules (S1, S3), poignées (H1, H3), pignons (T2, T4) ; fond : B1 à B4
    const stage = new THREE.Group(); // l'étui se dresse après avoir été plié à plat, sur place
    content.add(stage);
    const YC = 251.6;
    const P1 = { g: stage, hx: 195, hy: YC, sx: qa, sz: qh };
    const G = node(P1, 45, YC, qb, qh);
    const P2 = node(P1, 345, YC, qb, qh);
    const P3 = node(P2, 495, YC, qa, qh);
    const P4 = node(P3, 795, YC, qb, qh);
    const S1 = node(P1, 195, 161.6, qa, qb);
    const H1 = node(S1, 195, 75, qa, qb);
    const S3 = node(P3, 645, 161.6, qa, qb);
    const H3 = node(S3, 645, 75, qa, qb);
    const T2 = node(P2, 420, 161.6, qb, qb);
    const T4 = node(P4, 870, 161.6, qb, qb);
    const B1 = node(P1, 195, 341.6, qa, qb);
    const B2 = node(P2, 420, 341.6, qb, qb);
    const B3 = node(P3, 645, 341.6, qa, qb);
    const B4 = node(P4, 870, 341.6, qb, qb);

    // pièces du haut (petites faces : pignons ; grandes faces : épaule puis poignée) ; décalage de 450 mm pour la troisième face
    const shoulder = [[45, 161.6], [70, 75], [320, 75], [344.57, 161.6]];
    const handle = [[70, 75], [70, 28], [96.46, 28.12], [112.56, 0.25], [277, 0.25], [293.53, 28.12], [320, 28], [320, 75], [245, 75], [245, 49], [233, 37], [157, 37], [145, 49], [145, 75]];
    const gable2 = [[345, 161.6], [401.91, 41.67], [438.09, 41.67], [495, 161.6]];
    const slit = (x) => [[x - 1.5, 110.1], [x - 1.5, 56.71], [x + 1.5, 56.71], [x + 1.5, 110.1]];
    const rrect = (x0, y0, x1, y1, r) => [...cub([x0 + r, y0], [x0 + r * 0.45, y0], [x0, y0 + r * 0.45], [x0, y0 + r], 3), ...cub([x0, y1 - r], [x0, y1 - r * 0.45], [x0 + r * 0.45, y1], [x0 + r, y1], 3), ...cub([x1 - r, y1], [x1 - r * 0.45, y1], [x1, y1 - r * 0.45], [x1, y1 - r], 3), ...cub([x1, y0 + r], [x1, y0 + r * 0.45], [x1 - r * 0.45, y0], [x1 - r, y0], 3)];
    const win = rrect(525, 191.6, 765, 311.6, 12);
    const b1 = [[45.5, 341.6], [45.5, 446.6], [112, 446.6], [120, 438.6], [120, 416.6], [270, 416.6], [270, 438.6], [278, 446.6], [344.5, 446.6], [344.5, 341.6]];
    const b2 = [[345.4, 341.6], [420, 416.6], [420, 438.6], [428, 446.6], [494.5, 446.6], [494.5, 341.6]];
    const b3 = [[495.4, 341.6], [570.25, 416.6], [570.25, 438.6], [578.25, 446.6], [711.75, 446.6], [719.75, 438.6], [719.75, 416.6], [794.6, 341.6]];
    const b4 = [[795.5, 341.6], [795.5, 446.6], [862, 446.6], [870, 438.6], [870, 416.6], [944.5, 341.6]];

    add(P1, [[45, 161.6], [345, 161.6], [345, 341.6], [45, 341.6]], { art: has('back'), part: 'back' });
    add(G, [[0, 173.66], [45, 161.6], [45, 341.4], [0, 329.34]], { part: 'glue', inset: 1, lining: true });
    add(P2, [[345, 161.6], [495, 161.6], [495, 341.6], [345, 341.6]], { art: has('sideL'), part: 'side' });
    add(P3, [[495, 161.6], [795, 161.6], [795, 341.6], [495, 341.6]], { art: has('front'), part: 'front', polyHoles: [P(P3, win)] });
    add(P4, [[795, 161.6], [944.5, 161.6], [944.5, 341.6], [795, 341.6]], { art: has('sideR'), part: 'side' });
    add(S1, shoulder, { part: 'lid' });
    add(H1, handle, { part: 'lid' });
    add(S3, off(shoulder, 450), { part: 'lid' });
    add(H3, off(handle, 450), { part: 'lid' });
    add(T2, gable2, { part: 'lid', polyHoles: [P(T2, slit(420))] });
    add(T4, off(gable2, 450), { part: 'lid', polyHoles: [P(T4, slit(870))] });
    add(B1, b1, { part: 'lid', inset: 1, lining: true });
    add(B2, b2, { part: 'lid', inset: 1, lining: true });
    add(B3, b3, { part: 'lid', inset: 1, lining: true });
    add(B4, b4, { part: 'lid', inset: 1, lining: true });
    Object.entries({ P1, P2, P3, P4, G, S1, S3, H1, H3, T2, T4, B1, B2, B3, B4 }).forEach(([nm, n]) => (n.g.name = 'gw.' + nm));
    [G, B1, B2, B3, B4, S1, S3, H1, H3, T2, T4].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis du PDF, chacun porté par la pièce qui le contient (attribution géométrique).
    const ownerOf = makeOwner(polys);
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(panelOf.get(n) || n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // plis et traits de coupe sont tracés au-dessus des faces pendant le pliage
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    [[G, 0.12], [B1, 0.5], [B2, 0.5], [B3, 0.5], [B4, 0.5]].forEach(([n, t]) => hideAt(n, t));
    content.traverse((o) => o.isLine && o.userData.hideAfter === undefined && (o.userData.hideAfter = 0.97)); // plis rouges et traits de coupe disparaissent sur la boîte finie

    // boîte fermée : fines arêtes claires sur les faces visibles
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    // les poignées, épaules et pignons ont aussi leur contour (blanc sur fond blanc, ils se confondaient avec l'arrière-plan) ; tracé des deux côtés de la feuille
    polys.filter((p) => [P1, P2, P3, P4, S1, S3, H1, H3, T2, T4].includes(p.n)).forEach(({ n, pts }) => {
      [-0.0016, 0.0016].forEach((yy) => {
        const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, yy, z * k));
        const shoulderOnly = n === S1 || n === S3; // arêtes d'extrémité de l'épaule : dans le plan du pignon, elles scintillent à travers
        const l = shoulderOnly ? new THREE.Line(new THREE.BufferGeometry().setFromPoints(q.slice(1, 3)), edgeMat) : new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
        l.visible = false;
        (panelOf.get(n) || n.g).add(l);
        edges.push(l);
      });
    });

    // épaules inclinées de 30° au-dessus de l'horizontale (la longueur de l'épaule, 86,6 mm, donne cos α = 75 / 86,6), poignées verticales
    const sh = Math.PI / 3;
    // pignons : inclinés vers l'intérieur de l'angle pour lequel le bord oblique de l'épaule se pose à plat dans leur plan (le bord de l'épaule rentre de 24,6 mm sur 43,3 mm de hauteur)
    const gab = Math.atan((24.57 * qa) / (43.3 * qb));
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre du schéma : 1 patte de collage, 2 faces (l'étui se forme et se dresse), 5 rabat du fond de la première grande face, 6 rabats des petites faces, 7 rabat de la face à fenêtre, 8 épaules et poignées, 9 pignons
      G.g.rotation.z = -step(0.02, 0.08);
      P2.g.rotation.z = step(0.1, 0.16);
      P3.g.rotation.z = step(0.16, 0.22);
      P4.g.rotation.z = step(0.22, 0.28);
      stage.rotation.x = step(0.3, 0.42);
      B1.g.rotation.x = -step(0.46, 0.52);
      B2.g.rotation.x = B4.g.rotation.x = -step(0.52, 0.58);
      B3.g.rotation.x = -step(0.58, 0.64);
      S1.g.rotation.x = S3.g.rotation.x = step(0.68, 0.78, sh);
      H1.g.rotation.x = H3.g.rotation.x = -step(0.78, 0.86, sh);
      T2.g.rotation.x = T4.g.rotation.x = step(0.88, 0.96, gab);
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (300) sous le patron, B (150) à droite, H (180) à gauche
    const zBot = 202 * Math.max(qh, qb) + 24;
    const xR = 750 * Math.max(qa, qb) + 24;
    const xL = 195 * Math.max(qa, qb) + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xL, -H / 2], [-xL, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

  // ---------- Boîte évasée à bord festonné, fond automatique (80,6 × 68,6 × 121,1 mm), contours repris du fichier source ----------
  // Tronc de pyramide (haut 80,6 × 68,6 mm, bas = 0,8 fois ces cotes) : quatre parois trapézoïdales articulées en éventail, bord supérieur à cinq ou six festons, patte de collage à gauche de la première paroi,
  // quatre rabats de fond (deux grands, deux courts). Le patron est calculé à partir des cotes (il retombe sur le tracé du PDF à 0,2 mm près) ; les angles de pliage sont ceux du tronc de pyramide.
  function buildFlared(s, art) {
    const A = s.width;
    const B = s.depth;
    const H = s.height;
    const RB = 0.8; // rapport fond / haut
    const e1 = (A * (1 - RB)) / 2;
    const e2 = (B * (1 - RB)) / 2;
    const hh = H * 0.9967; // hauteur verticale du tronc de pyramide
    const top = [A, B, A, B];
    const bot = top.map((v) => v * RB);
    const hw = [Math.hypot(hh, e2), Math.hypot(hh, e1), Math.hypot(hh, e2), Math.hypot(hh, e1)];
    const k = SCENE_SIZE / Math.max((A + B) * 2.04 + 40, H * 1.75 + 40);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const stage = new THREE.Group(); // le tube se dresse après avoir été plié à plat, sur place
    content.add(stage);
    const polys = [];
    const FOLDS = [];

    // repère de chaque paroi : feuille = R(ang) · local + O (local : u le long du bord haut, v vers le bas)
    const R2 = (a, [x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    const fr = [{ ang: 0, ox: 0, oy: -hw[0] / 2 }];
    const toSheet = (i, p) => {
      const [x, y] = R2(fr[i].ang, p);
      return [x + fr[i].ox, y + fr[i].oy];
    };
    for (let i = 1; i < 4; i++) {
      const p1 = toSheet(i - 1, [top[i - 1] / 2, 0]);
      const p2 = toSheet(i - 1, [bot[i - 1] / 2, hw[i - 1]]);
      const dl = [(top[i] - bot[i]) / 2, hw[i]];
      const ang = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) - Math.atan2(dl[1], dl[0]);
      const t = R2(ang, [-top[i] / 2, 0]);
      fr[i] = { ang, ox: p1[0] - t[0], oy: p1[1] - t[1] };
    }
    // festons du bord haut : profil relevé sur le PDF (largeur 13,44 mm, hauteur 6 mm)
    const cub = (a, b, c, d, n = 3) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; const w = 1 - u; return [w * w * w * a[0] + 3 * w * w * u * b[0] + 3 * w * u * u * c[0] + u * u * u * d[0], w * w * w * a[1] + 3 * w * w * u * b[1] + 3 * w * u * u * c[1] + u * u * u * d[1]]; });
    const prof = [
      ...cub([12.74, 6], [12.74, 4.41], [13.45, 2.88], [14.71, 1.76]).slice(0, 3),
      ...cub([14.71, 1.76], [15.97, 0.63], [17.68, 0], [19.46, 0]).slice(0, 3),
      ...cub([19.46, 0], [21.24, 0], [22.95, 0.63], [24.21, 1.76]).slice(0, 3),
      ...cub([24.21, 1.76], [25.47, 2.88], [26.18, 4.41], [26.18, 6]).slice(0, 3),
    ].map(([x, y]) => [(x - 12.74) / 13.44, 6 - y]);
    const scallops = (T) => {
      const n = Math.max(1, Math.round(T / 13.5));
      const w = T / n;
      const out = [];
      for (let j = 0; j < n; j++) prof.forEach(([xn, h]) => out.push([-T / 2 + (j + xn) * w, -h]));
      out.push([T / 2, 0]);
      return out;
    };

    const rotp = (n, u, v) => (n.a ? [u * Math.cos(n.a) - v * Math.sin(n.a), u * Math.sin(n.a) + v * Math.cos(n.a)] : [u, v]);
    const P = (n, pts) => pts.map(([X, Y]) => rotp(n, X - n.ox, Y - n.oy));
    // nœud articulé sur la ligne de pli p1 → p2 (coordonnées de la feuille) ; son repère a l'axe x le long du pli
    const mk = (parent, p1, p2, centroid) => {
      const dx = p2[0] - p1[0];
      const dz = p2[1] - p1[1];
      const len = Math.hypot(dx, dz);
      const a = Math.atan2(-dz, dx);
      const [lx, lz] = rotp(parent, p1[0] - parent.ox, p1[1] - parent.oy);
      const outer = hinge(parent.g, lx, lz, k);
      const al = new THREE.Group();
      al.rotation.y = a - parent.a;
      outer.add(al);
      const g = new THREE.Group();
      al.add(g);
      const side = (-(centroid[0] - p1[0]) * dz + (centroid[1] - p1[1]) * dx) / len;
      return { g, ox: p1[0], oy: p1[1], a, sgn: side < 0 ? 1 : -1, p1, p2 };
    };
    const cen = (pts) => [pts.reduce((t, p) => t + p[0], 0) / pts.length, pts.reduce((t, p) => t + p[1], 0) / pts.length];
    const panelOf = new Map();
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const pg = panel(P(n, pts), o);
      n.g.add(pg);
      if (!panelOf.has(n)) panelOf.set(n, pg);
    };

    // parois W1..W4 (contour en feuille)
    const wallPts = [0, 1, 2, 3].map((i) => [...scallops(top[i]), [bot[i] / 2, hw[i]], [-bot[i] / 2, hw[i]]].map((p) => toSheet(i, p)));
    const W = [];
    W[0] = { g: stage, ox: 0, oy: 0, a: 0 };
    for (let i = 1; i < 4; i++) {
      const p1 = toSheet(i - 1, [top[i - 1] / 2, 0]);
      const p2 = toSheet(i - 1, [bot[i - 1] / 2, hw[i - 1]]);
      W[i] = mk(W[i - 1], p1, p2, cen(wallPts[i]));
      FOLDS.push([p1, p2, W[i]]);
    }
    // patte de collage G (à gauche de W1) et rabats de fond
    const gTL = toSheet(0, [-top[0] / 2, 0]);
    const gBL = toSheet(0, [-bot[0] / 2, hw[0]]);
    const gPts = [gBL, gTL, toSheet(0, [-top[0] / 2 - 12.74, 4.34]), toSheet(0, [-bot[0] / 2 - 13.2, hw[0] - 2.62])];
    const G = mk(W[0], gTL, gBL, cen(gPts));
    FOLDS.push([gTL, gBL, G]);
    const dsh = A * 0.397; // profondeur des rabats courts
    const flapPts = [0, 1, 2, 3].map((i) => {
      const long = i % 2 === 0;
      const d = long ? bot[1] : dsh;
      const wb = long ? bot[i] : bot[i] * 0.857;
      return [[-bot[i] / 2, hw[i]], [bot[i] / 2, hw[i]], [wb / 2, hw[i] + d], [-wb / 2, hw[i] + d]].map((p) => toSheet(i, p));
    });
    const F = [0, 1, 2, 3].map((i) => {
      const n = mk(W[i], flapPts[i][0], flapPts[i][1], cen(flapPts[i]));
      FOLDS.push([flapPts[i][0], flapPts[i][1], n]);
      return n;
    });

    // arêtes du contour qui sont des plis (non tracées comme coupes)
    const skipWall = (i) => {
      const M = wallPts[i].length - 2; // TR = M - 1, puis BR, BL
      return i === 3 ? [M, M + 1] : [M - 1, M, M + 1];
    };
    add(W[0], wallPts[0], { art: has('back'), part: 'back', skipEdges: skipWall(0) });
    add(W[1], wallPts[1], { art: has('sideL'), part: 'side', skipEdges: skipWall(1) });
    add(W[2], wallPts[2], { art: has('front'), part: 'front', skipEdges: skipWall(2) });
    add(W[3], wallPts[3], { art: has('sideR'), part: 'side', skipEdges: skipWall(3) });
    add(G, gPts, { part: 'glue', inset: 1, lining: true, skipEdges: [3] });
    F.forEach((n, i) => add(n, flapPts[i], { part: 'lid', inset: 1, lining: true, skipEdges: [0] }));
    Object.entries({ W1: W[0], W2: W[1], W3: W[2], W4: W[3], G, F1: F[0], F2: F[1], F3: F[2], F4: F[3] }).forEach(([nm, n]) => (n.g.name = 'fl.' + nm));
    [G, ...F].forEach((n) => n.g.traverse((o) => o.isMesh && (o.userData.noCast = true)));

    // Patron 2D : les plis, chacun porté par la pièce qui s'articule dessus
    FOLDS.forEach(([a, b, n]) => foldLine(panelOf.get(n) || n.g, P(n, [a])[0], P(n, [b])[0], k));
    content.traverse((o) => o.isLine && (o.userData.cutKeep = true));
    const hideAt = (n, t) => n.g.traverse((o) => o.isLine && (o.userData.hideAfter = t));
    hideAt(G, 0.14);
    F.forEach((n) => hideAt(n, 0.9));
    content.traverse((o) => o.isLine && o.userData.hideAfter === undefined && (o.userData.hideAfter = 0.97));

    // boîte finie : fines arêtes sur les parois
    const edgeMat = new THREE.LineBasicMaterial({ color: 0xaab0bd });
    const edges = [];
    polys.filter((p) => W.includes(p.n)).forEach(({ n, pts }) => {
      [-0.0016, 0.0016].forEach((yy) => {
        const q = P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, yy, z * k));
        const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q), edgeMat);
        l.visible = false;
        (panelOf.get(n) || n.g).add(l);
        edges.push(l);
      });
    });

    // angles : pli entre deux parois voisines = angle entre leurs normales ; rabats = 90° moins l'inclinaison de la paroi
    const phi = Math.acos((e1 * e2) / (hw[0] * hw[1]));
    const tilt = [Math.atan(e2 / hh), Math.atan(e1 / hh), Math.atan(e2 / hh), Math.atan(e1 / hh)];
    const WALL_DIR = 1; // sens des parois qui se relèvent
    const FLAP_DIR = 1; // sens des rabats qui se replient vers l'intérieur
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      // ordre de la vidéo : les parois se referment l'une après l'autre autour de la première, la patte se colle, le tube se dresse, puis les rabats du fond
      G.g.rotation.x = WALL_DIR * G.sgn * step(0.02, 0.08, phi);
      W[1].g.rotation.x = WALL_DIR * W[1].sgn * step(0.1, 0.22, phi);
      W[2].g.rotation.x = WALL_DIR * W[2].sgn * step(0.22, 0.34, phi);
      W[3].g.rotation.x = WALL_DIR * W[3].sgn * step(0.34, 0.46, phi);
      stage.rotation.x = step(0.5, 0.6, Math.PI / 2 - tilt[0]);
      F[1].g.rotation.x = FLAP_DIR * F[1].sgn * step(0.64, 0.7, Math.PI / 2 - tilt[1]);
      F[3].g.rotation.x = FLAP_DIR * F[3].sgn * step(0.7, 0.76, Math.PI / 2 - tilt[3]);
      F[2].g.rotation.x = FLAP_DIR * F[2].sgn * step(0.78, 0.86, Math.PI / 2 - tilt[2]);
      F[0].g.rotation.x = FLAP_DIR * F[0].sgn * step(0.88, 0.96, Math.PI / 2 - tilt[0]);
      edges.forEach((l) => (l.visible = t >= 0.98));
    }

    // cotes : A (haut de la 1re paroi), B (haut de la 2e paroi), H (hauteur de la 1re paroi)
    const yTop = -hw[0] / 2 - 22;
    const b1 = toSheet(1, [-top[1] / 2, 0]);
    const b2 = toSheet(1, [top[1] / 2, 0]);
    const off = (p) => [p[0], p[1] - 22];
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, yTop], [A / 2, yTop], A],
      ['B', off(b1), off(b2), B],
      ['H', [-A / 2 - 34, -hw[0] / 2], [-A / 2 - 34, hw[0] / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true });
  }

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
    const put =(parent, geo, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m); // aucun trait : les volumes se lisent par le rendu (ombres et lumière)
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
    ring(base, bw, bd, (bw - nw) / 2, 0.6, hBase - 0.59); // couronne qui ferme la fente de 1,25 mm entre la paroi du plateau et le col (sinon fente noire ouverte sur l'intérieur du plateau)
    ring(base, nw, nd, 2, hNeck, hBase);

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

  // ---------- Boîte hexagonale à rabats (modèle 112700, PDF source et vidéo) : carton blanc 0,5 mm, côté 120,6 × hauteur 160,6 mm ----------
  // Six panneaux (patte de collage à gauche) forment un prisme hexagonal ; quatre rabats trapézoïdaux en haut et en bas se replient vers l'intérieur,
  // et deux hexagones (couvercle et fond), rattachés au panneau central, ferment la boîte ; chacun a une languette qui se glisse dans le panneau opposé.
  // Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation.
  function buildHexBox(s, art) {
    const W = s.width; // largeur hors tout (2 côtés)
    const Dd = s.depth; // profondeur (distance entre deux côtés parallèles)
    const H = s.height;
    const L = W / 2;
    const qL = L / 120.6;
    const qd = Dd / 208.9;
    const qh = H / 160.6;
    const ws = Math.hypot(L / 2, Dd / 2); // largeur des panneaux obliques
    const qs = ws / 120.6;
    const gam = Math.atan2(Dd, L); // angle de pliage entre un panneau plat et un panneau oblique
    const A1 = gam;
    const A2 = Math.PI - 2 * gam; // entre deux panneaux obliques
    const k = SCENE_SIZE / Math.max(4 * ws + 2 * L + 16, H + 2 * (Dd + 14));
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = -1; // à plat, vu de l'intérieur (face non imprimée vers la caméra) : le patron apparaît inversé gauche-droite par rapport au PDF ; les panneaux se replient vers la caméra
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const FOLDS = [[19, 227.13, 19, 386.73], [139.6, 226.64, 139.6, 387.23], [259.7, 226.89, 259.7, 386.98], [379.8, 226.64, 379.8, 387.23], [500.4, 387.23, 500.4, 226.64], [620.5, 386.98, 620.5, 226.89], [259.45, 226.64, 140.1, 226.64], [379.3, 226.64, 259.95, 226.64], [620.25, 226.64, 500.9, 226.64], [740.6, 226.64, 620.75, 226.64], [140.1, 387.23, 259.45, 387.23], [259.95, 387.23, 379.3, 387.23], [500.9, 387.23, 620.25, 387.23], [620.75, 387.23, 740.6, 387.23], [500.4, 226.64, 379.8, 226.64], [492.4, 18, 387.8, 18], [379.8, 387.23, 500.4, 387.23], [387.8, 595.87, 492.4, 595.87]];
    const near = (p, x0, y0, x1, y1) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const u = Math.max(0, Math.min(1, ((p[0] - x0) * dx + (p[1] - y0) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(p[0] - (x0 + u * dx), p[1] - (y0 + u * dy)) <= 1.6;
    };
    const skipOf = (pts) => pts.map((_, i) => i).filter((i) => FOLDS.some(([x0, y0, x1, y1]) => near(pts[i], x0, y0, x1, y1) && near(pts[(i + 1) % pts.length], x0, y0, x1, y1)));
    const polys = [];
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x8c95a8 });
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const skip = skipOf(pts);
      const g = panel(P(n, pts), { skipEdges: skip, ...o });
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
    };

    // Panneaux : D (central, racine), puis C, B, A à gauche (A = dos) et E, F à droite ; patte G collée sous F
    const Y0 = 226.64;
    const Y1 = 387.23;
    const D = { g: content, hx: 440.1, hy: Y0, sx: qL, sz: qh };
    const E = node(D, 500.4, Y0, qs, qh);
    const F = node(E, 620.5, Y0, qs, qh);
    const C = node(D, 379.8, Y0, qs, qh);
    const B = node(C, 259.7, Y0, qs, qh);
    const A = node(B, 139.6, Y0, qL, qh);
    const G = node(A, 19, Y0, 1, qh);
    const lidT = node(D, 440.1, Y0, qL, qd);
    const tabT = node(lidT, 440.1, 17.25, qL, 1);
    const lidB = node(D, 440.1, Y1, qL, qd);
    const tabB = node(lidB, 440.1, 596.62, qL, 1);
    const fTB = node(B, 199.5, Y0, qs, qd);
    const fTC = node(C, 319.5, Y0, qs, qd);
    const fTE = node(E, 560.5, Y0, qs, qd);
    const fTF = node(F, 680.5, Y0, qs, qd);
    const fBB = node(B, 199.5, Y1, qs, qd);
    const fBC = node(C, 319.5, Y1, qs, qd);
    const fBE = node(E, 560.5, Y1, qs, qd);
    const fBF = node(F, 680.5, Y1, qs, qd);

    const R = (x0, x1) => [[x0, Y0], [x1, Y0], [x1, Y1], [x0, Y1]];
    add(D, R(379.8, 500.4), { art: has('front'), part: 'front' });
    add(E, R(500.4, 620.5), { art: has('sideR'), part: 'side' });
    add(F, R(620.5, 740.6), { art: has('sideR'), part: 'side' });
    add(C, R(259.7, 379.8), { art: has('sideL'), part: 'side' });
    add(B, R(139.6, 259.7), { art: has('sideL'), part: 'side' });
    add(A, R(19, 139.6), { art: has('back'), part: 'back' });
    add(G, [[19, Y0], [3, 231.42], [3, 382.45], [19, 386.73]], { part: 'glue', inset: 1 });
    add(lidT, [[379.8, Y0], [500.4, Y0], [560.7, 121.69], [500.4, 17.25], [379.8, 17.25], [319.5, 121.69]], { part: 'lid' });
    add(tabT, [[380.3, 17.25], [499.9, 17.25], [499.9, 11], [496, 4], [491.9, 3], [388.3, 3], [384.3, 4], [380.3, 11]], { part: 'lid', inset: 1 });
    add(lidB, [[379.8, Y1], [500.4, Y1], [560.7, 492.18], [500.4, 596.62], [379.8, 596.62], [319.5, 492.18]], { part: 'lid' });
    add(tabB, [[380.3, 596.62], [499.9, 596.62], [499.9, 602.87], [496, 609.87], [491.9, 610.87], [388.3, 610.87], [384.3, 609.87], [380.3, 602.87]], { part: 'lid', inset: 1 });
    const flapT = (x0, x1, a, b) => [[x0, Y0], [x1, Y0], [b, 166.63], [a, 166.63]];
    const flapB = (x0, x1, a, b) => [[x0, Y1], [x1, Y1], [b, 447.23], [a, 447.23]];
    add(fTB, flapT(140.1, 259.45, 174.74, 224.81), { part: 'lid', inset: 1 });
    add(fTC, flapT(259.95, 379.3, 294.59, 344.66), { part: 'lid', inset: 1 });
    add(fTE, flapT(500.9, 620.25, 535.54, 585.61), { part: 'lid', inset: 1 });
    add(fTF, flapT(620.75, 740.6, 655.39, 705.96), { part: 'lid', inset: 1 });
    add(fBB, flapB(140.1, 259.45, 174.74, 224.81), { part: 'lid', inset: 1 });
    add(fBC, flapB(259.95, 379.3, 294.59, 344.66), { part: 'lid', inset: 1 });
    add(fBE, flapB(500.9, 620.25, 535.54, 585.61), { part: 'lid', inset: 1 });
    add(fBF, flapB(620.75, 740.6, 655.39, 705.96), { part: 'lid', inset: 1 });

    // Patron 2D : plis du PDF, chacun suivant la pièce qui le porte.
    const ownerOf = makeOwner(polys); // attribution géométrique : voir makeOwner
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });
    // arêtes de la boîte montée (plis verticaux et charnières du couvercle et du fond) : tracées une fois la boîte montée pour que la forme se lise (pendant le pliage, ce sont les plis qui marquent ces bords)
    const edgeLines = [];
    [[139.6, Y0, 139.6, Y1], [259.7, Y0, 259.7, Y1], [379.8, Y0, 379.8, Y1], [500.4, Y0, 500.4, Y1], [620.5, Y0, 620.5, Y1], [379.8, Y0, 500.4, Y0], [379.8, Y1, 500.4, Y1]].forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P(n, [[x0, y0], [x1, y1]]).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), edgeMat);
      l.userData.only3d = true;
      edgeLines.push(l);
      n.g.add(l);
    });
    // plis : ils restent tracés pendant tout le pliage (et suivent leur pièce)
    content.traverse((o) => o.isLine && o.userData.fold && (o.userData.cutKeep = true));

    // Ordre indiqué : 1-2-3 panneaux C, B, A ; 4 patte ; 5-6 panneaux E, F ; 7 les huit rabats ; 8 fond ; 9 sa languette ; 10 couvercle ; 11 sa languette.
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      C.g.rotation.z = step(0.02, 0.1, A1);
      B.g.rotation.z = step(0.08, 0.16, A2);
      A.g.rotation.z = step(0.14, 0.22, A1);
      G.g.rotation.z = step(0.2, 0.26);
      E.g.rotation.z = -step(0.28, 0.36, A1);
      F.g.rotation.z = -step(0.34, 0.42, A2);
      [fTB, fTC, fTE, fTF].forEach((n) => (n.g.rotation.x = step(0.46, 0.58)));
      [fBB, fBC, fBE, fBF].forEach((n) => (n.g.rotation.x = -step(0.46, 0.58)));
      lidB.g.rotation.x = -step(0.62, 0.72);
      tabB.g.rotation.x = -step(0.72, 0.78);
      lidT.g.rotation.x = step(0.84, 0.94);
      tabT.g.rotation.x = step(0.94, 1);
      edgeLines.forEach((l) => (l.visible = t >= 0.995));
    }

    const yDim = -((Y0 - 3) * qd + 25);
    const xL = L / 2 + 2 * ws + L + 25;
    return finish(content, k, fold, Q_GABLE, [
      ['A', [-L, yDim], [L, yDim], W],
      ['B', [-(L + 25), -(Y0 - 17.25) * qd], [-(L + 25), 0], Dd],
      ['H', [xL, 0], [xL, (Y1 - Y0) * qh], H],
    ], { pin: true, noFlip: true, lowLift: true, lift: 0.0045, upright: true, noZoom: true, lineOnFace: true });
  }

  // ---------- Présentoir à trois étages (modèle 175010, PDF source et vidéo) : carton ondulé E, 150 × 100 × 300 mm ----------
  // Manchon collé [patte | dos | flanc | façade | flanc] ; le dos se prolonge par un haut à double pli (rabat de 75 mm replié à 180°).
  // La façade est faite de trois liserés (34 mm) rattachés aux flancs ; sous chacun des deux premiers pend une tablette de 98,5 mm
  // qui se couche vers l'intérieur et que deux goussets triangulaires (découpés dans les flancs) soutiennent par-dessous ; le liseré du bas se prolonge par le fond
  // (rabats des flancs, grand rabat avant et languette qui se glisse contre le dos). Le patron 2D reprend les tracés du PDF ; la 3D en est une approximation.
  function buildTiers(s, art) {
    const W = s.width;
    const D = s.depth;
    const H = s.height;
    const qx = W / 150;
    const qd = D / 100;
    const qh = H / 300;
    const k = SCENE_SIZE / Math.max(2 * W + 2 * D + 16, H * 1.95);
    const panel = makePanelFactory(s, k);
    const has = (n) => art.includes(n);
    const content = new THREE.Group();
    const M = -1; // à plat, le patron apparaît inversé gauche-droite par rapport au PDF (vu de l'intérieur, comme dans la vidéo : le dos haut est à droite)
    const node = (parent, hx, hy, sx, sz) => ({ g: hinge(parent.g, M * (hx - parent.hx) * parent.sx, (hy - parent.hy) * parent.sz, k), hx, hy, sx, sz });
    const P = (n, pts) => pts.map(([X, Y]) => [M * (X - n.hx) * n.sx, (Y - n.hy) * n.sz]);
    const bz = (p0, c1, c2, p1, n = 5) =>
      Array.from({ length: n }, (_, i) => {
        const t = (i + 1) / n;
        const u = 1 - t;
        return [u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1]];
      });
    const FOLDS = [[5, 85, 155, 85], [5, 80, 155, 80], [155, 100, 155, 459], [5, 459, 5, 160], [255, 160, 255, 196.9], [255, 292.5, 255, 330.4], [255, 426, 255, 460], [254, 459, 156.5, 459], [504, 459, 406, 459], [405, 160, 405, 196.9], [404, 194, 256, 194], [405, 292.5, 405, 330.4], [404, 327.5, 256, 327.5], [405, 426, 405, 460], [405, 460, 255, 460], [403.5, 559, 256.5, 559], [404, 194, 404, 292.5], [256, 292.5, 256, 194], [404, 327.5, 404, 426], [256, 426, 256, 327.5]];
    const near = (p, x0, y0, x1, y1) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const u = Math.max(0, Math.min(1, ((p[0] - x0) * dx + (p[1] - y0) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(p[0] - (x0 + u * dx), p[1] - (y0 + u * dy)) <= 1.6;
    };
    // bords qui sont des plis du PDF : pas de trait de coupe
    const skipOf = (pts) => pts.map((_, i) => i).filter((i) => FOLDS.some(([x0, y0, x1, y1]) => near(pts[i], x0, y0, x1, y1) && near(pts[(i + 1) % pts.length], x0, y0, x1, y1)));
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x8c95a8 });
    const polys = [];
    const edgeLoops = []; // bords nets de la boîte montée : tracés seulement une fois montée (pendant le pliage, ce sont les plis qui marquent ces bords)
    // carton de 0,8 mm : chaque pièce est une dalle épaissie vers l'intérieur
    const EP = 0.8;
    const slabOf = makeSlabber(s, k, EP);
    const L1 = (EP * k) / 0.006; // une épaisseur, en unités d'« inset » : réglages ci-dessous mesurés pour que les couches se touchent
    const add = (n, pts, o = {}) => {
      polys.push({ n, pts });
      const skip2d = skipOf(pts);
      const skip3d = skip2d;
      // only3dEdges : seuls ces bords sont tracés en 3D (rabat plaqué contre le dos : ses côtés se confondraient avec le flanc)
      const keep3d = o.only3dEdges;
      const skip3dFinal = keep3d ? pts.map((_, i) => i).filter((i) => !keep3d.includes(i)) : skip3d;
      const { only3dEdges, ...po } = o;
      const g = panel(P(n, pts), { skipEdges: skip3dFinal, ...po });
      const c = g.children.find((o2) => o2.isLine && !o2.userData.innerContour);
      if (c) {
        c.material = edgeMat; // bords nets : le carton blanc se confond sinon avec le fond
        if (keep3d && !keep3d.length) c.visible = false; // la patte est cachée derrière le flanc
        // à plat, le trait de coupe doit passer au-dessus de la face (comme les plis) : tracé complet visible en 2D seulement
        const pp = P(n, pts);
        const v = [];
        pts.forEach((_, i) => {
          if (skip2d.includes(i)) return;
          const p0 = pp[i];
          const p1 = pp[(i + 1) % pts.length];
          v.push(new THREE.Vector3(p0[0] * k, -0.0015, p0[1] * k), new THREE.Vector3(p1[0] * k, -0.0015, p1[1] * k));
        });
        const c2 = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(v), edgeMat);
        c2.userData.innerContour = true;
        g.add(c2);
      }
      // bord net sur les deux faces (le carton blanc de face se fond sinon dans le décor)
      if (o.part === 'front') {
        [-0.002, 0.002].forEach((dy) => {
          const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(P(n, pts).map(([x, z]) => new THREE.Vector3(x * k, dy, z * k))), edgeMat);
          loop.userData.only3d = true;
          edgeLoops.push(loop);
          g.add(loop);
        });
      }
      g.add(slabOf(P(n, pts)));
      n.g.add(g);
    };
    const mir = (pts) => pts.map(([x, y]) => [x === 155 ? 504 : 660 - x, y]);

    // gousset : triangle à pointe en haut, découpé dans le flanc
    const GU = [[256, 194], [225.21, 283.22], ...bz([225.21, 283.22], [224.47, 285.35], [224.81, 287.72], [226.12, 289.56], 4), ...bz([226.12, 289.56], [227.44, 291.4], [229.56, 292.5], [231.82, 292.5], 4), [256, 292.5]];
    const shiftY = (pts, dy) => pts.map(([x, y]) => [x, y + dy]);
    const gussetPts = (dy) => shiftY([[256, 194], ...GU.slice(1).reverse()], dy);
    const notch = (dy) => shiftY(GU.map(([x, y]) => [x === 256 ? 255 : x, y]), dy);

    // Pièces : dos (racine), patte, haut à double pli, flancs, trois liserés, deux tablettes et leurs goussets, fond
    const bk = { g: content, hx: 80, hy: 459, sx: qx, sz: qh };
    const gl = node(bk, 5, 459, 1, qh);
    const band = node(bk, 80, 85, qx, 0.12); // double pli : le rabat se plaque contre le dos (épaisseur du carton seulement)
    const flap = node(band, 80, 80, qx, qh);
    const sL = node(bk, 155, 459, qd, qh);
    const fSL = node(sL, 155, 459, qd, qd);
    const lipA = node(sL, 255, 194, qx, qh);
    const flA = node(lipA, 255, 194, qx, qd);
    const gAL = node(flA, 256, 194, qd, qd);
    const gAR = node(flA, 404, 194, qd, qd);
    const lipB = node(sL, 255, 327.5, qx, qh);
    const flB = node(lipB, 255, 327.5, qx, qd);
    const gBL = node(flB, 256, 327.5, qd, qd);
    const gBR = node(flB, 404, 327.5, qd, qd);
    const lipC = node(sL, 255, 460, qx, qh);
    const fF = node(lipC, 255, 460, qx, qd);
    const tuck = node(fF, 256.5, 559, qx, 1);
    const sR = node(lipB, 405, 459, qd, qh);
    const fSR = node(sR, 405, 459, qd, qd);

    const sideL = [[155, 100], [227.41, 100], ...bz([227.41, 100], [234.2, 100], [240.15, 104.56], [241.9, 111.12]), [255, 160], ...notch(0), [255, 292.5], [255, 327.5], ...notch(133.5), [255, 426], [255, 459], [155, 459]];
    // le dernier point de chaque encoche est (255, 292.5) / (255, 426) : on l'a déjà dans notch(), on retire le doublon
    const dedupe = (pts) => pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.01);
    const sideLpts = dedupe(sideL);
    const sideRpts = dedupe(mir(sideLpts).reverse());

    add(bk, [[5, 85], [155, 85], [155, 100], [155, 459], [5, 459], [5, 160], [5, 100]], { art: has('back'), part: 'back', only3dEdges: [1, 3] }); // en 3D, le bord libre du dos n'est tracé que là où il dépasse du flanc (comme à gauche)
    add(gl, [[5, 160], [-11, 164.29], [-11, 454.71], [5, 459]], { part: 'glue', inset: 1 });
    add(band, [[5, 80], [155, 80], [155, 85], [5, 85]], { part: 'lid' });
    add(flap, [[5, 5], [155, 5], [155, 80], [5, 80], [5, 20]], { part: 'lid', lining: true, only3dEdges: [0, 1], inset: -1.27 * L1 });
    add(sL, sideLpts, { art: has('sideL'), part: 'side' });
    add(sR, sideRpts, { art: has('sideR'), part: 'side' });
    add(lipA, [[255, 160], [405, 160], [405, 194], [255, 194]], { art: has('front'), part: 'front' });
    add(lipB, [[255, 292.5], [405, 292.5], [405, 327.5], [255, 327.5]], { art: has('front'), part: 'front' });
    add(lipC, [[255, 426], [405, 426], [405, 460], [255, 460]], { art: has('front'), part: 'front' });
    add(flA, [[256, 194], [404, 194], [404, 292.5], [256, 292.5]], { part: 'lid' });
    add(flB, [[256, 327.5], [404, 327.5], [404, 426], [256, 426]], { part: 'lid' });
    add(gAL, gussetPts(0), { part: 'lid', inset: -0.25 * L1 });
    add(gAR, mir(gussetPts(0)), { part: 'lid', inset: -0.25 * L1 });
    add(gBL, gussetPts(133.5), { part: 'lid', inset: -0.25 * L1 });
    add(gBR, mir(gussetPts(133.5)), { part: 'lid', inset: -0.25 * L1 });
    const sideFlap = [[156.5, 459], [252, 459], [252, 519], [180.21, 519], ...bz([180.21, 519], [173.22, 519], [167.16, 514.18], [165.59, 507.38]), [156.5, 468]];
    add(fSL, sideFlap, { part: 'lid', inset: 1 });
    add(fSR, [[406, 459], [504, 459], [504, 468], [494.91, 507.38], ...bz([494.91, 507.38], [493.34, 514.18], [487.28, 519], [480.3, 519]), [408, 519], [408, 462]], { part: 'lid', inset: 1 });
    add(fF, [[255, 460], [405, 460], [405, 559], [255, 559]], { part: 'lid', inset: 2 + 0.26 * L1 });
    add(tuck, [[256.5, 559], [403.5, 559], [403.5, 569], ...bz([403.5, 569], [403.5, 574.52], [399.02, 579], [393.5, 579]), [266.5, 579], ...bz([266.5, 579], [260.98, 579], [256.5, 574.52], [256.5, 569])], { part: 'lid', inset: 3 });

    // Coin droit du dos : la partie du bord qui dépasse du flanc (même longueur et même trait que celle du coin gauche).
    // Elle longe l'arête du flanc : le test d'occlusion la masquerait, on la dessine donc sans ce test.
    // coin droit du dos : le bord du dos qui dépasse du flanc est le prolongement exact de l'arête du flanc (même repère, même trait que le contour du flanc)
    const cornerLines = [new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(P(sR, [[504, 100], [504, 85]]).map(([x, z]) => new THREE.Vector3(x * k, -0.0015, z * k))), edgeMat)];
    cornerLines[0].userData.only3d = true;
    sR.g.add(cornerLines[0]);

    // Patron 2D : plis du PDF, chacun suivant la pièce qui le porte.
    const ownerOf = makeOwner(polys); // attribution géométrique : voir makeOwner
    FOLDS.forEach(([x0, y0, x1, y1]) => {
      const n = ownerOf((x0 + x1) / 2, (y0 + y1) / 2);
      foldLine(n.g, P(n, [[x0, y0]])[0], P(n, [[x1, y1]])[0], k);
    });

    // Ordre indiqué : 1 patte, 2 flanc côté dos, 3 façade et second flanc, 4 double pli du haut, 5 goussets, 6 tablettes, 7 rabats des flancs, 8 grand rabat, 9 languette.
    function fold(t) {
      const step = (a, b, ang = Math.PI / 2) => ang * phase(t, a, b);
      gl.g.rotation.z = step(0, 0.08);
      sL.g.rotation.z = -step(0.08, 0.2);
      [lipA, lipB, lipC].forEach((n) => (n.g.rotation.z = -step(0.2, 0.3)));
      sR.g.rotation.z = -step(0.3, 0.38);
      band.g.rotation.x = step(0.4, 0.45);
      flap.g.rotation.x = step(0.45, 0.5);
      [gAL, gBL].forEach((n) => (n.g.rotation.z = step(0.52, 0.6)));
      [gAR, gBR].forEach((n) => (n.g.rotation.z = -step(0.52, 0.6)));
      flA.g.rotation.x = -step(0.62, 0.72);
      flB.g.rotation.x = -step(0.68, 0.78);
      fSL.g.rotation.x = -step(0.8, 0.86);
      fSR.g.rotation.x = -step(0.8, 0.86);
      fF.g.rotation.x = -step(0.86, 0.93);
      tuck.g.rotation.x = -step(0.93, 0.98);
      edgeLoops.forEach((l) => (l.visible = t >= 0.995));
      cornerLines.forEach((l) => (l.visible = t >= 0.38)); // prolongement de l'arête du flanc : seulement une fois le flanc replié
    }

    const yDim = -(454 * qh + 30);
    const xBk = [75 * qx, -75 * qx];
    const xL = -(75 * qx + 100 * qd + 150 * qx + 99 * qd + 25);
    const result = finish(content, k, fold, Q_GABLE, [
      ['A', [xBk[0], yDim], [xBk[1], yDim], W],
      ['B', [xBk[1], yDim], [xBk[1] - 100 * qd, yDim], D],
      ['H', [xL, -299 * qh], [xL, 1 * qh], H],
    ], { pin: true, noFlip: true, lowLift: true, lift: 0.0045, upright: true, noZoom: true, lineOnFace: true });
    cornerLines.forEach((l) => (l.onBeforeRender = () => {}));
    return result;
  }

  // ---------- Modèle double-sleeve (patron PDF) ----------
  const CFG_buildDoubleSleeve = {"faces":[[[304,5],[308.24,22],[403,22],[403,53.5],[307,53.5],[304.77,54.03],[304.56,54.1],[304.37,54.22],[304.22,54.38],[304.1,54.57],[304.03,54.78]],[[103.97,55.22],[104,55],[103.97,54.78],[103.9,54.57],[103.78,54.38],[103.63,54.22],[103.44,54.1],[103.23,54.03],[101,53.5],[5,53.5],[5,22],[99.76,22],[104,5]],[[103.97,55.22],[104,5],[304,5],[304.03,54.78]],[[304.03,54.78],[304,55],[304.03,55.22],[304.1,55.43],[304.22,55.62],[304.37,55.78],[304.56,55.9],[304.77,55.98],[307,56.5],[403,56.5],[403,154.5],[307,154.5],[304.77,155.03],[304.56,155.1],[304.37,155.22],[304.22,155.38],[304.1,155.57],[304.03,155.78]],[[103.97,156.22],[104,156],[103.97,155.78],[103.9,155.57],[103.78,155.38],[103.63,155.22],[103.44,155.1],[103.23,155.03],[101,154.5],[5,154.5],[5,56.5],[101,56.5],[103.23,55.98],[103.44,55.9],[103.63,55.78],[103.78,55.62],[103.9,55.43],[103.97,55.22]],[[103.97,156.22],[103.97,55.22],[304.03,54.78],[304.03,155.78]],[[304.03,155.78],[304,156],[304.03,156.22],[304.1,156.43],[304.22,156.62],[304.37,156.78],[304.56,156.9],[304.77,156.98],[307,157.5],[403,157.5],[403,205.5],[307,205.5],[304.77,206.03],[304.56,206.11],[304.37,206.23],[304.22,206.38],[304.1,206.57],[304.03,206.78]],[[103.97,207.23],[104,207],[103.97,206.78],[103.9,206.57],[103.78,206.38],[103.63,206.23],[103.44,206.11],[103.23,206.03],[101,205.5],[5,205.5],[5,157.5],[101,157.5],[103.23,156.98],[103.44,156.9],[103.63,156.78],[103.78,156.62],[103.9,156.43],[103.97,156.22]],[[103.97,207.23],[103.97,156.22],[304.03,155.78],[304.03,206.78]],[[304.03,206.78],[304,207],[304.03,207.23],[304.1,207.44],[304.22,207.62],[304.37,207.78],[304.56,207.9],[304.77,207.97],[307,208.5],[403,208.5],[403,306.5],[307,306.5],[304,306.99]],[[303.03,307.76],[303,308],[298.71,324],[109.29,324],[105,308]],[[104.16,307.02],[104,306.99],[101,306.5],[5,306.5],[5,208.5],[101,208.5],[103.23,207.97],[103.44,207.9],[103.63,207.78],[103.78,207.62],[103.9,207.44],[103.97,207.23]],[[103.97,207.23],[304.03,206.78],[304,306.99],[303.84,307.02],[303.61,307.08],[303.41,307.2],[303.24,307.35],[303.11,307.54],[303.03,307.76],[105,308],[104.97,307.76],[104.89,307.54],[104.76,307.35],[104.59,307.2],[104.39,307.08],[104.16,307.02]]],"tree":[{"f":12,"parent":-1,"inset":0},{"f":8,"parent":12,"hinge":[[104,207],[304,207]],"inset":0},{"f":5,"parent":8,"hinge":[[104,156],[304,156]],"inset":0},{"f":3,"parent":5,"hinge":[[304,55],[304,156]],"inset":1},{"f":4,"parent":5,"hinge":[[104,156],[104,55]],"inset":1},{"f":2,"parent":5,"hinge":[[104,55],[304,55]],"inset":0},{"f":0,"parent":2,"hinge":[[304,5],[304,55]],"inset":1},{"f":1,"parent":2,"hinge":[[104,55],[104,5]],"inset":1},{"f":6,"parent":8,"hinge":[[304,156],[304,207]],"inset":1},{"f":7,"parent":8,"hinge":[[104,207],[104,156]],"inset":1},{"f":9,"parent":12,"hinge":[[304,207],[304,306.99]],"inset":1},{"f":11,"parent":12,"hinge":[[104,306.99],[104,207]],"inset":1},{"f":10,"parent":12,"hinge":[[303,308],[105,308]],"inset":-1}],"steps":[{"f":0,"ang":-180,"a":0.04,"b":0.15},{"f":1,"ang":-180,"a":0.04,"b":0.15},{"f":3,"ang":-180,"a":0.15,"b":0.27},{"f":4,"ang":-180,"a":0.15,"b":0.27},{"f":6,"ang":-180,"a":0.27,"b":0.38},{"f":7,"ang":-180,"a":0.27,"b":0.38},{"f":9,"ang":-180,"a":0.38,"b":0.5},{"f":11,"ang":-180,"a":0.38,"b":0.5},{"f":10,"ang":-90,"a":0.5,"b":0.61},{"f":8,"ang":-90,"a":0.61,"b":0.73},{"f":5,"ang":-90,"a":0.73,"b":0.84},{"f":2,"ang":-90,"a":0.84,"b":0.96}],"folds":[[304,5,304,55],[104,55,104,5],[104,55,304,55],[304,55,304,156],[104,156,104,55],[104,156,304,156],[304,156,304,207],[104,207,104,156],[104,207,304,207],[304,207,304,306.99],[303,308,105,308],[104,306.99,104,207]],"dims":[["A",[104,335],[304,335],200],["B",[92,55],[92,156],101],["H",[412,156],[412,207],51]],"ref":200,"size":[408,329],"root":[204,257.5],"down":true,"thin":0.15,"preciseGround":true,"grow":[{"f":1,"axis":0,"lt":10,"d":-1.05},{"f":4,"axis":0,"lt":10,"d":-1.05},{"f":7,"axis":0,"lt":10,"d":-1.05},{"f":11,"axis":0,"lt":10,"d":-1.05},{"f":0,"axis":0,"gt":398,"d":1.05},{"f":3,"axis":0,"gt":398,"d":1.05},{"f":6,"axis":0,"gt":398,"d":1.05},{"f":9,"axis":0,"gt":398,"d":1.05}],"noLines":true};
  function buildDoubleSleeve(s, art) {
    return buildSheet(s, art, CFG_buildDoubleSleeve);
  }

  // ---------- Modèle tissue-box (patron PDF) ----------
  const CFG_buildTissueBox = {"faces":[[[174.2,268.7],[174.03,268.46],[124.1,268.45],[123.6,268.45],[123.6,67.85],[173.92,67.85],[174.19,67.68]],[[294.81,268.62],[294.8,268.7],[174.2,268.7],[174.19,67.68],[174.2,67.6],[294.8,67.6]],[[294.8,67.6],[294.97,67.84],[344.9,67.85],[344.9,268.45],[295.08,268.45],[294.81,268.62]],[[344.9,268.45],[344.9,274.45],[341.9,277.45],[337.79,295.25],[337.18,297.14],[336.29,298.69],[335.13,299.9],[333.69,300.76],[331.98,301.28],[330,301.45],[298.3,301.45],[298.3,271.45],[295.22,268.52]],[[294.97,67.84],[298.3,64.85],[298.3,34.85],[330,34.85],[331.98,35.12],[333.69,35.94],[335.13,37.3],[336.29,39.21],[337.18,41.66],[337.79,44.65],[341.9,58.85],[344.9,61.85],[344.9,67.85]],[[294.8,268.7],[294.8,318.3],[174.2,318.3],[174.2,268.7]],[[174.2,67.6],[174.2,18],[294.8,18],[294.8,67.6]],[[174.03,268.46],[170.7,271.45],[170.7,301.45],[139.01,301.45],[137.02,301.28],[135.31,300.76],[133.87,299.9],[132.71,298.69],[131.82,297.14],[131.21,295.25],[127.1,277.45],[124.1,274.45],[124.1,268.45]],[[124.1,67.85],[124.1,61.85],[127.1,58.85],[131.21,41.05],[131.82,39.16],[132.71,37.61],[133.87,36.4],[135.31,35.54],[137.02,35.02],[139.01,34.85],[170.7,34.85],[170.7,64.85],[173.78,67.78]],[[3,67.85],[48.3,67.85],[48.3,84.85],[78.3,84.85],[78.3,67.85],[123.6,67.85],[123.6,268.45],[78.3,268.45],[78.3,251.45],[48.3,251.45],[48.3,268.45],[3,268.45]],[[78.3,268.45],[78.3,280.45],[78.16,281.98],[77.74,283.23],[77.05,284.2],[76.08,284.89],[74.83,285.31],[73.3,285.45],[53.3,285.45],[51.77,285.31],[50.52,284.89],[49.55,284.2],[48.86,283.23],[48.44,281.98],[48.3,280.45],[48.3,268.45]],[[48.3,67.85],[48.3,55.85],[48.44,54.32],[48.86,53.07],[49.55,52.1],[50.52,51.41],[51.77,50.99],[53.3,50.85],[73.3,50.85],[74.83,50.99],[76.08,51.41],[77.05,52.1],[77.74,53.07],[78.16,54.32],[78.3,55.85],[78.3,67.85]],[[3,268.45],[-13,264.16],[-13,72.14],[3,67.85]],[[294.8,318.3],[294.8,319.05],[294.3,319.05],[294.3,325.3],[294.08,327.74],[293.41,329.74],[292.3,331.3],[290.74,332.41],[288.74,333.08],[286.3,333.3],[182.7,333.3],[180.26,333.08],[178.26,332.41],[176.7,331.3],[175.59,329.74],[174.92,327.74],[174.7,325.3],[174.7,319.05],[174.2,319.05],[174.2,318.3]],[[174.2,18],[174.2,17.25],[174.7,17.25],[174.7,11],[174.92,8.56],[175.59,6.56],[176.7,5],[178.26,3.89],[180.26,3.22],[182.7,3],[286.3,3],[288.74,3.22],[290.74,3.89],[292.3,5],[293.41,6.56],[294.08,8.56],[294.3,11],[294.3,17.25],[294.8,17.25],[294.8,18]],[[48.3,84.85],[48.3,67.85],[78.3,67.85],[78.3,84.85]],[[48.3,251.45],[78.3,251.45],[78.3,268.45],[48.3,268.45]]],"tree":[{"f":1,"parent":-1,"inset":0},{"f":0,"parent":1,"hinge":[[174.2,268.7],[174.2,67.6]],"inset":0},{"f":9,"parent":0,"hinge":[[123.6,67.85],[123.6,268.45]],"inset":0},{"f":12,"parent":9,"hinge":[[3,67.85],[3,268.45]],"inset":1},{"f":2,"parent":1,"hinge":[[294.8,268.7],[294.8,67.6]],"inset":0},{"f":8,"parent":0,"hinge":[[173.95,67.85],[124.1,67.85]],"inset":1},{"f":7,"parent":0,"hinge":[[124.1,268.45],[173.95,268.45]],"inset":1},{"f":4,"parent":2,"hinge":[[344.9,67.85],[295.05,67.85]],"inset":1},{"f":3,"parent":2,"hinge":[[295.05,268.45],[344.9,268.45]],"inset":1},{"f":6,"parent":1,"hinge":[[294.8,67.35],[174.2,67.35]],"inset":0},{"f":5,"parent":1,"hinge":[[174.2,268.95],[294.8,268.95]],"inset":0},{"f":15,"parent":9,"hinge":[[78.3,84.85],[48.3,84.85]],"inset":1},{"f":11,"parent":15,"hinge":[[78.3,67.85],[48.3,67.85]],"inset":2},{"f":16,"parent":9,"hinge":[[48.3,251.45],[78.3,251.45]],"inset":1},{"f":10,"parent":16,"hinge":[[48.3,268.45],[78.3,268.45]],"inset":2},{"f":13,"parent":5,"hinge":[[294.8,318.3],[174.2,318.3]],"inset":1},{"f":14,"parent":6,"hinge":[[174.2,18],[294.8,18]],"inset":1}],"steps":[{"f":12,"ang":90,"a":0.04,"b":0.142},{"f":0,"ang":90,"a":0.142,"b":0.244},{"f":2,"ang":90,"a":0.142,"b":0.244},{"f":9,"ang":90,"a":0.244,"b":0.347},{"f":7,"ang":90,"a":0.347,"b":0.449},{"f":8,"ang":90,"a":0.347,"b":0.449},{"f":3,"ang":90,"a":0.347,"b":0.449},{"f":4,"ang":90,"a":0.347,"b":0.449},{"f":15,"ang":-90,"a":0.449,"b":0.551},{"f":16,"ang":-90,"a":0.449,"b":0.551},{"f":5,"ang":90,"a":0.551,"b":0.653},{"f":6,"ang":90,"a":0.551,"b":0.653},{"f":13,"ang":90,"a":0.653,"b":0.756},{"f":14,"ang":90,"a":0.653,"b":0.756},{"f":10,"ang":90,"a":0.756,"b":0.858},{"f":11,"ang":90,"a":0.756,"b":0.858},{"f":15,"ang":180,"a":0.858,"b":0.96},{"f":16,"ang":180,"a":0.858,"b":0.96}],"folds":[[3,67.85,3,268.45],[78.3,84.85,48.3,84.85],[78.3,67.85,48.3,67.85],[48.3,251.45,78.3,251.45],[48.3,268.45,78.3,268.45],[78.3,166.99,48.3,149.68],[48.3,169.31,78.3,186.63],[123.6,67.85,123.6,268.45],[173.95,67.85,124.1,67.85],[124.1,268.45,173.95,268.45],[294.8,67.35,174.2,67.35],[174.2,268.95,294.8,268.95],[344.9,67.85,295.05,67.85],[295.05,268.45,344.9,268.45],[174.2,268.7,174.2,67.6],[294.8,268.7,294.8,67.6],[219,18,182.2,18],[250,18,286.8,18],[182.2,318.3,219,318.3],[250,318.3,286.8,318.3],[227,208.15,242,208.15],[227,128.15,242,128.15]],"slits":[[[48.3,67.85],[48.3,84.85]],[[78.3,67.85],[78.3,84.85]],[[48.3,268.45],[48.3,251.45]],[[78.3,268.45],[78.3,251.45]],[[48.3,149.68],[70.8,136.68],[71.19,136.48],[71.6,136.31],[72.01,136.18],[72.43,136.09],[72.86,136.03],[73.3,136.01],[74.83,136.15],[76.08,136.57],[77.05,137.26],[77.74,138.24],[78.16,139.49],[78.3,141.02],[78.3,166.99]],[[48.3,169.31],[48.3,195.29],[48.44,196.82],[48.86,198.07],[49.55,199.04],[50.52,199.73],[51.77,200.15],[53.3,200.29],[53.74,200.27],[54.17,200.21],[54.6,200.12],[55.01,199.99],[55.41,199.82],[55.8,199.62],[78.3,186.63]],[[228.5,140.15],[228.67,138.32],[229.17,136.82],[230,135.65],[231.17,134.82],[232.67,134.32],[234.5,134.15],[236.33,134.32],[237.83,134.82],[239,135.65],[239.83,136.82],[240.33,138.32],[240.5,140.15]],[[228.5,196.15],[228.67,197.98],[229.17,199.48],[230,200.65],[231.17,201.48],[232.67,201.98],[234.5,202.15],[236.33,201.98],[237.83,201.48],[239,200.65],[239.83,199.48],[240.33,197.98],[240.5,196.15]],[[174.7,17.25],[181.7,17.25],[181.85,17.26],[181.98,17.31],[182.07,17.38],[182.14,17.47],[182.19,17.6],[182.2,17.75],[182.2,18.5]],[[219,18],[219.3,17.5],[249.7,17.5],[250,18]],[[286.8,18.5],[286.8,17.75],[286.81,17.6],[286.86,17.47],[286.93,17.38],[287.02,17.31],[287.15,17.26],[287.3,17.25],[294.3,17.25]],[[174.7,319.05],[181.7,319.05],[181.85,319.04],[181.98,318.99],[182.07,318.92],[182.14,318.83],[182.19,318.7],[182.2,318.55],[182.2,317.8]],[[219,318.3],[219.3,318.8],[249.7,318.8],[250,318.3]],[[286.8,317.8],[286.8,318.55],[286.81,318.7],[286.86,318.83],[286.93,318.92],[287.02,318.99],[287.15,319.04],[287.3,319.05],[294.3,319.05]],[[227,208.15],[224.42,203.7],[222.21,198.12],[220.43,191.6],[219.11,184.32],[218.28,176.44],[218,168.15],[218.28,159.86],[219.11,151.98],[220.43,144.7],[222.21,138.18],[224.42,132.6],[227,128.15]],[[242,128.15],[244.58,132.6],[246.79,138.18],[248.57,144.7],[249.89,151.98],[250.72,159.86],[251,168.15],[250.72,176.44],[249.89,184.32],[248.57,191.6],[246.79,198.12],[244.58,203.7],[242,208.15]]],"dims":[["A",[174.2,330],[294.8,330],120.6],["B",[123.6,345],[174.2,345],50.6],["H",[340,67.85],[340,268.45],201.6]],"ref":120.6,"size":[347.9,336.3],"root":[234.5,168.15],"down":true,"holes":"inside","noLines":true,"holeLoops":[[[227,208.15],[224.42,203.7],[222.21,198.12],[220.43,191.6],[219.11,184.32],[218.28,176.44],[218,168.15],[218.28,159.86],[219.11,151.98],[220.43,144.7],[222.21,138.18],[224.42,132.6],[227,128.15],[242,128.15],[244.58,132.6],[246.79,138.18],[248.57,144.7],[249.89,151.98],[250.72,159.86],[251,168.15],[250.72,176.44],[249.89,184.32],[248.57,191.6],[246.79,198.12],[244.58,203.7],[242,208.15],[227,208.15]]],"joins":[[174.2,18,294.8,18],[174.2,318.3,294.8,318.3]]};
  function buildTissueBox(s, art) {
    return buildSheet(s, art, CFG_buildTissueBox);
  }

  // ---------- Modèle tuck-skew (patron PDF) ----------
  const CFG_buildTuckSkew = {"faces":[[[324.7,117.85],[324.7,18],[445.3,18],[445.3,117.85]],[[224.4,118.35],[224.4,112.35],[227.4,109.35],[236.2,71.2],[237.27,68.19],[238.94,65.56],[241.13,63.39],[243.74,61.75],[246.68,60.71],[249.85,60.35],[320.2,60.35],[321.2,114.85],[323.73,118.42]],[[3.4,118.35],[6.9,114.85],[7.9,60.35],[77.75,60.35],[80.92,60.71],[83.86,61.75],[86.46,63.39],[88.65,65.56],[90.32,68.19],[91.39,71.2],[100.2,109.35],[103.2,112.35],[103.2,118.35]],[[102.31,239.08],[100,242.45],[99,296.95],[28.84,296.95],[25.67,296.59],[22.74,295.55],[20.13,293.91],[17.95,291.74],[16.27,289.11],[15.21,286.1],[6.4,247.95],[3.4,244.95],[3.4,238.95]],[[3.4,238.95],[3.4,118.35],[103.5,118.35],[103.49,239.33],[103.45,239.21],[103.4,239.1],[103.32,239.01],[103.23,238.92],[103.12,238.86],[103.01,238.82],[102.89,238.8],[102.76,238.81],[102.64,238.83],[102.53,238.88],[102.41,238.97]],[[224.1,239.45],[224.1,339.3],[103.5,339.3],[103.5,239.45],[103.49,239.33]],[[103.49,239.33],[103.5,118.35],[224.4,118.35],[224.1,239.45]],[[324.4,238.95],[324.4,244.95],[321.4,247.95],[312.59,286.1],[311.52,289.11],[309.85,291.74],[307.66,293.91],[305.06,295.55],[302.12,296.59],[298.95,296.95],[228.6,296.95],[227.6,242.45],[225.06,238.88]],[[225.06,238.88],[224.95,238.83],[224.83,238.81],[224.71,238.8],[224.59,238.82],[224.47,238.86],[224.36,238.92],[224.27,239.01],[224.2,239.1],[224.14,239.21],[224.11,239.33],[224.1,239.45],[224.4,118.35],[323.73,118.42],[323.85,118.47],[323.96,118.5],[324.08,118.5],[324.2,118.48],[324.32,118.44],[324.43,118.38],[324.52,118.29],[324.6,118.2],[324.65,118.09],[324.69,117.97],[324.7,117.85],[324.4,238.95]],[[616.25,49.05],[734.09,50.01],[735.05,168.45]],[[735.05,168.45],[665.15,238],[546.35,118.6],[616.25,49.05]],[[665.15,238],[545.4,238.95],[546.35,118.6]],[[545.4,238.95],[445.3,238.95],[445.3,118.35],[545.4,118.35]],[[445.3,238.95],[324.4,238.95],[324.7,117.85],[445.3,117.85]],[[324.7,18],[324.7,17.25],[325.2,17.25],[325.2,11],[325.49,8.87],[326.29,6.96],[327.54,5.34],[329.16,4.09],[331.07,3.29],[333.2,3],[436.8,3],[438.93,3.29],[440.84,4.09],[442.46,5.34],[443.71,6.96],[444.51,8.87],[444.8,11],[444.8,17.25],[445.3,17.25],[445.3,18]],[[224.1,339.3],[224.1,340.05],[223.6,340.05],[223.6,346.3],[223.31,348.43],[222.51,350.34],[221.25,351.96],[219.63,353.21],[217.72,354.01],[215.6,354.3],[112,354.3],[109.87,354.01],[107.96,353.21],[106.34,351.96],[105.09,350.34],[104.29,348.43],[104,346.3],[104,340.05],[103.5,340.05],[103.5,339.3]]],"tree":[{"f":13,"parent":-1,"inset":0},{"f":12,"parent":13,"hinge":[[445.3,238.95],[445.3,118.35]],"inset":-1},{"f":0,"parent":13,"hinge":[[445.3,117.85],[324.7,117.85]],"inset":0},{"f":14,"parent":0,"hinge":[[445,18],[325,18]],"inset":0},{"f":8,"parent":13,"hinge":[[324.7,117.85],[324.7,238.95]],"inset":0},{"f":1,"parent":8,"hinge":[[323.63,118.35],[224.4,118.35]],"inset":-1},{"f":7,"parent":8,"hinge":[[225.16,238.95],[324.4,238.95]],"inset":-1},{"f":6,"parent":8,"hinge":[[224.1,118.35],[224.1,239.45]],"inset":0},{"f":5,"parent":6,"hinge":[[103.5,239.45],[224.1,239.45]],"inset":0},{"f":15,"parent":5,"hinge":[[103,339.3],[224,339.3]],"inset":0},{"f":4,"parent":6,"hinge":[[103.5,118.35],[103.5,239.45]],"inset":0},{"f":2,"parent":4,"hinge":[[103.2,118.35],[3.4,118.35]],"inset":-1},{"f":3,"parent":4,"hinge":[[3.4,238.95],[102.43,238.95]],"inset":-1},{"f":11,"parent":12,"hinge":[[545.4,238.95],[545.4,118.35]],"inset":-0.3},{"f":10,"parent":11,"hinge":[[665.15,238],[546.35,118.6]],"inset":0.5},{"f":9,"parent":10,"hinge":[[735.05,168.45],[616.25,49.05]],"inset":-0.8}],"steps":[{"f":9,"ang":-90,"a":0.04,"b":0.11},{"f":10,"ang":-90,"a":0.11,"b":0.18},{"f":11,"ang":-90,"a":0.18,"b":0.25},{"f":12,"ang":-90,"a":0.25,"b":0.34},{"f":8,"ang":-90,"a":0.25,"b":0.34},{"f":6,"ang":-90,"a":0.34,"b":0.42},{"f":4,"ang":-90,"a":0.42,"b":0.5},{"f":7,"ang":-90,"a":0.53,"b":0.6},{"f":3,"ang":-90,"a":0.53,"b":0.6},{"f":5,"ang":-90,"a":0.6,"b":0.67},{"f":15,"ang":-90,"a":0.67,"b":0.74},{"f":1,"ang":-90,"a":0.74,"b":0.81},{"f":2,"ang":-90,"a":0.74,"b":0.81},{"f":0,"ang":-90,"a":0.81,"b":0.88},{"f":14,"ang":-90,"a":0.88,"b":0.96}],"folds":[[445.3,117.85,324.7,117.85],[324.7,117.85,324.7,238.95],[445.3,238.95,445.3,118.35],[323.63,118.35,224.4,118.35],[224.1,118.35,224.1,239.45],[225.16,238.95,324.4,238.95],[103.5,118.35,103.5,239.45],[103.5,239.45,224.1,239.45],[103.2,118.35,3.4,118.35],[3.4,238.95,102.43,238.95],[437.3,18,332.7,18],[111.5,339.3,216.1,339.3],[545.4,238.95,545.4,118.35],[665.4,238.95,545.4,118.35],[736,168.7,616,48.1]],"slits":[[[444.8,17.25],[437.8,17.25],[437.67,17.27],[437.55,17.32],[437.45,17.4],[437.37,17.5],[437.32,17.62],[437.3,17.75],[437.3,18.5]],[[325.2,17.25],[332.2,17.25],[332.33,17.27],[332.45,17.32],[332.55,17.4],[332.63,17.5],[332.68,17.62],[332.7,17.75],[332.7,18.5]],[[223.6,340.05],[216.6,340.05],[216.47,340.03],[216.35,339.98],[216.24,339.91],[216.17,339.8],[216.12,339.68],[216.1,339.55],[216.1,338.8]],[[104,340.05],[111,340.05],[111.13,340.03],[111.25,339.98],[111.35,339.91],[111.43,339.8],[111.48,339.68],[111.5,339.55],[111.5,338.8]],[[690.5,143.52],[688.72,130.28],[683.7,118.39],[675.91,108.31],[665.83,100.53],[653.94,95.51],[640.7,93.73],[627.46,95.51],[615.57,100.53],[605.49,108.31],[597.7,118.39],[592.68,130.28],[590.9,143.52],[592.68,156.76],[597.7,168.66],[605.49,178.74],[615.57,186.53],[627.46,191.55],[640.7,193.33],[653.94,191.55],[665.83,186.53],[675.91,178.74],[683.7,168.66],[688.72,156.76],[690.5,143.52]]],"dims":[["A",[445.3,365],[324.7,365],120.6],["B",[324.7,350],[224.1,350],100.6],["H",[-1,118.35],[-1,238.95],121.1]],"ref":120.6,"size":[738.6,357.3],"root":[385,178.65],"down":true,"holes":"inside","preciseGround":true,"thin":0.15,"grow":[{"f":13,"axis":0,"lt":330,"d":0.3},{"f":6,"axis":0,"gt":220,"d":-0.3},{"f":12,"axis":0,"gt":540,"d":0.6},{"f":12,"axis":0,"lt":450,"d":-0.08},{"f":4,"axis":0,"lt":8,"d":-0.6},{"f":4,"axis":0,"gt":100,"d":0.08},{"f":8,"axis":0,"gt":320,"d":0.08},{"f":8,"axis":0,"lt":230,"d":-0.08}],"noLines":true,"thickness":0.6,"slabUp":[],"groundEps":0.0002,"hidePanelAfter":[{"faces":[12,1,2,7,3,14,15,9,10,11],"t":0.999}]};
  function buildTuckSkew(s, art) {
    return buildSheet(s, art, CFG_buildTuckSkew);
  }

  // ---------- Modèle gift-lid (patron PDF) ----------
  const CFG_buildGiftLid = {"faces":[[[206.2,505],[105.6,505],[105.6,404.4],[206.2,404.4]],[[206.2,404.4],[277.34,475.54],[267.37,484.27],[256.44,491.56],[244.7,497.34],[232.31,501.55],[219.42,504.13],[206.2,505]],[[105.6,505],[92.38,504.13],[79.49,501.55],[67.1,497.34],[55.36,491.56],[44.43,484.27],[34.47,475.54],[105.6,404.4]],[[34.47,475.54],[25.73,465.57],[18.44,454.64],[12.66,442.9],[8.45,430.51],[5.87,417.62],[5,404.4],[105.6,404.4]],[[206.2,404.4],[306.8,404.4],[305.93,417.62],[303.35,430.51],[299.14,442.9],[293.36,454.64],[286.07,465.57],[277.34,475.54]],[[206.2,404.4],[105.6,404.4],[105.6,303.8],[206.2,303.8]],[[206.2,303.8],[306.8,303.8],[306.8,404.4],[206.2,404.4]],[[105.6,404.4],[5,404.4],[5,303.8],[105.6,303.8]],[[206.2,303.8],[105.6,303.8],[105.6,203.2],[206.2,203.2]],[[206.2,203.2],[219.42,204.07],[232.31,206.65],[244.7,210.86],[256.44,216.64],[267.37,223.93],[277.34,232.67],[206.2,303.8]],[[105.6,303.8],[34.47,232.67],[44.43,223.93],[55.36,216.64],[67.1,210.86],[79.49,206.65],[92.38,204.07],[105.6,203.2]],[[105.6,303.8],[5,303.8],[5.87,290.58],[8.45,277.69],[12.66,265.3],[18.44,253.56],[25.73,242.63],[34.47,232.67]],[[205.2,169.2],[206.2,203.2],[105.6,203.2],[106.6,169.2]],[[205.2,169.2],[106.6,169.2],[106.6,70.6],[205.2,70.6]],[[205.2,70.6],[268.06,76.1],[268.8,76.26],[269.46,76.59],[270.01,77.06],[270.43,77.65],[270.7,78.34],[270.8,79.09],[270.8,160.71],[270.7,161.46],[270.43,162.15],[270.01,162.74],[269.46,163.21],[268.8,163.54],[268.06,163.7],[205.2,169.2]],[[106.6,169.2],[43.74,163.7],[43,163.54],[42.34,163.21],[41.79,162.74],[41.37,162.15],[41.1,161.46],[41,160.71],[41,79.09],[41.1,78.34],[41.37,77.65],[41.79,77.06],[42.34,76.59],[43,76.26],[43.74,76.1],[106.6,70.6]],[[106.6,70.6],[112.1,7.74],[112.26,7],[112.59,6.34],[113.06,5.79],[113.65,5.37],[114.34,5.1],[115.09,5],[196.71,5],[197.46,5.1],[198.15,5.37],[198.74,5.79],[199.21,6.34],[199.54,7],[199.7,7.74],[205.2,70.6]],[[277.34,232.67],[286.07,242.63],[293.36,253.56],[299.14,265.3],[303.35,277.69],[305.93,290.58],[306.8,303.8],[206.2,303.8]],[[448.9,309.54],[342.8,309.3],[347.66,208.56],[347.8,207.79],[348.12,207.11],[348.59,206.53],[349.19,206.09],[349.89,205.8],[350.66,205.7],[440.54,205.7],[441.31,205.8],[442.01,206.09],[442.61,206.53],[443.08,207.11],[443.4,207.79],[443.54,208.56],[448.4,309.3],[448.9,309.32]],[[659.6,399.4],[554,399.4],[553.98,309.43],[554,309.3],[554,308.8],[659.6,308.8]],[[659.91,309.76],[660.04,309.8],[764.7,309.8],[764.7,399.4],[659.6,399.4]],[[342.8,309.3],[448.4,309.54],[448.4,399.4],[342.8,399.4]],[[342.8,399.4],[326.8,383.4],[326.8,325.8],[342.8,309.8]],[[553.98,309.43],[554,399.4],[448.4,399.4],[448.4,309.54]],[[660.57,309.46],[660.6,309.34],[662.92,282.79],[663.39,280.63],[664.35,278.71],[665.73,277.1],[667.45,275.87],[669.45,275.08],[671.64,274.8],[753.66,274.8],[755.85,275.08],[757.85,275.87],[759.57,277.1],[760.95,278.71],[761.91,280.63],[762.38,282.79],[764.7,309.8]],[[554,308.8],[554,207.2],[554.11,206.4],[554.41,205.68],[554.88,205.08],[555.48,204.61],[556.2,204.31],[557,204.2],[656.6,204.2],[657.4,204.31],[658.12,204.61],[658.72,205.08],[659.19,205.68],[659.49,206.4],[659.6,207.2],[659.6,308.8]],[[659.6,399.4],[659.2,399.45],[658.84,399.6],[658.54,399.84],[658.3,400.14],[658.15,400.5],[658.1,400.9],[658.1,417.4],[555.5,417.4],[555.5,400.9],[555.45,400.5],[555.3,400.14],[555.06,399.84],[554.76,399.6],[554.4,399.45],[554,399.4],[659.6,399.4]],[[553.16,309.67],[553.26,309.74],[553.37,309.78],[448.9,309.54],[448.9,309.32],[449.4,309.34],[451.72,282.79],[452.19,280.63],[453.15,278.71],[454.53,277.1],[456.25,275.87],[458.25,275.08],[460.44,274.8],[541.96,274.8],[544.15,275.08],[546.15,275.87],[547.87,277.1],[549.25,278.71],[550.21,280.63],[550.68,282.79]],[[448.4,399.4],[448,399.45],[447.64,399.6],[447.34,399.84],[447.1,400.14],[446.95,400.5],[446.9,400.9],[446.9,417.4],[344.3,417.4],[344.3,400.9],[344.25,400.5],[344.1,400.14],[343.86,399.84],[343.56,399.6],[343.2,399.45],[342.8,399.4],[448.4,399.4]],[[554,399.4],[553.6,399.45],[553.24,399.6],[552.94,399.84],[552.7,400.14],[552.55,400.5],[552.5,400.9],[552.5,417.4],[449.9,417.4],[449.9,400.9],[449.85,400.5],[449.7,400.14],[449.46,399.84],[449.16,399.6],[448.8,399.45],[448.4,399.4],[554,399.4]],[[764.7,399.4],[748.7,414.85],[748.7,417.4],[661.1,417.4],[661.1,400.9],[661.05,400.5],[660.9,400.14],[660.66,399.84],[660.36,399.6],[660,399.45],[659.6,399.4]]],"tree":[{"f":5,"parent":-1,"inset":0},{"f":8,"parent":5,"hinge":[[206.2,303.8],[105.6,303.8]],"inset":0},{"f":0,"parent":5,"hinge":[[105.6,404.4],[206.2,404.4]],"inset":0},{"f":7,"parent":5,"hinge":[[105.6,303.8],[105.6,404.4]],"inset":0},{"f":6,"parent":5,"hinge":[[206.2,404.4],[206.2,303.8]],"inset":0},{"f":12,"parent":8,"hinge":[[206.2,203.2],[105.6,203.2]],"inset":-1},{"f":13,"parent":12,"hinge":[[205.2,169.2],[106.6,169.2]],"inset":0},{"f":16,"parent":13,"hinge":[[205.2,70.6],[106.6,70.6]],"inset":1},{"f":15,"parent":13,"hinge":[[106.6,70.6],[106.6,169.2]],"inset":1},{"f":14,"parent":13,"hinge":[[205.2,169.2],[205.2,70.6]],"inset":1},{"f":9,"parent":8,"hinge":[[206.2,303.8],[206.2,203.2]],"inset":-0.6},{"f":17,"parent":6,"hinge":[[206.2,303.8],[306.8,303.8]],"inset":-0.3},{"f":4,"parent":6,"hinge":[[206.2,404.4],[306.8,404.4]],"inset":-0.6},{"f":1,"parent":0,"hinge":[[206.2,404.4],[206.2,505]],"inset":-0.6},{"f":2,"parent":0,"hinge":[[105.6,404.4],[105.6,505]],"inset":-0.3},{"f":3,"parent":7,"hinge":[[105.6,404.4],[5,404.4]],"inset":-0.6},{"f":10,"parent":8,"hinge":[[105.6,203.2],[105.6,303.8]],"inset":-0.3},{"f":11,"parent":7,"hinge":[[105.6,303.8],[5,303.8]],"inset":-0.3},{"f":21,"parent":-1,"inset":0,"part":null,"at":[395.6,354.4]},{"f":23,"parent":21,"hinge":[[448.4,399.4],[448.4,309.3]],"inset":0},{"f":19,"parent":23,"hinge":[[554,309.3],[554,399.4]],"inset":0},{"f":20,"parent":19,"hinge":[[659.6,399.4],[659.6,309.3]],"inset":0},{"f":22,"parent":21,"hinge":[[342.8,309.8],[342.8,399.4]],"inset":1},{"f":18,"parent":21,"hinge":[[448.4,309.3],[342.8,309.3]],"inset":-0.1},{"f":25,"parent":19,"hinge":[[659.6,308.8],[554,308.8]],"inset":0},{"f":24,"parent":20,"hinge":[[764.7,309.8],[660.1,309.8]],"inset":-0.2},{"f":26,"parent":19,"hinge":[[554,399.4],[659.6,399.4]],"inset":-0.3},{"f":27,"parent":23,"hinge":[[553.5,309.8],[448.9,309.8]],"inset":-0.2},{"f":28,"parent":21,"hinge":[[342.8,399.4],[448.4,399.4]],"inset":-0.3},{"f":29,"parent":23,"hinge":[[448.4,399.4],[554,399.4]],"inset":-0.3},{"f":30,"parent":20,"hinge":[[659.6,399.4],[764.7,399.4]],"inset":-0.3}],"steps":[{"f":17,"ang":180,"a":0.03,"b":0.093},{"f":11,"ang":180,"a":0.03,"b":0.093},{"f":3,"ang":180,"a":0.03,"b":0.093},{"f":1,"ang":180,"a":0.093,"b":0.155},{"f":9,"ang":180,"a":0.093,"b":0.155},{"f":10,"ang":180,"a":0.093,"b":0.155},{"f":2,"ang":180,"a":0.093,"b":0.155},{"f":4,"ang":180,"a":0.03,"b":0.093},{"f":15,"ang":90,"a":0.155,"b":0.218},{"f":14,"ang":90,"a":0.155,"b":0.218},{"f":16,"ang":90,"a":0.218,"b":0.281},{"f":12,"ang":90,"a":0.281,"b":0.323},{"f":13,"ang":-90,"a":0.323,"b":0.364},{"f":12,"ang":90,"a":0.364,"b":0.406},{"f":8,"ang":90,"a":0.406,"b":0.469},{"f":0,"ang":90,"a":0.406,"b":0.469},{"f":7,"ang":90,"a":0.406,"b":0.469},{"f":6,"ang":90,"a":0.406,"b":0.469},{"f":22,"ang":90,"a":0.469,"b":0.531},{"f":23,"ang":90,"a":0.531,"b":0.594},{"f":19,"ang":90,"a":0.594,"b":0.657},{"f":20,"ang":90,"a":0.657,"b":0.719},{"f":26,"ang":180,"a":0.719,"b":0.782},{"f":28,"ang":180,"a":0.719,"b":0.782},{"f":29,"ang":180,"a":0.719,"b":0.782},{"f":30,"ang":180,"a":0.719,"b":0.782},{"f":27,"ang":90,"a":0.782,"b":0.845},{"f":24,"ang":90,"a":0.782,"b":0.845},{"f":18,"ang":90,"a":0.845,"b":0.907},{"f":25,"ang":90,"a":0.845,"b":0.907},{"f":21,"ang":90,"a":0.907,"b":0.935},{"f":21,"a":0.907,"b":0.97,"path":[[0,0,0,0],[0.111,0,0,11.2],[0.222,0,0,32.5],[0.333,0,0,44.6],[0.444,0,0,46],[0.57,0,0,170],[0.78,-241,-53.3,170],[1,-241,-53.3,56.5]]}],"folds":[[206.2,303.8,105.6,303.8],[105.6,404.4,206.2,404.4],[105.6,303.8,105.6,404.4],[206.2,404.4,206.2,303.8],[206.2,203.2,105.6,203.2],[205.2,169.2,106.6,169.2],[205.2,70.6,106.6,70.6],[106.6,70.6,106.6,169.2],[205.2,169.2,205.2,70.6],[342.8,309.8,342.8,399.4],[554,309.3,554,399.4],[448.4,399.4,448.4,309.3],[659.6,399.4,659.6,309.3],[554,399.4,659.6,399.4],[448.4,399.4,554,399.4],[342.8,399.4,448.4,399.4],[659.6,399.4,764.7,399.4],[448.4,309.3,342.8,309.3],[659.6,308.8,554,308.8],[553.5,309.8,448.9,309.8],[764.7,309.8,660.1,309.8],[206.2,303.8,206.2,203.2],[206.2,303.8,277.34,232.67],[306.8,303.8,206.2,303.8],[206.2,505,206.2,404.4],[105.6,404.4,105.6,505],[105.6,203.2,105.6,303.8],[206.2,404.4,306.8,404.4],[277.34,475.54,206.2,404.4],[105.6,404.4,34.47,475.54],[5,404.4,105.6,404.4],[105.6,303.8,5,303.8],[34.47,232.67,105.6,303.8]],"slits":[[[189.43,119.9],[189.14,124.28],[188.29,128.58],[186.88,132.73],[184.94,136.66],[182.5,140.31],[179.61,143.61],[176.31,146.5],[172.67,148.94],[168.73,150.88],[164.58,152.29],[160.28,153.14],[155.9,153.43],[151.52,153.14],[147.22,152.29],[143.07,150.88],[139.14,148.94],[135.49,146.5],[132.19,143.61],[129.3,140.31],[126.86,136.66],[124.92,132.73],[123.51,128.58],[122.66,124.28],[122.37,119.9],[122.66,115.52],[123.51,111.22],[124.92,107.07],[126.86,103.14],[129.3,99.49],[132.19,96.19],[135.49,93.3],[139.13,90.86],[143.07,88.92],[147.22,87.51],[151.52,86.66],[155.9,86.37],[160.28,86.66],[164.58,87.51],[168.73,88.92],[172.67,90.86],[176.31,93.3],[179.61,96.19],[182.5,99.49],[184.94,103.13],[186.88,107.07],[188.29,111.22],[189.14,115.52],[189.43,119.9]]],"dims":[["A",[105.6,520],[206.2,520],100.6],["B",[5,515],[105.6,515],100.6],["H",[765,309.8],[765,399.4],89.6]],"ref":100.6,"size":[769.7,510],"root":[155.9,354.1],"down":false};
  function buildGiftLid(s, art) {
    return buildSheet(s, art, { ...CFG_buildGiftLid, holes: true });
  }

  // ---------- Modèle display-box (patron PDF) ----------
  const CFG_buildDisplayBox = {"faces":[[[108.5,247.41],[3,247.25],[3,149.6],[29.9,149.6],[29.931,151.506],[30.023,152.759],[30.177,154.006],[30.392,155.244],[30.667,156.47],[31.002,157.681],[31.396,158.874],[31.849,160.047],[32.358,161.195],[32.923,162.317],[33.542,163.411],[34.215,164.473],[34.938,165.5],[35.711,166.49],[36.532,167.442],[37.398,168.352],[38.308,169.218],[39.26,170.039],[40.25,170.812],[41.277,171.535],[42.339,172.208],[43.433,172.827],[44.555,173.392],[45.703,173.901],[46.876,174.354],[48.069,174.748],[49.28,175.083],[50.506,175.358],[51.744,175.573],[52.991,175.727],[54.244,175.819],[55.5,175.85],[56.756,175.819],[58.009,175.727],[59.256,175.573],[60.494,175.358],[61.72,175.083],[62.931,174.748],[64.124,174.354],[65.297,173.901],[66.445,173.392],[67.567,172.827],[68.661,172.208],[69.723,171.535],[70.75,170.812],[71.74,170.039],[72.692,169.218],[73.602,168.352],[74.468,167.442],[75.289,166.49],[76.062,165.5],[76.785,164.473],[77.458,163.411],[78.077,162.317],[78.642,161.195],[79.151,160.047],[79.604,158.874],[79.998,157.681],[80.333,156.47],[80.608,155.244],[80.823,154.006],[80.977,152.759],[81.069,151.506],[81.1,149.6],[108,149.6],[108,149.6],[108.5,204.31]],[[433.3,247.75],[433.3,241.75],[436.3,238.75],[437.99,231.4],[438.45,230.11],[439.17,228.99],[440.11,228.06],[441.23,227.35],[442.48,226.91],[443.84,226.75],[649,226.75],[650,244.75],[652.5,247.75]],[[433,247.75],[652.5,247.75],[652.5,378.25],[433,378.27]],[[433,378.27],[328,378.28],[327.7,247.75],[433,247.75]],[[108.08,378.06],[108,247.41],[327.7,247.75],[328,378.28]],[[3.08,378.06],[3,378.05],[-22,371.35],[-22,254.45],[3,247.75]],[[3.47,378.39],[3.43,378.3],[107.65,378.19],[107.6,378.25],[55.5,430.75],[59.37,445.2],[59.54,446.11],[59.57,447.02],[59.46,447.92],[59.22,448.79],[58.84,449.63],[58.34,450.4],[57.72,451.09],[57.01,451.67],[56.23,452.13],[55.39,452.47],[54.5,452.68],[53.58,452.75],[3.5,452.75]],[[107.65,378.19],[3.08,378.06],[3,247.75],[3,247.25],[108,247.41]],[[108.48,378.39],[108.43,378.3],[328,378.28],[328,379.04],[327.5,378.55],[327.5,452.75],[281.5,452.75],[279.91,452.54],[278.47,451.93],[277.26,450.99],[276.32,449.78],[275.71,448.34],[275.5,446.75],[275.5,430.75],[160.5,430.75],[160.5,446.75],[160.29,448.34],[159.68,449.78],[158.74,450.99],[157.53,451.93],[156.09,452.54],[154.5,452.75],[108.5,452.75]],[[3,150],[3,27.25],[3.5,27.25],[3.5,27],[107.5,27],[107.5,27.25],[108,27.25],[108,150],[81.5,150.25],[81.469,151.526],[81.375,152.798],[81.219,154.065],[81,155.322],[80.721,156.567],[80.38,157.797],[79.98,159.009],[79.521,160.2],[79.004,161.366],[78.43,162.506],[77.801,163.617],[77.118,164.695],[76.383,165.738],[75.598,166.744],[74.765,167.711],[73.885,168.635],[72.961,169.515],[71.994,170.348],[70.988,171.133],[69.945,171.868],[68.867,172.551],[67.756,173.18],[66.616,173.754],[65.45,174.271],[64.259,174.73],[63.047,175.13],[61.817,175.471],[60.572,175.75],[59.315,175.969],[58.048,176.125],[56.776,176.219],[55.5,176.25],[54.224,176.219],[52.952,176.125],[51.685,175.969],[50.428,175.75],[49.183,175.471],[47.953,175.13],[46.741,174.73],[45.55,174.271],[44.384,173.754],[43.244,173.18],[42.133,172.551],[41.055,171.868],[40.012,171.133],[39.006,170.348],[38.039,169.515],[37.115,168.635],[36.235,167.711],[35.402,166.744],[34.617,165.738],[33.882,164.695],[33.199,163.617],[32.57,162.506],[31.996,161.366],[31.479,160.2],[31.02,159.009],[30.62,157.797],[30.279,156.567],[30,155.322],[29.781,154.065],[29.625,152.798],[29.531,151.526],[29.5,150.25]],[[3.5,27],[3.5,16],[3.96,12.54],[5.27,9.44],[7.31,6.81],[9.94,4.77],[13.04,3.46],[16.5,3],[94.5,3],[97.96,3.46],[101.06,4.77],[103.69,6.81],[105.73,9.44],[107.04,12.54],[107.5,16],[107.5,27]],[[108.9,247.55],[111,244.75],[112,226.75],[317.16,226.75],[318.52,226.91],[319.78,227.35],[320.89,228.06],[321.83,228.99],[322.55,230.11],[323,231.4],[324.7,238.75],[327.7,241.75],[327.7,247.75],[108.5,247.41],[108.5,204.31]],[[328,378.28],[433,378.27],[433,379.04],[432.5,378.55],[432.5,452.75],[382.43,452.75],[381.51,452.68],[380.62,452.47],[379.77,452.13],[378.99,451.67],[378.28,451.09],[377.66,450.4],[377.16,449.63],[376.78,448.79],[376.54,447.92],[376.43,447.02],[376.46,446.11],[376.63,445.2],[380.5,430.75],[328,379.04]],[[433,378.27],[652.5,378.25],[600,430.75],[600,446.75],[599.79,448.34],[599.18,449.78],[598.24,450.99],[597.03,451.93],[595.59,452.54],[594,452.75],[491.5,452.75],[489.9,452.54],[488.47,451.93],[487.26,450.99],[486.32,449.78],[485.71,448.34],[485.5,446.75],[485.5,430.75],[433,379.04]]],"tree":[{"f":7,"parent":-1,"inset":0},{"f":4,"parent":7,"inset":0,"hinge":[[108,247.25],[108,378.05]]},{"f":3,"parent":4,"hinge":[[328,247.75],[328,378.05]],"inset":0},{"f":2,"parent":3,"hinge":[[433,247.75],[433,378.05]],"inset":0},{"f":5,"parent":7,"hinge":[[3,378.05],[3,247.75]],"inset":1},{"f":0,"parent":7,"hinge":[[3,247.25],[108,247.25]],"inset":0},{"f":1,"parent":2,"hinge":[[433.3,247.75],[652.5,247.75]],"inset":0},{"f":6,"parent":7,"hinge":[[107.6,378.25],[3.4,378.25]],"inset":1},{"f":8,"parent":4,"hinge":[[327.6,378.25],[108.4,378.25]],"inset":1},{"f":9,"parent":0,"hinge":[[3,150],[108,150]],"inset":0},{"f":10,"parent":9,"hinge":[[3,27],[108,27]],"inset":0},{"f":11,"parent":4,"hinge":[[109,248],[328,248]],"inset":0},{"f":12,"parent":3,"hinge":[[328,378.25],[433,378.25]],"inset":1},{"f":13,"parent":2,"hinge":[[433,378.25],[653,378.25]],"inset":1}],"steps":[{"f":5,"ang":90,"a":0.03,"b":0.102},{"f":4,"ang":90,"a":0.102,"b":0.175},{"f":3,"ang":90,"a":0.175,"b":0.247},{"f":2,"ang":90,"a":0.247,"b":0.319},{"f":8,"ang":90,"a":0.319,"b":0.392},{"f":6,"ang":90,"a":0.392,"b":0.464},{"f":12,"ang":90,"a":0.392,"b":0.464},{"f":13,"ang":90,"a":0.464,"b":0.536},{"f":1,"ang":90,"a":0.536,"b":0.608},{"f":11,"ang":90,"a":0.536,"b":0.608},{"f":0,"ang":90,"a":0.62,"b":0.76},{"f":0,"ang":-90,"a":0.78,"b":0.9},{"f":9,"ang":-180,"a":0.898,"b":0.97},{"f":9,"a":0.898,"b":0.97,"move":[0,0,1.8]}],"folds":[[3,247.25,108,247.25],[108,247.25,108,378.05],[107.6,378.25,3.4,378.25],[3,378.05,3,247.75],[108.5,247.75,327.7,247.75],[328,247.75,328,378.05],[327.6,378.25,108.4,378.25],[433,247.75,433,378.05],[432.6,378.25,328.4,378.25],[433.3,247.75,652.5,247.75],[652.5,378.25,433.4,378.25],[3,150.25,29.5,150.25],[81.5,150.25,108,150.25],[11,28,100,28]],"slits":[[[3.5,27.25],[10.5,27.25],[10.63,27.27],[10.75,27.32],[10.85,27.4],[10.93,27.5],[10.98,27.62],[11,27.75],[11,28.5]],[[3,27.25],[3.5,27.25],[3.5,27]],[[108,27.25],[107.5,27.25],[107.5,27]],[[107.5,27.25],[100.5,27.25],[100.37,27.27],[100.25,27.32],[100.15,27.4],[100.07,27.5],[100.02,27.62],[100,27.75],[100,28.5]],[[29.5,150.25],[29.531,151.526],[29.625,152.798],[29.781,154.065],[30,155.322],[30.279,156.567],[30.62,157.797],[31.02,159.009],[31.479,160.2],[31.996,161.366],[32.57,162.506],[33.199,163.617],[33.882,164.695],[34.617,165.738],[35.402,166.744],[36.235,167.711],[37.115,168.635],[38.039,169.515],[39.006,170.348],[40.012,171.133],[41.055,171.868],[42.133,172.551],[43.244,173.18],[44.384,173.754],[45.55,174.271],[46.741,174.73],[47.953,175.13],[49.183,175.471],[50.428,175.75],[51.685,175.969],[52.952,176.125],[54.224,176.219],[55.5,176.25],[56.776,176.219],[58.048,176.125],[59.315,175.969],[60.572,175.75],[61.817,175.471],[63.047,175.13],[64.259,174.73],[65.45,174.271],[66.616,173.754],[67.756,173.18],[68.867,172.551],[69.945,171.868],[70.988,171.133],[71.994,170.348],[72.961,169.515],[73.885,168.635],[74.765,167.711],[75.598,166.744],[76.383,165.738],[77.118,164.695],[77.801,163.617],[78.43,162.506],[79.004,161.366],[79.521,160.2],[79.98,159.009],[80.38,157.797],[80.721,156.567],[81,155.322],[81.219,154.065],[81.375,152.798],[81.469,151.526],[81.5,150.25]]],"dims":[["A",[108,395],[327.7,395],220],["B",[3,395],[108,395],105],["H",[665,247.75],[665,378.25],131]],"ref":220,"size":[655.5,455.75],"root":[217.95,312.9],"down":false,"joins":[[3,150,108,150],[3.5,27,107.5,27]],"rawBack":[9,10],"thickness":0.8,"thin":1,"slabUp":[0,1,2,3,4,5,6,7,8,9,10,11,12,13],"flatJoins":[[3,150,108,150]]};
  function buildDisplayBox(s, art) {
    return buildSheet(s, art, CFG_buildDisplayBox);
  }

  // ---------- Modèle cake-window (patron PDF) ----------
  const CFG_buildCakeWindow = {"faces":[[[353.9,153.3],[383.9,153.3],[504.2,153.3],[504.2,353.9],[383.9,353.9],[353.9,353.9]],[[152.8,153.3],[152.8,3],[354.4,3],[354.4,153.3]],[[354.4,353.9],[354.4,504.2],[152.8,504.2],[152.8,353.9]],[[152.8,353.9],[152.8,153.3],[354.4,153.3],[354.4,353.9]],[[153.3,353.9],[123.3,353.9],[3,353.9],[3,153.3],[123.3,153.3],[153.3,153.3]],[[785.3,331.15],[785.3,356.15],[760.3,356.15]],[[760.17,151.03],[760.3,151.05],[785.3,151.05],[785.3,176.05]],[[759.95,150.91],[760.05,150.98],[760.17,151.03],[785.3,176.05],[785.3,331.15],[759.97,357.03]],[[554.7,356.15],[554.7,151.05],[759.8,151.05],[759.8,356.15]],[[759.8,356.15],[759.8,381.15],[554.7,381.15],[554.7,356.15]],[[554.7,151.05],[554.7,126.05],[759.8,126.05],[759.8,151.05]],[[529.2,176.05],[529.2,151.05],[554.2,151.05]],[[554.33,356.17],[554.2,356.15],[529.2,356.15],[529.2,331.15]],[[554.56,356.3],[554.45,356.22],[554.33,356.17],[529.2,331.15],[529.2,176.05],[554.53,150.17]],[[354.4,3],[454.4,3],[454.4,90.95],[454.18,93.28],[453.55,95.5],[452.52,97.54],[451.15,99.36],[449.45,100.92],[447.46,102.15],[445.27,102.99],[443.01,103.4],[440.72,103.4],[438.47,102.97],[436.33,102.14],[434.34,100.9],[404.4,78.15],[383.9,153.3],[354.4,153.3]],[[354.4,353.9],[383.9,353.9],[404.4,429.05],[434.34,406.3],[436.33,405.06],[438.47,404.23],[440.72,403.81],[443.01,403.8],[445.27,404.21],[447.46,405.05],[449.45,406.28],[451.15,407.84],[452.52,409.66],[453.55,411.7],[454.18,413.92],[454.4,416.25],[454.4,504.2],[354.4,504.2]],[[152.8,504.2],[52.8,504.2],[52.8,416.25],[53.02,413.92],[53.66,411.7],[54.68,409.66],[56.05,407.84],[57.76,406.28],[59.75,405.05],[61.93,404.21],[64.2,403.8],[66.48,403.81],[68.73,404.23],[70.87,405.06],[72.86,406.3],[102.8,429.05],[123.3,353.9],[152.8,353.9]],[[152.8,153.3],[123.3,153.3],[102.8,78.15],[72.86,100.9],[70.87,102.14],[68.73,102.97],[66.48,103.4],[64.2,103.4],[61.93,102.99],[59.75,102.15],[57.76,100.92],[56.05,99.36],[54.68,97.54],[53.66,95.5],[53.02,93.28],[52.8,90.95],[52.8,3],[152.8,3]],[[554.53,150.17],[548.7,145.05],[529.2,145.05],[529.2,126.05],[554.7,126.05],[554.7,150.55]],[[554.7,356.65],[554.7,381.15],[529.2,381.15],[529.2,362.15],[548.7,362.15],[554.56,356.3]],[[759.97,357.03],[765.8,362.15],[785.3,362.15],[785.3,381.15],[759.8,381.15],[759.8,356.65]],[[759.8,150.55],[759.8,126.05],[785.3,126.05],[785.3,145.05],[765.8,145.05],[759.95,150.91]]],"tree":[{"f":3,"parent":-1,"inset":0,"part":"tray"},{"f":1,"parent":3,"hinge":[[153.3,153.3],[353.9,153.3]],"inset":0,"part":"tray"},{"f":2,"parent":3,"hinge":[[353.9,353.9],[153.3,353.9]],"inset":0,"part":"tray"},{"f":0,"parent":3,"hinge":[[353.9,153.3],[353.9,353.9]],"inset":0,"part":"tray"},{"f":4,"parent":3,"hinge":[[153.3,353.9],[153.3,153.3]],"inset":0,"part":"tray"},{"f":8,"parent":-1,"inset":0,"part":null,"at":[657.25,356.15]},{"f":9,"parent":8,"hinge":[[554.2,356.15],[760.3,356.15]],"inset":1},{"f":10,"parent":8,"hinge":[[760.3,151.05],[554.2,151.05]],"inset":1},{"f":13,"parent":8,"hinge":[[554.2,151.05],[554.2,356.15]],"inset":1},{"f":7,"parent":8,"hinge":[[760.3,356.15],[760.3,151.05]],"inset":1},{"f":11,"parent":13,"hinge":[[529.2,176.05],[554.2,151.05]],"inset":0},{"f":12,"parent":13,"hinge":[[554.2,356.15],[529.2,331.15]],"inset":0},{"f":5,"parent":7,"hinge":[[785.3,331.15],[760.3,356.15]],"inset":0},{"f":6,"parent":7,"hinge":[[760.3,151.05],[785.3,176.05]],"inset":0},{"f":14,"parent":1,"hinge":[[354.4,3],[354.4,153.3]],"inset":1,"part":"tray"},{"f":15,"parent":2,"hinge":[[354.4,353.9],[354.4,504.2]],"inset":1,"part":"tray"},{"f":16,"parent":2,"hinge":[[152.8,504.2],[152.8,353.9]],"inset":1,"part":"tray"},{"f":17,"parent":1,"hinge":[[152.8,153.3],[152.8,3]],"inset":1,"part":"tray"},{"f":18,"parent":10,"hinge":[[554.7,150.55],[554.7,126.05]],"inset":1},{"f":19,"parent":9,"hinge":[[554.7,356.65],[554.7,381.15]],"inset":1},{"f":20,"parent":9,"hinge":[[759.8,356.65],[759.8,381.15]],"inset":1},{"f":21,"parent":10,"hinge":[[759.8,150.55],[759.8,126.05]],"inset":1}],"steps":[{"f":1,"ang":90,"a":0.12,"b":0.21},{"f":2,"ang":90,"a":0.12,"b":0.21},{"f":0,"ang":90,"a":0.03,"b":0.12},{"f":4,"ang":90,"a":0.03,"b":0.12},{"f":9,"ang":90,"a":0.38,"b":0.46},{"f":10,"ang":90,"a":0.38,"b":0.46},{"f":13,"ang":90,"a":0.3,"b":0.38},{"f":7,"ang":90,"a":0.3,"b":0.38},{"f":11,"ang":90,"a":0.46,"b":0.54},{"f":12,"ang":90,"a":0.46,"b":0.54},{"f":5,"ang":90,"a":0.46,"b":0.54},{"f":6,"ang":90,"a":0.46,"b":0.54},{"f":8,"ang":180,"a":0.56,"b":0.74},{"f":8,"a":0.54,"b":1,"path":[[0,0,0,0],[0.3,0,0,200],[0.65,-403.65,-205.1,200],[1,-403.65,-205.1,150.3]]},{"f":14,"ang":90,"a":0.21,"b":0.3},{"f":15,"ang":90,"a":0.21,"b":0.3},{"f":16,"ang":90,"a":0.21,"b":0.3},{"f":17,"ang":90,"a":0.21,"b":0.3},{"f":18,"ang":90,"a":0.46,"b":0.54},{"f":19,"ang":90,"a":0.46,"b":0.54},{"f":20,"ang":90,"a":0.46,"b":0.54},{"f":21,"ang":90,"a":0.46,"b":0.54}],"folds":[[153.3,153.3,353.9,153.3],[353.9,153.3,353.9,353.9],[353.9,353.9,153.3,353.9],[153.3,353.9,153.3,153.3],[354.4,3,354.4,153.3],[152.8,153.3,152.8,3],[152.8,504.2,152.8,353.9],[354.4,353.9,354.4,504.2],[529.2,176.05,554.2,151.05],[554.2,151.05,554.2,356.15],[554.2,356.15,529.2,331.15],[785.3,331.15,760.3,356.15],[760.3,356.15,760.3,151.05],[760.3,151.05,785.3,176.05],[759.8,126.05,759.8,150.55],[760.3,151.05,554.2,151.05],[554.7,150.55,554.7,126.05],[554.7,381.15,554.7,356.65],[554.2,356.15,760.3,356.15],[759.8,356.65,759.8,381.15]],"slits":[[[428.55,203.3],[428.55,303.9]],[[78.65,203.3],[78.65,303.9]],[[123.3,153.3],[153.3,153.3]],[[354.4,153.3],[384.4,153.3]],[[123.3,353.9],[153.3,353.9]],[[354.4,353.9],[384.4,353.9]],[[588.75,199.1],[589.02,196.37],[589.82,193.74],[591.11,191.32],[592.85,189.2],[594.97,187.46],[597.39,186.17],[600.02,185.37],[602.75,185.1],[711.75,185.1],[714.48,185.37],[717.11,186.17],[719.53,187.46],[721.65,189.2],[723.39,191.32],[724.68,193.74],[725.48,196.37],[725.75,199.1],[725.75,308.1],[725.48,310.83],[724.68,313.46],[723.39,315.88],[721.65,318],[719.53,319.74],[717.11,321.03],[714.48,321.83],[711.75,322.1],[602.75,322.1],[600.02,321.83],[597.39,321.03],[594.97,319.74],[592.85,318],[591.11,315.88],[589.82,313.46],[589.02,310.83],[588.75,308.1],[588.75,199.1]]],"dims":[["A",[153.3,520],[353.9,520],200.6],["B",[3,330],[3,530],200.6],["H",[500,3],[500,153.3],150.3]],"ref":200.6,"size":[507.2,507.2],"root":[253.6,253.6],"down":false,"joins":[[353.9,153.3,383.9,153.3],[353.9,353.9,383.9,353.9],[153.3,153.3,123.3,153.3],[153.3,353.9,123.3,353.9],[554.7,150.17,554.7,150.55],[554.7,356.3,554.7,356.65],[759.8,150.55,759.95,150.91],[759.97,357.03,759.8,356.65]],"hideAfter":[{"faces":[11,12,5,6],"t":0.86}],"holes":"inside","groundPart":"tray"};
  function buildCakeWindow(s, art) {
    return buildSheet(s, art, CFG_buildCakeWindow);
  }

  // ---------- Modèle tuck-small (patron PDF) ----------
  const CFG_buildTuckSmall = {"faces":[[[112.8,18.25],[133.8,18.25],[133.8,24.49],[133.14,24.52],[132.8,24.99],[132.8,35.99],[133.14,36.46],[133.8,36.49],[133.8,62.75],[112.8,62.75]],[[140.1,18.25],[141.05,18.4],[141.87,18.83],[142.52,19.47],[142.95,20.3],[143.1,21.24],[143.1,29.25],[143.36,30.82],[144.07,32.19],[145.15,33.28],[146.52,33.99],[148.1,34.24],[174.1,34.24],[175.68,33.99],[177.05,33.28],[178.13,32.19],[178.84,30.82],[179.1,29.25],[179.1,21.24],[179.25,20.3],[179.68,19.47],[180.33,18.83],[181.15,18.4],[182.1,18.25],[188.4,18.25],[188.4,24.49],[189.06,24.52],[189.4,24.99],[189.4,35.99],[189.06,36.46],[188.4,36.49],[188.4,62.75],[133.8,62.75],[133.8,36.49],[133.14,36.46],[132.8,35.99],[132.8,24.99],[133.14,24.52],[133.8,24.49],[133.8,18.25]],[[188.4,18.25],[209.4,18.25],[209.4,62.75],[188.4,62.75],[188.4,36.49],[189.06,36.46],[189.4,35.99],[189.4,24.99],[189.06,24.52],[188.4,24.49]],[[2.1,5.2],[24.6,17.67],[24.6,78.74],[2.1,78.74]],[[25.6,18.25],[80.2,18.25],[81.2,17.67],[81.2,78.74],[24.6,78.74],[24.6,17.67]],[[103.7,5.2],[103.7,78.74],[81.2,78.74],[81.2,17.67]],[[102.8,78.74],[102.8,101.34],[81.2,101.34],[81.2,78.74]],[[80.9,78.74],[80.9,101.34],[24.900000000000002,101.34],[24.900000000000002,78.74]],[[102.8,160.87],[82.7,172.48],[82.7,175.01],[81.2,175.94],[81.2,102.34],[81.2,101.34],[102.8,101.34]],[[82.7,175.01],[99.8,167.04],[102.8,168.64],[102.8,186.94],[81.2,186.94],[81.2,175.94]],[[102.8,210.54],[102.8,223.81],[81.2,236.28],[81.2,210.54]],[[103.7,210.54],[81.2,210.54],[81.2,186.94],[103.7,186.94]],[[81.2,210.54],[81.2,236.28],[79.7,237.14],[26.1,237.14],[24.6,236.28],[24.6,210.54]],[[81.2,210.54],[24.6,210.54],[24.6,187.95],[81.2,187.95]],[[79.7,237.14],[79.7,250.14],[26.1,250.14],[26.1,237.14]],[[3,223.81],[3,210.54],[24.6,210.54],[24.6,236.28]],[[2.1,210.54],[2.1,186.94],[24.6,186.94],[24.6,210.54]],[[3,168.64],[6,167.04],[23.1,175.01],[24.6,175.94],[24.6,186.94],[3,186.94]],[[23.1,175.01],[23.1,172.48],[3,160.87],[3,101.34],[24.6,101.34],[24.6,102.34],[24.6,175.94]],[[3,78.74],[24.6,78.74],[24.6,101.34],[3,101.34]],[[24.6,102.34],[24.6,101.34],[81.2,101.34],[81.2,102.34],[81.2,175.94],[24.6,175.94]],[[24.6,186.94],[24.6,175.94],[81.2,175.94],[81.2,186.94],[81.2,187.95],[24.6,187.95]]],"tree":[{"f":4,"parent":-1,"inset":0},{"f":7,"parent":4,"hinge":[[24.6,78.74],[81.2,78.74]],"inset":0},{"f":20,"parent":7,"hinge":[[24.6,101.34],[81.2,101.34]],"inset":0},{"f":18,"parent":20,"hinge":[[24.6,102.34],[24.6,175.94]],"inset":0},{"f":8,"parent":20,"hinge":[[81.2,102.34],[81.2,175.94]],"inset":0},{"f":21,"parent":20,"hinge":[[25.1,175.94],[80.7,175.94]],"inset":0},{"f":19,"parent":18,"hinge":[[24.6,101.34],[3,101.34]],"inset":-1},{"f":6,"parent":8,"hinge":[[81.2,101.34],[102.8,101.34]],"inset":-1},{"f":17,"parent":21,"hinge":[[24.6,186.94],[24.6,175.94]],"inset":-1},{"f":9,"parent":21,"hinge":[[81.2,186.94],[81.2,175.94]],"inset":-1},{"f":13,"parent":21,"hinge":[[24.6,187.95],[81.2,187.95]],"inset":1},{"f":3,"parent":4,"hinge":[[24.6,78.74],[24.6,17.67]],"inset":-4},{"f":5,"parent":4,"hinge":[[81.2,78.74],[81.2,17.67]],"inset":-4},{"f":16,"parent":17,"hinge":[[24.6,186.94],[3,186.94]],"inset":-4.5},{"f":11,"parent":9,"hinge":[[81.2,186.94],[102.8,186.94]],"inset":-4.5},{"f":12,"parent":13,"hinge":[[81.2,210.54],[24.6,210.54]],"inset":2},{"f":14,"parent":12,"hinge":[[79.7,237.14],[26.1,237.14]],"inset":3},{"f":15,"parent":12,"hinge":[[24.6,210.54],[24.6,236.28]],"inset":-1},{"f":10,"parent":12,"hinge":[[81.2,210.54],[81.2,236.28]],"inset":-1},{"f":1,"parent":4,"hinge":[[161.1,28.71],[162.1,28.71]],"inset":0},{"f":2,"parent":1,"hinge":[[188.4,18.25],[188.4,62.75]],"inset":0},{"f":0,"parent":1,"hinge":[[133.8,62.75],[133.8,18.25]],"inset":0}],"steps":[{"f":19,"ang":-90,"a":0.03,"b":0.097},{"f":6,"ang":-90,"a":0.03,"b":0.097},{"f":18,"ang":-90,"a":0.097,"b":0.164},{"f":8,"ang":-90,"a":0.097,"b":0.164},{"f":1,"a":0.164,"b":0.231,"move":[-108.2,-23.5,-0.65]},{"f":0,"ang":-90,"a":0.231,"b":0.299},{"f":2,"ang":-90,"a":0.231,"b":0.299},{"f":7,"ang":-90,"a":0.299,"b":0.366},{"f":20,"ang":-90,"a":0.366,"b":0.433},{"f":3,"ang":-90,"a":0.433,"b":0.5},{"f":5,"ang":-90,"a":0.433,"b":0.5},{"f":21,"ang":90,"a":0.5,"b":0.567},{"f":17,"ang":-90,"a":0.567,"b":0.634},{"f":9,"ang":-90,"a":0.567,"b":0.634},{"f":16,"ang":-90,"a":0.634,"b":0.701},{"f":11,"ang":-90,"a":0.634,"b":0.701},{"f":13,"ang":-90,"a":0.701,"b":0.769},{"f":14,"ang":-180,"a":0.769,"b":0.836},{"f":15,"ang":-90,"a":0.836,"b":0.903},{"f":10,"ang":-90,"a":0.836,"b":0.903},{"f":21,"ang":-90,"a":0.903,"b":0.936},{"f":12,"ang":-90,"a":0.936,"b":0.97}],"folds":[[188.4,18.25,188.4,24.49],[188.4,36.49,188.4,39.74],[188.4,42.74,188.4,62.75],[133.8,62.75,133.8,42.74],[133.8,39.74,133.8,36.49],[133.8,24.49,133.8,18.25],[3,101.84,24.6,101.84],[81.2,101.84,102.8,101.84],[25.1,101.34,25.1,175.94],[80.7,101.34,80.7,175.94],[25.1,101.34,80.7,101.34],[24.6,78.74,81.2,78.74],[24.6,17.67,24.6,78.74],[81.2,17.67,81.2,78.74],[25.1,175.94,80.7,175.94],[3,187.44,24.6,187.44],[81.2,187.44,102.8,187.44],[25.1,175.94,25.1,187.95],[80.7,175.94,80.7,187.95],[25.1,187.95,80.7,187.95],[26.1,237.14,79.7,237.14],[24.6,210.54,24.6,236.28],[81.2,210.54,81.2,236.28],[24.6,210.54,81.2,210.54]],"slits":[[[24.6,78.74],[24.6,102.34]],[[81.2,78.74],[81.2,102.34]],[[24.6,186.94],[24.6,210.54]],[[81.2,186.94],[81.2,210.54]],[[23.1,175.01],[25.1,175.94]],[[82.7,175.01],[80.7,175.94]],[[25.1,175.94],[27.6,173.44]],[[80.7,175.94],[78.2,173.44]],[[24.6,101.34],[25.1,101.34]],[[81.2,101.34],[80.7,101.34]],[[24.6,187.95],[25.1,187.95]],[[81.2,187.95],[80.7,187.95]],[[133.8,24.49],[133.3,24.49],[133.14,24.52],[133,24.59],[132.9,24.7],[132.83,24.83],[132.8,24.99],[132.8,35.99],[132.83,36.15],[132.9,36.29],[133,36.39],[133.14,36.46],[133.3,36.49],[133.8,36.49]],[[133.8,39.74],[133.8,42.74]],[[188.4,24.49],[188.9,24.49],[189.06,24.52],[189.2,24.59],[189.3,24.7],[189.37,24.83],[189.4,24.99],[189.4,35.99],[189.37,36.15],[189.3,36.29],[189.2,36.39],[189.06,36.46],[188.9,36.49],[188.4,36.49]],[[188.4,39.74],[188.4,42.74]]],"dims":[["A",[3,264.14],[59.6,264.14],56.6],["B",[3,280.14],[25.6,280.14],22.6],["H",[223.4,5.2],[223.4,91.8],86.6]],"ref":56.6,"size":[206.4,244.9],"root":[52.9,126.54],"down":false,"upright":true,"mirror":false,"thin":0.01,"thickness":0.5,"slabUp":[14]};
  function buildTuckSmall(s, art) {
    return buildSheet(s, art, CFG_buildTuckSmall);
  }

  // ---------- Modèle gift-window (patron PDF) ----------
  const CFG_buildGiftWindow = {"faces":[[[3,77.75],[123.3,77.75],[123.3,256.75],[3,256.75]],[[3,77.75],[3,256.75],[-13,252.47],[-13,82.04]],[[123.3,77.75],[123.3,71.75],[126.3,68.75],[131.39,46.73],[132.26,44.43],[133.67,42.51],[135.53,41.03],[137.73,40.08],[140.16,39.75],[178.5,39.75],[179.5,74.25],[181.81,77.62]],[[123.3,77.75],[181.81,77.62],[182.26,77.89],[182.81,77.71],[182.73,256.73],[182.17,256.62],[123.3,256.75]],[[182.81,77.71],[183,17.25],[190.5,17.25],[190.97,17.59],[295.03,17.59],[295.5,17.25],[302.5,17.25],[303,77.25]],[[182.81,77.71],[303,77.25],[303.27,77.77],[303.13,256.87],[183,257.25],[182.73,256.73]],[[183,17.25],[183.5,11],[183.91,8.47],[185.04,6.27],[186.77,4.54],[188.97,3.41],[191.5,3],[294.5,3],[297.03,3.41],[299.23,4.54],[300.96,6.27],[302.09,8.47],[302.5,11],[302.5,17.25],[295.5,17.25],[295.03,17.59],[190.97,17.59],[190.5,17.25]],[[303.27,77.77],[303.83,77.88],[362.5,77.75],[362.5,256.75],[304.19,256.88],[303.74,256.61],[303.13,256.87]],[[303.83,77.88],[306.5,74.25],[307.5,39.75],[345.65,39.75],[348.08,40.08],[350.27,41.03],[352.13,42.51],[353.55,44.43],[354.42,46.73],[359.5,68.75],[362.5,71.75],[362.5,77.75]],[[362.5,262.75],[359.5,265.75],[354.42,287.77],[353.55,290.07],[352.13,291.99],[350.27,293.47],[348.08,294.42],[345.65,294.75],[307.5,294.75],[306.5,260.25],[304.19,256.88],[362.5,256.75]],[[303.13,256.87],[303,317.25],[295.5,317.25],[295.03,316.91],[295,316],[191,316],[190.97,316.91],[190.5,317.25],[183.5,317.25],[183,257.25]],[[303,317.25],[302.5,323.5],[302.09,326.03],[300.96,328.23],[299.23,329.96],[297.03,331.09],[294.5,331.5],[191.5,331.5],[188.97,331.09],[186.77,329.96],[185.04,328.23],[183.91,326.03],[183.5,323.5],[183.5,317.25],[190.5,317.25],[190.97,316.91],[191,316],[295,316],[295.03,316.91],[295.5,317.25]],[[182.17,256.62],[179.5,260.25],[178.5,294.75],[140.16,294.75],[137.73,294.42],[135.53,293.47],[133.67,291.99],[132.26,290.07],[131.39,287.77],[126.3,265.75],[123.3,262.75],[123.3,256.75]]],"tree":[{"f":0,"parent":-1,"inset":0},{"f":1,"parent":0,"hinge":[[3,77.75],[3,256.75]],"inset":2},{"f":3,"parent":0,"hinge":[[123.3,77.75],[123.3,256.75]],"inset":0},{"f":5,"parent":3,"hinge":[[182.81,77.71],[182.73,256.73]],"inset":0},{"f":7,"parent":5,"hinge":[[303.27,77.77],[303.13,256.87]],"inset":0},{"f":2,"parent":3,"hinge":[[123.3,77.75],[181.81,77.62]],"inset":1},{"f":12,"parent":3,"hinge":[[182.17,256.62],[123.3,256.75]],"inset":1},{"f":4,"parent":5,"hinge":[[182.81,77.71],[303,77.25]],"inset":0},{"f":10,"parent":5,"hinge":[[303.13,256.87],[183,257.25]],"inset":0},{"f":6,"parent":4,"hinge":[[190.97,17.59],[295.03,17.59]],"inset":1},{"f":11,"parent":10,"hinge":[[191,316],[295,316]],"inset":1},{"f":8,"parent":7,"hinge":[[303.83,77.88],[362.5,77.75]],"inset":1},{"f":9,"parent":7,"hinge":[[304.19,256.88],[362.5,256.75]],"inset":1}],"steps":[{"f":1,"ang":90,"a":0.03,"b":0.124},{"f":3,"ang":90,"a":0.124,"b":0.218},{"f":5,"ang":90,"a":0.218,"b":0.312},{"f":7,"ang":90,"a":0.312,"b":0.406},{"f":12,"ang":90,"a":0.406,"b":0.5},{"f":9,"ang":90,"a":0.406,"b":0.5},{"f":10,"ang":90,"a":0.5,"b":0.594},{"f":11,"ang":90,"a":0.594,"b":0.688},{"f":2,"ang":90,"a":0.688,"b":0.782},{"f":8,"ang":90,"a":0.688,"b":0.782},{"f":4,"ang":90,"a":0.782,"b":0.876},{"f":6,"ang":90,"a":0.876,"b":0.97}],"folds":[[3,77.75,3,256.75],[123,77.75,123,256.75],[123.3,77.75,181.93,77.75],[183,77.25,183,257.25],[181.93,256.75,123.3,256.75],[304.07,77.75,362.5,77.75],[362.5,256.75,304.07,256.75],[303,257.25,303,77.25],[303,77.25,183,77.25],[295,18,191,18],[183,257.25,303,257.25],[191,316.5,295,316.5]],"slits":[[[183.5,17.25],[190.5,17.25],[190.66,17.28],[190.8,17.35],[190.9,17.45],[190.97,17.59],[191,17.75],[191,18.5]],[[302.5,17.25],[295.5,17.25],[295.34,17.28],[295.21,17.35],[295.1,17.45],[295.03,17.59],[295,17.75],[295,18.5]],[[183.5,317.25],[190.5,317.25],[190.66,317.22],[190.8,317.15],[190.9,317.05],[190.97,316.91],[191,316.75],[191,316]],[[302.5,317.25],[295.5,317.25],[295.34,317.22],[295.21,317.15],[295.1,317.05],[295.03,316.91],[295,316.75],[295,316]],[[198,103.25],[198.31,101.35],[199.16,99.71],[200.46,98.41],[202.1,97.56],[204,97.25],[282,97.25],[283.9,97.56],[285.55,98.41],[286.84,99.71],[287.69,101.35],[288,103.25],[288,231.25],[287.69,233.15],[286.84,234.8],[285.55,236.09],[283.9,236.94],[282,237.25],[204,237.25],[202.1,236.94],[200.46,236.09],[199.16,234.8],[198.31,233.15],[198,231.25],[198,103.25]]],"dims":[["A",[-13,345.5],[107,345.5],120],["B",[-13,361.5],[47,361.5],60],["H",[376.5,3],[376.5,183],180]],"ref":120,"size":[375.5,328.5],"root":[63,167],"down":false,"upright":true,"mirror":false,"holes":true};
  function buildGiftWindow(s, art) {
    return buildSheet(s, art, CFG_buildGiftWindow);
  }

  // ---------- Modèle efco-rack (patron PDF) ----------
  const CFG_buildEfcoRack = {"faces":[[[367,1359],[365,1350],[669,1350],[667,1359]],[[367,1359],[667,1359],[667,1408.5],[608.5,1408.5],[605.5,1415],[550.5,1415],[547.5,1408.5],[486.5,1408.5],[483.5,1415],[428.5,1415],[425.5,1408.5],[367,1408.5]],[[365,1296],[365,1085],[669,1085],[669,1296]],[[365,1084],[364.9,1083.37],[364.62,1082.82],[365,937],[375,937],[375,927],[365,927],[365,776],[375,776],[375,766],[365,766],[365,615],[375,615],[375,605],[365,605],[365,454],[375,454],[375,444],[365,444],[365,280],[669,280],[669,444],[659,444],[659,454],[669,454],[669,605],[659,605],[659,615],[669,615],[669,766],[659,766],[659,776],[669,776],[669,927],[659,927],[659,937],[669,937],[669.39,1082.82],[669.1,1083.37],[669,1084],[669,1085],[365,1085]],[[364.62,1082.82],[364.18,1082.38],[363.63,1082.1],[363,1082],[362.37,1082.1],[361.82,1082.38],[157,1082],[157,1031],[224,1031],[224,924],[157,924],[157,870],[224,870],[224,763],[157,763],[157,709],[224,709],[224,602],[157,602],[157,548],[224,548],[224,441],[157,441],[157,387],[224,387],[224,333.5],[226.73,316.59],[234.32,301.9],[245.9,290.32],[260.59,282.73],[277.5,280],[365,280],[365,444],[355,444],[355,454],[365,454],[365,605],[355,605],[355,615],[365,615],[365,766],[355,766],[355,776],[365,776],[365,927],[355,927],[355,937],[365,937]],[[361.82,1082.38],[361.38,1082.82],[361.1,1083.37],[361,1084],[361,1234],[166,1234],[166,1142.5],[157,1142.5],[157,1082]],[[157,1082],[5,1082],[5,1034],[154,1034],[157,1031]],[[5,924],[5,873],[154,873],[157,870],[157,924]],[[5,763],[5,712],[154,712],[157,709],[157,763]],[[5,602],[5,551],[154,551],[157,548],[157,602]],[[5,441],[5,390],[154,390],[157,387],[157,441]],[[756.5,280],[773.41,282.73],[788.1,290.32],[799.68,301.9],[807.27,316.59],[810,333.5],[810,387],[877,387],[877,441],[810,441],[810,548],[877,548],[877,602],[810,602],[810,709],[877,709],[877,763],[810,763],[810,870],[877,870],[877,924],[810,924],[810,1031],[877,1031],[877,1082],[672.18,1082.38],[671.63,1082.1],[671,1082],[670.37,1082.1],[669.82,1082.38],[669.39,1082.82],[669,937],[679,937],[679,927],[669,927],[669,776],[679,776],[679,766],[669,766],[669,615],[679,615],[679,605],[669,605],[669,454],[679,454],[679,444],[669,444],[669,280]],[[877,387],[880,390],[1029,390],[1029,441],[877,441]],[[877,548],[880,551],[1029,551],[1029,602],[877,602]],[[877,709],[880,712],[1029,712],[1029,763],[877,763]],[[877,870],[880,873],[1029,873],[1029,924],[877,924]],[[877,1031],[880,1034],[1029,1034],[1029,1082],[877,1082]],[[877,1082],[877,1142.5],[868,1142.5],[868,1234],[673,1234],[673,1084],[672.9,1083.37],[672.62,1082.82],[672.18,1082.38]],[[1115,325.5],[1115,276],[1409,276],[1409,325.5],[1353.5,325.5],[1350.5,332],[1295.5,332],[1292.5,325.5],[1231.5,325.5],[1228.5,332],[1173.5,332],[1170.5,325.5]],[[1115,276],[1113,267],[1411,267],[1409,276]],[[1113,213],[1113,5],[1411,5],[1411,213]],[[1113,213],[1079,203.89],[1079,14.11],[1113,5]],[[1113,5],[1122.11,-29],[1401.89,-29],[1411,5]],[[1411,5],[1445,14.11],[1445,203.89],[1411,213]],[[1401.89,332],[1411,366],[1113,366],[1122.11,332]],[[1115,686.5],[1115,637],[1409,637],[1409,686.5],[1353.5,686.5],[1350.5,693],[1295.5,693],[1292.5,686.5],[1231.5,686.5],[1228.5,693],[1173.5,693],[1170.5,686.5]],[[1115,637],[1113,628],[1411,628],[1409,637]],[[1113,574],[1113,366],[1411,366],[1411,574]],[[1113,574],[1079,564.89],[1079,375.11],[1113,366]],[[1411,366],[1445,375.11],[1445,564.89],[1411,574]],[[1401.89,693],[1411,727],[1113,727],[1122.11,693]],[[1115,1047.5],[1115,998],[1409,998],[1409,1047.5],[1353.5,1047.5],[1350.5,1054],[1295.5,1054],[1292.5,1047.5],[1231.5,1047.5],[1228.5,1054],[1173.5,1054],[1170.5,1047.5]],[[1115,998],[1113,989],[1411,989],[1409,998]],[[1113,935],[1113,727],[1411,727],[1411,935]],[[1113,935],[1079,925.89],[1079,736.11],[1113,727]],[[1411,727],[1445,736.11],[1445,925.89],[1411,935]],[[1401.89,1054],[1411,1088],[1113,1088],[1122.11,1054]],[[1115,1408.5],[1115,1359],[1409,1359],[1409,1408.5],[1353.5,1408.5],[1350.5,1415],[1295.5,1415],[1292.5,1408.5],[1231.5,1408.5],[1228.5,1415],[1173.5,1415],[1170.5,1408.5]],[[1115,1359],[1113,1350],[1411,1350],[1409,1359]],[[1113,1296],[1113,1088],[1411,1088],[1411,1296]],[[1113,1296],[1079,1286.89],[1079,1097.11],[1113,1088]],[[1411,1088],[1445,1097.11],[1445,1286.89],[1411,1296]],[[355,444],[365,444],[365,454],[355,454]],[[375,444],[375,454],[365,454],[365,444]],[[659,444],[669,444],[669,454],[659,454]],[[679,444],[679,454],[669,454],[669,444]],[[355,605],[365,605],[365,615],[355,615]],[[375,605],[375,615],[365,615],[365,605]],[[659,605],[669,605],[669,615],[659,615]],[[679,605],[679,615],[669,615],[669,605]],[[355,766],[365,766],[365,776],[355,776]],[[375,766],[375,776],[365,776],[365,766]],[[659,766],[669,766],[669,776],[659,776]],[[679,766],[679,776],[669,776],[669,766]],[[355,927],[365,927],[365,937],[355,937]],[[375,927],[375,937],[365,937],[365,927]],[[659,927],[669,927],[669,937],[659,937]],[[679,927],[679,937],[669,937],[669,927]],[[1113,267],[1113,213],[1411,213],[1411,267]],[[1113,628],[1113,574],[1411,574],[1411,628]],[[1113,989],[1113,935],[1411,935],[1411,989]],[[1113,1350],[1113,1296],[1411,1296],[1411,1350]],[[365,1350],[365,1296],[669,1296],[669,1350]]],"tree":[{"f":3,"parent":-1,"inset":0},{"f":11,"parent":3,"hinge":[[669,280],[669.39,1082.82]],"inset":0},{"f":44,"parent":3,"hinge":[[659,444],[659,454]],"inset":0},{"f":48,"parent":3,"hinge":[[659,605],[659,615]],"inset":0},{"f":52,"parent":3,"hinge":[[659,766],[659,776]],"inset":0},{"f":56,"parent":3,"hinge":[[659,927],[659,937]],"inset":0},{"f":2,"parent":3,"hinge":[[669,1085],[365,1085]],"inset":0},{"f":4,"parent":3,"hinge":[[364.62,1082.82],[365,280]],"inset":0},{"f":55,"parent":3,"hinge":[[375,927],[375,937]],"inset":0},{"f":51,"parent":3,"hinge":[[375,766],[375,776]],"inset":0},{"f":47,"parent":3,"hinge":[[375,605],[375,615]],"inset":0},{"f":43,"parent":3,"hinge":[[375,444],[375,454]],"inset":0},{"f":12,"parent":11,"hinge":[[877,387],[877,441]],"inset":1},{"f":13,"parent":11,"hinge":[[877,548],[877,602]],"inset":1},{"f":14,"parent":11,"hinge":[[877,709],[877,763]],"inset":1},{"f":15,"parent":11,"hinge":[[877,870],[877,924]],"inset":1},{"f":16,"parent":11,"hinge":[[877,1031],[877,1082]],"inset":1},{"f":57,"parent":11,"hinge":[[679,927],[679,937]],"inset":1},{"f":53,"parent":11,"hinge":[[679,766],[679,776]],"inset":1},{"f":49,"parent":11,"hinge":[[679,605],[679,615]],"inset":1},{"f":45,"parent":11,"hinge":[[679,444],[679,454]],"inset":1},{"f":17,"parent":11,"hinge":[[877,1082],[672.18,1082.38]],"inset":1},{"f":62,"parent":2,"hinge":[[365,1296],[669,1296]],"inset":0},{"f":0,"parent":62,"hinge":[[365,1350],[669,1350]],"inset":1},{"f":42,"parent":4,"hinge":[[355,444],[355,454]],"inset":1},{"f":46,"parent":4,"hinge":[[355,605],[355,615]],"inset":1},{"f":50,"parent":4,"hinge":[[355,766],[355,776]],"inset":1},{"f":54,"parent":4,"hinge":[[355,927],[355,937]],"inset":1},{"f":6,"parent":4,"hinge":[[157,1082],[157,1031]],"inset":1},{"f":7,"parent":4,"hinge":[[157,870],[157,924]],"inset":1},{"f":8,"parent":4,"hinge":[[157,709],[157,763]],"inset":1},{"f":9,"parent":4,"hinge":[[157,548],[157,602]],"inset":1},{"f":10,"parent":4,"hinge":[[157,387],[157,441]],"inset":1},{"f":5,"parent":4,"hinge":[[361.82,1082.38],[157,1082]],"inset":1},{"f":1,"parent":0,"hinge":[[367,1359],[667,1359]],"inset":2},{"f":33,"parent":-1,"inset":0,"part":null,"at":[1262,858]},{"f":30,"parent":33,"hinge":[[1113,727],[1411,727]],"inset":0},{"f":35,"parent":33,"hinge":[[1411,727],[1411,935]],"inset":0},{"f":34,"parent":33,"hinge":[[1113,935],[1113,727]],"inset":0},{"f":60,"parent":33,"hinge":[[1113,935],[1411,935]],"inset":0},{"f":32,"parent":60,"hinge":[[1113,989],[1411,989]],"inset":0},{"f":31,"parent":32,"hinge":[[1115,998],[1409,998]],"inset":1},{"f":39,"parent":-1,"inset":0,"part":null,"at":[1262,1219]},{"f":36,"parent":39,"hinge":[[1113,1088],[1411,1088]],"inset":0},{"f":41,"parent":39,"hinge":[[1411,1088],[1411,1296]],"inset":0},{"f":40,"parent":39,"hinge":[[1113,1296],[1113,1088]],"inset":0},{"f":61,"parent":39,"hinge":[[1113,1296],[1411,1296]],"inset":0},{"f":38,"parent":61,"hinge":[[1113,1350],[1411,1350]],"inset":0},{"f":37,"parent":38,"hinge":[[1115,1359],[1409,1359]],"inset":1},{"f":20,"parent":-1,"inset":0,"part":null,"at":[1262,136]},{"f":22,"parent":20,"hinge":[[1113,5],[1411,5]],"inset":0},{"f":23,"parent":20,"hinge":[[1411,5],[1411,213]],"inset":0},{"f":21,"parent":20,"hinge":[[1113,213],[1113,5]],"inset":0},{"f":58,"parent":20,"hinge":[[1113,213],[1411,213]],"inset":0},{"f":19,"parent":58,"hinge":[[1113,267],[1411,267]],"inset":0},{"f":18,"parent":19,"hinge":[[1115,276],[1409,276]],"inset":1},{"f":27,"parent":-1,"inset":0,"part":null,"at":[1262,497]},{"f":24,"parent":27,"hinge":[[1113,366],[1411,366]],"inset":0},{"f":29,"parent":27,"hinge":[[1411,366],[1411,574]],"inset":0},{"f":28,"parent":27,"hinge":[[1113,574],[1113,366]],"inset":0},{"f":59,"parent":27,"hinge":[[1113,574],[1411,574]],"inset":0},{"f":26,"parent":59,"hinge":[[1113,628],[1411,628]],"inset":0},{"f":25,"parent":26,"hinge":[[1115,637],[1409,637]],"inset":1}],"steps":[{"f":2,"ang":90,"a":0.03,"b":0.134},{"f":5,"ang":90,"a":0.03,"b":0.134},{"f":17,"ang":90,"a":0.03,"b":0.134},{"f":20,"ang":-90,"a":0.134,"b":0.239},{"f":27,"ang":-90,"a":0.134,"b":0.239},{"f":33,"ang":-90,"a":0.134,"b":0.239},{"f":39,"ang":-90,"a":0.134,"b":0.239},{"f":21,"ang":90,"a":0.239,"b":0.343},{"f":23,"ang":90,"a":0.239,"b":0.343},{"f":28,"ang":90,"a":0.239,"b":0.343},{"f":29,"ang":90,"a":0.239,"b":0.343},{"f":34,"ang":90,"a":0.239,"b":0.343},{"f":35,"ang":90,"a":0.239,"b":0.343},{"f":40,"ang":90,"a":0.239,"b":0.343},{"f":41,"ang":90,"a":0.239,"b":0.343},{"f":22,"ang":90,"a":0.239,"b":0.343},{"f":24,"ang":90,"a":0.239,"b":0.343},{"f":30,"ang":90,"a":0.239,"b":0.343},{"f":36,"ang":90,"a":0.239,"b":0.343},{"f":20,"move":[-745,313,131],"a":0.343,"b":0.448},{"f":27,"move":[-745,113,131],"a":0.343,"b":0.448},{"f":33,"move":[-745,-87,131],"a":0.343,"b":0.448},{"f":39,"move":[-745,-287,131],"a":0.343,"b":0.448},{"f":4,"ang":90,"a":0.448,"b":0.552},{"f":11,"ang":90,"a":0.448,"b":0.552},{"f":43,"ang":90,"a":0.448,"b":0.552},{"f":47,"ang":90,"a":0.448,"b":0.552},{"f":51,"ang":90,"a":0.448,"b":0.552},{"f":55,"ang":90,"a":0.448,"b":0.552},{"f":44,"ang":90,"a":0.448,"b":0.552},{"f":48,"ang":90,"a":0.448,"b":0.552},{"f":52,"ang":90,"a":0.448,"b":0.552},{"f":56,"ang":90,"a":0.448,"b":0.552},{"f":6,"ang":90,"a":0.552,"b":0.657},{"f":7,"ang":90,"a":0.552,"b":0.657},{"f":8,"ang":90,"a":0.552,"b":0.657},{"f":9,"ang":90,"a":0.552,"b":0.657},{"f":10,"ang":90,"a":0.552,"b":0.657},{"f":12,"ang":90,"a":0.552,"b":0.657},{"f":13,"ang":90,"a":0.552,"b":0.657},{"f":14,"ang":90,"a":0.552,"b":0.657},{"f":15,"ang":90,"a":0.552,"b":0.657},{"f":16,"ang":90,"a":0.552,"b":0.657},{"f":42,"ang":90,"a":0.552,"b":0.657},{"f":46,"ang":90,"a":0.552,"b":0.657},{"f":50,"ang":90,"a":0.552,"b":0.657},{"f":54,"ang":90,"a":0.552,"b":0.657},{"f":45,"ang":90,"a":0.552,"b":0.657},{"f":49,"ang":90,"a":0.552,"b":0.657},{"f":53,"ang":90,"a":0.552,"b":0.657},{"f":57,"ang":90,"a":0.552,"b":0.657},{"f":58,"ang":90,"a":0.657,"b":0.761},{"f":59,"ang":90,"a":0.657,"b":0.761},{"f":60,"ang":90,"a":0.657,"b":0.761},{"f":61,"ang":90,"a":0.657,"b":0.761},{"f":62,"ang":90,"a":0.657,"b":0.761},{"f":19,"ang":90,"a":0.761,"b":0.866},{"f":26,"ang":90,"a":0.761,"b":0.866},{"f":32,"ang":90,"a":0.761,"b":0.866},{"f":38,"ang":90,"a":0.761,"b":0.866},{"f":0,"ang":90,"a":0.761,"b":0.866},{"f":18,"ang":90,"a":0.866,"b":0.97},{"f":25,"ang":90,"a":0.866,"b":0.97},{"f":31,"ang":90,"a":0.866,"b":0.97},{"f":37,"ang":90,"a":0.866,"b":0.97},{"f":1,"ang":90,"a":0.866,"b":0.97}],"folds":[[669,280,669,444],[659,444,659,454],[659,605,659,615],[659,766,659,776],[659,927,659,937],[669,1085,365,1085],[365,1084,365,937],[375,937,375,927],[365,927,365,776],[375,776,375,766],[365,766,365,615],[375,615,375,605],[365,605,365,454],[375,454,375,444],[365,444,365,280],[355,444,355,454],[355,605,355,615],[355,766,355,776],[355,927,355,937],[157,1082,157,1031],[157,924,157,870],[157,763,157,709],[157,602,157,548],[157,441,157,387],[877,387,877,441],[877,548,877,602],[877,709,877,763],[877,870,877,924],[877,1031,877,1082],[669,1084,669,937],[679,937,679,927],[669,927,669,776],[679,776,679,766],[669,766,669,615],[679,615,679,605],[669,605,669,454],[679,454,679,444],[157,1082,363,1082],[671,1082,877,1082],[669,1296,608.5,1296],[547.5,1296,486.5,1296],[425.5,1296,365,1296],[669,1350,365,1350],[667,1359,367,1359],[365,444,365,454],[669,444,669,454],[1113,5,1411,5],[1411,5,1411,213],[1411,213,1353.5,213],[1292.5,213,1231.5,213],[1170.5,213,1113,213],[1113,213,1113,5],[1411,267,1113,267],[1409,276,1115,276],[365,605,365,615],[669,605,669,615],[1113,366,1411,366],[1411,366,1411,574],[1411,574,1353.5,574],[1292.5,574,1231.5,574],[1170.5,574,1113,574],[1113,574,1113,366],[1411,628,1113,628],[1409,637,1115,637],[365,766,365,776],[669,766,669,776],[1113,727,1411,727],[1411,727,1411,935],[1411,935,1353.5,935],[1292.5,935,1231.5,935],[1170.5,935,1113,935],[1113,935,1113,727],[1411,989,1113,989],[1409,998,1115,998],[365,927,365,937],[669,927,669,937],[1113,1088,1411,1088],[1411,1088,1411,1296],[1411,1296,1353.5,1296],[1292.5,1296,1231.5,1296],[1170.5,1296,1113,1296],[1113,1296,1113,1088],[1411,1350,1113,1350],[1409,1359,1115,1359],[365,280,365,441],[365,280,365,441],[365,280,365,441],[365,280,365,441]],"slits":[[[355,444],[375,444]],[[355,454],[375,454]],[[659,444],[679,444]],[[659,454],[679,454]],[[355,605],[375,605]],[[355,615],[375,615]],[[659,605],[679,605]],[[659,615],[679,615]],[[355,766],[375,766]],[[355,776],[375,776]],[[659,766],[679,766]],[[659,776],[679,776]],[[355,927],[375,927]],[[355,937],[375,937]],[[659,927],[679,927]],[[659,937],[679,937]],[[425.5,1295.95],[486.5,1295.95],[486.5,1287],[425.5,1287],[425.5,1295.95]],[[547.5,1295.95],[608.5,1295.95],[608.5,1287],[547.5,1287],[547.5,1295.95]],[[1170.5,212.95],[1231.5,212.95],[1231.5,204],[1170.5,204],[1170.5,212.95]],[[1292.5,212.95],[1353.5,212.95],[1353.5,204],[1292.5,204],[1292.5,212.95]],[[1170.5,573.95],[1231.5,573.95],[1231.5,565],[1170.5,565],[1170.5,573.95]],[[1292.5,573.95],[1353.5,573.95],[1353.5,565],[1292.5,565],[1292.5,573.95]],[[1170.5,934.95],[1231.5,934.95],[1231.5,926],[1170.5,926],[1170.5,934.95]],[[1292.5,934.95],[1353.5,934.95],[1353.5,926],[1292.5,926],[1292.5,934.95]],[[1170.5,1295.95],[1231.5,1295.95],[1231.5,1287],[1170.5,1287],[1170.5,1295.95]],[[1292.5,1295.95],[1353.5,1295.95],[1353.5,1287],[1292.5,1287],[1292.5,1295.95]]],"dims":[["A",[5,1429],[309,1429],304],["B",[5,1445],[216,1445],211],["H",[1459,-29],[1459,776],805]],"ref":304,"size":[1440,1444],"root":[517,745.87],"down":false,"upright":false,"mirror":false,"holes":"inside","thickness":2,"thin":0.02,"slabUp":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62]};
  function buildEfcoRack(s, art) {
    return buildSheet(s, art, CFG_buildEfcoRack);
  }

  // ---------- Modèle pizza-box (patron PDF) ----------
  const CFG_buildPizzaBox = {"faces":[[[51.25,53.5],[51.25,8.75],[95,8.75],[96.5,5],[135.5,5],[137,8.75],[181,8.75],[182.5,5],[221.5,5],[223,8.75],[266.75,8.75],[266.75,53.5],[168.8,53.5],[168.49,52.34],[167.07,49.6],[164.9,47.43],[162.16,46.01],[159,45.5],[155.84,46.01],[153.1,47.43],[150.93,49.6],[149.51,52.34],[149.2,53.5]],[[51.25,53.5],[149.2,53.5],[149,55.5],[149.2,57.5],[50.5,57.5]],[[266.75,53.5],[267.5,57.5],[168.8,57.5],[169,55.5],[168.8,53.5]],[[268.25,57.5],[273.25,19],[313,19],[313,106],[267.5,106],[268.25,104.5]],[[267.5,57.5],[267.5,104.5],[222.68,104.89],[222.13,104.6],[221.5,104.5],[182.5,104.5],[181.87,104.6],[181.32,104.89],[136.68,104.89],[136.13,104.6],[135.5,104.5],[96.5,104.5],[95.87,104.6],[95.32,104.89],[50.5,104.5],[50.5,57.5],[149.2,57.5],[149.51,58.66],[150.93,61.4],[153.1,63.57],[155.84,64.99],[159,65.5],[162.16,64.99],[164.9,63.57],[167.07,61.4],[168.49,58.66],[168.8,57.5]],[[313,106],[313,318],[267.5,318],[267.5,106]],[[313,318],[313,366.5],[268.25,366.5],[268.25,319.5],[267.5,318]],[[267.5,366.3],[266,368],[266,581.5],[166.5,581.5],[166.12,583.87],[165.05,585.93],[163.43,587.55],[161.37,588.62],[159,589],[156.63,588.62],[154.57,587.55],[152.95,585.93],[151.88,583.87],[151.5,581.5],[52,581.5],[52,368],[50.5,366.3]],[[267.5,366.5],[50.5,366.5],[50.5,319.5],[94.5,319.5],[95,318],[137,318],[137.5,319.5],[180.5,319.5],[181,318],[223,318],[223.5,319.5],[267.5,319.5]],[[266,368],[301.63,380.97],[304.93,382.66],[307.67,385.05],[309.73,388],[311.04,391.39],[311.5,395.07],[311.5,554.44],[311.04,558.12],[309.73,561.5],[307.67,564.46],[304.93,566.84],[301.63,568.53],[266,581.5]],[[266,581.5],[253.03,617.13],[251.34,620.43],[248.95,623.17],[246,625.23],[242.62,626.54],[238.94,627],[79.06,627],[75.38,626.54],[72,625.23],[69.05,623.17],[66.66,620.43],[64.97,617.13],[52,581.5],[151.5,581.5],[151.88,583.87],[152.95,585.93],[154.57,587.55],[156.63,588.62],[159,589],[161.37,588.62],[163.43,587.55],[165.05,585.93],[166.12,583.87],[166.5,581.5]],[[52,581.5],[16.37,568.53],[13.07,566.84],[10.33,564.46],[8.27,561.5],[6.96,558.12],[6.5,554.44],[6.5,395.07],[6.96,391.39],[8.27,388],[10.33,385.05],[13.07,382.66],[16.37,380.97],[52,368]],[[49.75,366.5],[5,366.5],[5,318],[50.5,318],[49.75,319.5]],[[5,106],[5,19],[44.75,19],[49.75,57.5],[49.75,104.5],[50.5,106]],[[5,106],[50.5,106],[50.5,318],[5,318]],[[50.5,106],[50.5,104.5],[95.32,104.89],[94.88,105.32],[94.6,105.87],[94.5,106.5],[94.6,107.13],[94.88,107.68],[95.32,108.11],[95.87,108.4],[96.5,108.5],[135.5,108.5],[136.13,108.4],[136.68,108.11],[137.11,107.68],[137.4,107.13],[137.5,106.5],[137.4,105.87],[137.11,105.32],[136.68,104.89],[181.32,104.89],[180.88,105.32],[180.6,105.87],[180.5,106.5],[180.6,107.13],[180.88,107.68],[181.32,108.11],[181.87,108.4],[182.5,108.5],[221.5,108.5],[222.13,108.4],[222.68,108.11],[223.11,107.68],[223.4,107.13],[223.5,106.5],[223.4,105.87],[223.11,105.32],[222.68,104.89],[267.5,104.5],[267.5,106],[267.5,318],[267.5,319.5],[223.5,319.5],[223,318],[181,318],[180.5,319.5],[137.5,319.5],[137,318],[95,318],[94.5,319.5],[50.5,319.5],[50.5,318]]],"tree":[{"f":15,"parent":-1,"inset":0},{"f":4,"parent":15,"hinge":[[267.5,104.5],[50.5,104.5]],"inset":0},{"f":5,"parent":15,"hinge":[[267.5,106],[267.5,318]],"inset":0},{"f":8,"parent":15,"hinge":[[267.5,319.5],[50.5,319.5]],"inset":0},{"f":14,"parent":15,"hinge":[[50.5,106],[50.5,318]],"inset":0},{"f":1,"parent":4,"hinge":[[50.5,57.5],[149.2,57.5]],"inset":1},{"f":2,"parent":4,"hinge":[[267.5,57.5],[168.8,57.5]],"inset":1},{"f":6,"parent":5,"hinge":[[313,318],[267.5,318]],"inset":1},{"f":3,"parent":5,"hinge":[[313,106],[267.5,106]],"inset":1},{"f":7,"parent":8,"hinge":[[267.5,366.5],[50.5,366.5]],"inset":1},{"f":13,"parent":14,"hinge":[[5,106],[50.5,106]],"inset":1},{"f":12,"parent":14,"hinge":[[50.5,318],[5,318]],"inset":1},{"f":0,"parent":1,"hinge":[[51.25,53.5],[149.2,53.5]],"inset":2},{"f":9,"parent":7,"hinge":[[266,368],[266,581.5]],"inset":2},{"f":10,"parent":7,"hinge":[[266,581.5],[52,581.5]],"inset":2},{"f":11,"parent":7,"hinge":[[52,581.5],[52,368]],"inset":2}],"steps":[{"f":13,"ang":90,"a":0.03,"b":0.147},{"f":12,"ang":90,"a":0.03,"b":0.147},{"f":3,"ang":90,"a":0.03,"b":0.147},{"f":6,"ang":90,"a":0.03,"b":0.147},{"f":14,"ang":90,"a":0.147,"b":0.265},{"f":5,"ang":90,"a":0.147,"b":0.265},{"f":4,"ang":90,"a":0.265,"b":0.382},{"f":1,"ang":90,"a":0.382,"b":0.5},{"f":2,"ang":90,"a":0.382,"b":0.5},{"f":0,"ang":90,"a":0.5,"b":0.617},{"f":9,"ang":90,"a":0.617,"b":0.735},{"f":10,"ang":90,"a":0.617,"b":0.735},{"f":11,"ang":90,"a":0.617,"b":0.735},{"f":8,"ang":90,"a":0.735,"b":0.853},{"f":7,"ang":90,"a":0.853,"b":0.97}],"folds":[[266.75,53.5,168.8,53.5],[149.2,53.5,51.25,53.5],[267.5,106,267.5,318],[50.5,318,50.5,106],[267.5,366.5,50.5,366.5],[266,368,266,581.5],[266,581.5,166.5,581.5],[151.5,581.5,52,581.5],[52,581.5,52,368],[5,106,50.5,106],[50.5,318,5,318],[313,318,267.5,318],[267.5,106,313,106],[149.2,57.5,50.5,57.5],[267.5,57.5,168.8,57.5],[267.5,104.5,221.5,104.5],[182.5,104.5,135.5,104.5],[96.5,104.5,50.5,104.5],[267.5,319.5,223.5,319.5],[180.5,319.5,137.5,319.5],[94.5,319.5,50.5,319.5]],"slits":[[[50.5,106],[49.75,104.5],[49.75,57.5]],[[267.5,106],[268.25,104.5],[268.25,57.5]],[[50.5,318],[49.75,319.5],[49.75,366.5]],[[267.5,318],[268.25,319.5],[268.25,366.5]],[[151.5,581.5],[151.88,583.87],[152.95,585.93],[154.57,587.55],[156.63,588.62],[159,589],[161.37,588.62],[163.43,587.55],[165.05,585.93],[166.12,583.87],[166.5,581.5]],[[149,55.5],[149.51,58.66],[150.93,61.4],[153.1,63.57],[155.84,64.99],[159,65.5],[162.16,64.99],[164.9,63.57],[167.07,61.4],[168.49,58.66],[169,55.5],[168.49,52.34],[167.07,49.6],[164.9,47.43],[162.16,46.01],[159,45.5],[155.84,46.01],[153.1,47.43],[150.93,49.6],[149.51,52.34],[149,55.5]],[[108.5,343.5],[108.88,341.13],[109.95,339.07],[111.57,337.45],[113.63,336.38],[116,336],[118.37,336.38],[120.43,337.45],[122.05,339.07],[123.12,341.13],[123.5,343.5],[123.12,345.87],[122.05,347.93],[120.43,349.55],[118.37,350.62],[116,351],[113.63,350.62],[111.57,349.55],[109.95,347.93],[108.88,345.87],[108.5,343.5]],[[194.5,343.5],[194.88,341.13],[195.95,339.07],[197.57,337.45],[199.63,336.38],[202,336],[204.37,336.38],[206.43,337.45],[208.05,339.07],[209.12,341.13],[209.5,343.5],[209.12,345.87],[208.05,347.93],[206.43,349.55],[204.37,350.62],[202,351],[199.63,350.62],[197.57,349.55],[195.95,347.93],[194.88,345.87],[194.5,343.5]],[[94.5,319.5],[95,318],[137,318],[137.5,319.5]],[[180.5,319.5],[181,318],[223,318],[223.5,319.5]],[[182.5,104.5],[181.87,104.6],[181.32,104.89],[180.88,105.32],[180.6,105.87],[180.5,106.5],[180.6,107.13],[180.88,107.68],[181.32,108.11],[181.87,108.4],[182.5,108.5],[221.5,108.5],[222.13,108.4],[222.68,108.11],[223.11,107.68],[223.4,107.13],[223.5,106.5],[223.4,105.87],[223.11,105.32],[222.68,104.89],[222.13,104.6],[221.5,104.5],[182.5,104.5]],[[96.5,104.5],[95.87,104.6],[95.32,104.89],[94.88,105.32],[94.6,105.87],[94.5,106.5],[94.6,107.13],[94.88,107.68],[95.32,108.11],[95.87,108.4],[96.5,108.5],[135.5,108.5],[136.13,108.4],[136.68,108.11],[137.11,107.68],[137.4,107.13],[137.5,106.5],[137.4,105.87],[137.11,105.32],[136.68,104.89],[136.13,104.6],[135.5,104.5],[96.5,104.5]]],"dims":[["A",[5,636],[220,636],215],["B",[5,652],[222,652],217],["H",[327,5],[327,52],47]],"ref":215,"size":[308,617],"root":[159,155.68],"down":false,"upright":false,"mirror":false,"thickness":1.5,"thin":0.02,"slabUp":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],"slabOuter":true,"slabGrow":[{"f":5,"axis":0,"gt":300,"d":-0.9},{"f":14,"axis":0,"lt":20,"d":0.9}],"grow":[{"f":5,"axis":1,"gt":300,"d":1.5},{"f":5,"axis":1,"lt":110,"d":-1.5},{"f":14,"axis":1,"gt":300,"d":1.5},{"f":14,"axis":1,"lt":110,"d":-1.5},{"f":0,"axis":1,"lt":12,"d":1.5}],"preciseGround":true,"holes":"inside","turn":[159,212],"turnTo":3.141593};
  function buildPizzaBox(s, art) {
    return buildSheet(s, art, CFG_buildPizzaBox);
  }

  // ---------- Modèle display-pack (patron PDF) ----------
  const CFG_buildDisplayPack = {"faces":[[[155,405],[153.5,403.5],[5,403.5],[5,358],[153.5,358],[155,356.5]],[[155,405],[155,356.5],[242.46,136.53],[248.23,125.94],[256.19,117.21],[265.9,110.62],[276.96,106.45],[288.93,105],[355,105],[355,256.5],[356,257.5],[356,407.5],[306,407.5],[306,405]],[[155,405],[306,405],[306,407.5],[356,407.5],[356,505],[268.25,505],[264.3,504.36],[260.87,502.59],[258.16,499.89],[256.39,496.45],[255.75,492.5],[255.75,480.75],[255.44,480.15],[254.76,480.04],[254.29,480.51],[254.25,555],[155,555],[155,505],[157.5,505],[157.5,455],[155,455]],[[355,55],[357.55,39.2],[364.65,25.47],[375.47,14.65],[389.2,7.55],[405,5],[605,5],[620.81,7.55],[634.53,14.65],[645.35,25.47],[652.45,39.2],[655,55],[655,256.5],[355,256.5]],[[655,105],[721.07,105],[733.04,106.45],[744.1,110.62],[753.81,117.21],[761.76,125.94],[767.53,136.53],[855,356.5],[855,405],[704,405],[704,407.5],[654,407.5],[654,257.5],[655,256.5]],[[855,356.5],[856.5,358],[1005,358],[1005,403.5],[856.5,403.5],[855,405]],[[855,405],[855,455],[852.5,455],[852.5,505],[855,505],[855,555],[755.75,555],[755.75,480.75],[755.44,480.15],[754.76,480.04],[754.29,480.51],[754.25,492.5],[753.61,496.45],[751.84,499.89],[749.13,502.59],[745.7,504.36],[741.75,505],[654,505],[654,407.5],[704,407.5],[704,405]],[[654,608],[356,608],[356,504],[431,504],[431,506.5],[579,506.5],[579,504],[654,504]],[[654,709],[605,709],[603.5,712.5],[556.5,712.5],[555,709],[455,709],[453.5,712.5],[406.5,712.5],[405,709],[356,709],[356,661.5],[654,661.5]],[[355,256.5],[655,256.5],[654,257.5],[654,356.5],[356,356.5],[356,257.5]],[[356,504],[356,356.5],[654,356.5],[654,504],[579,504],[579,506.5],[431,506.5],[431,504]],[[356,658],[654,658],[654,661.5],[356,661.5]],[[654,658],[356,658],[356,608],[654,608]]],"tree":[{"f":3,"parent":-1,"inset":0},{"f":9,"parent":3,"hinge":[[355,256.5],[655,256.5]],"inset":0},{"f":1,"parent":3,"hinge":[[355,105],[355,256.5]],"inset":0},{"f":4,"parent":3,"hinge":[[655,105],[655,256.5]],"inset":0},{"f":10,"parent":9,"hinge":[[654,356.5],[356,356.5]],"inset":1},{"f":0,"parent":1,"hinge":[[155,405],[155,356.5]],"inset":1},{"f":2,"parent":1,"hinge":[[155,405],[306,405]],"inset":1},{"f":5,"parent":4,"hinge":[[855,356.5],[855,405]],"inset":1},{"f":6,"parent":4,"hinge":[[855,405],[704,405]],"inset":1},{"f":7,"parent":10,"hinge":[[431,506.5],[579,506.5]],"inset":2},{"f":12,"parent":7,"hinge":[[654,608],[356,608]],"inset":0},{"f":11,"parent":12,"hinge":[[356,658],[654,658]],"inset":3},{"f":8,"parent":11,"hinge":[[356,661.5],[654,661.5]],"inset":4}],"steps":[{"f":9,"ang":90,"a":0.03,"b":0.147},{"f":10,"ang":-90,"a":0.147,"b":0.265},{"f":7,"ang":90,"a":0.265,"b":0.382},{"f":2,"ang":90,"a":0.382,"b":0.5},{"f":6,"ang":90,"a":0.382,"b":0.5},{"f":0,"ang":90,"a":0.5,"b":0.617},{"f":5,"ang":90,"a":0.5,"b":0.617},{"f":1,"ang":90,"a":0.617,"b":0.735},{"f":4,"ang":90,"a":0.617,"b":0.735},{"f":12,"ang":90,"a":0.735,"b":0.853},{"f":11,"ang":90,"a":0.853,"b":0.903},{"f":8,"ang":90,"a":0.903,"b":0.97}],"folds":[[654,356.5,356,356.5],[655,256.5,355,256.5],[431,506.5,579,506.5],[654,608,605,608],[555,608,455,608],[405,608,356,608],[356,658,654,658],[356,661.5,654,661.5],[355,105,355,256.5],[655,256.5,655,105],[155,356.5,155,405],[855,405,855,356.5],[155,405,306,405],[704,405,855,405]],"slits":[[[355,256.5],[356,257.5],[356,505]],[[655,256.5],[654,257.5],[654,505]],[[356,504],[431,504],[431,506.5]],[[654,504],[579,504],[579,506.5]],[[356,407.5],[306,407.5],[306,405]],[[654,407.5],[704,407.5],[704,405]],[[405,607.9],[455,607.9],[455,604],[405,604],[405,607.9]],[[555,607.9],[605,607.9],[605,604],[555,604],[555,607.9]]],"dims":[["A",[5,726.5],[305,726.5],300],["B",[5,742.5],[205,742.5],200],["H",[1019,5],[1019,305],300]],"ref":300,"size":[1000,707.5],"root":[505,57.62],"down":false,"upright":false,"mirror":false,"holes":true,"joins":[[654,608,356,608]],"thin":0.02,"thickness":2,"slabUp":[12,7,10,9,0,2,1,5,6,4,3]};
  function buildDisplayPack(s, art) {
    return buildSheet(s, art, CFG_buildDisplayPack);
  }

  // ---------- Modèle hinged-rigid (patron PDF) ----------
  const CFG_buildHingedRigid = {"faces":[[[23,127],[123,127],[123,331],[23,331]],[[23,128],[23,330],[3,326.47],[3,131.53]],[[23,108],[105,26],[121,26],[123,25],[123,127],[23,127]],[[153.85,3],[207.71,3],[247,42.29],[247,98.01],[227,126.57],[226,128],[227,128.17],[227,329.82],[226,330],[227,331.43],[247,359.99],[247,415.71],[207.71,455],[153.85,455],[125.29,435],[123,433],[123,25],[125.29,23]],[[247,131.7],[247,326.29],[227,329.82],[227,128.17]],[[121,432],[105,432],[23,350],[23,331],[123,331],[123,433]],[[125,127],[125,25],[225,25],[225,127]],[[125,127],[225,127],[225,331],[125,331]],[[225,331],[225,433],[125,433],[125,331]]],"tree":[{"f":3,"parent":-1,"inset":0},{"f":2,"parent":3,"hinge":[[123,127],[123,25]],"inset":0},{"f":5,"parent":3,"hinge":[[123,433],[123,331]],"inset":0},{"f":0,"parent":3,"hinge":[[123,127],[123,331]],"inset":0},{"f":4,"parent":3,"hinge":[[227,128.17],[227,329.82]],"inset":0},{"f":1,"parent":0,"hinge":[[23,128],[23,330]],"inset":1},{"f":7,"parent":-1,"inset":0,"part":null,"at":[175,229]},{"f":6,"parent":7,"hinge":[[125,127],[225,127]],"inset":0},{"f":8,"parent":7,"hinge":[[225,331],[125,331]],"inset":0}],"steps":[{"f":0,"ang":90,"a":0.03,"b":0.426},{"f":2,"ang":90,"a":0.03,"b":0.426},{"f":5,"ang":90,"a":0.03,"b":0.426},{"f":1,"ang":90,"a":0.39,"b":0.786},{"f":4,"ang":90,"a":0.03,"b":0.426},{"f":6,"ang":90,"a":0.03,"b":0.426},{"f":8,"ang":90,"a":0.03,"b":0.426}],"folds":[[125,127,225,127],[225,127,225,331],[225,331,125,331],[125,331,125,127],[125,25,225,25],[225,25,225,127],[125,127,125,25],[225,331,225,433],[225,433,125,433],[125,433,125,331],[125.29,23,225,23],[227,25,227,126.57],[123,127,123,25],[225,435,125.29,435],[227,331.43,227,433],[123,433,123,331],[123,331,123,127],[23,127,123,127],[123,331,23,331],[23,330,23,128],[227,128.17,227,329.82]],"slits":[],"dims":[["A",[3,469],[257,469],254],["B",[3,485],[203,485],200],["H",[261,3],[261,103],100]],"ref":254,"size":[244,452],"root":[198.21,229],"down":false,"upright":false,"mirror":false};
  function buildHingedRigid(s, art) {
    return buildSheet(s, art, CFG_buildHingedRigid);
  }

  // ---------- Modèle shipping-box (patron PDF) ----------
  const CFG_buildShippingBox = {"faces":[[[50,390.5],[5,378.44],[5,196.56],[50,184.5]],[[50,390.5],[50,184.5],[50.54,184.44],[51.26,183.96],[51.5,183],[402.5,183.5],[402.74,183.96],[403.46,184.44],[404,184.5],[404,390.5],[403.46,390.56],[402.74,391.04],[402.5,392],[51.5,391.5],[51.26,391.04],[50.54,390.56]],[[51.5,183],[51.5,5],[402.5,5],[402.5,183.5]],[[404,184.5],[404.54,184.44],[757.04,184.26],[758,184.5],[758,390.5],[757.46,390.56],[582.92,390.98],[582.08,390.62],[581,390.5],[579.92,390.62],[579.08,390.98],[404.96,390.74],[404,390.5]],[[404.54,184.44],[405.26,183.96],[405.5,183],[405.5,7.5],[756.5,7.5],[756.5,183],[756.56,183.54],[757.04,184.26]],[[758,184.5],[758.54,184.44],[759.26,183.96],[759.5,183],[1110.5,183.5],[1110.74,183.96],[1111.46,184.44],[1112,184.5],[1112,390.5],[1111.46,390.56],[1110.74,391.04],[1110.5,392],[759.5,391.5],[759.26,391.04],[758.54,390.56],[758,390.5]],[[759.5,183],[759.5,5],[1110.5,5],[1110.5,183.5]],[[1112,184.5],[1112.54,184.44],[1464.04,184.26],[1465,184.5],[1465,390.5],[1464.46,390.56],[1290.92,390.98],[1290.08,390.62],[1289,390.5],[1287.92,390.62],[1287.08,390.98],[1112.96,390.74],[1112,390.5]],[[1112.54,184.44],[1113.26,183.96],[1113.5,183],[1113.5,7.5],[1463.5,7.5],[1463.5,183],[1463.56,183.54],[1464.04,184.26]],[[1464.46,390.56],[1463.74,391.04],[1463.5,392],[1463.5,566.5],[1292,566.5],[1292,393.5],[1291.88,392.42],[1291.52,391.58],[1290.92,390.98]],[[1463.5,566.5],[1462.5,567.5],[1462.5,761.5],[1462.1,765.1],[1460.9,767.9],[1458.9,769.9],[1456.1,771.1],[1452.5,771.5],[1124.5,771.5],[1120.9,771.1],[1118.1,769.9],[1116.1,767.9],[1114.9,765.1],[1114.5,761.5],[1114.5,567.5],[1113.5,566.5],[1286,566.5],[1286,668.5],[1286.12,669.58],[1286.48,670.42],[1287.08,671.02],[1287.92,671.38],[1289,671.5],[1290.08,671.38],[1290.92,671.02],[1291.52,670.42],[1291.88,669.58],[1292,668.5],[1292,566.5]],[[1113.5,566.5],[1113.5,392],[1113.44,391.46],[1112.96,390.74],[1287.08,390.98],[1286.48,391.58],[1286.12,392.42],[1286,393.5],[1286,566.5]],[[1110.5,392],[1110.5,567.5],[759.5,567.5],[759.5,391.5]],[[1110.5,567.5],[1108.5,568.5],[1108.5,764.5],[1108.1,768.1],[1106.9,770.9],[1104.9,772.9],[1102.1,774.1],[1098.5,774.5],[948,774.5],[944.4,774.1],[941.6,772.9],[939.6,770.9],[938.4,768.1],[938,764.5],[938,672.5],[937.88,671.42],[937.52,670.58],[936.92,669.98],[936.08,669.62],[935,669.5],[933.92,669.62],[933.08,669.98],[932.48,670.58],[932.12,671.42],[932,672.5],[932,764.5],[931.6,768.1],[930.4,770.9],[928.4,772.9],[925.6,774.1],[922,774.5],[771.5,774.5],[767.9,774.1],[765.1,772.9],[763.1,770.9],[761.9,768.1],[761.5,764.5],[761.5,568.5],[759.5,567.5]],[[757.46,390.56],[756.74,391.04],[756.5,392],[756.5,566.5],[584,566.5],[584,393.5],[583.88,392.42],[583.52,391.58],[582.92,390.98]],[[756.5,566.5],[755.5,567.5],[755.5,761.5],[755.1,765.1],[753.9,767.9],[751.9,769.9],[749.1,771.1],[745.5,771.5],[416.5,771.5],[412.9,771.1],[410.1,769.9],[408.1,767.9],[406.9,765.1],[406.5,761.5],[406.5,567.5],[405.5,566.5],[578,566.5],[578,668.5],[578.12,669.58],[578.48,670.42],[579.08,671.02],[579.92,671.38],[581,671.5],[582.08,671.38],[582.92,671.02],[583.52,670.42],[583.88,669.58],[584,668.5],[584,566.5]],[[405.5,566.5],[405.5,392],[405.44,391.46],[404.96,390.74],[579.08,390.98],[578.48,391.58],[578.12,392.42],[578,393.5],[578,566.5]],[[402.5,392],[402.5,567.5],[51.5,567.5],[51.5,391.5]],[[402.5,567.5],[400.5,568.5],[400.5,764.5],[400.1,768.1],[398.9,770.9],[396.9,772.9],[394.1,774.1],[390.5,774.5],[240,774.5],[236.4,774.1],[233.6,772.9],[231.6,770.9],[230.4,768.1],[230,764.5],[230,672.5],[229.88,671.42],[229.52,670.58],[228.92,669.98],[228.08,669.62],[227,669.5],[225.92,669.62],[225.08,669.98],[224.48,670.58],[224.12,671.42],[224,672.5],[224,764.5],[223.6,768.1],[222.4,770.9],[220.4,772.9],[217.6,774.1],[214,774.5],[63.5,774.5],[59.9,774.1],[57.1,772.9],[55.1,770.9],[53.9,768.1],[53.5,764.5],[53.5,568.5],[51.5,567.5]]],"tree":[{"f":3,"parent":-1,"inset":0},{"f":1,"parent":3,"hinge":[[404,184.5],[404,390.5]],"inset":0},{"f":0,"parent":1,"hinge":[[50,390.5],[50,184.5]],"inset":2},{"f":5,"parent":3,"hinge":[[758,184.5],[758,390.5]],"inset":0},{"f":7,"parent":5,"hinge":[[1112,184.5],[1112,390.5]],"inset":0},{"f":16,"parent":3,"hinge":[[404.96,390.74],[579.08,390.98]],"inset":1},{"f":14,"parent":3,"hinge":[[757.46,390.56],[582.92,390.98]],"inset":1},{"f":15,"parent":16,"hinge":[[405.5,566.5],[578,566.5]],"inset":1},{"f":11,"parent":7,"hinge":[[1112.96,390.74],[1287.08,390.98]],"inset":1},{"f":9,"parent":7,"hinge":[[1464.46,390.56],[1290.92,390.98]],"inset":1},{"f":10,"parent":11,"hinge":[[1113.5,566.5],[1286,566.5]],"inset":1},{"f":17,"parent":1,"hinge":[[402.5,392],[51.5,391.5]],"inset":3},{"f":18,"parent":17,"hinge":[[402.5,567.5],[51.5,567.5]],"inset":1},{"f":12,"parent":5,"hinge":[[1110.5,392],[759.5,391.5]],"inset":3},{"f":13,"parent":12,"hinge":[[1110.5,567.5],[759.5,567.5]],"inset":1},{"f":4,"parent":3,"hinge":[[404.54,184.44],[757.04,184.26]],"inset":1},{"f":8,"parent":7,"hinge":[[1112.54,184.44],[1464.04,184.26]],"inset":1},{"f":2,"parent":1,"hinge":[[51.5,183],[402.5,183.5]],"inset":2},{"f":6,"parent":5,"hinge":[[759.5,183],[1110.5,183.5]],"inset":2}],"steps":[{"f":0,"ang":90,"a":0.03,"b":0.147},{"f":1,"ang":90,"a":0.147,"b":0.265},{"f":5,"ang":90,"a":0.265,"b":0.382},{"f":7,"ang":90,"a":0.382,"b":0.5},{"f":16,"ang":90,"a":0.5,"b":0.565},{"f":14,"ang":90,"a":0.5,"b":0.565},{"f":11,"ang":90,"a":0.5,"b":0.565},{"f":9,"ang":90,"a":0.5,"b":0.565},{"f":15,"ang":90,"a":0.565,"b":0.617},{"f":10,"ang":90,"a":0.565,"b":0.617},{"f":17,"ang":90,"a":0.617,"b":0.682},{"f":12,"ang":90,"a":0.617,"b":0.682},{"f":18,"ang":90,"a":0.682,"b":0.735},{"f":13,"ang":90,"a":0.682,"b":0.735},{"f":4,"ang":90,"a":0.735,"b":0.853},{"f":8,"ang":90,"a":0.735,"b":0.853},{"f":2,"ang":90,"a":0.853,"b":0.97},{"f":6,"ang":90,"a":0.853,"b":0.97}],"folds":[[50,184.5,50,390.5],[402.5,183.5,51.5,183.5],[51.5,391.5,402.5,391.5],[51.5,567.5,402.5,567.5],[404,390.5,404,184.5],[758,184.5,404,184.5],[404,390.5,758,390.5],[405.5,566.5,578,566.5],[584,566.5,756.5,566.5],[758,390.5,758,184.5],[1110.5,183.5,759.5,183.5],[759.5,391.5,1110.5,391.5],[759.5,567.5,1110.5,567.5],[1112,390.5,1112,184.5],[1465,184.5,1112,184.5],[1112,390.5,1465,390.5],[1113.5,566.5,1286,566.5],[1292,566.5,1463.5,566.5]],"slits":[[[1292,393.5],[1291.88,392.42],[1291.52,391.58],[1290.92,390.98],[1290.08,390.62],[1289,390.5],[1287.92,390.62],[1287.08,390.98],[1286.48,391.58],[1286.12,392.42],[1286,393.5],[1286,668.5],[1286.12,669.58],[1286.48,670.42],[1287.08,671.02],[1287.92,671.38],[1289,671.5],[1290.08,671.38],[1290.92,671.02],[1291.52,670.42],[1291.88,669.58],[1292,668.5],[1292,393.5]],[[584,393.5],[583.88,392.42],[583.52,391.58],[582.92,390.98],[582.08,390.62],[581,390.5],[579.92,390.62],[579.08,390.98],[578.48,391.58],[578.12,392.42],[578,393.5],[578,668.5],[578.12,669.58],[578.48,670.42],[579.08,671.02],[579.92,671.38],[581,671.5],[582.08,671.38],[582.92,671.02],[583.52,670.42],[583.88,669.58],[584,668.5],[584,393.5]]],"dims":[["A",[5,788.5],[359,788.5],354],["B",[5,804.5],[359,804.5],354],["H",[1479,5],[1479,213],208]],"ref":354,"size":[1460,769.5],"root":[581,287.5],"down":false,"upright":false,"mirror":false,"thickness":1.5,"thin":0.02,"slabUp":[0,17,2,1,11,9,8,7,12,6,5,16,14,4,3]};
  function buildShippingBox(s, art) {
    return buildSheet(s, art, CFG_buildShippingBox);
  }

  // ---------- Modèle square-carton (patron PDF) ----------
  const CFG_buildSquareCarton = {"faces":[[[50,378.5],[5,366.44],[5,135.56],[50,123.5]],[[50,378.5],[50,123.5],[302,123.5],[302.29,124.39],[302.29,377.61],[302,378.5]],[[50,378.5],[302,378.5],[302,482],[301.85,482.95],[301.42,483.77],[300.77,484.42],[299.95,484.85],[299,485],[53,485],[52.05,484.85],[51.23,484.42],[50.58,483.77],[50.15,482.95],[50,482]],[[50,123.5],[50,20],[50.15,19.05],[50.58,18.23],[51.23,17.58],[52.05,17.15],[53,17],[299,17],[299.95,17.15],[300.77,17.58],[301.42,18.23],[301.85,19.05],[302,20],[302,123.5]],[[302.29,124.39],[303.03,124.92],[455.97,124.92],[456.71,124.39],[456.71,377.61],[455.97,377.08],[303.03,377.08],[302.29,377.61]],[[303.97,124.92],[304.71,124.39],[305,123.5],[308.37,59.16],[309.39,54.32],[311.74,50.16],[315.18,46.89],[319.46,44.76],[324.35,44],[434.65,44],[439.54,44.76],[443.82,46.89],[447.26,50.16],[449.61,54.32],[450.63,59.16],[454,123.5],[454.29,124.39],[455.03,124.92]],[[456.71,124.39],[457,123.5],[457,122],[709,122],[709,123.5],[709.29,124.39],[709.29,377.61],[709,378.5],[709,380],[457,380],[457,378.5],[456.71,377.61]],[[457,46.67],[457.13,45.79],[457.49,45.01],[458.06,44.37],[458.79,43.92],[459.64,43.69],[541,34],[625,34],[706.35,43.69],[707.21,43.92],[707.94,44.37],[708.5,45.01],[708.87,45.79],[709,46.67],[709,122],[457,122]],[[541,34],[541,29],[538,26],[540.29,19.36],[546.68,13.6],[556.42,9.05],[568.78,6.07],[583,5],[597.22,6.07],[609.58,9.05],[619.32,13.6],[625.71,19.36],[628,26],[625,29],[625,34]],[[709.29,124.39],[710.03,124.92],[710.74,124.98],[711.38,124.71],[863,125],[863,377],[710.97,377.08],[710.03,377.08],[709.29,377.61]],[[711.38,124.71],[711.84,124.18],[712,123.5],[715.37,59.16],[716.39,54.32],[718.74,50.16],[722.18,46.89],[726.46,44.76],[731.35,44],[841.65,44],[846.54,44.76],[850.82,46.89],[854.26,50.16],[856.61,54.32],[857.63,59.16],[861,123.5],[863,125]],[[863,377],[861,378.5],[857.63,442.84],[856.61,447.68],[854.26,451.85],[850.82,455.11],[846.54,457.24],[841.65,458],[731.35,458],[726.46,457.24],[722.18,455.11],[718.74,451.85],[716.39,447.68],[715.37,442.84],[712,378.5],[711.71,377.61],[710.97,377.08]],[[709,455.34],[708.87,456.22],[708.5,456.99],[707.94,457.63],[707.21,458.08],[706.35,458.31],[625,468],[541,468],[459.64,458.31],[458.79,458.08],[458.06,457.63],[457.49,456.99],[457.13,456.22],[457,455.34],[457,380],[709,380]],[[625,468],[625,473],[628,476],[625.71,482.64],[619.32,488.4],[609.58,492.95],[597.22,495.93],[583,497],[568.78,495.93],[556.42,492.95],[546.68,488.4],[540.29,482.64],[538,476],[541,473],[541,468]],[[455.03,377.08],[454.29,377.61],[454,378.5],[450.63,442.84],[449.61,447.68],[447.26,451.85],[443.82,455.11],[439.54,457.24],[434.65,458],[324.35,458],[319.46,457.24],[315.18,455.11],[311.74,451.85],[309.39,447.68],[308.37,442.84],[305,378.5],[304.71,377.61],[303.97,377.08]]],"tree":[{"f":1,"parent":-1,"inset":0},{"f":0,"parent":1,"hinge":[[50,378.5],[50,123.5]],"inset":2},{"f":4,"parent":1,"hinge":[[302.29,124.39],[302.29,377.61]],"inset":0},{"f":6,"parent":4,"hinge":[[456.71,124.39],[456.71,377.61]],"inset":0},{"f":9,"parent":6,"hinge":[[709.29,124.39],[709.29,377.61]],"inset":0},{"f":3,"parent":1,"hinge":[[50,123.5],[302,123.5]],"inset":2},{"f":2,"parent":1,"hinge":[[50,378.5],[302,378.5]],"inset":2},{"f":5,"parent":4,"hinge":[[303.97,124.92],[455.03,124.92]],"inset":1},{"f":14,"parent":4,"hinge":[[455.03,377.08],[303.97,377.08]],"inset":1},{"f":10,"parent":9,"hinge":[[711.38,124.71],[863,125]],"inset":1},{"f":11,"parent":9,"hinge":[[863,377],[710.97,377.08]],"inset":1},{"f":7,"parent":6,"hinge":[[457,122],[709,122]],"inset":3},{"f":12,"parent":6,"hinge":[[709,380],[457,380]],"inset":3},{"f":8,"parent":7,"hinge":[[541,34],[625,34]],"inset":1},{"f":13,"parent":12,"hinge":[[625,468],[541,468]],"inset":1}],"steps":[{"f":0,"ang":90,"a":0.03,"b":0.164},{"f":4,"ang":90,"a":0.164,"b":0.298},{"f":6,"ang":90,"a":0.298,"b":0.432},{"f":9,"ang":90,"a":0.432,"b":0.566},{"f":5,"ang":90,"a":0.566,"b":0.7},{"f":14,"ang":90,"a":0.566,"b":0.7},{"f":10,"ang":90,"a":0.566,"b":0.7},{"f":11,"ang":90,"a":0.566,"b":0.7},{"f":3,"ang":90,"a":0.7,"b":0.834},{"f":2,"ang":90,"a":0.7,"b":0.834},{"f":7,"ang":90,"a":0.834,"b":0.924},{"f":12,"ang":90,"a":0.834,"b":0.924},{"f":8,"ang":90,"a":0.924,"b":0.968},{"f":13,"ang":90,"a":0.924,"b":0.968}],"folds":[[50,123.5,50,378.5],[50,123.5,302,123.5],[302,378.5,50,378.5],[457,123.5,457,378.5],[302,378.5,302,123.5],[455.5,125,303.5,125],[303.5,377,455.5,377],[457,122,709,122],[709,380,457,380],[541,34,625,34],[625,468,541,468],[709,378.5,709,123.5],[863,125,710.5,125],[710.5,377,863,377]],"slits":[[[131,37],[131,58],[221,58],[221,37]],[[176,37],[176,58]],[[131,465],[131,444],[221,444],[221,465]],[[176,465],[176,444]]],"dims":[["A",[5,511],[257,511],252],["B",[5,527],[160,527],155],["H",[877,5],[877,263],258]],"ref":252,"size":[858,492],"root":[176,251],"down":false,"upright":true,"mirror":false,"thickness":1.5,"thin":0.02,"slabUp":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14]};
  function buildSquareCarton(s, art) {
    return buildSheet(s, art, CFG_buildSquareCarton);
  }

  // ---------- Modèle popcorn (patron PDF) ----------
  const CFG_buildPopcorn = {"faces":[[[86.16,108.81],[79.76,3],[156.56,3],[150.16,108.81]],[[86.16,108.81],[150.16,108.81],[150.16,156.81],[133.91,156.81],[133.91,140.81],[102.41,140.81],[102.41,156.81],[86.16,156.81]],[[86.16,108.81],[56.36,128.8],[58.28,128.87],[60.01,129.52],[61.46,130.65],[62.5,132.18],[63.03,134.03],[63.52,138],[63.56,138.95],[63.45,139.88],[63.2,140.78],[62.81,141.63],[62.28,142.42],[61.64,143.12],[60.9,143.71],[60.09,144.17],[59.21,144.49],[58.29,144.68],[26.52,148.54],[22.63,116.52]],[[86.16,108.81],[22.63,116.52],[3.52,12.26],[79.76,3]],[[22.63,116.52],[4.01,103.67],[-9.33,30.88],[3.52,12.26]],[[156.56,3],[232.81,12.26],[213.7,116.52],[150.16,108.81]],[[232.81,12.26],[307.37,30.64],[275.84,131.84],[213.7,116.52]],[[275.84,131.84],[252.16,158.96],[249.53,169.64],[249.28,170.39],[248.92,171.09],[248.46,171.71],[247.9,172.26],[247.26,172.72],[246.55,173.08],[245.81,173.31],[245.04,173.43],[244.26,173.43],[243.48,173.3],[223.09,168.27],[221.61,167.64],[220.45,166.63],[219.66,165.32],[219.3,163.81],[219.43,162.22],[222.06,151.54],[213.7,116.52]],[[213.7,116.52],[209.81,148.54],[178.04,144.68],[177.11,144.49],[176.23,144.17],[175.42,143.71],[174.68,143.12],[174.04,142.42],[173.52,141.63],[173.13,140.78],[172.88,139.88],[172.77,138.95],[172.81,138],[173.29,134.03],[173.82,132.18],[174.87,130.65],[176.31,129.52],[178.05,128.87],[179.97,128.8],[150.16,108.81]]],"tree":[{"f":0,"parent":-1,"inset":0},{"f":3,"parent":0,"hinge":[[86.16,108.81],[79.76,3]],"inset":0},{"f":5,"parent":0,"hinge":[[156.56,3],[150.16,108.81]],"inset":0},{"f":6,"parent":5,"hinge":[[232.81,12.26],[213.7,116.52]],"inset":0},{"f":4,"parent":3,"hinge":[[22.63,116.52],[3.52,12.26]],"inset":2},{"f":1,"parent":0,"hinge":[[86.16,108.81],[150.16,108.81]],"inset":1},{"f":2,"parent":3,"hinge":[[86.16,108.81],[22.63,116.52]],"inset":2},{"f":8,"parent":5,"hinge":[[213.7,116.52],[150.16,108.81]],"inset":2},{"f":7,"parent":6,"hinge":[[275.84,131.84],[213.7,116.52]],"inset":3}],"steps":[{"f":4,"ang":90,"a":0.03,"b":0.164},{"f":3,"ang":90,"a":0.164,"b":0.298},{"f":5,"ang":90,"a":0.298,"b":0.432},{"f":6,"ang":90,"a":0.432,"b":0.566},{"f":1,"ang":90,"a":0.566,"b":0.7},{"f":2,"ang":90,"a":0.7,"b":0.834},{"f":8,"ang":90,"a":0.7,"b":0.834},{"f":7,"ang":90,"a":0.834,"b":0.97}],"folds":[[86.16,108.81,79.76,3],[156.56,3,150.16,108.81],[150.16,108.81,86.16,108.81],[22.63,116.52,3.52,12.26],[86.16,108.81,22.63,116.52],[232.81,12.26,213.7,116.52],[213.7,116.52,150.16,108.81],[275.84,131.84,213.7,116.52]],"slits":[],"dims":[["A",[-9.33,187.43],[54.67,187.43],64],["B",[-9.33,203.43],[54.67,203.43],64],["H",[321.37,3],[321.37,109],106]],"ref":64,"size":[316.7,170.4],"root":[118,56],"down":false,"upright":true,"mirror":false,"tilt":-3.8};
  function buildPopcorn(s, art) {
    return buildSheet(s, art, CFG_buildPopcorn);
  }

  // ---------- Coffret livre rigide (180,3 × 100,3 × 40,15 mm), d'après le PDF source 360101 et la vidéo ----------
  // Coque en carton gris recouvert de papier : plateau (parois de 40,15 mm) posé sur une plaque de fond un peu plus large (liseré de 3 mm), dos plein, et couvercle articulé sur le haut du dos.
  // Départ de la vidéo : le coffret est monté, ouvert, le couvercle dressé derrière le plateau ; il reste presque immobile un instant, puis bascule vers l'avant en ralentissant et se pose sur le plateau.
  // o : réglages d'un coffret voisin (coffret rigide à rabat : plateau affleurant, pas de plaque de fond plus large)
  function buildBookBox(s, art, o = {}) {
    const A = s.width; // plateau : longueur
    const B = s.depth; // plateau : profondeur
    const H = s.height + (o.hAdj ?? 0); // hauteur des parois du plateau
    const FL = o.FL ?? 3; // liseré de la plaque de fond (de chaque côté)
    const T0 = o.T0 ?? 3; // plaque de fond
    const TL = o.TL ?? 3.3; // couvercle
    const WT = o.WT ?? 2.3; // épaisseur des parois
    const D = B + (o.dExtra ?? 3); // profondeur de la plaque de fond (et du couvercle)
    const L = A + 2 * FL;
    const Htot = T0 + H + TL;
    const k = SCENE_SIZE / (Math.max(L, D) * 1.45 + 40);
    const content = new THREE.Group();
    const model = new THREE.Group();
    model.scale.setScalar(k);
    content.add(model);
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(s.color || '#ffffff').multiplyScalar(0.97), roughness: 0.85 });
    const put = (parent, geo, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const box = (parent, w, h, d, x, y0, z) => put(parent, new THREE.BoxGeometry(w, h, d), x, y0 + h / 2, z);
    // plaque de fond, dos plein
    // (o.cap : couvercle à jupe qui coiffe le plateau, comme le coffret à rabat : pas de plaque de fond plus large ni de dos plein, le plateau fait A × B)
    if (!o.cap) {
      box(model, L, T0, D, 0, 0, 0);
      box(model, L, Htot - TL, WT, 0, 0, -D / 2 + WT / 2);
    } else box(model, L, T0, B, 0, 0, 0);
    // plateau : fond et quatre parois, collé contre le dos (liseré de 2 mm devant)
    const TA = o.cap ? L : A; // coffret à rabat : plateau aussi large que le couvercle (côtés affleurants)
    const TB = B;
    const zc = o.cap ? 0 : D / 2 - 2 - B / 2;
    if (!o.cap) box(model, TA, 2, TB, 0, T0, zc);
    box(model, TA, H, WT, 0, T0, zc - TB / 2 + WT / 2);
    box(model, TA, H, WT, 0, T0, zc + TB / 2 - WT / 2);
    box(model, WT, H, TB - 2 * WT, -TA / 2 + WT / 2, T0, zc);
    box(model, WT, H, TB - 2 * WT, TA / 2 - WT / 2, T0, zc);
    // couvercle : articulé sur le haut du dos ; en position fermée il repose sur les parois
    const lid = new THREE.Group();
    lid.position.set(0, Htot, -D / 2 + 0.3);
    model.add(lid);
    box(lid, L, TL, D - 0.3, 0, -TL, (D - 0.3) / 2).userData.noFit = true; // le couvercle dressé ne compte pas dans le cadrage : même caméra ouvert et fermé (comme la vidéo)
    if (o.cap) {
      // jupe du couvercle : deux côtés et le devant (pas de dos, la charnière est au bord arrière) ; dans la vidéo elle recouvre presque tout le plateau
      // d'après les images de référence : pas de jupe sur les côtés, seulement le devant, qui descend jusqu'au sol (devant d'une seule pièce une fois fermé)
      const SK = o.cap;
      const zl = D - 0.3;
      const y0 = -TL - SK;
      box(lid, L, SK, WT, 0, y0, zl - WT / 2).userData.noFit = true;
    }
    const OPEN = ((o.openDeg ?? 98) * Math.PI) / 180; // couvercle dressé, un peu penché vers l'arrière (coffret à rabat : moins ouvert, il reste dans l'image)
    const sm = (u) => {
      const x = Math.min(1, Math.max(0, u));
      return x * x * (3 - 2 * x);
    };
    if (o.cap) {
      // repère invisible à la place du bord libre du couvercle ouvert (+ marge) : le cadrage compte toujours le couvercle dressé, la caméra reste la même ouvert ou fermé et le couvercle ne sort jamais de l'image, quelle que soit la forme de la fenêtre
      const fy = Htot + (D - 0.3) * Math.sin(OPEN) + 0.14 * L;
      const fz = -D / 2 + 0.3 + (D - 0.3) * Math.cos(OPEN);
      const probe = new THREE.Mesh(new THREE.BoxGeometry(L, 2, 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      probe.position.set(0, fy, fz);
      probe.castShadow = false;
      probe.receiveShadow = false;
      probe.userData.noCast = true; // finish() remet castShadow à vrai sur tous les meshes sauf ceux-ci : sinon le repère jette une ombre fine à côté du coffret
      model.add(probe);
    }
    function fold(t) {
      const v = sm((t - 0.12) / 0.88);
      const e = 1 - (1 - v) * (1 - v); // reste presque immobile au début, puis ralentit en se posant
      lid.rotation.x = -OPEN * (1 - e);
    }

    // cotes : A sous le coffret, B à droite, H à gauche
    const zBot = D / 2 + 24;
    const xR = L / 2 + 24;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-A / 2, zBot], [A / 2, zBot], A],
      ['B', [xR, -B / 2], [xR, B / 2], B],
      ['H', [-xR, -H / 2], [-xR, H / 2], H],
    ], { pin: true, noFlip: true, lowLift: true, hardware: true, still: true });
  }

  // ---------- Coffret rigide à rabat (254 × 200 × 100 mm), d'après le PDF source 360130 et la vidéo ----------
  // Même mouvement que le coffret livre : départ couvercle dressé, il bascule vers l'avant et se pose sur le plateau. Cotes extérieures 258 × 204 × 104 mm, parois affleurantes.
  function buildRabatBox(s, art) {
    return buildBookBox(s, art, { FL: 2, T0: 2, TL: 4, WT: 2, dExtra: 4, hAdj: -2, cap: 100, openDeg: 72 });
  }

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
    const skipSegs = [...cfg.folds, ...(cfg.joins || [])]; // joins : jonctions internes entre pièces découpées dans un même contour (ni pli ni coupe)
    const skipOf = (pts) => pts.map((_, i) => i).filter((i) => skipSegs.some(([x0, y0, x1, y1]) => near(pts[i], x0, y0, x1, y1) && near(pts[(i + 1) % pts.length], x0, y0, x1, y1)));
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
    let tiltG = null;
    let turnG = null; // cfg.turn [x, y] : le patron est posé tête-bêche au départ et la boîte pivote d'un demi-tour (autour de ce point du patron) pendant le pliage : départ lisible vu de l'avant, boîte finie vue de l'arrière
    // dalles d'épaisseur : leurs tranches sont dans le même plan que la face extérieure de la pièce voisine à chaque pli (z-fighting qui scintille à la rotation) : la dalle est repoussée un peu en profondeur
    let slabMat = null;
    if (cfg.thickness) {
      slabMat = cfg.slabOuter ? (() => { const m = plainMaterials(s).plainMat.clone(); m.side = THREE.FrontSide; return m; })() : plainMaterials(s).insideMat.clone();
      slabMat.polygonOffset = true;
      slabMat.polygonOffsetFactor = 2;
      slabMat.polygonOffsetUnits = 2;
    }
    const edgeSlabMat = cfg.edgeColor ? new THREE.MeshStandardMaterial({ color: cfg.edgeColor, roughness: 0.95 }) : null;
    // cfg.sideShade : les faces tournées vers la droite (monde +x) sont assombries, sans toucher aux lumières, pour se détacher du fond
    const shadeMats = new Map();
    const shaded = (src) => {
      if (!shadeMats.has(src)) {
        const m = src.clone();
        m.onBeforeCompile = (sh) => {
          sh.uniforms.sideShade = { value: cfg.sideShade };
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float sideShade;').replace('#include <opaque_fragment>', 'vec3 sn = inverseTransformDirection(normal, viewMatrix); // normale réellement éclairée (faces retournées comprises)\noutgoingLight *= mix(1.0, sideShade, pow(max(sn.x, 0.0), 2.0));\n#include <opaque_fragment>');
        };
        m.customProgramCacheKey = () => 'sideShade';
        shadeMats.set(src, m);
      }
      return shadeMats.get(src);
    };
    cfg.tree.forEach((t) => {
      const pts = cfg.faces[t.f];
      const par = t.parent < 0 ? null : nodes[t.parent];
      const extra = t.parent < 0 && t.at;
      const [hx, hy] = extra ? t.at : t.parent < 0 ? [cfg.root[0], cfg.root[1]] : t.hinge[0];
      if (!par && !extra && cfg.turn) { turnG = new THREE.Group(); content.add(turnG); }
      if (!par && !extra && cfg.tilt) { tiltG = new THREE.Group(); (turnG || content).add(tiltG); } // cfg.tilt : la boîte montée est basculée d'autant (°) autour de l'axe horizontal de la face de base, pour que son bord inférieur soit de niveau (les arêtes du patron en arc ne se rejoignent pas à plat sinon)
      const g = par ? hinge(par.g, (hx - par.hx) * q, (hy - par.hy) * q, k) : extra ? hinge(content, (hx - cfg.root[0]) * q, (hy - cfg.root[1]) * q, k) : tiltG || turnG || content;
      const n = { g, hx, hy, axis: par ? axisOf(par, t.hinge, pts) : extra ? new THREE.Vector3(1, 0, 0) : null };
      if (extra) n.p0 = g.position.clone();
      nodes[t.f] = n;
      polys.push({ n, pts, t });
    });
    // fenêtres : découpes fermées (cfg.windowHoles) percées dans la pièce qui les contient (sinon elles ne sont qu'un trait sur le patron)
    const inPoly = ([x, y], poly) => {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    };
    const holesOf = (pts) => (cfg.windowHoles || cfg.holes ?((cfg.slits || []).concat(cfg.holeLoops || [])).filter((h) => h.length > 4 && h[0][0] === h[h.length - 1][0] && h[0][1] === h[h.length - 1][1] && inPoly(h[h.length >> 1], pts) && (cfg.holes !== 'inside' || h.every((q) => inPoly(q, pts)))) : []);
    polys.forEach(({ n, pts, t }) => {
      const skip = skipOf(pts);
      let holes = holesOf(pts);
      // cfg.outerHoles : une boucle entièrement dans un autre trou n'en est pas un (deux trous imbriqués cassaient la triangulation : crochet de carton dans l'ouverture)
      if (cfg.outerHoles) holes = holes.filter((h) => !holes.some((o) => o !== h && h.every((q) => inPoly(q, o))));
      // fenêtre : le couvercle est élargi pour recouvrir les parois d'extrémité (il était 3 mm plus étroit : leur tranche faisait un trait sur le côté) et la paroi avant est un peu rehaussée jusqu'au couvercle (sinon fente et encoche aux angles)
      const fit = (pp) => (cfg.windowHoles && t.f === 1 ? pp.map(([x, y]) => [x + (x < 257.75 ? -1.9 : 1.9), y < 100 ? y - 1.7 : y]) : cfg.windowHoles && t.f === 9 ? pp.map(([x, y]) => [x, y >= 405.4 ? y + 1.2 : y]) : pp);
      // cfg.grow : prolonge le bord libre de certaines faces (mm) pour que deux panneaux voisins se rejoignent sans fente (le carton réel a une épaisseur qui comble cette fente)
      const growBy = (cfg.grow || []).filter((gr) => gr.f === t.f);
      const fitG = (pp) => growBy.reduce((acc, gr) => acc.map(([x, y]) => { const v = gr.axis === 0 ? x : y; const hit = gr.lt !== undefined ? v < gr.lt : v > gr.gt; return hit ? (gr.axis === 0 ? [x + gr.d, y] : [x, y + gr.d]) : [x, y]; }), fit(pp));
      const g = panel(P(n, fitG(pts)), { skipEdges: skip, part: t.part || 'front', inset: t.inset || 0, art: !!t.art && art.includes(t.art), polyHoles: holes.map((h) => P(n, h.slice(0, -1))) });
      if ((cfg.rawBack || []).includes(t.f)) g.traverse((o) => o.isMesh && o.material && o.material.side === THREE.BackSide && (o.material = plainMaterials(s).insideBackMat)); // rawBack : face extérieure de même teinte que l'intérieur (pièce repliée dont le dos est visible)
      if (cfg.thickness) {
        // épaisseur réelle du carton (cfg.thickness, mm du patron) : dalle extrudée côté intérieur (+y) de la feuille, même matière que la face intérieure ; les tranches ferment les fentes aux plis et aux angles
        // bords de pli reculés de 0,15 mm : la tranche de la dalle ne doit pas se retrouver exactement dans le plan de la face extérieure de la pièce voisine (scintillement aux arêtes à la rotation)
        const sp0 = (cfg.slabGrow || []).filter((gr) => gr.f === t.f).reduce((acc, gr) => acc.map(([x, y]) => { const v = gr.axis === 0 ? x : y; const hit = gr.lt !== undefined ? v < gr.lt : v > gr.gt; return hit ? (gr.axis === 0 ? [x + gr.d, y] : [x, y + gr.d]) : [x, y]; }), fitG(pts)); // slabGrow : comme grow mais pour la tranche seule (la feuille garde sa longueur)
        const spC = [sp0.reduce((a, p) => a + p[0], 0) / sp0.length, sp0.reduce((a, p) => a + p[1], 0) / sp0.length];
        const disp = sp0.map(() => [0, 0]);
        skip.forEach((i) => {
          const a = sp0[i];
          const b = sp0[(i + 1) % sp0.length];
          // cfg.flatJoins : plis qui restent plats (deux pièces solidaires pendant le mouvement) : pas de retrait de la tranche, sinon une fente claire reste visible
          if ((cfg.flatJoins || []).some(([x0, y0, x1, y1]) => [a, b].every((p) => Math.abs((p[1] - y0) * (x1 - x0) - (p[0] - x0) * (y1 - y0)) / (Math.hypot(x1 - x0, y1 - y0) || 1) < 0.6 && p[0] > Math.min(x0, x1) - 0.6 && p[0] < Math.max(x0, x1) + 0.6))) return;
          let nx = -(b[1] - a[1]);
          let ny = b[0] - a[0];
          const len = Math.hypot(nx, ny) || 1;
          nx /= len;
          ny /= len;
          if (nx * (spC[0] - a[0]) + ny * (spC[1] - a[1]) < 0) { nx = -nx; ny = -ny; }
          [i, (i + 1) % sp0.length].forEach((j) => { disp[j][0] += nx * (cfg.recess ?? 0.15); disp[j][1] += ny * (cfg.recess ?? 0.15); });
        });
        const slabShape = new THREE.Shape(P(n, sp0.map(([x, y], j) => [x + disp[j][0], y + disp[j][1]])).map(([x, z]) => new THREE.Vector2(x * k, -z * k)));
        holes.forEach((h) => slabShape.holes.push(new THREE.Path(P(n, h.slice(0, -1)).map(([x, z]) => new THREE.Vector2(x * k, -z * k))))); // les fentes percées traversent aussi l'épaisseur
        const slabGeo = new THREE.ExtrudeGeometry(slabShape, { depth: cfg.thickness * q * k, bevelEnabled: false, curveSegments: 8 });
        slabGeo.rotateX(-Math.PI / 2);
        const up = (cfg.slabUp || []).includes(t.f); // l'extrusion va vers -y par défaut : dans ce patron dressé, le côté +y des feuilles est celui qui finit à l'extérieur, sauf pour slabUp
        if (!up) slabGeo.translate(0, -cfg.thickness * q * k, 0);
        // cfg.edgeColor : tranche du carton d'une autre teinte que les faces (carton ondulé : tranche plus foncée, cannelures)
        const slab = new THREE.Mesh(slabGeo, cfg.edgeColor ? [slabMat, edgeSlabMat] : slabMat);
        slab.position.y = up ? 0.0003 : -0.0003;
        slab.userData.face = t.f; // numéro de la face (pour régler cfg.slabUp)
        slab.userData.only3d = true; // à plat, seule la feuille est tracée
        slab.userData.noCast = true;
        if (cfg.slabOuter) slab.receiveShadow = true; // la tranche reçoit les mêmes ombres que les parois (sinon liseré blanc le long des arêtes)
        g.add(slab);
      }
      if (cfg.sideShade) g.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(shaded) : shaded(o.material); });
      if (cfg.thin) g.position.y *= cfg.thin; // couches de carton très minces : décalage entre couches réduit (pas de marche ni de fente aux plis)
      if (holes.length && cfg.windowHoles) g.traverse((o) => o.isMesh && (o.userData.noCast = true)); // pas d'ombre portée du couvercle dans la fenêtre : bords nets et uniformes
      if (cfg.windowHoles && t.f === 1) g.position.y = -0.0029;
      // (réglage du couvercle ci-dessus : posé juste au-dessus des parois) // couvercle : un peu au-dessus des parois (elles dépassaient du dessus et laissaient deux traits sur les côtés)
      if (cfg.windowHoles && (t.f === 8 || t.f === 13)) g.position.y = 0.0015; // ailes des parois d'extrémité du plateau : sous le dessus du couvercle (sinon elles le traversent, débordent dans la fenêtre et scintillent)
      if (cfg.windowHoles && (t.parent < 0 || t.f === 8 || t.f === 13)) { // fond et ailes d'extrémité (visibles par la fenêtre) : même teinte
        // fond du plateau un peu plus sombre : la fenêtre se lit comme un rectangle uniforme (sinon blanc sur blanc)
        g.traverse((o) => {
          if (!o.isMesh) return;
          o.material = new THREE.MeshBasicMaterial({ color: 0xffffff, side: o.material.side, toneMapped: false }); // blanc franc non éclairé : la fenêtre ressort nettement sur le dessus crème, comme avec le couvercle soulevé
          o.receiveShadow = false; // pas d'ombre des parois sur le fond : la fenêtre reste uniforme
        });
      }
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
      n.panel = g; // hidePanelAfter : cacher seulement la feuille (pas ses pièces filles)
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
      if (turnG) {
        const th = cfg.turnTo ?? Math.PI * (1 - phase(t, 0.03, 0.97)); // turnTo : angle fixe (patron et boîte tournés d'un demi-tour du début à la fin)
        const zc = (cfg.turn[1] - cfg.root[1]) * q * k;
        const xc = (cfg.turn[0] - cfg.root[0]) * q * k;
        turnG.rotation.y = th;
        turnG.position.set(xc - (xc * Math.cos(th) + zc * Math.sin(th)), 0, zc - (-xc * Math.sin(th) + zc * Math.cos(th)));
      }
      if (tiltG) tiltG.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), ((cfg.tilt * Math.PI) / 180) * phase(t, 0.03, 0.97));
      cfg.tree.forEach((tt) => {
        if (tt.parent >= 0 || tt.at) nodes[tt.f].g.quaternion.identity();
        if (nodes[tt.f].p0) nodes[tt.f].g.position.copy(nodes[tt.f].p0);
      });
      cfg.steps.forEach(({ f, ang, a, b, move, path, around, wall, back }) => {
        const n = nodes[f];
        if (around) {
          // around [[x0, y0], [x1, y1]] : la pièce se rabat de `ang`° autour d'une autre ligne que sa charnière (entre a et b) pour se poser sur la rangée voisine ;
          // elle y reste, sans bouger, pendant que cette voisine s'écarte d'un quart de tour (`wall`, pli des murs), puis revient à sa place entre les instants `back`.
          const t0 = cfg.tree.find((tt) => tt.f === f);
          const par = nodes[t0.parent];
          if (!n.p0) n.p0 = n.g.position.clone();
          const lay = phase(t, a, b);
          const w = phase(t, wall[0], wall[1]);
          const home = phase(t, back[0], back[1]);
          const turn = wall[0] <= 1 ? 90 : 0; // 0 : la voisine est le fond, immobile
          const axis = axisOf(par, around, cfg.faces[f]);
          const o = new THREE.Vector3((around[0][0] - par.hx) * q * k, 0, (around[0][1] - par.hy) * q * k);
          const rad = Math.PI / 180;
          const r = new THREE.Quaternion().setFromAxisAngle(axis, rad * (ang * lay - turn * w - (ang - turn) * home));
          n.g.position.sub(o).applyQuaternion(r).add(o);
          // relevée de 3,1 mm le long de la normale de la voisine pour ne pas se confondre avec elle
          const up = new THREE.Vector3(0, 3.1 * q * k * lay * (1 - home), 0).applyQuaternion(new THREE.Quaternion().setFromAxisAngle(axis, -turn * rad * w));
          n.g.position.add(up);
          n.g.quaternion.premultiply(r);
          return;
        }
        if (path) {
          // path : trajet par points clés [u, dx, dy, dz] (u de 0 à 1 entre a et b), lissé entre deux points : monter, glisser, redescendre sans traverser une autre pièce
          if (!n.p0) n.p0 = n.g.position.clone();
          const r = Math.min(1, Math.max(0, (t - a) / (b - a)));
          let i = 0;
          while (i < path.length - 2 && r > path[i + 1][0]) i++;
          const [u0, ...p0] = path[i];
          const [u1, ...p1] = path[i + 1];
          const w = Math.min(1, Math.max(0, (r - u0) / (u1 - u0)));
          const e = w * w * (3 - 2 * w);
          const m = p0.map((v, j) => v + (p1[j] - v) * e);
          n.g.position.set(n.p0.x + m[0] * q * k, n.p0.y + m[2] * q * k, n.p0.z + m[1] * q * k);
          return;
        }
        if (move) {
          if (!n.p0) n.p0 = n.g.position.clone();
          const u = phase(t, a, b);
          n.g.position.set(n.p0.x + move[0] * q * k * u, n.p0.y + move[2] * q * k * u, n.p0.z + move[1] * q * k * u);
          return;
        }
        const dq = new THREE.Quaternion().setFromAxisAngle(n.axis, ((ang * Math.PI) / 180) * phase(t, a, b));
        n.g.quaternion.premultiply(dq);
      });
      // fenêtre : une fois le couvercle fermé, les ailes d'extrémité (cachées sous lui) ne doivent plus apparaître par les bords de la fenêtre (leurs encoches y font des dents)
      if (cfg.windowHoles) nodes[8].g.visible = nodes[13].g.visible = t < 0.84;
      // pièces cachées à l'intérieur une fois la boîte fermée (cfg.hideAfter) : leurs pointes dépasseraient de moins d'un millimètre aux angles
      (cfg.hidePanelAfter || []).forEach(({ faces, t: th }) => faces.forEach((f) => { nodes[f].panel.visible = t < th; })); // couche cachée derrière une autre une fois la boîte montée (elle scintille à la rotation)
      (cfg.hideAfter || []).forEach(({ faces, t: th }) => faces.forEach((f) => { nodes[f].g.visible = t < th; }));
    }

    const dims = cfg.dims.map(([l, a, b, v]) => [l, [(a[0] - cfg.root[0]) * q, (a[1] - cfg.root[1]) * q], [(b[0] - cfg.root[0]) * q, (b[1] - cfg.root[1]) * q], v]);
    if (cfg.upright) {
      // patron dressé face à la caméra (comme la vidéo) : les pièces se replient vers la caméra
      const outer = new THREE.Group();
      outer.add(content);
      if (cfg.mirror) content.scale.x = -1;
      if (cfg.flip) content.scale.y = -1; // les pièces se replient vers l'arrière, la face imprimée reste côté caméra
      const dimsU = cfg.mirror ? dims.map(([l, a, b, v]) => [l, [-a[0], a[1]], [-b[0], b[1]], v]) : dims;
      return finish(outer, k, fold, Q_GABLE, dimsU, { root: content, pin: true, noFlip: true, lowLift: true, lift: 0.0045, upright: true, noSlide: !!cfg.noSlide, noZoom: true, lineOnFace: true, preciseGround: !!(cfg.tilt || cfg.preciseGround) });
    }
    if (cfg.down) {
      // face imprimée vers la caméra : les pièces se replient vers le bas (côté intérieur = dessous)
      const outer = new THREE.Group();
      outer.add(content);
      content.scale.y = -1;
      return finish(outer, k, fold, new THREE.Quaternion(), dims, { root: content, pin: true, noFlip: true, lowLift: true, lift: 0.0045, lineOnFace: true, preciseGround: !!cfg.preciseGround, noLines: !!cfg.noLines, ...(cfg.groundEps !== undefined ? { groundEps: cfg.groundEps } : {}) });
    }
    return finish(content, k, fold, new THREE.Quaternion(), dims, { noSlide: !!cfg.noSlide, noZoom: !!cfg.noZoom, pin: true, noFlip: true, lowLift: true, lift: 0.0045, lineOnFace: true, ...(cfg.groundPart ? { groundParts: [cfg.groundPart], preciseGround: true } : cfg.preciseGround ? { preciseGround: true } : {}) });
  }

  // ---------- Coffret à vin à insertion (80,6 × 80,6 × 201,1 mm, modèle 100243, PDF source et vidéo) ----------
  // Quatre faces et patte de collage, fond automatique, cale de col (languette double et plateau à dix pétales), rabats anti-poussière, couvercle à languette.
  const CFG_buildWine = {"faces":[[[160.7,170.65],[80.1,170.65],[80.1,371.25],[160.7,371.25]],[[80.1,170.65],[0,170.65],[0,371.25],[80.1,371.25]],[[241.3,170.65],[160.7,170.65],[160.7,371.25],[241.3,371.25]],[[321.9,170.65],[291.6,170.15],[291.45,170.65],[271.75,170.65],[271.6,170.15],[241.3,170.15],[241.3,371.25],[321.9,371.25]],[[321.9,170.65],[321.9,371.25],[337.9,366.76],[337.9,174.93]],[[241.3,170.65],[237.8,167.15],[237.8,150.65],[164.2,150.65],[164.2,167.15],[160.7,170.65]],[[237.8,150.65],[237.8,73.05],[174.2,73.05],[174,75.06],[173.41,76.94],[172.49,78.64],[171.27,80.12],[169.79,81.34],[168.09,82.26],[166.22,82.84],[164.2,83.05],[164.2,150.65]],[[201,86.85],[186.31,91.62],[193.36,101.33],[195.71,99.97],[198.3,99.13],[201,98.85]],[[186.31,91.62],[177.22,104.12],[188.64,107.83],[189.74,105.35],[191.34,103.15],[193.36,101.33]],[[177.22,104.12],[177.22,119.58],[188.64,115.87],[188.07,113.21],[188.07,110.49],[188.64,107.83]],[[177.22,119.58],[186.31,132.08],[193.36,122.37],[191.34,120.55],[189.74,118.35],[188.64,115.87]],[[186.31,132.08],[201,136.85],[201,124.85],[198.3,124.57],[195.71,123.73],[193.36,122.37]],[[201,136.85],[215.69,132.08],[208.64,122.37],[206.29,123.73],[203.7,124.57],[201,124.85]],[[215.69,132.08],[224.78,119.58],[213.36,115.87],[212.26,118.35],[210.66,120.55],[208.64,122.37]],[[224.78,119.58],[224.78,104.12],[213.36,107.83],[213.93,110.49],[213.93,113.21],[213.36,115.87]],[[224.78,104.12],[215.69,91.62],[208.64,101.33],[210.66,103.15],[212.26,105.35],[213.36,107.83]],[[215.69,91.62],[201,86.85],[201,98.85],[203.7,99.13],[206.29,99.97],[208.64,101.33]],[[160.7,170.65],[155.92,146.65],[84.88,146.65],[80.74,170.11],[80.1,170.65]],[[80.1,170.65],[79.46,170.11],[75.32,146.65],[4.23,146.65],[0,170.65]],[[321.9,170.65],[321.9,90.05],[241.3,90.05],[241.3,170.15],[271.6,170.15],[271.75,170.65],[291.45,170.65],[291.6,170.15]],[[307.4,90.05],[307.4,75.05],[255.8,75.05],[255.8,90.05]],[[321.5,371.25],[240.9,371.25],[247.13,376.73],[243.3,380.56],[243.3,431.55],[247.3,435.55],[257.6,435.55],[282.77,416.84],[301.47,435.55],[315.87,435.55]],[[240.9,371.25],[161.1,371.25],[201.2,411.55],[226.23,411.55]],[[160.3,371.25],[79.7,371.25],[85.93,376.73],[82.1,380.56],[82.1,431.55],[86.1,435.55],[96.4,435.55],[121.57,416.84],[140.27,435.55],[154.67,435.55]],[[79.7,371.25],[0,371.25],[39.8,411.55],[65.03,411.55]],[[307.4,90.05],[307.4,75.05],[314.9,75.05],[316.31,75.19],[317.62,75.6],[318.81,76.24],[319.85,77.1],[320.7,78.13],[321.35,79.32],[321.76,80.64],[321.9,82.05],[321.9,87.55]],[[255.8,90.05],[255.8,75.05],[248.3,75.05],[246.89,75.19],[245.58,75.6],[244.39,76.24],[243.35,77.1],[242.5,78.13],[241.85,79.32],[241.44,80.64],[241.3,82.05],[241.3,87.55]]],"tree":[{"f":0,"parent":-1,"inset":0,"art":"back"},{"f":1,"parent":0,"hinge":[[80.1,371.25],[80.1,170.65]],"inset":0,"art":"sideL"},{"f":2,"parent":0,"hinge":[[160.7,170.65],[160.7,371.25]],"inset":0,"art":"sideR"},{"f":3,"parent":2,"hinge":[[241.3,371.25],[241.3,170.15]],"inset":0,"art":"front"},{"f":4,"parent":3,"hinge":[[321.9,170.65],[321.9,371.25]],"inset":-1},{"f":5,"parent":2,"hinge":[[240.23,170.65],[160.7,170.65]],"inset":0.3},{"f":6,"parent":5,"hinge":[[237.8,150.65],[164.2,150.65]],"inset":0},{"f":7,"parent":6,"hinge":[[201,86.85],[186.31,91.62]],"inset":0},{"f":8,"parent":6,"hinge":[[186.31,91.62],[177.22,104.12]],"inset":0},{"f":9,"parent":6,"hinge":[[177.22,104.12],[177.22,119.58]],"inset":0},{"f":10,"parent":6,"hinge":[[177.22,119.58],[186.31,132.08]],"inset":0},{"f":11,"parent":6,"hinge":[[186.31,132.08],[201,136.85]],"inset":0},{"f":12,"parent":6,"hinge":[[201,136.85],[215.69,132.08]],"inset":0},{"f":13,"parent":6,"hinge":[[215.69,132.08],[224.78,119.58]],"inset":0},{"f":14,"parent":6,"hinge":[[224.78,119.58],[224.78,104.12]],"inset":0},{"f":15,"parent":6,"hinge":[[224.78,104.12],[215.69,91.62]],"inset":0},{"f":16,"parent":6,"hinge":[[215.69,91.62],[201,86.85]],"inset":0},{"f":17,"parent":0,"hinge":[[160.7,170.65],[80.1,170.65]],"inset":-1},{"f":18,"parent":1,"hinge":[[80.1,170.65],[0,170.65]],"inset":-0.6},{"f":19,"parent":3,"hinge":[[321.9,170.65],[241.3,170.15]],"inset":0.4,"art":"lidTop"},{"f":20,"parent":19,"hinge":[[307.4,90.05],[255.8,90.05]],"inset":0},{"f":21,"parent":3,"hinge":[[321.5,371.25],[241.7,371.25]],"inset":0.6},{"f":22,"parent":2,"hinge":[[240.9,371.25],[161.1,371.25]],"inset":-0.9},{"f":23,"parent":0,"hinge":[[160.3,371.25],[80.5,371.25]],"inset":0.6},{"f":24,"parent":1,"hinge":[[79.7,371.25],[0,371.25]],"inset":-0.9},{"f":25,"parent":20,"hinge":[[307.4,90.05],[307.4,75.05]],"inset":0},{"f":26,"parent":20,"hinge":[[255.8,90.05],[255.8,75.05]],"inset":0}],"steps":[{"f":4,"ang":90,"a":0,"b":0.08},{"f":1,"ang":90,"a":0.02,"b":0.12},{"f":2,"ang":90,"a":0.04,"b":0.15},{"f":3,"ang":90,"a":0.08,"b":0.19},{"f":22,"ang":90,"a":0.26,"b":0.33},{"f":24,"ang":90,"a":0.26,"b":0.33},{"f":21,"ang":90,"a":0.31,"b":0.38},{"f":23,"ang":90,"a":0.31,"b":0.38},{"f":7,"ang":65,"a":0.48,"b":0.58},{"f":8,"ang":65,"a":0.48,"b":0.58},{"f":9,"ang":65,"a":0.48,"b":0.58},{"f":10,"ang":65,"a":0.48,"b":0.58},{"f":11,"ang":65,"a":0.48,"b":0.58},{"f":12,"ang":65,"a":0.48,"b":0.58},{"f":13,"ang":65,"a":0.48,"b":0.58},{"f":14,"ang":65,"a":0.48,"b":0.58},{"f":15,"ang":65,"a":0.48,"b":0.58},{"f":16,"ang":65,"a":0.48,"b":0.58},{"f":5,"ang":180,"a":0.61,"b":0.72},{"f":6,"ang":-90,"a":0.61,"b":0.72},{"f":18,"ang":90,"a":0.73,"b":0.78},{"f":17,"ang":90,"a":0.76,"b":0.81},{"f":25,"ang":178.5,"a":0.76,"b":0.83},{"f":26,"ang":178.5,"a":0.76,"b":0.83},{"f":20,"ang":90,"a":0.83,"b":0.9},{"f":19,"ang":90,"a":0.86,"b":0.97}],"folds":[[80.1,371.25,80.1,170.65],[160.7,170.65,160.7,371.25],[241.3,371.25,241.3,170.15],[321.9,170.65,321.9,371.25],[240.23,170.65,160.7,170.65],[237.8,150.65,164.2,150.65],[201,86.85,186.31,91.62],[186.31,91.62,177.22,104.12],[177.22,104.12,177.22,119.58],[177.22,119.58,186.31,132.08],[186.31,132.08,201,136.85],[201,136.85,215.69,132.08],[215.69,132.08,224.78,119.58],[224.78,119.58,224.78,104.12],[224.78,104.12,215.69,91.62],[215.69,91.62,201,86.85],[160.7,170.65,80.1,170.65],[80.1,170.65,0,170.65],[321.9,170.65,241.3,170.15],[307.4,90.05,255.8,90.05],[321.5,371.25,241.7,371.25],[240.9,371.25,161.1,371.25],[160.3,371.25,80.5,371.25],[79.7,371.25,0,371.25],[246.96,376.9,281.6,411.55],[85.76,376.9,120.4,411.55],[306.9,89.55,306.9,75.05],[256.3,75.05,256.3,89.55]],"slits":[[[201,98.85],[201,86.85]],[[193.36,101.33],[186.31,91.62]],[[188.64,107.83],[177.22,104.12]],[[188.64,115.87],[177.22,119.58]],[[193.36,122.37],[186.31,132.08]],[[201,124.85],[201,136.85]],[[208.64,122.37],[215.69,132.08]],[[213.36,115.87],[224.78,119.58]],[[213.36,107.83],[224.78,104.12]],[[208.64,101.33],[215.69,91.62]],[[188,111.85],[188.28,109.15],[189.12,106.56],[190.48,104.21],[192.3,102.19],[194.5,100.59],[196.98,99.49],[199.64,98.92],[202.36,98.92],[205.02,99.49],[207.5,100.59],[209.7,102.19],[211.52,104.21],[212.88,106.56],[213.72,109.15],[214,111.85],[213.72,114.55],[212.88,117.14],[211.52,119.49],[209.7,121.51],[207.5,123.11],[205.02,124.21],[202.36,124.78],[199.64,124.78],[196.98,124.21],[194.5,123.11],[192.3,121.51],[190.48,119.49],[189.12,117.14],[188.28,114.55],[188,111.85]],[[144.95,170.45],[144.95,167.65],[95.85,167.65],[95.85,170.45],[144.95,170.45]]],"holeLoops":[[[201,86.85],[186.31,91.62],[177.22,104.12],[177.22,119.58],[186.31,132.08],[201,136.85],[215.69,132.08],[224.78,119.58],[224.78,104.12],[215.69,91.62],[201,86.85]]],"holes":"inside","dims":[["A",[241.3,450],[321.9,450],80.6],["B",[160.7,450],[241.3,450],80.6],["H",[-8,170.65],[-8,371.25],201.1]],"ref":80.6,"size":[337.9,362.5],"root":[120.4,271],"upright":true,"mirror":false,"thin":0.01,"thickness":0.5,"slabUp":[0,1,2,3,4,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24],"hidePanelAfter":[{"faces":[5],"t":0.71}],"sideShade":0.68,"outerHoles":true};
  function buildWine(s, art) {
    return buildSheet(s, art, CFG_buildWine);
  }

  // ---------- Modèle cookie-flip (patron PDF) ----------
  const CFG_buildCookieFlip = {"faces":[[[107.45,53.1],[117.5,15.6],[119.23,11.44],[121.92,7.96],[125.39,5.3],[129.45,3.6],[133.92,3],[381.58,3],[386.05,3.6],[390.11,5.3],[393.58,7.96],[396.27,11.44],[398,15.6],[408.05,53.1]],[[107.45,53.1],[408.05,53.1],[408.54,177.99],[408.14,178.35],[107.45,178.7],[107.26,178.2]],[[107.45,53.1],[107.26,178.2],[66,163.09],[63.14,161.63],[60.77,159.56],[58.98,157],[57.85,154.06],[57.45,150.87],[57.45,80.4],[57.85,77.21],[58.98,74.28],[60.77,71.72],[63.14,69.64],[66,68.18]],[[408.05,53.1],[449.5,68.18],[452.36,69.64],[454.73,71.72],[456.52,74.28],[457.65,77.21],[458.05,80.4],[458.05,150.87],[457.65,154.06],[456.52,157],[454.73,159.56],[452.36,161.63],[449.5,163.09],[408.54,177.99]],[[408.14,178.35],[408.09,178.94],[408.56,179.41],[409.37,228.33],[409.05,228.8],[106.42,228.96],[106.24,228.39],[106.45,179.45],[107.14,179.3],[107.45,178.7]],[[408.56,179.41],[457.05,179.45],[471.47,204.5],[472.03,204.73],[472.4,204.25],[472.4,191.95],[473.04,188],[474.81,184.57],[477.52,181.86],[480.95,180.09],[484.9,179.45],[488.85,180.09],[492.28,181.86],[494.99,184.57],[496.76,188],[497.4,191.95],[497.4,221.3],[497.09,223.2],[496.24,224.84],[494.94,226.14],[493.3,226.99],[491.4,227.3],[412.05,227.3],[409.37,228.33]],[[409.05,228.8],[409.39,229.27],[409.55,254.85],[408.92,254.95],[408.37,255.24],[407.94,255.67],[407.65,256.22],[407.55,256.85],[407.55,277.85],[407.65,278.48],[407.94,279.03],[408.37,279.47],[408.92,279.75],[409.55,279.85],[409.55,304.85],[408.92,304.95],[408.37,305.24],[407.94,305.67],[407.65,306.22],[407.55,306.85],[407.55,327.85],[407.65,328.48],[407.94,329.03],[408.37,329.46],[408.92,329.75],[409.55,329.85],[409.55,355.4],[409.08,355.74],[106.45,355.9],[106.18,355.45],[105.95,329.85],[106.58,329.75],[107.13,329.46],[107.56,329.03],[107.85,328.48],[107.95,327.85],[107.95,306.85],[107.85,306.22],[107.56,305.67],[107.13,305.24],[106.58,304.95],[105.95,304.85],[105.95,279.85],[106.58,279.75],[107.13,279.47],[107.56,279.03],[107.85,278.48],[107.95,277.85],[107.95,256.85],[107.85,256.22],[107.56,255.67],[107.13,255.24],[106.58,254.95],[105.95,254.85],[105.95,229.3],[106.42,228.96]],[[409.39,229.27],[460.15,229.3],[460.15,355.4],[409.55,355.4],[409.55,329.85],[408.92,329.75],[408.37,329.46],[407.94,329.03],[407.65,328.48],[407.55,327.85],[407.55,306.85],[407.65,306.22],[407.94,305.67],[408.37,305.24],[408.92,304.95],[409.55,304.85],[409.55,279.85],[408.92,279.75],[408.37,279.47],[407.94,279.03],[407.65,278.48],[407.55,277.85],[407.55,256.85],[407.65,256.22],[407.94,255.67],[408.37,255.24],[408.92,254.95],[409.55,254.85]],[[460.15,229.3],[462.15,229.8],[510.25,229.8],[510.25,254.85],[512.5,255.35],[512.5,279.35],[510.25,279.85],[510.25,304.85],[512.5,305.35],[512.5,329.35],[510.25,329.85],[510.25,354.9],[462.15,354.9],[460.15,355.4]],[[409.08,355.74],[409.26,356.31],[409.05,405.5],[274.25,405.5],[274.25,391.5],[273.96,390.61],[273.22,390.08],[272.28,390.08],[271.54,390.61],[271.25,391.5],[270.56,395.77],[268.64,399.47],[265.72,402.4],[262.01,404.31],[257.75,405],[253.48,404.31],[249.78,402.4],[246.85,399.47],[244.94,395.77],[244.25,391.5],[243.96,390.61],[243.22,390.08],[242.28,390.08],[241.54,390.61],[241.25,391.5],[241.25,405.5],[106.45,405.5],[106.13,356.37],[106.45,355.9]],[[409.26,356.31],[412.05,357.4],[457.05,357.4],[471.48,380.46],[472.04,380.68],[472.4,380.2],[472.4,369.9],[473.04,365.95],[474.81,362.51],[477.52,359.81],[480.95,358.04],[484.9,357.4],[488.85,358.04],[492.28,359.81],[494.99,362.51],[496.76,365.95],[497.4,369.9],[497.4,399.5],[497.09,401.4],[496.24,403.04],[494.94,404.34],[493.3,405.19],[491.4,405.5],[409.05,405.5]],[[106.45,405.5],[24.1,405.5],[22.2,405.19],[20.56,404.34],[19.26,403.04],[18.41,401.4],[18.1,399.5],[18.1,369.9],[18.74,365.95],[20.51,362.51],[23.22,359.81],[26.65,358.04],[30.6,357.4],[34.55,358.04],[37.98,359.81],[40.69,362.51],[42.46,365.95],[43.1,369.9],[43.1,380.2],[43.46,380.68],[44.02,380.46],[58.45,357.4],[103.45,357.4],[106.13,356.37]],[[106.18,355.45],[55.35,355.4],[55.35,229.3],[105.95,229.3],[105.95,254.85],[106.58,254.95],[107.13,255.24],[107.56,255.67],[107.85,256.22],[107.95,256.85],[107.95,277.85],[107.85,278.48],[107.56,279.03],[107.13,279.47],[106.58,279.75],[105.95,279.85],[105.95,304.85],[106.58,304.95],[107.13,305.24],[107.56,305.67],[107.85,306.22],[107.95,306.85],[107.95,327.85],[107.85,328.48],[107.56,329.03],[107.13,329.46],[106.58,329.75],[105.95,329.85]],[[55.35,355.4],[53.35,354.9],[5.25,354.9],[5.25,329.85],[3,329.35],[3,305.35],[5.25,304.85],[5.25,279.85],[3,279.35],[3,255.35],[5.25,254.85],[5.25,229.8],[53.35,229.8],[55.35,229.3]],[[106.24,228.39],[103.45,227.3],[24.1,227.3],[22.2,226.99],[20.56,226.14],[19.26,224.84],[18.41,223.2],[18.1,221.3],[18.1,191.95],[18.74,188],[20.51,184.57],[23.22,181.86],[26.65,180.09],[30.6,179.45],[34.55,180.09],[37.98,181.86],[40.69,184.57],[42.46,188],[43.1,191.95],[43.1,204.25],[43.47,204.73],[44.03,204.5],[58.45,179.45],[106.45,179.45]]],"tree":[{"f":6,"parent":-1,"inset":0},{"f":4,"parent":6,"hinge":[[409.05,228.8],[106.42,228.96]],"inset":0},{"f":7,"parent":6,"hinge":[[409.39,229.27],[409.55,355.4]],"inset":0},{"f":9,"parent":6,"hinge":[[409.08,355.74],[106.45,355.9]],"inset":0},{"f":12,"parent":6,"hinge":[[106.18,355.45],[105.95,229.3]],"inset":0},{"f":14,"parent":4,"hinge":[[106.24,228.39],[106.45,179.45]],"inset":1},{"f":1,"parent":4,"hinge":[[408.14,178.35],[107.45,178.7]],"inset":1},{"f":5,"parent":4,"hinge":[[408.56,179.41],[409.37,228.33]],"inset":1},{"f":8,"parent":7,"hinge":[[460.15,229.3],[460.15,355.4]],"inset":1},{"f":10,"parent":9,"hinge":[[409.26,356.31],[409.05,405.5]],"inset":1},{"f":11,"parent":9,"hinge":[[106.45,405.5],[106.13,356.37]],"inset":1},{"f":13,"parent":12,"hinge":[[55.35,355.4],[55.35,229.3]],"inset":1},{"f":2,"parent":1,"hinge":[[107.45,53.1],[107.26,178.2]],"inset":2},{"f":0,"parent":1,"hinge":[[107.45,53.1],[408.05,53.1]],"inset":2},{"f":3,"parent":1,"hinge":[[408.05,53.1],[408.54,177.99]],"inset":2}],"steps":[{"f":0,"ang":90,"a":0.58,"b":0.72},{"f":1,"ang":90,"a":0.69,"b":0.83},{"f":4,"ang":90,"a":0.14,"b":0.28},{"f":2,"ang":90,"a":0.58,"b":0.72},{"f":3,"ang":90,"a":0.58,"b":0.72},{"f":14,"ang":90,"a":0.03,"b":0.17},{"f":5,"ang":90,"a":0.03,"b":0.17},{"f":7,"ang":90,"a":0.36,"b":0.5},{"f":9,"ang":90,"a":0.25,"b":0.39},{"f":12,"ang":90,"a":0.36,"b":0.5},{"f":8,"ang":180,"a":0.47,"b":0.61},{"f":10,"ang":90,"a":0.03,"b":0.17},{"f":11,"ang":90,"a":0.03,"b":0.17},{"f":13,"ang":180,"a":0.47,"b":0.61}],"folds":[[105.95,229.3,409.55,229.3],[409.55,229.3,409.55,254.85],[409.55,279.85,409.55,304.85],[409.55,329.85,409.55,355.4],[409.55,355.4,105.95,355.4],[105.95,355.4,105.95,329.85],[105.95,304.85,105.95,279.85],[105.95,254.85,105.95,229.3],[55.35,355.4,55.35,229.3],[460.15,355.4,460.15,229.3],[106.45,228.8,106.45,179.45],[107.45,178.7,408.05,178.7],[409.05,179.45,409.05,228.8],[409.05,355.9,409.05,405.5],[106.45,405.5,106.45,355.9],[107.45,178.7,107.45,53.1],[107.45,53.1,408.05,53.1],[408.05,53.1,408.05,178.7]],"slits":[[[242.75,23.6],[242.75,37.1],[242.85,37.73],[243.14,38.28],[243.57,38.72],[244.12,39],[244.75,39.1],[270.75,39.1],[271.38,39],[271.93,38.72],[272.36,38.28],[272.65,37.73],[272.75,37.1],[272.75,23.6]],[[409.55,254.85],[408.92,254.95],[408.37,255.24],[407.94,255.67],[407.65,256.22],[407.55,256.85],[407.55,277.85],[407.65,278.48],[407.94,279.03],[408.37,279.47],[408.92,279.75],[409.55,279.85]],[[409.55,304.85],[408.92,304.95],[408.37,305.24],[407.94,305.67],[407.65,306.22],[407.55,306.85],[407.55,327.85],[407.65,328.48],[407.94,329.03],[408.37,329.46],[408.92,329.75],[409.55,329.85]],[[105.95,254.85],[106.58,254.95],[107.13,255.24],[107.56,255.67],[107.85,256.22],[107.95,256.85],[107.95,277.85],[107.85,278.48],[107.56,279.03],[107.13,279.47],[106.58,279.75],[105.95,279.85]],[[105.95,304.85],[106.58,304.95],[107.13,305.24],[107.56,305.67],[107.85,306.22],[107.95,306.85],[107.95,327.85],[107.85,328.48],[107.56,329.03],[107.13,329.46],[106.58,329.75],[105.95,329.85]],[[156.95,82.1],[157.36,79.57],[158.49,77.37],[160.22,75.64],[162.42,74.51],[164.95,74.1],[350.95,74.1],[353.48,74.51],[355.68,75.64],[357.41,77.37],[358.54,79.57],[358.95,82.1],[358.95,150.1],[358.54,152.63],[357.41,154.83],[355.68,156.56],[353.48,157.69],[350.95,158.1],[164.95,158.1],[162.42,157.69],[160.22,156.56],[158.49,154.83],[157.36,152.63],[156.95,150.1],[156.95,82.1]]],"dims":[["A",[3,419.5],[306.6,419.5],303.6],["B",[3,435.5],[129.1,435.5],126.1],["H",[526.5,3],[526.5,53.6],50.6]],"ref":303.6,"size":[509.5,402.5],"root":[257.75,292.35],"down":false,"upright":false,"mirror":false,"thin":0.2};
  function buildCookieFlip(s, art) {
    return buildSheet(s, art, { ...CFG_buildCookieFlip, windowHoles: true }); // le couvercle a sa vraie fenêtre (on la voit en vue de dessus une fois fermé)
  }

  // ---------- Caisse d'expédition à 6 cases (354 × 204 × 204 mm, modèle 200230, PDF source et vidéo) ----------
  // Quatre faces et patte de collage, quatre rabats de dessus, quatre rabats de fond qui forment le plancher puis les cloisons (2 × 3 cases).
  const CFG_buildCrate6 = {"faces":[[[45,103],[399,103],[399,307],[45,307]],[[399,103],[603,103],[603,307],[399,307]],[[603,103],[957,103],[957,307],[603,307]],[[957,103],[1160,103],[1160,307],[957,307]],[[45,103],[45,307],[0,295],[0,115]],[[48,0],[396,0],[396,103],[48,103]],[[402,0],[600,0],[600,103],[402,103]],[[606,0],[954,0],[954,103],[606,103]],[[960,0],[1157,0],[1157,103],[960,103]],[[48,307],[396,307],[396,408.4],[48,408.4]],[[48,408.4],[396,408.4],[396,607],[282.5,607],[282.5,507],[277.5,507],[277.5,607],[164.5,607],[164.5,507],[159.5,507],[159.5,607],[48,607]],[[606,307],[954,307],[954,408.4],[606,408.4]],[[606,408.4],[954,408.4],[954,607],[840.5,607],[840.5,507],[835.5,507],[835.5,607],[722.5,607],[722.5,507],[717.5,507],[717.5,607],[606,607]],[[402,307],[600,307],[600,424],[505,424],[505,310],[497,310],[497,424],[402,424]],[[402,424],[497,424],[497,523],[505,523],[505,424],[600,424],[600,622],[402,622]],[[960,307],[1157,307],[1157,424],[1063,424],[1063,310],[1055,310],[1055,424],[960,424]],[[960,424],[1055,424],[1055,523],[1063,523],[1063,424],[1157,424],[1157,622],[960,622]]],"tree":[{"f":0,"parent":-1,"inset":0,"art":"front"},{"f":1,"parent":0,"hinge":[[399,103],[399,307]],"inset":0,"art":"sideR"},{"f":2,"parent":1,"hinge":[[603,103],[603,307]],"inset":0,"art":"back"},{"f":3,"parent":2,"hinge":[[957,103],[957,307]],"inset":0,"art":"sideL"},{"f":4,"parent":0,"hinge":[[45,103],[45,307]],"inset":0},{"f":5,"parent":0,"hinge":[[48,103],[396,103]],"inset":0,"art":"lidTop"},{"f":6,"parent":1,"hinge":[[402,103],[600,103]],"inset":0},{"f":7,"parent":2,"hinge":[[606,103],[954,103]],"inset":0},{"f":8,"parent":3,"hinge":[[960,103],[1157,103]],"inset":0},{"f":9,"parent":0,"hinge":[[48,307],[396,307]],"inset":0},{"f":10,"parent":9,"hinge":[[48,408.4],[396,408.4]],"inset":0},{"f":11,"parent":2,"hinge":[[606,307],[954,307]],"inset":0},{"f":12,"parent":11,"hinge":[[606,408.4],[954,408.4]],"inset":0},{"f":13,"parent":1,"hinge":[[402,307],[600,307]],"inset":0},{"f":14,"parent":13,"hinge":[[402,424],[600,424]],"inset":0},{"f":15,"parent":3,"hinge":[[960,307],[1157,307]],"inset":0},{"f":16,"parent":15,"hinge":[[960,424],[1157,424]],"inset":0}],"steps":[{"f":1,"ang":-90,"a":0,"b":0.22},{"f":2,"ang":-90,"a":0.03,"b":0.24},{"f":3,"ang":-90,"a":0.05,"b":0.26},{"f":4,"ang":-90,"a":0,"b":0.2},{"f":14,"ang":-90,"a":0.27,"b":0.36},{"f":13,"ang":-90,"a":0.34,"b":0.45},{"f":13,"move":[0,-3,0],"a":0.34,"b":0.45},{"f":16,"ang":-90,"a":0.29,"b":0.38},{"f":15,"ang":-90,"a":0.36,"b":0.47},{"f":15,"move":[0,-3,0],"a":0.36,"b":0.47},{"f":12,"ang":-90,"a":0.45,"b":0.54},{"f":11,"ang":-90,"a":0.52,"b":0.63},{"f":10,"ang":-90,"a":0.57,"b":0.6599999999999999},{"f":9,"ang":-90,"a":0.6399999999999999,"b":0.75},{"f":6,"ang":-90,"a":0.76,"b":0.86},{"f":8,"ang":-90,"a":0.76,"b":0.86},{"f":5,"ang":-90,"a":0.85,"b":0.94},{"f":5,"move":[0,-3,0],"a":0.85,"b":0.94},{"f":7,"ang":-90,"a":0.89,"b":0.98},{"f":7,"move":[0,-3,0],"a":0.89,"b":0.98}],"folds":[[399,103,399,307],[603,103,603,307],[957,103,957,307],[45,103,45,307],[48,103,396,103],[48,307,396,307],[48,408.4,396,408.4],[402,103,600,103],[402,307,600,307],[402,424,497,424],[505,424,600,424],[606,103,954,103],[606,307,954,307],[606,408.4,954,408.4],[960,103,1157,103],[960,307,1157,307],[960,424,1055,424],[1063,424,1157,424]],"slits":[],"holeLoops":[],"holes":false,"dims":[["A",[45,650],[399,650],354],["B",[399,650],[603,650],204],["H",[-25,103],[-25,307],204]],"ref":354,"size":[1160,622],"root":[222,205],"upright":true,"mirror":false,"thickness":3,"edgeColor":"#d9d7d2","hidePanelAfter":[{"faces":[4],"t":0.24}]};
  function buildCrate6(s, art) {
    return buildSheet(s, art, CFG_buildCrate6);
  }

  // ---------- Coffret à anses (200,6 × 200,6 × 150,6 mm, modèle 116140, PDF source et vidéo) ----------
  // Fond, deux façades, deux côtés collés, demi-couvercles à anses et couvercle fendu qui se rabat par-dessus les anses.
  const CFG_buildHandleBox = {"faces":[[[225.6,305.9],[426.2,305.9],[426.2,506.5],[225.6,506.5]],[[225.6,155.3],[426.2,155.3],[426.2,305.9],[225.6,305.9]],[[225.6,506.5],[426.2,506.5],[426.2,657.1],[225.6,657.1]],[[225.6,657.1],[426.2,657.1],[426.2,857.1],[225.6,857.1]],[[227,857.1],[424.4,857.1],[424.4,871.3],[421.8,879.1],[412.3,884.3],[238.5,884.3],[229.6,879.1],[227,871.3]],[[25.2,155.3],[225.6,155.3],[225.6,305.9],[25.2,305.9]],[[426.2,155.3],[626.8,155.3],[626.8,305.9],[426.2,305.9]],[[25.2,155.3],[25.2,305.9],[0,299.4],[0,161.9]],[[626.8,155.3],[626.8,305.9],[652,299.4],[652,161.9]],[[25.2,305.9],[225.6,305.9],[219.1,331],[31.7,331]],[[426.2,305.9],[626.8,305.9],[620.3,331],[432.7,331]],[[25.2,155.3],[25.2,55.7],[222.4,55.7],[222.4,143.2],[224.8,146.2],[224.8,155.3]],[[626.8,155.3],[626.8,55.7],[429.4,55.7],[429.4,143.2],[427,146.2],[427,155.3]],[[50.17,55.7],[50.17,10.4],[50.3,8.77],[50.68,7.19],[51.3,5.68],[52.16,4.29],[53.22,3.05],[54.46,1.99],[55.85,1.13],[57.36,0.51],[58.94,0.13],[60.57,0],[192.89,0],[194.52,0.13],[196.1,0.51],[197.61,1.13],[199,1.99],[200.24,3.05],[201.3,4.29],[202.16,5.68],[202.78,7.19],[203.16,8.77],[203.29,10.4],[203.29,55.7],[175.61,55.7],[175.61,35.49],[175.48,33.86],[175.1,32.28],[174.48,30.77],[173.62,29.38],[172.56,28.14],[171.32,27.08],[169.93,26.22],[168.42,25.6],[166.84,25.22],[165.21,25.09],[85.66,25.09],[84.03,25.22],[82.45,25.6],[80.94,26.22],[79.55,27.08],[78.31,28.14],[77.25,29.38],[76.39,30.77],[75.77,32.28],[75.39,33.86],[75.26,35.49],[75.26,55.7]],[[601.63,55.7],[601.63,10.4],[601.5,8.77],[601.12,7.19],[600.5,5.68],[599.64,4.29],[598.58,3.05],[597.34,1.99],[595.95,1.13],[594.44,0.51],[592.86,0.13],[591.23,0],[458.91,0],[457.28,0.13],[455.7,0.51],[454.19,1.13],[452.8,1.99],[451.56,3.05],[450.5,4.29],[449.64,5.68],[449.02,7.19],[448.64,8.77],[448.51,10.4],[448.51,55.7],[473.6,55.7],[473.6,35.49],[473.73,33.86],[474.11,32.28],[474.73,30.77],[475.59,29.38],[476.65,28.14],[477.89,27.08],[479.28,26.22],[480.79,25.6],[482.37,25.22],[484,25.09],[563.55,25.09],[565.18,25.22],[566.76,25.6],[568.27,26.22],[569.66,27.08],[570.9,28.14],[571.96,29.38],[572.82,30.77],[573.44,32.28],[573.82,33.86],[573.95,35.49],[573.95,55.7]]],"tree":[{"f":0,"parent":-1,"inset":0},{"f":1,"parent":0,"hinge":[[225.6,305.9],[426.2,305.9]],"inset":0,"art":"back"},{"f":2,"parent":0,"hinge":[[225.6,506.5],[426.2,506.5]],"inset":0,"art":"front"},{"f":3,"parent":2,"hinge":[[225.6,657.1],[426.2,657.1]],"inset":0,"art":"lidTop"},{"f":4,"parent":3,"hinge":[[227,857.1],[424.4,857.1]],"inset":0},{"f":5,"parent":1,"hinge":[[225.6,155.3],[225.6,305.9]],"inset":0,"art":"sideL"},{"f":6,"parent":1,"hinge":[[426.2,155.3],[426.2,305.9]],"inset":0,"art":"sideR"},{"f":7,"parent":5,"hinge":[[25.2,155.3],[25.2,305.9]],"inset":0},{"f":8,"parent":6,"hinge":[[626.8,155.3],[626.8,305.9]],"inset":0},{"f":9,"parent":5,"hinge":[[25.2,305.9],[225.6,305.9]],"inset":0},{"f":10,"parent":6,"hinge":[[426.2,305.9],[626.8,305.9]],"inset":0},{"f":11,"parent":5,"hinge":[[25.2,155.3],[224.8,155.3]],"inset":0},{"f":12,"parent":6,"hinge":[[626.8,155.3],[427,155.3]],"inset":0},{"f":13,"parent":11,"hinge":[[50.17,55.7],[203.29,55.7]],"inset":0},{"f":14,"parent":12,"hinge":[[601.63,55.7],[448.51,55.7]],"inset":0}],"steps":[{"f":1,"ang":90,"a":0,"b":0.18},{"f":9,"ang":90,"a":0.19,"b":0.3},{"f":9,"move":[0,-0.9,0],"a":0.19,"b":0.3},{"f":10,"ang":90,"a":0.19,"b":0.3},{"f":10,"move":[0,-0.9,0],"a":0.19,"b":0.3},{"f":7,"ang":90,"a":0.19,"b":0.3},{"f":7,"move":[0.9,0,0],"a":0.19,"b":0.3},{"f":8,"ang":90,"a":0.19,"b":0.3},{"f":8,"move":[-0.9,0,0],"a":0.19,"b":0.3},{"f":5,"ang":90,"a":0.32,"b":0.48},{"f":6,"ang":90,"a":0.32,"b":0.48},{"f":11,"ang":90,"a":0.51,"b":0.66},{"f":13,"ang":-90,"a":0.51,"b":0.66},{"f":12,"ang":90,"a":0.51,"b":0.66},{"f":14,"ang":-90,"a":0.51,"b":0.66},{"f":2,"ang":90,"a":0.68,"b":0.79},{"f":4,"ang":90,"a":0.8,"b":0.87},{"f":3,"ang":90,"a":0.82,"b":0.97},{"f":3,"move":[0,0.9,0],"a":0.82,"b":0.97}],"folds":[[225.6,305.9,426.2,305.9],[225.6,506.5,426.2,506.5],[225.6,657.1,426.2,657.1],[227,857.1,424.4,857.1],[225.6,155.3,225.6,305.9],[426.2,155.3,426.2,305.9],[25.2,155.3,25.2,305.9],[626.8,155.3,626.8,305.9],[25.2,305.9,225.6,305.9],[426.2,305.9,626.8,305.9],[25.2,155.3,224.8,155.3],[427,155.3,626.8,155.3],[50.17,55.7,75.26,55.7],[175.61,55.7,203.29,55.7],[576.54,55.7,601.63,55.7],[448.51,55.7,476.19,55.7]],"slits":[[[324.1,688],[327.7,688],[327.7,838],[324.1,838],[324.1,800],[324.1,750],[324.1,688]]],"holeLoops":[],"holes":true,"dims":[["A",[225.6,700],[426.2,700],200.6],["B",[205.6,305.9],[205.6,506.5],200.6],["H",[205.6,155.3],[205.6,305.9],150.6]],"ref":200.6,"size":[652,884.3],"root":[325.9,406.2],"thickness":0.5,"slabUp":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14],"thin":0.01};
  function buildHandleBox(s, art) {
    return buildSheet(s, art, CFG_buildHandleBox);
  }

  // ---------- Coffret haut à cale percée (120,6 × 120,6 × 301,1 mm, modèle 100250, PDF source et vidéo) ----------
  // Quatre faces et patte de collage, fond à encoche et languette, cale de col percée (bord fendu, contremarche, plateau), couvercle à languette et oreilles.
  const CFG_buildNeckBox = {"faces":[[[377.8,186.9],[497.7,186.9],[497.7,487.9],[377.8,487.9]],[[257.2,186.9],[377.8,186.9],[377.8,487.9],[257.2,487.9]],[[136.6,186.9],[257.2,186.9],[257.2,487.9],[136.6,487.9]],[[16,186.9],[136.6,186.9],[136.6,487.9],[16,487.9]],[[16,186.9],[16,487.9],[0,483.7],[0,191.5]],[[257.2,186.9],[291.2,153.3],[343.5,153.3],[377.8,186.9]],[[291.2,153.3],[257.8,119.3],[376.8,119.3],[343.5,153.3]],[[257.8,119.3],[257.8,33.7],[376.8,33.7],[376.8,119.3]],[[257.8,119.3],[224.5,109.8],[224.5,42.5],[257.8,33.7]],[[376.8,33.7],[410.5,42.5],[410.5,109.8],[376.8,119.3]],[[257.8,33.7],[267,0],[367.6,0],[376.8,33.7]],[[136.9,186.9],[139.5,183.7],[140.8,153.3],[223.2,153.3],[257.2,186.9]],[[377.8,186.9],[412.1,153.3],[493.8,153.3],[494.4,183.7],[497.7,186.9]],[[16,186.9],[16,67.9],[136.6,67.9],[136.6,186.9]],[[35.9,67.9],[35.9,51.6],[116.7,51.6],[116.7,67.9]],[[35.9,67.9],[35.9,51.6],[23.2,51.6],[19.3,52.9],[16.7,55.6],[16,58.2],[16,63.7]],[[116.7,67.9],[116.7,51.6],[129.4,51.6],[133.3,52.9],[135.9,55.6],[136.6,58.2],[136.6,63.7]],[[16,487.9],[136.6,487.9],[136.6,568.6],[133,572.2],[99.7,572.2],[96.4,568.6],[96.4,548.4],[55.9,548.4],[55.9,568.6],[52.6,572.2],[19.3,572.2],[16,568.6]],[[136.6,487.9],[257.2,487.9],[257.2,544.1],[200.3,544.1],[197.1,540.5],[197.1,528.1]],[[257.2,487.9],[377.8,487.9],[337.6,548.4],[337.6,568.6],[333.7,572.2],[301,572.2],[297.4,568.6],[297.4,548.4]],[[377.8,487.9],[497.7,487.9],[437.9,528.1],[437.9,540.5],[434.3,544.1],[377.8,544.1]]],"tree":[{"f":0,"parent":-1,"inset":0,"art":"back"},{"f":1,"parent":0,"hinge":[[377.8,186.9],[377.8,487.9]],"inset":0,"art":"sideL"},{"f":2,"parent":1,"hinge":[[257.2,186.9],[257.2,487.9]],"inset":0,"art":"front"},{"f":3,"parent":2,"hinge":[[136.6,186.9],[136.6,487.9]],"inset":0,"art":"sideR"},{"f":4,"parent":3,"hinge":[[16,186.9],[16,487.9]],"inset":0},{"f":5,"parent":1,"hinge":[[257.2,186.9],[377.8,186.9]],"inset":0},{"f":6,"parent":5,"hinge":[[291.2,153.3],[343.5,153.3]],"inset":0},{"f":7,"parent":6,"hinge":[[257.8,119.3],[376.8,119.3]],"inset":0},{"f":8,"parent":7,"hinge":[[257.8,33.7],[257.8,119.3]],"inset":0},{"f":9,"parent":7,"hinge":[[376.8,33.7],[376.8,119.3]],"inset":0},{"f":10,"parent":7,"hinge":[[257.8,33.7],[376.8,33.7]],"inset":0},{"f":11,"parent":2,"hinge":[[136.9,186.9],[257.2,186.9]],"inset":0},{"f":12,"parent":0,"hinge":[[377.8,186.9],[497.7,186.9]],"inset":0},{"f":13,"parent":3,"hinge":[[16,186.9],[136.6,186.9]],"inset":0,"art":"lidTop"},{"f":14,"parent":13,"hinge":[[35.9,67.9],[116.7,67.9]],"inset":0},{"f":15,"parent":14,"hinge":[[35.9,51.6],[35.9,67.9]],"inset":0},{"f":16,"parent":14,"hinge":[[116.7,51.6],[116.7,67.9]],"inset":0},{"f":17,"parent":3,"hinge":[[16,487.9],[136.6,487.9]],"inset":0},{"f":18,"parent":2,"hinge":[[136.6,487.9],[257.2,487.9]],"inset":0},{"f":19,"parent":1,"hinge":[[257.2,487.9],[377.8,487.9]],"inset":0},{"f":20,"parent":0,"hinge":[[377.8,487.9],[497.7,487.9]],"inset":0}],"steps":[{"f":1,"ang":90,"a":0,"b":0.18},{"f":2,"ang":90,"a":0.02,"b":0.19999999999999998},{"f":3,"ang":90,"a":0.04,"b":0.22},{"f":4,"ang":90,"a":0,"b":0.16},{"f":18,"ang":90,"a":0.23,"b":0.31},{"f":20,"ang":90,"a":0.23,"b":0.31},{"f":17,"ang":90,"a":0.29,"b":0.37},{"f":17,"move":[0,-0.6,0],"a":0.29,"b":0.37},{"f":19,"ang":90,"a":0.34,"b":0.42},{"f":19,"move":[0,-1.2,0],"a":0.34,"b":0.42},{"f":8,"ang":90,"a":0.46,"b":0.56},{"f":9,"ang":90,"a":0.46,"b":0.56},{"f":10,"ang":90,"a":0.46,"b":0.56},{"f":5,"ang":90,"a":0.54,"b":0.7},{"f":6,"ang":90,"a":0.54,"b":0.7},{"f":7,"ang":-90,"a":0.54,"b":0.7},{"f":11,"ang":90,"a":0.72,"b":0.79},{"f":12,"ang":90,"a":0.72,"b":0.79},{"f":15,"ang":178.5,"a":0.78,"b":0.84},{"f":16,"ang":178.5,"a":0.78,"b":0.84},{"f":14,"ang":90,"a":0.84,"b":0.9},{"f":13,"ang":90,"a":0.87,"b":0.97},{"f":13,"move":[0,-0.05,0],"a":0.87,"b":0.97}],"folds":[[377.8,186.9,377.8,487.9],[257.2,186.9,257.2,487.9],[136.6,186.9,136.6,487.9],[16,186.9,16,487.9],[257.2,186.9,377.8,186.9],[291.2,153.3,343.5,153.3],[257.8,119.3,376.8,119.3],[257.8,33.7,257.8,119.3],[376.8,33.7,376.8,119.3],[257.8,33.7,376.8,33.7],[136.9,186.9,257.2,186.9],[377.8,186.9,497.7,186.9],[16,186.9,136.6,186.9],[35.9,67.9,116.7,67.9],[35.9,51.6,35.9,67.9],[116.7,51.6,116.7,67.9],[16,487.9,136.6,487.9],[136.6,487.9,257.2,487.9],[257.2,487.9,377.8,487.9],[377.8,487.9,497.7,487.9]],"slits":[[[332.4,92.8],[332.1,95.7],[331.2,98.6],[329.8,101.2],[327.9,103.4],[325.7,105.3],[323.1,106.7],[320.3,107.6],[317.3,107.8],[314.4,107.6],[311.6,106.7],[309,105.3],[306.7,103.4],[304.8,101.2],[303.4,98.6],[302.6,95.7],[302.3,92.8],[302.6,89.9],[303.4,87.1],[304.8,84.5],[306.7,82.2],[309,80.3],[311.6,78.9],[314.4,78.1],[317.3,77.8],[320.3,78.1],[323.1,78.9],[325.7,80.3],[327.9,82.2],[329.8,84.5],[331.2,87.1],[332.1,89.9],[332.4,92.8]],[[276.8,183],[357.8,183],[357.8,185.9],[317.3,185.9],[276.8,185.9],[276.8,183]]],"holeLoops":[],"holes":true,"dims":[["A",[136.6,592.2],[257.2,592.2],120.6],["B",[257.2,592.2],[377.8,592.2],120.6],["H",[-13.4,186.9],[-13.4,487.9],301.1]],"ref":120.6,"size":[497.9,572],"root":[437.9,337.4],"upright":true,"mirror":false,"thin":0.01,"hidePanelAfter":[{"faces":[4],"t":0.23},{"faces":[5,11],"t":0.965}]};
  function buildNeckBox(s, art) {
    return buildSheet(s, art, CFG_buildNeckBox);
  }

  // ---------- Coffret à fenêtre et anses (120 × 120 × 121 mm, modèle 112084, PDF source et vidéo) ----------
  // Quatre faces et patte de collage (fenêtre sur la face avant), fond à encliquetage, deux demi-dessus à anses et deux volets fendus.
  const CFG_buildWindowHandleBox = {"faces":[[[256,119.5],[376,119.5],[376,240.5],[256,240.5]],[[136,119.5],[256,119.5],[256,240.5],[136,240.5]],[[16,119.5],[136,119.5],[136,240.5],[16,240.5]],[[376,119.5],[495.5,119.5],[495.5,240.5],[376,240.5]],[[16,119.5],[16,240.5],[0,236.01],[0,124.28]],[[16,119.5],[43.72,9.07],[44.4,6.95],[45.3,5.1],[46.43,3.54],[47.77,2.27],[49.34,1.27],[51.12,0.56],[53.13,0.14],[55.36,0],[96.64,0],[98.87,0.14],[100.88,0.56],[102.66,1.27],[104.23,2.27],[105.57,3.54],[106.7,5.1],[107.6,6.95],[108.28,9.07],[136,119.5]],[[255.98,119.86],[256,119.5],[283.72,9.07],[284.4,6.95],[285.3,5.1],[286.43,3.54],[287.77,2.27],[289.34,1.27],[291.12,0.56],[293.13,0.14],[295.36,0],[336.64,0],[338.87,0.14],[340.88,0.56],[342.66,1.27],[344.23,2.27],[345.57,3.54],[346.7,5.1],[347.6,6.95],[348.28,9.07],[376,119.5]],[[136.5,60.3],[255.5,60.3],[255.5,119.5],[136.5,119.5]],[[376.5,60.3],[495,60.3],[495,119.5],[376.5,119.5]],[[152,60.3],[152.2,60.28],[152.56,60.13],[152.83,59.86],[152.98,59.5],[153,59.3],[152.98,59.09],[152.83,58.74],[152.56,58.47],[152.2,58.32],[152,58.3],[151.04,58.3],[152.3,49.54],[155.13,41.43],[159.39,34.12],[164.9,27.78],[171.48,22.56],[178.97,18.63],[187.2,16.16],[196,15.3],[204.8,16.16],[213.03,18.63],[220.52,22.56],[227.1,27.78],[232.61,34.12],[236.87,41.43],[239.7,49.54],[240.96,58.3],[240,58.3],[239.8,58.32],[239.44,58.47],[239.17,58.74],[239.02,59.09],[239,59.3],[239.02,59.5],[239.17,59.86],[239.44,60.13],[239.8,60.28],[232,60.3],[231.27,53.04],[229.17,46.28],[225.85,40.17],[221.46,34.84],[216.13,30.44],[210.01,27.13],[203.26,25.03],[196,24.3],[188.74,25.03],[181.99,27.13],[175.87,30.44],[170.54,34.84],[166.15,40.17],[162.83,46.28],[160.73,53.04],[160,60.3]],[[391.75,60.3],[391.95,60.28],[392.31,60.13],[392.58,59.86],[392.73,59.5],[392.75,59.3],[392.73,59.09],[392.58,58.74],[392.31,58.47],[391.95,58.32],[391.75,58.3],[390.79,58.3],[392.05,49.54],[394.88,41.43],[399.14,34.12],[404.65,27.78],[411.23,22.56],[418.72,18.63],[426.95,16.16],[435.75,15.3],[444.55,16.16],[452.78,18.63],[460.27,22.56],[466.85,27.78],[472.36,34.12],[476.62,41.43],[479.45,49.54],[480.71,58.3],[479.75,58.3],[479.55,58.32],[479.19,58.47],[478.92,58.74],[478.77,59.09],[478.75,59.3],[478.77,59.5],[478.92,59.86],[479.19,60.13],[479.55,60.28],[471.75,60.3],[471.02,53.04],[468.92,46.28],[465.6,40.17],[461.21,34.84],[455.88,30.44],[449.76,27.13],[443.01,25.03],[435.75,24.3],[428.49,25.03],[421.74,27.13],[415.62,30.44],[410.29,34.84],[405.9,40.17],[402.58,46.28],[400.48,53.04],[399.75,60.3]],[[135.5,324.5],[102,324.5],[100.59,324.4],[99.38,324.12],[98.34,323.65],[97.5,323],[96.84,322.15],[96.37,321.12],[96.09,319.9],[96,318.5],[96,300.5],[56,300.5],[56,318.5],[55.91,319.9],[55.62,321.12],[55.16,322.15],[54.5,323],[53.66,323.65],[52.63,324.12],[51.41,324.4],[50,324.5],[16.5,324.5],[16.5,240.8],[16.5,240.5],[135.5,240.5]],[[255.5,299.5],[202,299.5],[200.59,299.4],[199.37,299.12],[198.34,298.65],[197.5,298],[196.84,297.15],[196.37,296.12],[196.09,294.9],[196,293.5],[196,280.5],[136.4,240.5],[255.5,240.5]],[[375.88,240.31],[375.68,240.41],[335.75,300.5],[335.75,318.5],[335.66,319.9],[335.38,321.12],[334.91,322.15],[334.25,323],[333.41,323.65],[332.37,324.12],[331.16,324.4],[329.75,324.5],[302.25,324.5],[300.84,324.4],[299.63,324.12],[298.59,323.65],[297.75,323],[297.09,322.15],[296.62,321.12],[296.34,319.9],[296.25,318.5],[296.25,300.5],[256.4,240.5]],[[495.5,240.5],[436,280.5],[436,293.5],[435.91,294.9],[435.63,296.12],[435.16,297.15],[434.5,298],[433.66,298.65],[432.62,299.12],[431.41,299.4],[430,299.5],[376.5,299.5],[376.5,240.5]]],"tree":[{"f":0,"parent":-1,"inset":0,"art":"front"},{"f":1,"parent":0,"hinge":[[256,119.5],[256,240.5]],"inset":0,"art":"sideL"},{"f":2,"parent":1,"hinge":[[136,119.5],[136,240.5]],"inset":0,"art":"back"},{"f":3,"parent":0,"hinge":[[376,119.5],[376,240.5]],"inset":0,"art":"sideR"},{"f":4,"parent":2,"hinge":[[16,119.5],[16,240.5]],"inset":0},{"f":5,"parent":2,"hinge":[[16,119.5],[136,119.5]],"inset":0},{"f":6,"parent":0,"hinge":[[256,119.5],[376,119.5]],"inset":0,"art":"lidTop"},{"f":7,"parent":1,"hinge":[[136,119.5],[256,119.5]],"inset":0},{"f":8,"parent":3,"hinge":[[376,119.5],[495.5,119.5]],"inset":0},{"f":9,"parent":7,"hinge":[[152,60.3],[240,60.3]],"inset":0},{"f":10,"parent":8,"hinge":[[391.75,60.3],[479.75,60.3]],"inset":0},{"f":11,"parent":2,"hinge":[[16,240.5],[136,240.5]],"inset":0},{"f":12,"parent":1,"hinge":[[136,240.5],[256,240.5]],"inset":0},{"f":13,"parent":0,"hinge":[[256,240.5],[376,240.5]],"inset":0},{"f":14,"parent":3,"hinge":[[376,240.5],[495.5,240.5]],"inset":0}],"steps":[{"f":4,"ang":90,"a":0,"b":0.1},{"f":1,"ang":90,"a":0,"b":0.16},{"f":2,"ang":90,"a":0.02,"b":0.18},{"f":3,"ang":90,"a":0.1,"b":0.22},{"f":14,"ang":90,"a":0.23,"b":0.33},{"f":12,"ang":90,"a":0.29,"b":0.39},{"f":12,"move":[0,-0.3,0],"a":0.29,"b":0.39},{"f":11,"ang":90,"a":0.36,"b":0.46},{"f":11,"move":[0,-0.6,0],"a":0.36,"b":0.46},{"f":13,"ang":90,"a":0.44,"b":0.57},{"f":13,"move":[0,-0.9,0],"a":0.44,"b":0.57},{"f":9,"ang":-90,"a":0.6,"b":0.7},{"f":10,"ang":-90,"a":0.6,"b":0.7},{"f":8,"ang":90,"a":0.7,"b":0.79},{"f":7,"ang":90,"a":0.73,"b":0.82},{"f":5,"ang":90,"a":0.82,"b":0.9},{"f":5,"move":[0,-0.6,0],"a":0.82,"b":0.9},{"f":6,"ang":90,"a":0.89,"b":0.98},{"f":6,"move":[0,-1.2,0],"a":0.89,"b":0.98}],"folds":[[256,119.5,256,240.5],[136,119.5,136,240.5],[376,119.5,376,240.5],[16,119.5,16,240.5],[16,119.5,136,119.5],[256,119.5,376,119.5],[136,119.5,256,119.5],[376,119.5,495.5,119.5],[152,60.3,160,60.3],[232,60.3,240,60.3],[391.75,60.3,399.75,60.3],[471.75,60.3,479.75,60.3],[16,240.5,136,240.5],[136,240.5,256,240.5],[256,240.5,376,240.5],[376,240.5,495.5,240.5]],"slits":[[[74.5,16.5],[74.53,16.19],[74.62,15.91],[74.76,15.66],[74.94,15.44],[75.16,15.25],[75.42,15.11],[75.7,15.03],[76,15],[76.3,15.03],[76.58,15.11],[76.84,15.25],[77.06,15.44],[77.24,15.66],[77.38,15.91],[77.47,16.19],[77.5,16.5],[77.5,103.5],[77.47,103.8],[77.38,104.08],[77.24,104.33],[77.06,104.56],[76.84,104.74],[76.58,104.88],[76.3,104.97],[76,105],[75.7,104.97],[75.42,104.88],[75.16,104.74],[74.94,104.56],[74.76,104.33],[74.62,104.08],[74.53,103.8],[74.5,103.5],[74.5,16.5]],[[314.5,16.5],[314.53,16.19],[314.62,15.91],[314.76,15.66],[314.94,15.44],[315.16,15.25],[315.42,15.11],[315.7,15.03],[316,15],[316.3,15.03],[316.58,15.11],[316.84,15.25],[317.06,15.44],[317.24,15.66],[317.38,15.91],[317.47,16.19],[317.5,16.5],[317.5,103.5],[317.47,103.8],[317.38,104.08],[317.24,104.33],[317.06,104.56],[316.84,104.74],[316.58,104.88],[316.3,104.97],[316,105],[315.7,104.97],[315.42,104.88],[315.16,104.74],[314.94,104.56],[314.76,104.33],[314.62,104.08],[314.53,103.8],[314.5,103.5],[314.5,16.5]],[[268,147.5],[268.33,144.27],[269.26,141.27],[270.73,138.55],[272.69,136.18],[275.05,134.23],[277.77,132.75],[280.78,131.82],[284,131.5],[348,131.5],[351.22,131.82],[354.23,132.75],[356.95,134.23],[359.31,136.18],[361.27,138.55],[362.74,141.27],[363.67,144.27],[364,147.5],[364,212.5],[363.67,215.72],[362.74,218.72],[361.27,221.44],[359.31,223.81],[356.95,225.76],[354.23,227.24],[351.22,228.17],[348,228.5],[284,228.5],[280.78,228.17],[277.77,227.24],[275.05,225.76],[272.69,223.81],[270.73,221.44],[269.26,218.72],[268.33,215.72],[268,212.5],[268,147.5]]],"holeLoops":[],"holes":true,"dims":[["A",[256,335.99],[376,335.99],120],["B",[376,335.99],[495.5,335.99],120],["H",[-16,119.5],[-16,240.5],121]],"ref":120,"size":[495.5,324.5],"root":[316,180],"upright":true,"flip":true,"thickness":0.5,"slabUp":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14],"thin":0.01,"hidePanelAfter":[{"faces":[4],"t":0.23}]};
  function buildWindowHandleBox(s, art) {
    return buildSheet(s, art, CFG_buildWindowHandleBox);
  }

  // ---------- Coffret postal à languette de sécurité (313 × 202 × 62 mm, modèle 150013, PDF source et vidéo) ----------
  // Fond, deux parois doubles à ergots, avant et dos à pattes, couvercle à rabats, languette de sécurité prise dans le fond.
  const CFG_buildSafetyMailer = {"faces":[[[558,130.5],[356,130.5],[356,443.5],[558,443.5],[558,318.25],[528,318.25],[528,255.75],[558,255.75]],[[618.5,133],[558,133],[558,223.5],[561,223.5],[561,255.75],[580,255.75],[581.61,255.91],[583.11,256.37],[584.47,257.11],[585.66,258.09],[586.63,259.27],[587.37,260.63],[587.84,262.13],[588,263.75],[588,310.25],[587.84,311.86],[587.37,313.36],[586.63,314.72],[585.66,315.9],[584.47,316.88],[583.11,317.62],[581.61,318.08],[580,318.25],[561,318.25],[561,350.5],[558,350.5],[558,441],[618.5,441]],[[618.5,52],[561,52],[561,131.5],[559.5,133],[618.5,133]],[[618.5,441],[559.5,441],[561,442.5],[561,522],[618.5,522]],[[558,130.5],[356,130.5],[356,68.5],[558,68.5]],[[558,68.5],[356,68.5],[357.5,63.5],[556.5,63.5]],[[556.5,63.5],[357.5,63.5],[357.5,3.75],[397.5,3.75],[398.5,0],[435.5,0],[436.5,3.75],[477.5,3.75],[478.5,0],[515.5,0],[516.5,3.75],[556.5,3.75]],[[558,443.5],[356,443.5],[356,505.5],[558,505.5]],[[558,505.5],[356,505.5],[357.5,510.5],[556.5,510.5]],[[556.5,510.5],[357.5,510.5],[357.5,570.25],[397.5,570.25],[398.5,574],[435.5,574],[436.5,570.25],[477.5,570.25],[478.5,574],[515.5,574],[516.5,570.25],[556.5,570.25]],[[356,132],[295,132],[294,135.5],[294,438.5],[295,442],[356,442]],[[354.5,132],[353,129],[353,51],[295,51],[295,132]],[[354.5,442],[295,442],[295,523],[353,523],[353,445]],[[294,135.5],[90.5,135.5],[90.5,438.5],[294,438.5]],[[294,135.5],[293.32,135.34],[292.8,134.9],[275.58,85.11],[274.64,82.94],[273.39,80.98],[271.87,79.25],[270.11,77.78],[268.15,76.6],[266.02,75.73],[263.76,75.18],[261.4,75],[124.07,75],[121.75,75.18],[119.51,75.7],[117.41,76.56],[115.47,77.71],[113.72,79.14],[112.2,80.82],[110.94,82.74],[109.98,84.87],[91.91,134.51],[91.54,135.08],[90.96,135.43],[90.3,135.48]],[[91.91,439.48],[109.98,489.13],[110.94,491.25],[112.2,493.17],[113.72,494.85],[115.47,496.28],[117.41,497.44],[119.51,498.29],[121.75,498.82],[124.07,499],[261.4,499],[263.76,498.81],[266.02,498.27],[268.15,497.39],[270.11,496.21],[271.87,494.74],[273.39,493.01],[274.64,491.05],[275.58,488.88],[292.58,439.51],[294,438.5],[90.5,438.5]],[[90.5,135.5],[89.5,132],[31,132],[30,134.45],[30,224.5],[30,254.75],[30,279],[31.61,279.16],[33.11,279.62],[34.47,280.36],[35.66,281.34],[36.63,282.52],[37.37,283.88],[37.84,285.38],[38,287],[37.84,288.61],[37.37,290.11],[36.63,291.47],[35.66,292.65],[34.47,293.63],[33.11,294.37],[31.61,294.83],[30,295],[30,319.25],[30,349.5],[30,439.45],[31,442],[89.5,442],[90.5,438.5]],[[89.5,132],[89.5,93],[89.24,90.38],[88.48,87.94],[87.28,85.73],[85.69,83.8],[83.77,82.22],[81.56,81.02],[79.12,80.26],[76.5,80],[67.33,81.05],[58.79,84.08],[51.06,88.88],[44.33,95.23],[38.77,102.92],[34.58,111.76],[31.92,121.52],[31,132]],[[31,442],[31.92,452.48],[34.58,462.24],[38.77,471.07],[44.33,478.77],[51.06,485.12],[58.79,489.91],[67.33,492.94],[76.5,494],[79.12,493.73],[81.56,492.97],[83.77,491.78],[85.69,490.19],[87.28,488.26],[88.48,486.06],[89.24,483.62],[89.5,481],[89.5,442]],[[30,224.5],[28.5,224.5],[13,224.5],[10.38,224.76],[7.94,225.52],[5.73,226.72],[3.81,228.3],[2.22,230.23],[1.02,232.44],[0.26,234.88],[0,237.5],[0,336.5],[0.26,339.12],[1.02,341.56],[2.22,343.76],[3.81,345.69],[5.73,347.28],[7.94,348.47],[10.38,349.23],[13,349.5],[28.5,349.5],[30,349.5],[30,319.25],[27,319.25],[27,254.75],[30,254.75]],[[558,255.75],[528,255.75],[528,318.25],[558,318.25]],[[558,255.75],[561,255.75],[580,255.75],[581.61,255.91],[583.11,256.37],[584.47,257.11],[585.66,258.09],[586.63,259.27],[587.37,260.63],[587.84,262.13],[588,263.75],[588,310.25],[587.84,311.86],[587.37,313.36],[586.63,314.72],[585.66,315.9],[584.47,316.88],[583.11,317.62],[581.61,318.08],[580,318.25],[561,318.25],[558,318.25]]],"tree":[{"f":0,"parent":-1,"part":"ground","inset":0},{"f":1,"parent":0,"hinge":[[558,130.5],[558,443.5]],"inset":0,"art":"front"},{"f":2,"parent":1,"hinge":[[618.5,133],[559.5,133]],"inset":0},{"f":3,"parent":1,"hinge":[[618.5,441],[559.5,441]],"inset":0},{"f":4,"parent":0,"hinge":[[558,130.5],[356,130.5]],"inset":0,"art":"sideL"},{"f":5,"parent":4,"hinge":[[558,68.5],[356,68.5]],"inset":0},{"f":6,"parent":5,"hinge":[[556.5,63.5],[357.5,63.5]],"inset":0},{"f":7,"parent":0,"hinge":[[558,443.5],[356,443.5]],"inset":0,"art":"sideR"},{"f":8,"parent":7,"hinge":[[558,505.5],[356,505.5]],"inset":0},{"f":9,"parent":8,"hinge":[[556.5,510.5],[357.5,510.5]],"inset":0},{"f":10,"parent":0,"hinge":[[356,130.5],[356,443.5]],"inset":0,"art":"back"},{"f":11,"parent":10,"hinge":[[354.5,132],[295,132]],"inset":0},{"f":12,"parent":10,"hinge":[[354.5,442],[295,442]],"inset":0},{"f":13,"parent":10,"hinge":[[294,135.5],[294,438.5]],"inset":0,"art":"lidTop"},{"f":14,"parent":13,"hinge":[[294,135.5],[90.5,135.5]],"inset":0},{"f":15,"parent":13,"hinge":[[294,438.5],[90.5,438.5]],"inset":0},{"f":16,"parent":13,"hinge":[[90.5,135.5],[90.5,438.5]],"inset":0,"art":"front"},{"f":17,"parent":16,"hinge":[[89.5,132],[31,132]],"inset":0},{"f":18,"parent":16,"hinge":[[89.5,442],[31,442]],"inset":0},{"f":19,"parent":16,"hinge":[[30,224.5],[30,349.5]],"inset":0},{"f":20,"parent":0,"hinge":[[528,255.75],[528,318.25]],"inset":0},{"f":21,"parent":20,"hinge":[[558,255.75],[558,318.25]],"inset":0}],"steps":[{"f":1,"ang":90,"a":0,"b":0.1},{"f":10,"ang":90,"a":0,"b":0.1},{"f":2,"ang":90,"a":0.12,"b":0.2},{"f":3,"ang":90,"a":0.12,"b":0.2},{"f":11,"ang":90,"a":0.12,"b":0.2},{"f":12,"ang":90,"a":0.12,"b":0.2},{"f":7,"ang":90,"a":0.22,"b":0.3},{"f":8,"ang":90,"a":0.31,"b":0.37},{"f":9,"ang":90,"a":0.33,"b":0.42000000000000004},{"f":4,"ang":90,"a":0.27,"b":0.35000000000000003},{"f":5,"ang":90,"a":0.36,"b":0.42000000000000004},{"f":6,"ang":90,"a":0.38,"b":0.47000000000000003},{"f":14,"ang":90,"a":0.49,"b":0.57},{"f":15,"ang":90,"a":0.49,"b":0.57},{"f":17,"ang":90,"a":0.52,"b":0.6},{"f":18,"ang":90,"a":0.52,"b":0.6},{"f":13,"ang":90,"a":0.6,"b":0.73},{"f":16,"ang":90,"a":0.73,"b":0.82},{"f":19,"ang":90,"a":0.8,"b":0.87},{"f":20,"ang":-65,"a":0.5,"b":0.6},{"f":21,"ang":130,"a":0.5,"b":0.6},{"f":20,"ang":65,"a":0.89,"b":0.99},{"f":21,"ang":-40,"a":0.89,"b":0.99},{"f":21,"move":[-2,0,0],"a":0.96,"b":1}],"folds":[[558,133,558,223.5],[558,350.5,558,443.5],[618.5,133,559.5,133],[618.5,441,559.5,441],[558,130.5,356,130.5],[558,68.5,356,68.5],[556.5,63.5,357.5,63.5],[558,443.5,356,443.5],[558,505.5,356,505.5],[556.5,510.5,357.5,510.5],[356,130.5,356,443.5],[354.5,132,295,132],[354.5,442,295,442],[294,135.5,294,438.5],[294,135.5,90.5,135.5],[294,438.5,90.5,438.5],[90.5,135.5,90.5,438.5],[89.5,132,31,132],[89.5,442,31,442],[30,224.5,30,254.75],[30,319.25,30,349.5],[528,255.75,528,318.25],[558,255.75,558,318.25]],"slits":[[[514.5,130.5],[515.47,130.69],[516.27,131.23],[516.8,132.02],[517,133],[516.8,133.97],[516.27,134.76],[515.47,135.3],[514.5,135.5],[479.5,135.5],[478.53,135.3],[477.73,134.76],[477.2,133.97],[477,133],[477.2,132.02],[477.73,131.23],[478.53,130.69],[479.5,130.5],[514.5,130.5]],[[514.5,443.5],[515.47,443.3],[516.27,442.76],[516.8,441.97],[517,441],[516.8,440.02],[516.27,439.23],[515.47,438.69],[514.5,438.5],[479.5,438.5],[478.53,438.69],[477.73,439.23],[477.2,440.02],[477,441],[477.2,441.97],[477.73,442.76],[478.53,443.3],[479.5,443.5],[514.5,443.5]],[[434.5,130.5],[435.47,130.69],[436.27,131.23],[436.8,132.02],[437,133],[436.8,133.97],[436.27,134.76],[435.47,135.3],[434.5,135.5],[399.5,135.5],[398.53,135.3],[397.73,134.76],[397.2,133.97],[397,133],[397.2,132.02],[397.73,131.23],[398.53,130.69],[399.5,130.5],[434.5,130.5]],[[434.5,443.5],[435.47,443.3],[436.27,442.76],[436.8,441.97],[437,441],[436.8,440.02],[436.27,439.23],[435.47,438.69],[434.5,438.5],[399.5,438.5],[398.53,438.69],[397.73,439.23],[397.2,440.02],[397,441],[397.2,441.97],[397.73,442.76],[398.53,443.3],[399.5,443.5],[434.5,443.5]]],"holeLoops":[],"holes":true,"dims":[["A",[636.5,130.5],[636.5,443.5],313],["B",[356,-15.55],[558,-15.55],202],["H",[558,-15.55],[618.5,-15.55],62]],"groundPart":"ground","ref":313,"size":[618.5,574],"root":[457,287],"thickness":1.5,"slabUp":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21],"thin":0.01};
  function buildSafetyMailer(s, art) {
    return buildSheet(s, art, CFG_buildSafetyMailer);
  }

  // ---------- Boîte plate à volet pivotant (100,6 × 20,6 × 100,6 mm, modèle 158240, PDF source et vidéo) ----------
  // Fond, côté droit et dessus à deux carrés ; volet gauche à deux quarts de disque qui pivote dans le boîtier.
  const CFG_buildPivotBox = {"faces":[[[100.46,101.1],[200.7,101.1],[200.7,120.7],[100.46,120.7]],[[100.46,101.1],[104.22,87.1],[186.58,87.1],[200.49,101.01]],[[100.46,120.7],[200.91,120.79],[186.58,134.7],[104.22,134.7]],[[200.7,101.1],[301.3,101.1],[301.3,120.7],[200.7,120.7]],[[200.49,101.01],[214.82,87.1],[297.32,87.1],[301.01,100.87]],[[200.91,120.79],[301.3,120.7],[297.32,134.7],[214.82,134.7]],[[301.3,101.1],[301.8,100.6],[401.4,100.6],[401.4,121.2],[301.8,121.2],[301.3,120.7]],[[301.8,0],[401.4,0],[401.4,100.6],[301.8,100.6]],[[301.8,121.2],[401.4,121.2],[401.4,221.8],[301.8,221.8]],[[0,101.6],[100.1,101.6],[100.46,101.1],[100.46,120.7],[100.1,120.2],[0,120.2]],[[0,101.6],[0.01,99.96],[0.05,98.32],[0.12,96.69],[0.21,95.05],[0.33,93.42],[0.48,91.79],[0.65,90.16],[0.85,88.53],[1.08,86.91],[1.33,85.29],[1.61,83.68],[1.91,82.07],[2.24,80.47],[2.6,78.87],[2.98,77.28],[3.39,75.69],[3.83,74.11],[4.29,72.54],[4.77,70.98],[5.29,69.42],[5.82,67.88],[6.38,66.34],[6.97,64.81],[7.58,63.29],[8.22,61.79],[8.88,60.29],[9.56,58.8],[10.27,57.33],[11,55.86],[11.76,54.41],[12.54,52.98],[13.34,51.55],[14.17,50.14],[15.02,48.74],[15.89,47.36],[16.79,45.99],[17.7,44.63],[18.64,43.29],[19.6,41.97],[20.58,40.66],[21.58,39.37],[22.61,38.1],[23.65,36.84],[24.72,35.6],[25.8,34.38],[26.91,33.17],[28.03,31.99],[29.17,30.82],[30.33,29.67],[31.51,28.54],[32.71,27.43],[33.93,26.34],[35.16,25.27],[36.41,24.22],[37.68,23.19],[38.97,22.19],[40.27,21.2],[41.59,20.23],[42.92,19.29],[44.27,18.37],[45.63,17.47],[47,16.59],[48.4,15.74],[49.8,14.91],[51.22,14.1],[52.65,13.32],[54.09,12.56],[55.55,11.82],[57.02,11.11],[58.49,10.42],[59.98,9.76],[61.48,9.12],[63,8.51],[64.52,7.92],[66.05,7.35],[67.58,6.81],[69.13,6.3],[70.69,5.81],[72.25,5.35],[73.82,4.91],[75.4,4.5],[76.98,4.11],[78.57,3.76],[80.17,3.42],[81.77,3.12],[83.38,2.84],[84.99,2.58],[86.6,2.36],[88.22,2.16],[89.84,1.98],[91.46,1.83],[93.09,1.71],[94.71,1.62],[96.34,1.55],[97.97,1.51],[99.6,1.5],[99.6,101.6]],[[0,120.2],[99.6,120.2],[99.6,220.3],[97.97,220.29],[96.34,220.25],[94.71,220.18],[93.09,220.09],[91.46,219.97],[89.84,219.82],[88.22,219.64],[86.6,219.44],[84.99,219.22],[83.38,218.96],[81.77,218.68],[80.17,218.38],[78.57,218.04],[76.98,217.69],[75.4,217.3],[73.82,216.89],[72.25,216.45],[70.69,215.99],[69.13,215.5],[67.58,214.99],[66.05,214.45],[64.52,213.88],[63,213.29],[61.48,212.68],[59.98,212.04],[58.49,211.38],[57.02,210.69],[55.55,209.98],[54.09,209.24],[52.65,208.48],[51.22,207.7],[49.8,206.89],[48.4,206.06],[47,205.21],[45.63,204.33],[44.27,203.43],[42.92,202.51],[41.59,201.57],[40.27,200.6],[38.97,199.61],[37.68,198.61],[36.41,197.58],[35.16,196.53],[33.93,195.46],[32.71,194.37],[31.51,193.26],[30.33,192.13],[29.17,190.98],[28.03,189.81],[26.91,188.63],[25.8,187.42],[24.72,186.2],[23.65,184.96],[22.61,183.7],[21.58,182.43],[20.58,181.14],[19.6,179.83],[18.64,178.51],[17.7,177.17],[16.79,175.81],[15.89,174.44],[15.02,173.06],[14.17,171.66],[13.34,170.25],[12.54,168.82],[11.76,167.39],[11,165.94],[10.27,164.47],[9.56,163],[8.88,161.51],[8.22,160.01],[7.58,158.51],[6.97,156.99],[6.38,155.46],[5.82,153.92],[5.29,152.38],[4.77,150.82],[4.29,149.26],[3.83,147.69],[3.39,146.11],[2.98,144.52],[2.6,142.93],[2.24,141.33],[1.91,139.73],[1.61,138.12],[1.33,136.51],[1.08,134.89],[0.85,133.27],[0.65,131.64],[0.48,130.01],[0.33,128.38],[0.21,126.75],[0.12,125.11],[0.05,123.48],[0.01,121.84]]],"tree":[{"f":0,"parent":-1,"inset":0,"part":"ground"},{"f":1,"parent":0,"hinge":[[100.46,101.1],[200.7,101.1]],"inset":0},{"f":2,"parent":0,"hinge":[[100.46,120.7],[200.7,120.7]],"inset":0},{"f":3,"parent":0,"hinge":[[200.7,101.1],[200.7,120.7]],"inset":0,"art":"sideR"},{"f":4,"parent":3,"hinge":[[200.7,101.1],[301.3,101.1]],"inset":0},{"f":5,"parent":3,"hinge":[[200.7,120.7],[301.3,120.7]],"inset":0},{"f":6,"parent":3,"hinge":[[301.3,101.1],[301.3,120.7]],"inset":0,"art":"lidTop"},{"f":7,"parent":6,"hinge":[[301.8,100.6],[401.4,100.6]],"inset":0,"art":"back"},{"f":8,"parent":6,"hinge":[[301.8,121.2],[401.4,121.2]],"inset":0,"art":"front"},{"f":9,"parent":0,"hinge":[[100.46,101.1],[100.46,120.7]],"inset":0,"art":"sideL"},{"f":10,"parent":9,"hinge":[[0,101.6],[99.6,101.6]],"inset":0},{"f":11,"parent":9,"hinge":[[0,120.2],[99.6,120.2]],"inset":0}],"steps":[{"f":10,"ang":90,"a":0,"b":0.14},{"f":11,"ang":90,"a":0.1,"b":0.24},{"f":1,"ang":90,"a":0.22,"b":0.34},{"f":2,"ang":90,"a":0.22,"b":0.34},{"f":4,"ang":90,"a":0.22,"b":0.34},{"f":5,"ang":90,"a":0.22,"b":0.34},{"f":7,"ang":90,"a":0.38,"b":0.5},{"f":8,"ang":90,"a":0.38,"b":0.5},{"f":3,"ang":90,"a":0.46,"b":0.72},{"f":6,"ang":90,"a":0.5,"b":0.72},{"f":9,"ang":90,"a":0.76,"b":0.98}],"folds":[[100.46,101.1,200.7,101.1],[100.46,120.7,200.7,120.7],[200.7,101.1,200.7,120.7],[200.7,101.1,301.3,101.1],[200.7,120.7,301.3,120.7],[301.3,101.1,301.3,120.7],[301.8,100.6,401.4,100.6],[301.8,121.2,401.4,121.2],[100.46,101.1,100.46,120.7],[0,101.6,99.6,101.6],[0,120.2,99.6,120.2]],"slits":[],"holeLoops":[],"dims":[["A",[100.46,151.82],[200.7,151.82],100.6],["B",[215,101.1],[215,120.7],20.6],["H",[415,121.2],[415,221.8],100.6]],"ref":100.6,"size":[401.4,221.8],"root":[150.6,110.9],"thickness":0.5,"slabUp":[0,1,2,3,4,5,6,7,8,9,10,11],"thin":0.01,"groundPart":"ground"};
  function buildPivotBox(s, art) {
    return buildSheet(s, art, CFG_buildPivotBox);
  }

  // ---------- Coffret à rabat biseauté (220,4 × 160,5 × 41,6 mm, modèle 151190, PDF source et vidéo) ----------
  // Fond, dos et couvercle à rabats biseautés, façade double à faux fond, côtés doubles.
  const CFG_buildBevelBox = {"faces":[[[112.7,224.34],[333.1,224.34],[333.1,384.84],[112.7,384.84]],[[112.7,182.74],[333.1,182.74],[333.1,224.34],[112.7,224.34]],[[112.7,22.04],[333.1,22.04],[333.1,182.74],[112.7,182.74]],[[112.7,22.04],[112.7,182.74],[90.66,160.7],[90.66,44.08]],[[333.1,22.04],[355.14,44.08],[355.14,160.7],[333.1,182.74]],[[112.7,22.04],[134.74,0],[311.06,0],[333.1,22.04]],[[112.7,183.74],[112.7,224.34],[72.1,224.34],[76.55,199.13],[77.51,197.74],[85.83,197.47],[85.83,190.16],[86.54,188.63]],[[333.1,182.74],[358.32,188.19],[359.7,189.15],[359.97,197.47],[367.28,197.47],[368.81,198.18],[373.7,224.34],[333.1,224.34]],[[112.7,384.84],[333.1,384.84],[333.1,425.44],[112.7,425.44]],[[123.2,425.44],[322.6,425.44],[322.6,435.44],[123.2,435.44]],[[123.2,435.44],[322.6,435.44],[322.6,475.04],[238.4,475.04],[238.4,467.54],[237.81,466.13],[236.4,465.54],[209.4,465.54],[207.99,466.13],[207.4,467.54],[207.4,475.04],[123.2,475.04]],[[123.2,475.04],[207.4,475.04],[207.4,467.54],[207.99,466.13],[209.4,465.54],[236.4,465.54],[237.81,466.13],[238.4,467.54],[238.4,475.04],[322.6,475.04],[322.6,625.04],[123.2,625.04]],[[112.7,384.84],[112.7,425.44],[87.48,421],[86.1,420.03],[85.83,411.71],[78.52,411.71],[76.99,411],[72.1,384.84]],[[373.7,384.84],[368.81,411],[367.28,411.71],[359.97,411.71],[359.7,420.03],[358.32,421],[333.1,425.44],[333.1,384.84]],[[72.1,225.34],[112.7,225.34],[112.7,383.84],[72.1,383.84]],[[62.1,225.34],[72.1,225.34],[72.1,383.84],[62.1,383.84]],[[22,225.34],[62.1,225.34],[62.1,383.84],[22,383.84],[22,320.59],[29.5,320.59],[30.91,320.01],[31.5,318.59],[31.5,290.59],[30.91,289.18],[29.5,288.59],[22,288.59]],[[0,225.34],[22,225.34],[22,288.59],[29.5,288.59],[30.91,289.18],[31.5,290.59],[31.5,318.59],[30.91,320.01],[29.5,320.59],[22,320.59],[22,383.84],[0,383.84]],[[373.7,383.84],[333.1,383.84],[333.1,225.34],[373.7,225.34]],[[383.7,383.84],[373.7,383.84],[373.7,225.34],[383.7,225.34]],[[423.8,288.59],[416.3,288.59],[414.89,289.18],[414.3,290.59],[414.3,318.59],[414.89,320.01],[416.3,320.59],[423.8,320.59],[423.8,383.84],[383.7,383.84],[383.7,225.34],[423.8,225.34]],[[445.8,383.84],[423.8,383.84],[423.8,320.59],[416.3,320.59],[414.89,320.01],[414.3,318.59],[414.3,290.59],[414.89,289.18],[416.3,288.59],[423.8,288.59],[423.8,225.34],[445.8,225.34]]],"tree":[{"f":0,"parent":-1,"inset":0,"part":"ground"},{"f":1,"parent":0,"hinge":[[112.7,224.34],[333.1,224.34]],"inset":0,"art":"back"},{"f":2,"parent":1,"hinge":[[112.7,182.74],[333.1,182.74]],"inset":0,"art":"lidTop"},{"f":3,"parent":2,"hinge":[[112.7,22.04],[112.7,182.74]],"inset":0},{"f":4,"parent":2,"hinge":[[333.1,22.04],[333.1,182.74]],"inset":0},{"f":5,"parent":2,"hinge":[[112.7,22.04],[333.1,22.04]],"inset":0},{"f":6,"parent":1,"hinge":[[112.7,183.74],[112.7,224.34]],"inset":0},{"f":7,"parent":1,"hinge":[[333.1,183.74],[333.1,224.34]],"inset":0},{"f":8,"parent":0,"hinge":[[112.7,384.84],[333.1,384.84]],"inset":0,"art":"front"},{"f":9,"parent":8,"hinge":[[123.2,425.44],[322.6,425.44]],"inset":0},{"f":10,"parent":9,"hinge":[[123.2,435.44],[322.6,435.44]],"inset":0},{"f":11,"parent":10,"hinge":[[123.2,475.04],[322.6,475.04]],"inset":0},{"f":12,"parent":8,"hinge":[[112.7,384.84],[112.7,425.44]],"inset":0},{"f":13,"parent":8,"hinge":[[333.1,384.84],[333.1,425.44]],"inset":0},{"f":14,"parent":0,"hinge":[[112.7,225.34],[112.7,383.84]],"inset":0,"art":"sideL"},{"f":15,"parent":14,"hinge":[[72.1,225.34],[72.1,383.84]],"inset":0},{"f":16,"parent":15,"hinge":[[62.1,225.34],[62.1,383.84]],"inset":0},{"f":17,"parent":16,"hinge":[[22,225.34],[22,383.84]],"inset":0},{"f":18,"parent":0,"hinge":[[333.1,225.34],[333.1,383.84]],"inset":0,"art":"sideR"},{"f":19,"parent":18,"hinge":[[373.7,225.34],[373.7,383.84]],"inset":0},{"f":20,"parent":19,"hinge":[[383.7,225.34],[383.7,383.84]],"inset":0},{"f":21,"parent":20,"hinge":[[423.8,225.34],[423.8,383.84]],"inset":0}],"steps":[{"f":1,"ang":90,"a":0,"b":0.14},{"f":6,"ang":90,"a":0.04,"b":0.14},{"f":7,"ang":90,"a":0.04,"b":0.14},{"f":12,"ang":90,"a":0.04,"b":0.14},{"f":13,"ang":90,"a":0.04,"b":0.14},{"f":6,"move":[0.8,0,0],"a":0.04,"b":0.14},{"f":12,"move":[0.8,0,0],"a":0.04,"b":0.14},{"f":7,"move":[-0.8,0,0],"a":0.04,"b":0.14},{"f":13,"move":[-0.8,0,0],"a":0.04,"b":0.14},{"f":8,"ang":90,"a":0.08,"b":0.2},{"f":9,"ang":90,"a":0.29,"b":0.37},{"f":10,"ang":90,"a":0.33,"b":0.45},{"f":11,"ang":-90,"a":0.2,"b":0.3},{"f":14,"ang":90,"a":0.45,"b":0.57},{"f":15,"ang":90,"a":0.53,"b":0.61},{"f":16,"ang":90,"a":0.59,"b":0.7},{"f":17,"ang":90,"a":0.5,"b":0.58},{"f":18,"ang":90,"a":0.45,"b":0.57},{"f":19,"ang":90,"a":0.53,"b":0.61},{"f":20,"ang":90,"a":0.59,"b":0.7},{"f":21,"ang":90,"a":0.5,"b":0.58},{"f":3,"move":[0,0,1.05],"a":0.74,"b":0.82},{"f":4,"move":[0,0,1.05],"a":0.74,"b":0.82},{"f":5,"move":[0,0,1.05],"a":0.74,"b":0.82},{"f":3,"ang":180,"a":0.74,"b":0.82},{"f":4,"ang":180,"a":0.74,"b":0.82},{"f":5,"ang":180,"a":0.74,"b":0.82},{"f":2,"ang":90,"a":0.84,"b":0.99}],"folds":[[112.7,224.34,333.1,224.34],[112.7,182.74,333.1,182.74],[112.7,22.04,112.7,182.74],[333.1,22.04,333.1,182.74],[112.7,22.04,333.1,22.04],[112.7,183.74,112.7,224.34],[333.1,183.74,333.1,224.34],[112.7,384.84,333.1,384.84],[123.2,425.44,322.6,425.44],[123.2,435.44,322.6,435.44],[123.2,475.04,322.6,475.04],[112.7,384.84,112.7,425.44],[333.1,384.84,333.1,425.44],[112.7,225.34,112.7,383.84],[72.1,225.34,72.1,383.84],[62.1,225.34,62.1,383.84],[22,225.34,22,383.84],[333.1,225.34,333.1,383.84],[373.7,225.34,373.7,383.84],[383.7,225.34,383.7,383.84],[423.8,225.34,423.8,383.84]],"slits":[],"holeLoops":[],"dims":[["A",[112.7,362.66],[333.1,362.66],220.4],["B",[350,224.34],[350,384.84],160.5],["H",[360,182.74],[360,224.34],41.6]],"ref":220.4,"size":[445.8,625],"root":[222.9,304.56],"thickness":0.5,"slabUp":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21],"thin":0.01,"groundPart":"ground"};
  function buildBevelBox(s, art) {
    return buildSheet(s, art, CFG_buildBevelBox);
  }

  // ---------- Coffret surprise boule (120,6 × 160,6 mm, modèle 188270, PDF source et vidéo) ----------
  // Tube carré et, à chaque bout, quatre volets à pli diagonal qui se ferment en tournant.
  const CFG_buildBallBox = {"faces":[[[159.78,360.8],[159.78,240.2],[320.38,240.2],[320.38,360.8]],[[159.78,240.2],[159.78,119.6],[320.38,119.6],[320.38,240.2]],[[159.78,119.6],[159.78,0],[320.38,0],[320.38,119.6]],[[159.78,481.4],[159.78,360.8],[320.38,360.8],[320.38,481.4]],[[159.78,481.4],[320.38,481.4],[316.09,497.4],[164.07,497.4]],[[159.78,481.4],[159.78,360.8],[101.42,360.8],[96.02,361.9],[91.52,364.9],[88.52,369.3],[87.42,374.8],[86.32,369.3],[83.32,364.9],[78.82,361.9],[73.42,360.8],[15.06,360.8]],[[159.78,481.4],[15.06,360.8],[13.5,363.82],[12.04,366.83],[10.67,369.85],[9.4,372.86],[8.22,375.88],[7.12,378.89],[6.11,381.91],[5.18,384.92],[4.33,387.93],[3.56,390.95],[2.87,393.97],[2.25,396.98],[1.71,400],[1.25,403.01],[0.85,406.03],[0.53,409.04],[0.28,412.05],[0.1,415.07],[0,418.09],[-0.04,421.1],[0,424.12],[0.1,427.13],[0.28,430.15],[0.53,433.16],[0.85,436.17],[1.25,439.19],[1.71,442.21],[2.25,445.22],[2.87,448.23],[3.56,451.25],[4.33,454.27],[5.18,457.28],[6.11,460.29],[7.12,463.31],[8.22,466.33],[9.4,469.34],[10.67,472.35],[12.04,475.37],[13.5,478.39],[15.06,481.4],[73.42,481.4],[78.82,480.3],[83.32,477.3],[86.32,472.9],[87.42,467.4],[88.52,472.9],[91.52,477.3],[96.02,480.3],[101.42,481.4]],[[159.78,481.4],[159.78,497.4],[34.26,497.4],[15.06,481.4],[73.42,481.4],[78.82,482.5],[83.32,485.5],[86.32,489.9],[87.42,495.4],[88.52,489.9],[91.52,485.5],[96.02,482.5],[101.42,481.4]],[[159.78,360.8],[159.78,240.2],[101.42,240.2],[96.02,241.3],[91.52,244.3],[88.52,248.7],[87.42,254.2],[86.32,248.7],[83.32,244.3],[78.82,241.3],[73.42,240.2],[15.06,240.2]],[[159.78,360.8],[15.06,240.2],[13.5,243.21],[12.04,246.23],[10.67,249.25],[9.4,252.26],[8.22,255.27],[7.12,258.29],[6.11,261.3],[5.18,264.32],[4.33,267.33],[3.56,270.35],[2.87,273.37],[2.25,276.38],[1.71,279.4],[1.25,282.41],[0.85,285.42],[0.53,288.44],[0.28,291.46],[0.1,294.47],[0,297.49],[-0.04,300.5],[0,303.52],[0.1,306.53],[0.28,309.54],[0.53,312.56],[0.85,315.58],[1.25,318.59],[1.71,321.61],[2.25,324.62],[2.87,327.64],[3.56,330.65],[4.33,333.67],[5.18,336.68],[6.11,339.7],[7.12,342.71],[8.22,345.73],[9.4,348.74],[10.67,351.76],[12.04,354.77],[13.5,357.79],[15.06,360.8],[73.42,360.8],[78.82,359.7],[83.32,356.7],[86.32,352.3],[87.42,346.8],[88.52,352.3],[91.52,356.7],[96.02,359.7],[101.42,360.8]],[[159.78,240.2],[159.78,119.6],[101.42,119.6],[96.02,120.7],[91.52,123.7],[88.52,128.1],[87.42,133.6],[86.32,128.1],[83.32,123.7],[78.82,120.7],[73.42,119.6],[15.06,119.6]],[[159.78,240.2],[15.06,119.6],[13.5,122.61],[12.04,125.63],[10.67,128.64],[9.4,131.66],[8.22,134.67],[7.12,137.69],[6.11,140.7],[5.18,143.72],[4.33,146.73],[3.56,149.75],[2.87,152.76],[2.25,155.78],[1.71,158.79],[1.25,161.81],[0.85,164.83],[0.53,167.84],[0.28,170.85],[0.1,173.87],[0,176.89],[-0.04,179.9],[0,182.91],[0.1,185.93],[0.28,188.95],[0.53,191.96],[0.85,194.97],[1.25,197.99],[1.71,201.01],[2.25,204.02],[2.87,207.03],[3.56,210.05],[4.33,213.07],[5.18,216.08],[6.11,219.09],[7.12,222.11],[8.22,225.13],[9.4,228.14],[10.67,231.15],[12.04,234.17],[13.5,237.18],[15.06,240.2],[73.42,240.2],[78.82,239.1],[83.32,236.1],[86.32,231.7],[87.42,226.2],[88.52,231.7],[91.52,236.1],[96.02,239.1],[101.42,240.2]],[[159.78,119.6],[159.78,0],[101.42,0],[96.02,1.1],[91.52,4.1],[88.52,8.5],[87.42,14],[86.32,8.5],[83.32,4.1],[78.82,1.1],[73.42,0],[15.06,0]],[[159.78,119.6],[15.06,0],[13.5,2.99],[12.04,5.98],[10.67,8.97],[9.4,11.96],[8.22,14.95],[7.12,17.94],[6.11,20.93],[5.18,23.92],[4.33,26.91],[3.56,29.9],[2.87,32.89],[2.25,35.88],[1.71,38.87],[1.24,41.86],[0.85,44.85],[0.53,47.84],[0.28,50.83],[0.1,53.82],[0,56.81],[-0.04,59.8],[0,62.79],[0.1,65.78],[0.28,68.77],[0.53,71.76],[0.85,74.75],[1.24,77.74],[1.71,80.73],[2.25,83.72],[2.87,86.71],[3.56,89.7],[4.33,92.69],[5.18,95.68],[6.11,98.67],[7.12,101.66],[8.22,104.65],[9.4,107.64],[10.67,110.63],[12.04,113.62],[13.5,116.61],[15.06,119.6],[73.42,119.6],[78.82,118.5],[83.32,115.5],[86.32,111.1],[87.42,105.6],[88.52,111.1],[91.52,115.5],[96.02,118.5],[101.42,119.6]],[[320.38,481.4],[320.38,360.8],[378.74,360.8],[384.14,361.9],[388.64,364.9],[391.64,369.3],[392.74,374.8],[393.84,369.3],[396.84,364.9],[401.34,361.9],[406.74,360.8],[465.1,360.8]],[[320.38,481.4],[465.1,360.8],[466.66,363.82],[468.12,366.83],[469.49,369.85],[470.76,372.86],[471.94,375.88],[473.04,378.89],[474.05,381.91],[474.98,384.92],[475.83,387.93],[476.6,390.95],[477.29,393.97],[477.91,396.98],[478.45,400],[478.91,403.01],[479.31,406.03],[479.63,409.04],[479.88,412.05],[480.06,415.07],[480.16,418.09],[480.2,421.1],[480.16,424.12],[480.06,427.13],[479.88,430.15],[479.63,433.16],[479.31,436.17],[478.91,439.19],[478.45,442.21],[477.91,445.22],[477.29,448.23],[476.6,451.25],[475.83,454.27],[474.98,457.28],[474.05,460.29],[473.04,463.31],[471.94,466.33],[470.76,469.34],[469.49,472.35],[468.12,475.37],[466.66,478.39],[465.1,481.4],[406.74,481.4],[401.34,480.3],[396.84,477.3],[393.84,472.9],[392.74,467.4],[391.64,472.9],[388.64,477.3],[384.14,480.3],[378.74,481.4]],[[320.38,481.4],[320.38,497.4],[445.9,497.4],[465.1,481.4],[406.74,481.4],[401.34,482.5],[396.84,485.5],[393.84,489.9],[392.74,495.4],[391.64,489.9],[388.64,485.5],[384.14,482.5],[378.74,481.4]],[[320.38,360.8],[320.38,240.2],[378.74,240.2],[384.14,241.3],[388.64,244.3],[391.64,248.7],[392.74,254.2],[393.84,248.7],[396.84,244.3],[401.34,241.3],[406.74,240.2],[465.1,240.2]],[[320.38,360.8],[465.1,240.2],[466.66,243.21],[468.12,246.23],[469.49,249.25],[470.76,252.26],[471.94,255.27],[473.04,258.29],[474.05,261.3],[474.98,264.32],[475.83,267.33],[476.6,270.35],[477.29,273.37],[477.91,276.38],[478.45,279.4],[478.91,282.41],[479.31,285.42],[479.63,288.44],[479.88,291.46],[480.06,294.47],[480.16,297.49],[480.2,300.5],[480.16,303.52],[480.06,306.53],[479.88,309.54],[479.63,312.56],[479.31,315.58],[478.91,318.59],[478.45,321.61],[477.91,324.62],[477.29,327.64],[476.6,330.65],[475.83,333.67],[474.98,336.68],[474.05,339.7],[473.04,342.71],[471.94,345.73],[470.76,348.74],[469.49,351.76],[468.12,354.77],[466.66,357.79],[465.1,360.8],[406.74,360.8],[401.34,359.7],[396.84,356.7],[393.84,352.3],[392.74,346.8],[391.64,352.3],[388.64,356.7],[384.14,359.7],[378.74,360.8]],[[320.38,240.2],[320.38,119.6],[378.74,119.6],[384.14,120.7],[388.64,123.7],[391.64,128.1],[392.74,133.6],[393.84,128.1],[396.84,123.7],[401.34,120.7],[406.74,119.6],[465.1,119.6]],[[320.38,240.2],[465.1,119.6],[466.66,122.61],[468.12,125.63],[469.49,128.64],[470.76,131.66],[471.94,134.67],[473.04,137.69],[474.05,140.7],[474.98,143.72],[475.83,146.73],[476.6,149.75],[477.29,152.76],[477.91,155.78],[478.45,158.79],[478.91,161.81],[479.31,164.83],[479.63,167.84],[479.88,170.85],[480.06,173.87],[480.16,176.89],[480.2,179.9],[480.16,182.91],[480.06,185.93],[479.88,188.95],[479.63,191.96],[479.31,194.97],[478.91,197.99],[478.45,201.01],[477.91,204.02],[477.29,207.03],[476.6,210.05],[475.83,213.07],[474.98,216.08],[474.05,219.09],[473.04,222.11],[471.94,225.13],[470.76,228.14],[469.49,231.15],[468.12,234.17],[466.66,237.18],[465.1,240.2],[406.74,240.2],[401.34,239.1],[396.84,236.1],[393.84,231.7],[392.74,226.2],[391.64,231.7],[388.64,236.1],[384.14,239.1],[378.74,240.2]],[[320.38,119.6],[320.38,0],[378.74,0],[384.14,1.1],[388.64,4.1],[391.64,8.5],[392.74,14],[393.84,8.5],[396.84,4.1],[401.34,1.1],[406.74,0],[465.1,0]],[[320.38,119.6],[465.1,0],[466.66,2.99],[468.12,5.98],[469.49,8.97],[470.76,11.96],[471.94,14.95],[473.04,17.94],[474.05,20.93],[474.98,23.92],[475.83,26.91],[476.6,29.9],[477.29,32.89],[477.91,35.88],[478.45,38.87],[478.92,41.86],[479.31,44.85],[479.63,47.84],[479.88,50.83],[480.06,53.82],[480.16,56.81],[480.2,59.8],[480.16,62.79],[480.06,65.78],[479.88,68.77],[479.63,71.76],[479.31,74.75],[478.92,77.74],[478.45,80.73],[477.91,83.72],[477.29,86.71],[476.6,89.7],[475.83,92.69],[474.98,95.68],[474.05,98.67],[473.04,101.66],[471.94,104.65],[470.76,107.64],[469.49,110.63],[468.12,113.62],[466.66,116.61],[465.1,119.6],[406.74,119.6],[401.34,118.5],[396.84,115.5],[393.84,111.1],[392.74,105.6],[391.64,111.1],[388.64,115.5],[384.14,118.5],[378.74,119.6]]],"tree":[{"f":1,"parent":-1,"inset":0,"art":"back","part":"ground"},{"f":0,"parent":1,"hinge":[[159.78,240.2],[320.38,240.2]],"inset":0,"art":"front"},{"f":2,"parent":1,"hinge":[[159.78,119.6],[320.38,119.6]],"inset":0,"art":"sideR"},{"f":3,"parent":0,"hinge":[[159.78,360.8],[320.38,360.8]],"inset":0,"art":"sideL"},{"f":4,"parent":3,"hinge":[[159.78,481.4],[320.38,481.4]],"inset":0},{"f":5,"parent":3,"hinge":[[159.78,481.4],[159.78,360.8]],"inset":0},{"f":6,"parent":5,"hinge":[[159.78,481.4],[15.06,360.8]],"inset":0},{"f":7,"parent":6,"hinge":[[159.78,481.4],[15.06,481.4]],"inset":0},{"f":8,"parent":0,"hinge":[[159.78,360.8],[159.78,240.2]],"inset":0},{"f":9,"parent":8,"hinge":[[159.78,360.8],[15.06,240.2]],"inset":0},{"f":10,"parent":1,"hinge":[[159.78,240.2],[159.78,119.6]],"inset":0},{"f":11,"parent":10,"hinge":[[159.78,240.2],[15.06,119.6]],"inset":0},{"f":12,"parent":2,"hinge":[[159.78,119.6],[159.78,0]],"inset":0},{"f":13,"parent":12,"hinge":[[159.78,119.6],[15.06,0]],"inset":0},{"f":14,"parent":3,"hinge":[[320.38,481.4],[320.38,360.8]],"inset":0},{"f":15,"parent":14,"hinge":[[320.38,481.4],[465.1,360.8]],"inset":0},{"f":16,"parent":15,"hinge":[[320.38,481.4],[465.1,481.4]],"inset":0},{"f":17,"parent":0,"hinge":[[320.38,360.8],[320.38,240.2]],"inset":0},{"f":18,"parent":17,"hinge":[[320.38,360.8],[465.1,240.2]],"inset":0},{"f":19,"parent":1,"hinge":[[320.38,240.2],[320.38,119.6]],"inset":0},{"f":20,"parent":19,"hinge":[[320.38,240.2],[465.1,119.6]],"inset":0},{"f":21,"parent":2,"hinge":[[320.38,119.6],[320.38,0]],"inset":0},{"f":22,"parent":21,"hinge":[[320.38,119.6],[465.1,0]],"inset":0}],"steps":[{"f":7,"ang":180,"a":0.3,"b":0.38},{"f":16,"ang":180,"a":0.3,"b":0.38},{"f":6,"ang":-135,"a":0.16,"b":0.28},{"f":6,"ang":135,"a":0.7,"b":0.98},{"f":9,"ang":-135,"a":0.16,"b":0.28},{"f":9,"ang":135,"a":0.7,"b":0.98},{"f":15,"ang":-135,"a":0.16,"b":0.28},{"f":15,"ang":135,"a":0.7,"b":0.98},{"f":18,"ang":-135,"a":0.16,"b":0.28},{"f":18,"ang":135,"a":0.7,"b":0.98},{"f":3,"ang":90,"a":0.4,"b":0.5},{"f":2,"ang":90,"a":0.6,"b":0.7},{"f":4,"ang":90,"a":0.3,"b":0.38},{"f":4,"move":[0,0,1.6],"a":0.3,"b":0.38},{"f":5,"ang":56.45,"a":0.7,"b":0.98},{"f":6,"ang":-134,"a":0.7,"b":0.98},{"f":8,"ang":56.45,"a":0.7,"b":0.98},{"f":9,"ang":-134,"a":0.7,"b":0.98},{"f":10,"ang":56.45,"a":0.7,"b":0.98},{"f":11,"ang":-134,"a":0.7,"b":0.98},{"f":12,"ang":56.45,"a":0.7,"b":0.98},{"f":13,"ang":-134,"a":0.7,"b":0.98},{"f":14,"ang":56.45,"a":0.7,"b":0.98},{"f":15,"ang":-134,"a":0.7,"b":0.98},{"f":17,"ang":56.45,"a":0.7,"b":0.98},{"f":18,"ang":-134,"a":0.7,"b":0.98},{"f":19,"ang":56.45,"a":0.7,"b":0.98},{"f":20,"ang":-134,"a":0.7,"b":0.98},{"f":21,"ang":56.45,"a":0.7,"b":0.98},{"f":22,"ang":-134,"a":0.7,"b":0.98},{"f":6,"move":[-0.74,0.88,-1.11],"a":0.7,"b":0.98},{"f":9,"move":[-0.74,0.88,-1.11],"a":0.7,"b":0.98},{"f":11,"move":[-0.74,0.88,-1.11],"a":0.7,"b":0.98},{"f":13,"move":[-0.74,0.88,-1.11],"a":0.7,"b":0.98},{"f":15,"move":[0.74,0.88,-1.11],"a":0.7,"b":0.98},{"f":18,"move":[0.74,0.88,-1.11],"a":0.7,"b":0.98},{"f":20,"move":[0.74,0.88,-1.11],"a":0.7,"b":0.98},{"f":22,"move":[0.74,0.88,-1.11],"a":0.7,"b":0.98},{"f":0,"ang":90,"a":0.5,"b":0.6},{"f":11,"around":[[-0.04,240.2],[159.78,240.2]],"ang":180,"a":0.02,"b":0.14,"wall":[2,3],"back":[0.7,0.98]},{"f":13,"around":[[-0.04,119.6],[159.78,119.6]],"ang":180,"a":0.02,"b":0.14,"wall":[0.6,0.7],"back":[0.7,0.98]},{"f":20,"around":[[320.38,240.2],[480.2,240.2]],"ang":180,"a":0.02,"b":0.14,"wall":[2,3],"back":[0.7,0.98]},{"f":22,"around":[[320.38,119.6],[480.2,119.6]],"ang":180,"a":0.02,"b":0.14,"wall":[0.6,0.7],"back":[0.7,0.98]}],"folds":[[159.78,240.2,320.38,240.2],[159.78,119.6,320.38,119.6],[159.78,360.8,320.38,360.8],[159.78,481.4,320.38,481.4],[159.78,481.4,159.78,360.8],[159.78,481.4,15.06,360.8],[159.78,360.8,159.78,240.2],[159.78,360.8,15.06,240.2],[159.78,240.2,159.78,119.6],[159.78,240.2,15.06,119.6],[159.78,119.6,159.78,0],[159.78,119.6,15.06,0],[320.38,481.4,320.38,360.8],[320.38,481.4,465.1,360.8],[320.38,360.8,320.38,240.2],[320.38,360.8,465.1,240.2],[320.38,240.2,320.38,119.6],[320.38,240.2,465.1,119.6],[320.38,119.6,320.38,0],[320.38,119.6,465.1,0],[101.42,360.8,159.78,360.8],[101.42,240.2,159.78,240.2],[101.42,119.6,159.78,119.6],[320.38,360.8,378.74,360.8],[320.38,240.2,378.74,240.2],[320.38,119.6,378.74,119.6],[101.42,481.4,159.78,481.4],[320.38,481.4,378.74,481.4],[15.06,481.4,73.42,481.4],[406.74,481.4,465.1,481.4],[15.06,360.8,73.42,360.8],[15.06,240.2,73.42,240.2],[15.06,119.6,73.42,119.6],[406.74,360.8,465.1,360.8],[406.74,240.2,465.1,240.2],[406.74,119.6,465.1,119.6],[87.42,300.5,87.42,254.2],[87.42,346.8,87.42,300.5],[87.42,421.1,87.42,467.4],[87.42,374.8,87.42,421.1],[87.42,179.9,87.42,226.2],[87.42,133.6,87.42,179.9],[87.42,59.3,87.42,105.6],[87.42,14,87.42,59.3],[392.74,467.4,392.74,421.1],[392.74,421.1,392.74,374.8],[392.74,346.8,392.74,300.5],[392.74,300.5,392.74,254.2],[392.74,226.2,392.74,179.9],[392.74,179.9,392.74,133.6],[392.74,105.6,392.74,59.3],[392.74,59.3,392.74,14],[87.42,497.4,87.42,495.4],[392.74,495.4,392.74,497.4]],"slits":[],"holeLoops":[],"dims":[["A",[159.78,377.4],[320.38,377.4],160.6],["B",[239.8,360.8],[239.8,240.2],120.6],["H",[257.8,240.2],[257.8,119.6],120.6]],"ref":160.6,"size":[480.2,497.4],"root":[240.1,300.5],"thickness":0.5,"slabUp":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22],"thin":0.01,"groundPart":"ground"};
  function buildBallBox(s, art) {
    return buildSheet(s, art, CFG_buildBallBox);
  }

  // ---------- Coffret cube à couvercle (350 × 350 × 350 mm, modèle 16002202, PDF source et vidéo) ----------
  // Caisse à quatre faces et patte de collage, fond à quatre rabats, deux poignées découpées ; couvercle séparé à bords rabattus.
  const CFG_buildCubeBox = {"faces":[[[745,849.5],[1095,849.5],[1095,1198.5],[745,1198.5]],[[395,849.5],[745,849.5],[745,1198.5],[395,1198.5]],[[1095,849.5],[1444,849.5],[1444,1198.5],[1095,1198.5]],[[45,849.5],[395,849.5],[395,1198.5],[45,1198.5]],[[45,849.5],[45,1198.5],[0,1186.4],[0,861.5]],[[46.5,1198.5],[393.5,1198.5],[393.5,1374.5],[46.5,1374.5]],[[396.5,1198.5],[743.5,1198.5],[743.5,1373.5],[396.5,1373.5]],[[746.5,1198.5],[1093.5,1198.5],[1093.5,1374.5],[746.5,1374.5]],[[1096.5,1198.5],[1442.5,1198.5],[1442.5,1373.5],[1096.5,1373.5]],[[600,966.5],[603.02,966.8],[605.84,967.67],[608.39,969.06],[610.61,970.89],[612.44,973.11],[613.82,975.66],[614.7,978.47],[615,981.5],[614.7,984.52],[613.82,987.33],[612.44,989.88],[610.61,992.1],[608.39,993.93],[605.84,995.32],[603.02,996.19],[600,996.5],[540,996.5],[536.98,996.19],[534.16,995.32],[531.61,993.93],[529.39,992.1],[527.56,989.88],[526.18,987.33],[525.3,984.52],[525,981.5],[525.3,978.47],[526.18,975.66],[527.56,973.11],[529.39,970.89],[531.61,969.06],[534.16,967.67],[536.98,966.8]],[[1299.5,966.5],[1302.52,966.8],[1305.34,967.67],[1307.89,969.06],[1310.11,970.89],[1311.94,973.11],[1313.32,975.66],[1314.2,978.47],[1314.5,981.5],[1314.2,984.52],[1313.32,987.33],[1311.94,989.88],[1310.11,992.1],[1307.89,993.93],[1305.34,995.32],[1302.52,996.19],[1299.5,996.5],[1239.5,996.5],[1236.48,996.19],[1233.66,995.32],[1231.11,993.93],[1228.89,992.1],[1227.06,989.88],[1225.68,987.33],[1224.8,984.52],[1224.5,981.5],[1224.8,978.47],[1225.68,975.66],[1227.06,973.11],[1228.89,970.89],[1231.11,969.06],[1233.66,967.67],[1236.48,966.8]],[[742,355],[1098,355],[1098,712.5],[742,712.5]],[[625,356],[742,356],[742,711.5],[625,711.5]],[[1098,356],[1215,356],[1215,711.5],[1098,711.5]],[[625,267],[740.5,267],[740.5,356],[625,356]],[[1099.5,267],[1215,267],[1215,356],[1099.5,356]],[[625,711.5],[740.5,711.5],[740.5,800.5],[625,800.5]],[[1099.5,711.5],[1215,711.5],[1215,800.5],[1099.5,800.5]],[[743.5,238],[1096.5,238],[1096.5,355],[743.5,355]],[[743.5,712.5],[1096.5,712.5],[1096.5,829.5],[743.5,829.5]]],"tree":[{"f":0,"parent":-1,"inset":0,"art":"front"},{"f":1,"parent":0,"hinge":[[745,1198.5],[745,849.5]],"inset":0,"art":"sideL"},{"f":2,"parent":0,"hinge":[[1095,849.5],[1095,1198.5]],"inset":0,"art":"sideR"},{"f":3,"parent":1,"hinge":[[395,1198.5],[395,849.5]],"inset":0,"art":"back"},{"f":4,"parent":3,"hinge":[[45,1198.5],[45,849.5]],"inset":2},{"f":5,"parent":3,"hinge":[[46.5,1198.5],[393.5,1198.5]],"inset":0},{"f":6,"parent":1,"hinge":[[396.5,1198.5],[743.5,1198.5]],"inset":0},{"f":7,"parent":0,"hinge":[[746.5,1198.5],[1093.5,1198.5]],"inset":0},{"f":8,"parent":2,"hinge":[[1096.5,1198.5],[1442.5,1198.5]],"inset":0},{"f":9,"parent":1,"hinge":[[540,966.5],[600,966.5]],"inset":0},{"f":10,"parent":2,"hinge":[[1239.5,966.5],[1299.5,966.5]],"inset":0},{"f":11,"parent":-1,"at":[920,711.5],"inset":0,"art":"lidTop"},{"f":12,"parent":11,"hinge":[[742,711.5],[742,356]],"inset":0},{"f":13,"parent":11,"hinge":[[1098,356],[1098,711.5]],"inset":0},{"f":14,"parent":12,"hinge":[[625,356],[740.5,356]],"inset":1},{"f":15,"parent":13,"hinge":[[1099.5,356],[1215,356]],"inset":1},{"f":16,"parent":12,"hinge":[[625,711.5],[740.5,711.5]],"inset":1},{"f":17,"parent":13,"hinge":[[1099.5,711.5],[1215,711.5]],"inset":1},{"f":18,"parent":11,"hinge":[[743.5,355],[1096.5,355]],"inset":0},{"f":19,"parent":11,"hinge":[[743.5,712.5],[1096.5,712.5]],"inset":0}],"steps":[{"f":9,"ang":90,"a":0.03,"b":0.1},{"f":10,"ang":90,"a":0.03,"b":0.1},{"f":4,"ang":90,"a":0.1,"b":0.22},{"f":1,"ang":90,"a":0.1,"b":0.36},{"f":2,"ang":90,"a":0.1,"b":0.36},{"f":3,"ang":90,"a":0.12,"b":0.36},{"f":6,"ang":90,"a":0.4,"b":0.48},{"f":8,"ang":90,"a":0.4,"b":0.48},{"f":6,"move":[0,-4,0],"a":0.4,"b":0.48},{"f":8,"move":[0,-4,0],"a":0.4,"b":0.48},{"f":5,"ang":90,"a":0.48,"b":0.53},{"f":5,"move":[0,-2,0],"a":0.48,"b":0.53},{"f":7,"ang":90,"a":0.53,"b":0.58},{"f":11,"ang":90,"a":0.6,"b":0.72},{"f":11,"path":[[0,0,0,0],[0.37,0,-20,-3],[0.79,0,-20,-3],[1,0,136,-3]],"a":0.6,"b":0.98},{"f":12,"ang":90,"a":0.74,"b":0.82},{"f":13,"ang":90,"a":0.74,"b":0.82},{"f":14,"ang":90,"a":0.74,"b":0.82},{"f":15,"ang":90,"a":0.74,"b":0.82},{"f":16,"ang":90,"a":0.74,"b":0.82},{"f":17,"ang":90,"a":0.74,"b":0.82},{"f":18,"ang":90,"a":0.82,"b":0.9},{"f":19,"ang":90,"a":0.82,"b":0.9}],"folds":[[1095,849.5,1095,1198.5],[1093.59,1199.5,746.41,1199.5],[745,1198.5,745,849.5],[1444,1198.5,1095,1198.5],[745,1198.5,395,1198.5],[395,1198.5,395,849.5],[393.59,1199.5,46.41,1199.5],[45,1198.5,45,849.5],[743.41,355,1096.59,355],[1098,356,1098,711.5],[1096.59,712.5,743.41,712.5],[742,711.5,742,356],[625,356,742,356],[742,711.5,625,711.5],[1098,356,1215,356],[1215,711.5,1098,711.5],[540,966.5,600,966.5],[1239.5,966.5,1299.5,966.5]],"slits":[],"holeLoops":[[[600,966.5],[603.02,966.8],[605.84,967.67],[608.39,969.06],[610.61,970.89],[612.44,973.11],[613.82,975.66],[614.7,978.47],[615,981.5],[614.7,984.52],[613.82,987.33],[612.44,989.88],[610.61,992.1],[608.39,993.93],[605.84,995.32],[603.02,996.19],[600,996.5],[540,996.5],[536.98,996.19],[534.16,995.32],[531.61,993.93],[529.39,992.1],[527.56,989.88],[526.18,987.33],[525.3,984.52],[525,981.5],[525.3,978.47],[526.18,975.66],[527.56,973.11],[529.39,970.89],[531.61,969.06],[534.16,967.67],[536.98,966.8],[540,966.5],[600,966.5]],[[1299.5,966.5],[1302.52,966.8],[1305.34,967.67],[1307.89,969.06],[1310.11,970.89],[1311.94,973.11],[1313.32,975.66],[1314.2,978.47],[1314.5,981.5],[1314.2,984.52],[1313.32,987.33],[1311.94,989.88],[1310.11,992.1],[1307.89,993.93],[1305.34,995.32],[1302.52,996.19],[1299.5,996.5],[1239.5,996.5],[1236.48,996.19],[1233.66,995.32],[1231.11,993.93],[1228.89,992.1],[1227.06,989.88],[1225.68,987.33],[1224.8,984.52],[1224.5,981.5],[1224.8,978.47],[1225.68,975.66],[1227.06,973.11],[1228.89,970.89],[1231.11,969.06],[1233.66,967.67],[1236.48,966.8],[1239.5,966.5],[1299.5,966.5]]],"holes":true,"dims":[["A",[745,1400],[1095,1400],350],["B",[395,1400],[745,1400],350],["H",[1470,849.5],[1470,1198.5],350]],"ref":350,"size":[1444,1137],"root":[920,1024],"down":false,"upright":true,"flip":true,"mirror":false,"thickness":1.5,"thin":0.02,"slabUp":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19]};
  function buildCubeBox(s, art) {
    return buildSheet(s, art, CFG_buildCubeBox);
  }

  // ---------- Coffret plateau à fourreau fenêtre (201,6 × 101,6 × 50,6 mm, modèle 128031, PDF source et vidéo) ----------
  // Plateau à parois doubles et angles à goussets, puis fourreau à fenêtre enfilé par la droite.
  const CFG_buildWindowTray = {"faces":[[[115.7,308.4],[317.3,308.4],[317.3,410],[115.7,410]],[[115.7,258.3],[317.3,258.3],[317.3,308.4],[115.7,308.4]],[[115.7,410],[317.3,410],[317.3,460.4],[115.7,460.4]],[[65.6,308.4],[115.7,308.4],[115.7,410],[65.6,410]],[[317.3,308.4],[367.4,308.4],[367.4,410],[317.3,410]],[[115.7,308.4],[98.73,291.45],[82.47,275.19],[82.5,265.8],[84,263.9],[115.7,258.3]],[[317.3,308.4],[334.27,291.45],[350.53,275.19],[350.5,265.8],[349,263.9],[317.3,258.3]],[[115.7,410.02],[98.73,426.97],[82.47,443.23],[82.5,452.62],[84,454.52],[115.7,460.12]],[[317.3,410.02],[334.27,426.97],[350.53,443.23],[350.5,452.62],[349,454.52],[317.3,460.12]],[[115.7,308.4],[65.6,308.4],[71.1,276.8],[71.8,275.6],[73.1,275.2],[82.47,275.19],[98.73,291.45]],[[317.3,308.4],[367.4,308.4],[361.9,276.8],[361.2,275.6],[359.9,275.2],[350.53,275.19],[334.27,291.45]],[[115.7,410.02],[65.6,410.02],[71.1,441.62],[71.8,442.82],[73.1,443.22],[82.47,443.23],[98.73,426.97]],[[317.3,410.02],[367.4,410.02],[361.9,441.62],[361.2,442.82],[359.9,443.22],[350.53,443.23],[334.27,426.97]],[[116,257.8],[116,234],[117.3,233.7],[117.3,207.7],[315.7,207.7],[315.7,233.7],[317,234],[317,257.8]],[[117.3,207.7],[117.3,206.4],[132.3,201],[132.3,192.7],[300.7,192.7],[300.7,201],[315.7,206.4],[315.7,207.7]],[[116,460.62],[116,484.42],[117.3,484.72],[117.3,510.72],[315.7,510.72],[315.7,484.72],[317,484.42],[317,460.62]],[[117.3,510.72],[117.3,512.02],[132.3,517.42],[132.3,525.72],[300.7,525.72],[300.7,517.42],[315.7,512.02],[315.7,510.72]],[[65.1,309.7],[65.1,408.7],[39.1,408.7],[38.8,409.7],[15,409.7],[15,308.7],[38.8,308.7],[39.1,309.7]],[[15,310.5],[15,407.9],[0,402.5],[0,316]],[[367.9,309.7],[367.9,408.7],[393.9,408.7],[394.2,409.7],[418,409.7],[418,308.7],[394.2,308.7],[393.9,309.7]],[[418,310.5],[418,407.9],[433,402.5],[433,316]],[[453,307.4],[656.6,307.4],[656.6,411],[453,411]],[[453,254.8],[656.6,254.8],[656.6,307.4],[453,307.4]],[[453,151.2],[656.6,151.2],[656.6,254.8],[453,254.8]],[[453,99.1],[656.6,99.1],[656.6,151.2],[453,151.2]],[[453,411],[656.6,411],[652.3,427],[457.3,427]]],"tree":[{"f":0,"parent":-1,"inset":0,"part":"ground"},{"f":1,"parent":0,"hinge":[[115.7,308.4],[317.3,308.4]],"inset":0},{"f":2,"parent":0,"hinge":[[115.7,410],[317.3,410]],"inset":0},{"f":3,"parent":0,"hinge":[[115.7,308.4],[115.7,410]],"inset":0},{"f":4,"parent":0,"hinge":[[317.3,308.4],[317.3,410]],"inset":0},{"f":5,"parent":1,"hinge":[[115.7,258.3],[115.7,308.4]],"inset":0},{"f":6,"parent":1,"hinge":[[317.3,258.3],[317.3,308.4]],"inset":0},{"f":7,"parent":2,"hinge":[[115.7,410],[115.7,460.4]],"inset":0},{"f":8,"parent":2,"hinge":[[317.3,410],[317.3,460.4]],"inset":0},{"f":9,"parent":3,"hinge":[[65.6,308.4],[115.7,308.4]],"inset":0},{"f":10,"parent":4,"hinge":[[317.3,308.4],[367.4,308.4]],"inset":0},{"f":11,"parent":3,"hinge":[[65.6,410],[115.7,410]],"inset":0},{"f":12,"parent":4,"hinge":[[317.3,410],[367.4,410]],"inset":0},{"f":13,"parent":1,"hinge":[[116,257.8],[317,257.8]],"inset":0},{"f":14,"parent":13,"hinge":[[117.3,207.7],[315.7,207.7]],"inset":0},{"f":15,"parent":2,"hinge":[[116,460.4],[317,460.4]],"inset":0},{"f":16,"parent":15,"hinge":[[117.3,510.72],[315.7,510.72]],"inset":0},{"f":17,"parent":3,"hinge":[[65.1,308.7],[65.1,409.7]],"inset":0},{"f":18,"parent":17,"hinge":[[15,310.5],[15,407.9]],"inset":0},{"f":19,"parent":4,"hinge":[[367.9,308.7],[367.9,409.7]],"inset":0},{"f":20,"parent":19,"hinge":[[418,310.5],[418,407.9]],"inset":0},{"f":21,"parent":-1,"at":[554.8,359.2],"inset":0},{"f":22,"parent":21,"hinge":[[453,307.4],[656.6,307.4]],"inset":0,"art":"back"},{"f":23,"parent":22,"hinge":[[453,254.8],[656.6,254.8]],"inset":0,"art":"lidTop"},{"f":24,"parent":23,"hinge":[[453,151.2],[656.6,151.2]],"inset":0,"art":"front"},{"f":25,"parent":21,"hinge":[[453,411],[656.6,411]],"inset":1}],"steps":[{"f":1,"ang":90,"a":0.02,"b":0.24},{"f":2,"ang":90,"a":0.02,"b":0.24},{"f":3,"ang":90,"a":0.02,"b":0.24},{"f":4,"ang":90,"a":0.02,"b":0.24},{"f":5,"ang":90,"a":0.02,"b":0.24},{"f":6,"ang":90,"a":0.02,"b":0.24},{"f":7,"ang":90,"a":0.02,"b":0.24},{"f":8,"ang":90,"a":0.02,"b":0.24},{"f":9,"ang":180,"a":0.02,"b":0.24},{"f":9,"move":[0,0,0.75],"a":0.02,"b":0.24},{"f":10,"ang":180,"a":0.02,"b":0.24},{"f":10,"move":[0,0,0.75],"a":0.02,"b":0.24},{"f":11,"ang":180,"a":0.02,"b":0.24},{"f":11,"move":[0,0,0.75],"a":0.02,"b":0.24},{"f":12,"ang":180,"a":0.02,"b":0.24},{"f":12,"move":[0,0,0.75],"a":0.02,"b":0.24},{"f":5,"move":[0.3,0,0],"a":0.14,"b":0.24},{"f":7,"move":[0.3,0,0],"a":0.14,"b":0.24},{"f":6,"move":[-0.3,0,0],"a":0.14,"b":0.24},{"f":8,"move":[-0.3,0,0],"a":0.14,"b":0.24},{"f":16,"ang":-90,"a":0.24,"b":0.3},{"f":14,"ang":-90,"a":0.3,"b":0.36},{"f":15,"ang":180,"a":0.3,"b":0.44},{"f":15,"move":[0,0,0.7],"a":0.3,"b":0.44},{"f":13,"ang":180,"a":0.36,"b":0.5},{"f":13,"move":[0,0,0.7],"a":0.36,"b":0.5},{"f":18,"ang":-90,"a":0.5,"b":0.56},{"f":20,"ang":-90,"a":0.5,"b":0.56},{"f":17,"ang":180,"a":0.56,"b":0.72},{"f":17,"move":[0.45,0,1],"a":0.56,"b":0.72},{"f":19,"ang":180,"a":0.56,"b":0.72},{"f":19,"move":[-0.45,0,1],"a":0.56,"b":0.72},{"f":14,"move":[0,0,2],"a":0.44,"b":0.5},{"f":16,"move":[0,0,2],"a":0.44,"b":0.5},{"f":22,"ang":90,"a":0.34,"b":0.6},{"f":23,"ang":90,"a":0.34,"b":0.6},{"f":24,"ang":90,"a":0.34,"b":0.6},{"f":25,"ang":90,"a":0.34,"b":0.6},{"f":21,"path":[[0,0,0,0],[0.18,-20,0,-1.4],[1,-338.3,0,-1.4]],"a":0.72,"b":0.98}],"folds":[[15,310.52,15,320.52],[15,397.92,15,407.92],[65.1,309.72,65.1,408.72],[65.6,308.42,115.7,308.42],[115.7,410.02,65.6,410.02],[82.47,275.19,98.73,291.45],[98.73,426.99,82.47,443.25],[115.7,308.42,317.3,308.42],[317.3,308.42,317.3,410.02],[317.3,410.02,115.7,410.02],[115.7,410.02,115.7,308.42],[115.7,308.42,115.7,258.32],[116,257.82,317,257.82],[317.3,258.32,317.3,308.42],[117.3,207.72,137.3,207.72],[295.7,207.72,315.7,207.72],[317.3,410.02,317.3,460.12],[317,460.62,116,460.62],[115.7,460.12,115.7,410.02],[315.7,510.72,295.7,510.72],[137.3,510.72,117.3,510.72],[317.3,308.42,367.4,308.42],[367.4,410.02,317.3,410.02],[367.9,408.72,367.9,309.72],[418,407.92,418,397.92],[418,320.52,418,310.52],[334.27,291.45,350.53,275.19],[350.53,443.25,334.27,426.99],[453,307.42,656.6,307.42],[656.6,411.02,453,411.02],[453,254.82,656.6,254.82],[453,151.22,656.6,151.22],[15,320.5,15,397.9],[418,320.5,418,397.9],[137.3,207.72,295.7,207.72],[137.3,510.72,295.7,510.72]],"slits":[],"holeLoops":[[[494,168.72],[616,168.72],[617.41,168.86],[618.72,169.27],[619.91,169.92],[620.95,170.77],[621.8,171.81],[622.45,173],[622.86,174.31],[623,175.72],[623,230.72],[622.86,232.13],[622.45,233.45],[621.8,234.63],[620.95,235.67],[619.91,236.53],[618.72,237.17],[617.41,237.58],[616,237.72],[494,237.72],[492.59,237.58],[491.28,237.17],[490.09,236.53],[489.05,235.67],[488.2,234.63],[487.55,233.45],[487.14,232.13],[487,230.72],[487,175.72],[487.14,174.31],[487.55,173],[488.2,171.81],[489.05,170.77],[490.09,169.92],[491.28,169.27],[492.59,168.86],[494,168.72],[494,168.72],[494,168.72]]],"holes":true,"dims":[["A",[115.7,540],[317.3,540],201.6],["B",[-14,308.4],[-14,410],101.6],["H",[-14,258.3],[-14,308.4],50]],"noSlide":true,"noZoom":true,"ref":201.6,"size":[657,427],"root":[216.5,359.2],"thickness":0.5,"thin":0.01,"slabUp":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25],"groundPart":true};
  function buildWindowTray(s, art) {
    const r = buildSheet(s, art, CFG_buildWindowTray);
    // image fixe : le cadrage automatique ne regarde qu’un volume invisible constant, jamais les pièces qui bougent
    r.group.traverse((o) => o.isMesh && (o.userData.noFit = true));
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.36), new THREE.MeshBasicMaterial({ visible: false }));
    frame.position.set(-0.374, 0.1, 0.337); // centré sur le plateau : la boîte terminée est au milieu de l’image
    r.group.traverse((o) => o.isSprite && o.scale.multiplyScalar(0.32)); // cadrage rapproché : cotes en proportion
    r.group.add(frame);
    // carton blanc des deux côtés : les rabats retournés au fond gardent la même teinte que le fond
    let outer = null;
    r.group.traverse((o) => { if (o.isMesh && !outer && o.material.side === THREE.BackSide && o.material.map) outer = o.material; });
    const same = new Map();
    if (outer) r.group.traverse((o) => { if (o.isMesh && o !== frame && o.material.side === THREE.FrontSide && o.material.map) { if (!same.has(o.material)) { const c = o.material.clone(); c.map = outer.map; c.color.copy(outer.color); same.set(o.material, c); } o.material = same.get(o.material); } });
    return r;
  }

  // ---------- Étui à accroche, fenêtre et fond automatique (120 × 40 × 180 mm, modèle 106031, PDF source et vidéo) ----------
  const CFG_buildHangBox = {"faces":[[[176,163.05],[296,163.05],[296,342.4],[176,342.4]],[[136,163.05],[176,163.05],[176,342.2],[136,342.2]],[[16,162.55],[136,162.55],[136,342.4],[16,342.4]],[[16,163.05],[16,342],[12.25,340.87],[9,339.3],[6.25,337.34],[4,334.99],[2.25,332.24],[1,329.1],[0.25,325.57],[0,321.65],[0,167.33]],[[296,163.05],[335.5,163.05],[335.5,342.5],[296,342.5]],[[176,163.05],[176,133.05],[176.16,130.7],[176.62,128.67],[177.41,126.95],[178.5,125.55],[179.91,124.45],[181.62,123.67],[183.66,123.2],[186,123.05],[286,123.05],[288.34,123.2],[290.38,123.67],[292.09,124.45],[293.5,125.55],[294.59,126.95],[295.38,128.67],[295.84,130.7],[296,133.05],[296,163.05]],[[186,123.05],[183.66,122.89],[181.62,122.42],[179.91,121.64],[178.5,120.55],[177.41,119.14],[176.62,117.42],[176.16,115.39],[176,85.05],[178,83.05],[294,83.05],[296,85.05],[295.84,115.39],[295.38,117.42],[294.59,119.14],[293.5,120.55],[292.09,121.64],[290.38,122.42],[288.34,122.89],[286,123.05]],[[178,83.05],[179.76,73.05],[292.24,73.05],[294,83.05]],[[136.65,163.05],[139.5,159.55],[139.5,135.05],[162.84,135.05],[165.9,135.7],[167.92,137.66],[168.69,139.7],[172,154.05],[175,157.05],[175,163.05]],[[297,163.05],[297,157.05],[300,154.05],[303.31,139.7],[304.08,137.66],[305.31,136.21],[307,135.34],[309.16,135.05],[332.5,135.05],[332.5,159.55],[335.5,163.05]],[[16,162.55],[16,123.55],[23.6,123.55],[24,124.3],[128,124.3],[128.4,123.55],[136,123.55],[136,162.55]],[[24,124.3],[23.6,123.55],[16.5,123.55],[16.5,117.3],[17,113.8],[18.5,111.3],[21,109.8],[24.5,109.3],[127.5,109.3],[131,109.8],[133.5,111.3],[135,113.8],[135.5,117.3],[135.5,123.55],[128.4,123.55],[128,124.3]],[[176.4,342.4],[179.3,374.55],[228,374.55],[235.34,367.1],[236,362.55],[276,362.55],[288,374.55],[292,373.9],[294,370.55],[294,349.03],[291.6,346.6],[296,342.4]],[[16.5,342.4],[19.3,374.55],[68,374.55],[75.34,367.1],[76,362.55],[116,362.55],[128,374.55],[132,373.9],[134,370.55],[134,349.03],[131.6,346.6],[136,342.4]],[[136.5,342.2],[143.8,362.55],[156,362.55],[175.5,342.4],[176,342.2]],[[296.5,342.4],[303.8,362.55],[316,362.55],[335.5,342.5]]],"tree":[{"f":0,"parent":-1,"inset":0,"art":"back"},{"f":1,"parent":0,"hinge":[[176,163.05],[176,342.2]],"inset":0},{"f":2,"parent":1,"hinge":[[136,163.05],[136,342.2]],"inset":0,"art":"front"},{"f":3,"parent":2,"hinge":[[16,163.05],[16,342]],"inset":0},{"f":4,"parent":0,"hinge":[[296,163.05],[296,342.4]],"inset":0},{"f":5,"parent":0,"hinge":[[176,163.05],[296,163.05]],"inset":0},{"f":6,"parent":5,"hinge":[[186,123.05],[286,123.05]],"inset":0},{"f":7,"parent":6,"hinge":[[178,83.05],[294,83.05]],"inset":0},{"f":8,"parent":1,"hinge":[[136.65,163.05],[175,163.05]],"inset":0},{"f":9,"parent":4,"hinge":[[297,163.05],[335.5,163.05]],"inset":0},{"f":10,"parent":2,"hinge":[[16,162.55],[136,162.55]],"inset":0,"art":"lidTop"},{"f":11,"parent":10,"hinge":[[24,124.3],[128,124.3]],"inset":0},{"f":12,"parent":0,"hinge":[[176.4,342.4],[296,342.4]],"inset":0},{"f":13,"parent":2,"hinge":[[16.5,342.4],[136,342.4]],"inset":0},{"f":14,"parent":1,"hinge":[[136.5,342.2],[176,342.2]],"inset":0},{"f":15,"parent":4,"hinge":[[296.5,342.4],[335.5,342.5]],"inset":0}],"steps":[{"f":6,"ang":180,"a":0,"b":0.09},{"f":6,"move":[0,0,0.7],"a":0,"b":0.09},{"f":4,"ang":90,"a":0.04,"b":0.16},{"f":1,"ang":90,"a":0.07,"b":0.19},{"f":2,"ang":90,"a":0.1,"b":0.22},{"f":3,"ang":90,"a":0.1,"b":0.22},{"f":14,"ang":90,"a":0.3,"b":0.37},{"f":15,"ang":90,"a":0.3,"b":0.37},{"f":14,"move":[0,-1.2,0],"a":0.3,"b":0.37},{"f":15,"move":[0,-1.2,0],"a":0.3,"b":0.37},{"f":12,"ang":90,"a":0.35,"b":0.42},{"f":12,"move":[0,-0.6,0],"a":0.35,"b":0.42},{"f":13,"ang":90,"a":0.39,"b":0.46},{"f":8,"ang":90,"a":0.52,"b":0.64},{"f":9,"ang":90,"a":0.52,"b":0.64},{"f":8,"move":[0,0.8,0],"a":0.52,"b":0.64},{"f":9,"move":[0,0.8,0],"a":0.52,"b":0.64},{"f":11,"ang":90,"a":0.76,"b":0.85},{"f":10,"ang":90,"a":0.84,"b":0.97}],"folds":[[16,163.05,16,342.05],[16.5,342.55,135.29,342.55],[296.65,342.55,335.5,342.55],[136.65,163.05,175,163.05],[297,163.05,335.5,163.05],[24,124.3,128,124.3],[16,162.55,136,162.55],[116,362.55,131.76,346.79],[276,362.55,291.76,346.79],[176,163.05,296,163.05],[178,83.05,294,83.05],[186,123.05,286,123.05],[186,123.05,286,123.05],[136,162.4,136,342.05],[176,163.05,176,342.05],[296,163.05,296,342.05],[136.5,342.55,175.29,342.55],[176.5,342.55,295.29,342.55]],"slits":[],"holeLoops":[[[46,218.05],[46.16,215.7],[46.62,213.67],[47.41,211.95],[48.5,210.55],[49.91,209.45],[51.63,208.67],[53.66,208.2],[56,208.05],[96,208.05],[98.34,208.2],[100.37,208.67],[102.09,209.45],[103.5,210.55],[104.59,211.95],[105.38,213.67],[105.84,215.7],[106,218.05],[106,288.05],[105.84,290.39],[105.38,292.42],[104.59,294.14],[103.5,295.55],[102.09,296.64],[100.37,297.42],[98.34,297.89],[96,298.05],[56,298.05],[53.66,297.89],[51.63,297.42],[49.91,296.64],[48.5,295.55],[47.41,294.14],[46.62,292.42],[46.16,290.39],[46,288.05],[46,218.05],[46,218.05],[46,218.05]],[[221,139.55],[221.04,138.96],[221.16,138.45],[221.35,138.02],[221.63,137.67],[221.98,137.4],[222.41,137.2],[222.91,137.09],[223.5,137.05],[232,137.05],[232.06,136.11],[232.25,135.3],[232.56,134.61],[233,134.05],[233.56,133.61],[234.25,133.3],[235.06,133.11],[236,133.05],[236.94,133.11],[237.75,133.3],[238.44,133.61],[239,134.05],[239.44,134.61],[239.75,135.3],[239.94,136.11],[240,137.05],[248.5,137.05],[249.09,137.09],[249.59,137.2],[250.02,137.4],[250.38,137.67],[250.65,138.02],[250.84,138.45],[250.96,138.96],[251,139.55],[250.96,140.13],[250.84,140.64],[250.65,141.07],[250.38,141.42],[250.02,141.69],[249.59,141.89],[249.09,142.01],[248.5,142.05],[223.5,142.05],[222.91,142.01],[222.41,141.89],[221.98,141.69],[221.63,141.42],[221.35,141.07],[221.16,140.64],[221.04,140.13],[221,139.55],[221,139.55],[221,139.55]],[[221,106.55],[221.04,107.13],[221.16,107.64],[221.35,108.07],[221.63,108.42],[221.98,108.69],[222.41,108.89],[222.91,109.01],[223.5,109.05],[232,109.05],[232.06,109.98],[232.25,110.8],[232.56,111.48],[233,112.05],[233.56,112.48],[234.25,112.8],[235.06,112.98],[236,113.05],[236.94,112.98],[237.75,112.8],[238.44,112.48],[239,112.05],[239.44,111.48],[239.75,110.8],[239.94,109.98],[240,109.05],[248.5,109.05],[249.09,109.01],[249.59,108.89],[250.02,108.69],[250.38,108.42],[250.65,108.07],[250.84,107.64],[250.96,107.13],[251,106.55],[250.96,105.96],[250.84,105.45],[250.65,105.02],[250.38,104.67],[250.02,104.4],[249.59,104.2],[249.09,104.09],[248.5,104.05],[223.5,104.05],[222.91,104.09],[222.41,104.2],[221.98,104.4],[221.63,104.67],[221.35,105.02],[221.16,105.45],[221.04,105.96],[221,106.55],[221,106.55],[221,106.55]]],"holes":true,"dims":[["A",[16,400],[136,400],120],["B",[136,400],[176,400],40],["H",[-12,163.05],[-12,342.4],180]],"ref":120,"size":[335.5,302],"root":[236,252],"upright":true,"mirror":true,"noSlide":true,"thickness":0.5,"thin":0.01,"slabUp":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]};
  function buildHangBox(s, art) {
    const r = buildSheet(s, art, CFG_buildHangBox);
    // image fixe : un volume invisible constant, centré sur la boîte montée et assez grand pour le patron à plat
    const bounds = () => { r.group.updateMatrixWorld(true); const b = new THREE.Box3(); r.group.traverseVisible((o) => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); return b; };
    const set = (t) => (r.setState ? r.setState(t, 0) : r.setFold(t));
    set(1); const done = bounds();
    set(0); const flat = bounds();
    const c = done.getCenter(new THREE.Vector3());
    const half = (k) => Math.max(flat.max[k] - c[k], c[k] - flat.min[k], done.max[k] - c[k]);
    r.group.traverse((o) => { if (o.isMesh) { o.userData.noFit = true; } });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2 * half('x') * 0.45, 2 * half('y') * 0.5, Math.max(0.05, done.max.z - done.min.z)), new THREE.MeshBasicMaterial({ visible: false }));
    frame.position.copy(r.group.worldToLocal(c.clone()));
    r.group.traverse((o) => o.isSprite && o.scale.multiplyScalar(0.6));
    r.group.add(frame);
    // intérieur vu par la fenêtre : la paroi du fond est ombrée (pas de film), une fois la façade rabattue devant elle
    const panel = (f) => { let m = null; r.group.traverse((o) => { if (o.userData.face === f && !m) m = o; }); return m.parent; };
    const key = r.setState ? 'setState' : 'setFold';
    const move = r[key].bind(r);
    move(1, 0); r.group.updateMatrixWorld(true);
    const back = new THREE.Box3(); panel(0).traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); back.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
    const size = back.getSize(new THREE.Vector3()), mid = back.getCenter(new THREE.Vector3());
    const cv = document.createElement('canvas'); cv.width = 8; cv.height = 256;
    const g = cv.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256); grad.addColorStop(0, '#f6f3eb'); grad.addColorStop(1, '#fdfbf5'); g.fillStyle = grad; g.fillRect(0, 0, 8, 256);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false });
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(size.x * 0.985, size.y * 0.99), mat);
    inner.position.copy(r.group.worldToLocal(new THREE.Vector3(mid.x, mid.y, back.max.z + 0.0015)));
    inner.userData.noFit = inner.userData.noCast = true;
    r.group.add(inner);
    r.group.updateMatrixWorld(true);
    panel(0).attach(inner);
    const show = (t) => { const k = Math.min(1, Math.max(0, (t - 0.14) / 0.08)); mat.opacity = k; inner.visible = k > 0; };
    r[key] = (t, o) => { show(t); return move(t, o); };
    move(0, 0); show(0);
    return r;
  }

  // ---------- Boîte à bande d'arrachage (120,6 × 60,6 × 162,6 mm, modèle 109030, PDF source et vidéo) ----------
  const CFG_buildZipBox = {"faces":[[[197.2,133.05],[317.8,133.05],[317.8,295.65],[197.2,295.65]],[[136.6,134.05],[197.2,134.05],[197.2,294.65],[136.6,294.65]],[[16,133.55],[136.6,133.55],[136.6,295.15],[16,295.15]],[[16,134.05],[16,295.05],[0,290.36],[0,138.33]],[[317.8,134.05],[377.9,134.05],[377.9,294.65],[317.8,294.65]],[[197.81,133.05],[198.2,130.05],[198.2,76.05],[198.44,74.88],[199.08,73.92],[200.03,73.28],[201.2,73.05],[313.8,73.05],[314.97,73.28],[315.92,73.92],[316.56,74.88],[316.8,76.05],[316.8,98.35],[317.63,98.79],[317.8,107.35],[317.36,108.18],[316.8,130.05],[317.19,133.05]],[[197.81,295.65],[317.19,295.65],[316.8,298.65],[316.8,352.65],[316.56,353.81],[315.92,354.77],[314.97,355.41],[313.8,355.65],[201.2,355.65],[200.03,355.41],[199.08,354.77],[198.44,353.81],[198.2,352.65],[198.2,298.65]],[[136.6,134.05],[138.6,130.55],[138.6,86.05],[138.84,84.88],[139.48,83.92],[140.43,83.28],[141.6,83.05],[192.2,83.05],[193.37,83.28],[194.32,83.92],[194.96,84.88],[195.2,86.05],[195.2,130.55],[197.2,134.05]],[[136.6,294.65],[197.2,294.65],[195.2,298.15],[195.2,342.65],[194.96,343.81],[194.32,344.77],[193.37,345.41],[192.2,345.65],[141.6,345.65],[140.43,345.41],[139.48,344.77],[138.84,343.81],[138.6,342.65],[138.6,298.15]],[[16,133.55],[17,131.05],[19.65,80.39],[19.93,79.27],[20.59,78.37],[21.52,77.77],[22.65,77.55],[129.95,77.55],[131.08,77.77],[132.01,78.37],[132.67,79.27],[132.95,80.39],[135.6,131.05],[136.6,133.55]],[[16,295.15],[136.6,295.15],[135.6,297.65],[132.95,348.3],[132.67,349.42],[132.01,350.32],[131.08,350.93],[129.95,351.15],[22.65,351.15],[21.52,350.93],[20.59,350.32],[19.93,349.42],[19.65,348.3],[17,297.65]],[[317.8,134.05],[319.8,130.55],[319.8,86.05],[320.04,84.88],[320.68,83.92],[321.63,83.28],[322.8,83.05],[373.4,83.05],[374.57,83.28],[375.52,83.92],[376.16,84.88],[376.4,86.05],[376.4,130.55],[377.9,134.05]],[[317.8,294.65],[377.9,294.65],[376.4,298.15],[376.4,342.65],[376.16,343.81],[375.52,344.77],[374.57,345.41],[373.4,345.65],[322.8,345.65],[321.63,345.41],[320.68,344.77],[320.04,343.81],[319.8,342.65],[319.8,298.15]]],"tree":[{"f":0,"parent":-1,"inset":0,"art":"front"},{"f":1,"parent":0,"hinge":[[197.2,134.05],[197.2,294.65]],"inset":0},{"f":2,"parent":1,"hinge":[[136.6,134.05],[136.6,294.65]],"inset":0,"art":"back"},{"f":3,"parent":2,"hinge":[[16,134.05],[16,295.05]],"inset":0},{"f":4,"parent":0,"hinge":[[317.8,134.05],[317.8,294.65]],"inset":0},{"f":5,"parent":0,"hinge":[[197.81,133.05],[317.19,133.05]],"inset":0,"art":"lidTop"},{"f":6,"parent":0,"hinge":[[197.81,295.65],[317.19,295.65]],"inset":0},{"f":7,"parent":1,"hinge":[[136.6,134.05],[197.2,134.05]],"inset":0},{"f":8,"parent":1,"hinge":[[136.6,294.65],[197.2,294.65]],"inset":0},{"f":9,"parent":2,"hinge":[[16.5,133.55],[136.1,133.55]],"inset":0},{"f":10,"parent":2,"hinge":[[16.5,295.15],[136.1,295.15]],"inset":0},{"f":11,"parent":4,"hinge":[[317.8,134.05],[377.9,134.05]],"inset":0},{"f":12,"parent":4,"hinge":[[317.8,294.65],[377.9,294.65]],"inset":0}],"steps":[{"f":3,"ang":-90,"a":0.02,"b":0.12},{"f":3,"move":[0.7,0,0],"a":0.02,"b":0.12},{"f":1,"ang":-90,"a":0.03,"b":0.18},{"f":4,"ang":-90,"a":0.03,"b":0.18},{"f":2,"ang":-90,"a":0.05,"b":0.2},{"f":7,"ang":-90,"a":0.22,"b":0.31},{"f":11,"ang":-90,"a":0.22,"b":0.31},{"f":8,"ang":-90,"a":0.22,"b":0.31},{"f":12,"ang":-90,"a":0.22,"b":0.31},{"f":9,"ang":-90,"a":0.34,"b":0.48},{"f":10,"ang":-90,"a":0.34,"b":0.48},{"f":5,"ang":-90,"a":0.57,"b":0.72},{"f":6,"ang":-90,"a":0.57,"b":0.72}],"folds":[[16.51,133.55,136.09,133.55],[136.6,134.05,136.6,294.65],[136.09,295.15,16.51,295.15],[16,294.65,16,134.05],[136.6,134.05,197.2,134.05],[197.2,134.05,197.2,294.65],[197.2,294.65,136.6,294.65],[197.81,133.05,317.19,133.05],[317.8,134.05,317.8,294.65],[317.19,295.65,197.81,295.65],[317.8,134.05,377.9,134.05],[377.9,294.65,317.8,294.65]],"slits":[[[59,95.65],[59.94,99.16],[60.06,99.48],[60.22,99.76],[60.42,100.02],[60.66,100.23],[60.93,100.41],[61.22,100.54],[61.54,100.62],[61.87,100.65],[86.13,100.65],[86.46,100.62],[86.78,100.54],[87.07,100.41],[87.34,100.23],[87.58,100.02],[87.78,99.76],[87.94,99.48],[88.06,99.16],[89,95.65]],[[198.2,98.35],[202.39,98.35],[202.48,98.35],[202.58,98.37],[202.68,98.39],[202.77,98.42],[202.86,98.46],[202.94,98.51],[203.02,98.57],[203.09,98.64],[204.8,100.35]],[[316.8,98.35],[313.8,98.35]],[[205.8,98.35],[208.39,98.35],[208.48,98.35],[208.58,98.37],[208.68,98.39],[208.77,98.42],[208.86,98.46],[208.94,98.51],[209.02,98.57],[209.09,98.64],[210.8,100.35]],[[211.8,98.35],[214.39,98.35],[214.48,98.35],[214.58,98.37],[214.68,98.39],[214.77,98.42],[214.86,98.46],[214.94,98.51],[215.02,98.57],[215.09,98.64],[216.8,100.35]],[[217.8,98.35],[220.39,98.35],[220.48,98.35],[220.58,98.37],[220.68,98.39],[220.77,98.42],[220.86,98.46],[220.94,98.51],[221.02,98.57],[221.09,98.64],[222.8,100.35]],[[223.8,98.35],[226.39,98.35],[226.48,98.35],[226.58,98.37],[226.68,98.39],[226.77,98.42],[226.86,98.46],[226.94,98.51],[227.02,98.57],[227.09,98.64],[228.8,100.35]],[[229.8,98.35],[232.39,98.35],[232.48,98.35],[232.58,98.37],[232.68,98.39],[232.77,98.42],[232.86,98.46],[232.94,98.51],[233.02,98.57],[233.09,98.64],[234.8,100.35]],[[235.8,98.35],[238.39,98.35],[238.48,98.35],[238.58,98.37],[238.68,98.39],[238.77,98.42],[238.86,98.46],[238.94,98.51],[239.02,98.57],[239.09,98.64],[240.8,100.35]],[[241.8,98.35],[244.39,98.35],[244.48,98.35],[244.58,98.37],[244.68,98.39],[244.77,98.42],[244.86,98.46],[244.94,98.51],[245.02,98.57],[245.09,98.64],[246.8,100.35]],[[247.8,98.35],[250.39,98.35],[250.48,98.35],[250.58,98.37],[250.68,98.39],[250.77,98.42],[250.86,98.46],[250.94,98.51],[251.02,98.57],[251.09,98.64],[252.8,100.35]],[[253.8,98.35],[256.39,98.35],[256.48,98.35],[256.58,98.37],[256.68,98.39],[256.77,98.42],[256.86,98.46],[256.94,98.51],[257.02,98.57],[257.09,98.64],[258.8,100.35]],[[259.8,98.35],[262.39,98.35],[262.48,98.35],[262.58,98.37],[262.68,98.39],[262.77,98.42],[262.86,98.46],[262.94,98.51],[263.02,98.57],[263.09,98.64],[264.8,100.35]],[[265.8,98.35],[268.39,98.35],[268.48,98.35],[268.58,98.37],[268.68,98.39],[268.77,98.42],[268.86,98.46],[268.94,98.51],[269.02,98.57],[269.09,98.64],[270.8,100.35]],[[271.8,98.35],[274.39,98.35],[274.48,98.35],[274.58,98.37],[274.68,98.39],[274.77,98.42],[274.86,98.46],[274.94,98.51],[275.02,98.57],[275.09,98.64],[276.8,100.35]],[[277.8,98.35],[280.39,98.35],[280.48,98.35],[280.58,98.37],[280.68,98.39],[280.77,98.42],[280.86,98.46],[280.94,98.51],[281.02,98.57],[281.09,98.64],[282.8,100.35]],[[283.8,98.35],[286.39,98.35],[286.48,98.35],[286.58,98.37],[286.68,98.39],[286.77,98.42],[286.86,98.46],[286.94,98.51],[287.02,98.57],[287.09,98.64],[288.8,100.35]],[[289.8,98.35],[292.39,98.35],[292.48,98.35],[292.58,98.37],[292.68,98.39],[292.77,98.42],[292.86,98.46],[292.94,98.51],[293.02,98.57],[293.09,98.64],[294.8,100.35]],[[295.8,98.35],[298.39,98.35],[298.48,98.35],[298.58,98.37],[298.68,98.39],[298.77,98.42],[298.86,98.46],[298.94,98.51],[299.02,98.57],[299.09,98.64],[300.8,100.35]],[[301.8,98.35],[304.39,98.35],[304.48,98.35],[304.58,98.37],[304.68,98.39],[304.77,98.42],[304.86,98.46],[304.94,98.51],[305.02,98.57],[305.09,98.64],[306.8,100.35]],[[307.8,98.35],[310.39,98.35],[310.48,98.35],[310.58,98.37],[310.68,98.39],[310.77,98.42],[310.86,98.46],[310.94,98.51],[311.02,98.57],[311.09,98.64],[312.8,100.35]],[[198.2,108.35],[202.39,108.35],[202.48,108.34],[202.58,108.33],[202.68,108.3],[202.77,108.27],[202.86,108.23],[202.94,108.18],[203.02,108.12],[203.09,108.05],[204.8,106.35]],[[316.8,108.35],[313.8,108.35]],[[307.8,108.35],[310.39,108.35],[310.48,108.34],[310.58,108.33],[310.68,108.3],[310.77,108.27],[310.86,108.23],[310.94,108.18],[311.02,108.12],[311.09,108.05],[312.8,106.35]],[[301.8,108.35],[304.39,108.35],[304.48,108.34],[304.58,108.33],[304.68,108.3],[304.77,108.27],[304.86,108.23],[304.94,108.18],[305.02,108.12],[305.09,108.05],[306.8,106.35]],[[295.8,108.35],[298.39,108.35],[298.48,108.34],[298.58,108.33],[298.68,108.3],[298.77,108.27],[298.86,108.23],[298.94,108.18],[299.02,108.12],[299.09,108.05],[300.8,106.35]],[[289.8,108.35],[292.39,108.35],[292.48,108.34],[292.58,108.33],[292.68,108.3],[292.77,108.27],[292.86,108.23],[292.94,108.18],[293.02,108.12],[293.09,108.05],[294.8,106.35]],[[283.8,108.35],[286.39,108.35],[286.48,108.34],[286.58,108.33],[286.68,108.3],[286.77,108.27],[286.86,108.23],[286.94,108.18],[287.02,108.12],[287.09,108.05],[288.8,106.35]],[[277.8,108.35],[280.39,108.35],[280.48,108.34],[280.58,108.33],[280.68,108.3],[280.77,108.27],[280.86,108.23],[280.94,108.18],[281.02,108.12],[281.09,108.05],[282.8,106.35]],[[271.8,108.35],[274.39,108.35],[274.48,108.34],[274.58,108.33],[274.68,108.3],[274.77,108.27],[274.86,108.23],[274.94,108.18],[275.02,108.12],[275.09,108.05],[276.8,106.35]],[[205.8,108.35],[208.39,108.35],[208.48,108.34],[208.58,108.33],[208.68,108.3],[208.77,108.27],[208.86,108.23],[208.94,108.18],[209.02,108.12],[209.09,108.05],[210.8,106.35]],[[211.8,108.35],[214.39,108.35],[214.48,108.34],[214.58,108.33],[214.68,108.3],[214.77,108.27],[214.86,108.23],[214.94,108.18],[215.02,108.12],[215.09,108.05],[216.8,106.35]],[[217.8,108.35],[220.39,108.35],[220.48,108.34],[220.58,108.33],[220.68,108.3],[220.77,108.27],[220.86,108.23],[220.94,108.18],[221.02,108.12],[221.09,108.05],[222.8,106.35]],[[223.8,108.35],[226.39,108.35],[226.48,108.34],[226.58,108.33],[226.68,108.3],[226.77,108.27],[226.86,108.23],[226.94,108.18],[227.02,108.12],[227.09,108.05],[228.8,106.35]],[[229.8,108.35],[232.39,108.35],[232.48,108.34],[232.58,108.33],[232.68,108.3],[232.77,108.27],[232.86,108.23],[232.94,108.18],[233.02,108.12],[233.09,108.05],[234.8,106.35]],[[235.8,108.35],[238.39,108.35],[238.48,108.34],[238.58,108.33],[238.68,108.3],[238.77,108.27],[238.86,108.23],[238.94,108.18],[239.02,108.12],[239.09,108.05],[240.8,106.35]],[[241.8,108.35],[247.8,108.35],[249.4,104.92],[249.47,104.8],[249.55,104.68],[249.65,104.59],[249.76,104.5],[249.89,104.44],[250.02,104.39],[250.16,104.36],[250.3,104.35],[269.3,104.35],[269.44,104.36],[269.58,104.39],[269.71,104.44],[269.84,104.5],[269.95,104.59],[270.05,104.68],[270.13,104.8],[270.2,104.92],[271.8,108.35]]],"holeLoops":[],"dims":[["A",[197.2,372],[317.8,372],120.6],["B",[136.6,372],[197.2,372],60.6],["H",[-12,133.05],[-12,295.65],162.6]],"ref":120.6,"size":[377.9,282.6],"root":[257.5,214.35],"upright":true,"noSlide":true,"thickness":0.5,"thin":0.01,"slabUp":[]};
  function buildZipBox(s, art) {
    const r = buildSheet(s, art, CFG_buildZipBox);
    const set = (t) => (r.setState ? r.setState(t, 0) : r.setFold(t));
    // image fixe : volume invisible constant, centré sur la boîte montée et assez grand pour le patron à plat
    const bounds = () => { r.group.updateMatrixWorld(true); const b = new THREE.Box3(); r.group.traverseVisible((o) => { if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); return b; };
    set(1); const done = bounds();
    const panel = (f) => { let m = null; r.group.traverse((o) => { if (o.userData.face === f && !m) m = o; }); return m.parent; };
    // points du dessus (patron, mm) sur la boîte montée, exprimés dans le repère du modèle
    const top = panel(5);
    const u = (done.max.x - done.min.x) / 120.6 / r.group.getWorldScale(new THREE.Vector3()).x; // unités du modèle par mm
    const k = (done.max.x - done.min.x) / 120.6; // unités monde par mm
    const at = (X, Y) => r.group.worldToLocal(top.localToWorld(top.worldToLocal(new THREE.Vector3(done.min.x + (X - 197.2) * k, done.max.y, done.max.z - (133.05 - Y) * k))));
    const start = at(199, 103.35);
    // couture d'arrachage sur la face extérieure du dessus : rubans minces (les traits sont masqués sur la boîte montée)
    const seam = [];
    CFG_buildZipBox.slits.slice(1).forEach((l) => { for (let i = 0; i + 1 < l.length; i++) {
      const [[X0, Y0], [X1, Y1]] = [l[i], l[i + 1]];
      const len = Math.hypot(X1 - X0, Y1 - Y0); if (!len) continue;
      const nx = (-(Y1 - Y0) / len) * 0.35, ny = ((X1 - X0) / len) * 0.35; // demi-largeur en mm
      const p = (X, Y) => [(X - 197.81) * u, 0.0012, (Y - 133.05) * u];
      const A = p(X0 + nx, Y0 + ny), B = p(X0 - nx, Y0 - ny), C = p(X1 - nx, Y1 - ny), D = p(X1 + nx, Y1 + ny);
      seam.push(...A, ...B, ...C, ...A, ...C, ...D);
    } });
    const seamGeo = new THREE.BufferGeometry(); seamGeo.setAttribute('position', new THREE.Float32BufferAttribute(seam, 3));
    const seamMesh = new THREE.Mesh(seamGeo, new THREE.MeshBasicMaterial({ color: 0x9aa0ac, side: THREE.DoubleSide, toneMapped: false }));
    seamMesh.userData.noFit = seamMesh.userData.noCast = seamMesh.userData.only3d = true;
    top.add(seamMesh);
    set(0); const flat = bounds();
    const c = done.getCenter(new THREE.Vector3());
    const half = (a) => Math.max(flat.max[a] - c[a], c[a] - flat.min[a], done.max[a] - c[a]);
    r.group.traverse((o) => { if (o.isMesh) o.userData.noFit = true; });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2 * half('x') * 0.52, 2 * half('y') * 0.55, Math.max(0.05, done.max.z - done.min.z)), new THREE.MeshBasicMaterial({ visible: false }));
    frame.position.copy(r.group.worldToLocal(c.clone()));
    r.group.traverse((o) => o.isSprite && o.scale.multiplyScalar(0.6));
    r.group.add(frame);
    // bande d'arrachage : déchirée pour de vrai le long des deux rangées d'entailles, depuis la languette de droite vers la gauche, puis remise en place
    const sheet = top.children.find((o) => o.isMesh && o.userData.face === undefined && !o.userData.only3d && [].concat(o.material)[0].side !== THREE.BackSide);
    const paper = [].concat(sheet.material)[0].clone();
    paper.side = THREE.DoubleSide;
    const X = (x) => (x - 197.81) * u, Z = (y) => (y - 133.05) * u;
    const edgeOf = (upper) => {
      const parts = CFG_buildZipBox.slits.slice(1).filter((l) => (l[0][1] < 103) === upper).map((l) => (l[0][0] > l[l.length - 1][0] ? l.slice().reverse() : l)).sort((a, b) => a[0][0] - b[0][0]);
      const out = [];
      parts.forEach((l) => l.forEach((q) => { if (!out.length || q[0] > out[out.length - 1][0] + 0.02) out.push(q); }));
      return out;
    };
    const eTop = edgeOf(true), eBot = edgeOf(false);
    const yAt = (e, x) => {
      if (x <= e[0][0]) return e[0][1];
      for (let i = 1; i < e.length; i++) if (x <= e[i][0]) return e[i - 1][1] + ((e[i][1] - e[i - 1][1]) * (x - e[i - 1][0])) / (e[i][0] - e[i - 1][0]);
      return e[e.length - 1][1];
    };
    const x0 = 198.2, x1 = 316.8, xTip = 317.8;
    const xs = [...new Set([x0, x1, xTip, ...eTop.map((q) => q[0]), ...eBot.map((q) => q[0]), ...Array.from({ length: 120 }, (_, i) => +(x0 + i).toFixed(2))])].filter((x) => x >= x0 && x <= xTip).sort((a, b) => a - b);
    const torn = new THREE.Group();
    torn.position.copy(top.position);
    torn.scale.copy(top.scale);
    top.parent.add(torn);
    const flatPiece = (pts) => {
      const geo = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(X(x), -Z(y)))));
      geo.rotateX(-Math.PI / 2);
      return new THREE.Mesh(geo, paper);
    };
    const inside = (e) => e.filter((q) => q[0] > x0 && q[0] < x1);
    torn.add(flatPiece([[198.2, 98.35], [198.2, 76.05], [198.44, 74.88], [199.08, 73.92], [200.03, 73.28], [201.2, 73.05], [313.8, 73.05], [314.97, 73.28], [315.92, 73.92], [316.56, 74.88], [316.8, 76.05], [316.8, 98.35], ...inside(eTop).reverse()]));
    torn.add(flatPiece([[197.81, 133.05], [198.2, 130.05], [198.2, 108.35], ...inside(eBot), [316.8, 108.35], [316.8, 130.05], [317.19, 133.05]]));
    // rubans à colonnes : la bande (déformable) et le fond ombré vu dans l'ouverture
    const columns = (mat) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(xs.length * 6), 3));
      const idx = [];
      for (let i = 0; i + 1 < xs.length; i++) idx.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
      geo.setIndex(idx);
      const m = new THREE.Mesh(geo, mat);
      m.frustumCulled = false;
      torn.add(m);
      return m;
    };
    const hollow = columns(new THREE.MeshBasicMaterial({ color: 0xbfc2c9, side: THREE.DoubleSide, toneMapped: false }));
    const strip = columns(paper);
    const grey = new THREE.MeshBasicMaterial({ color: 0x9aa0ac, side: THREE.DoubleSide, toneMapped: false });
    const seamOf = (upper) => columns(grey);
    const stripTop = seamOf(true), stripBot = seamOf(false);
    // bords déchirés restés sur le dessus
    [eTop, eBot].forEach((e) => {
      const v = [];
      for (let i = 0; i + 1 < e.length; i++) {
        const [ax, ay] = e[i], [bx, by] = e[i + 1];
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const nx = (-(by - ay) / len) * 0.35, ny = ((bx - ax) / len) * 0.35;
        const A = [X(ax + nx), 0.0012, Z(ay + ny)], B = [X(ax - nx), 0.0012, Z(ay - ny)], C = [X(bx - nx), 0.0012, Z(by - ny)], D = [X(bx + nx), 0.0012, Z(by + ny)];
        v.push(...A, ...B, ...C, ...A, ...C, ...D);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      torn.add(new THREE.Mesh(geo, grey));
    });
    torn.traverse((o) => { o.userData.noFit = o.userData.noCast = o.userData.only3d = true; });
    const ease = (v) => v * v * (3 - 2 * v);
    const pull = (t) => {
      const p = Math.min(1, Math.max(0, (t - 0.76) / 0.22));
      const k = p < 0.55 ? ease(p / 0.55) : p < 0.66 ? 1 : ease(Math.max(0, (1 - p) / 0.34));
      const xf = xTip - (xTip - 202) * k; // front de déchirure
      const open = k > 0.002;
      torn.visible = open;
      top.visible = !open;
      if (!open) return;
      const theta = 1.15 * Math.min(1, (xTip - xf) / 45) + 0.22 * Math.sin(Math.PI * Math.min(1, Math.max(0, (p - 0.45) / 0.3)));
      const span = Math.max(1, xTip - xf);
      let px = X(xf), py = 0, last = xf;
      const P = [strip, hollow, stripTop, stripBot].map((m) => m.geometry.attributes.position);
      xs.forEach((x, i) => {
        const yt = x > x1 ? 98.8 : yAt(eTop, x), yb = x > x1 ? 107.4 : yAt(eBot, x);
        let sx = X(x), sy = 0.0016;
        if (x > xf) {
          const a = theta * (0.55 + 0.6 * ((x - xf) / span));
          px += Math.cos(a) * (x - last) * u;
          py += Math.sin(a) * (x - last) * u;
          last = x;
          sx = px;
          sy = py + 0.0016;
        }
        P[0].setXYZ(2 * i, sx, sy, Z(yt));
        P[0].setXYZ(2 * i + 1, sx, sy, Z(yb));
        const hx = X(Math.min(x1, Math.max(xf, x)));
        P[1].setXYZ(2 * i, hx, -0.0022, Z(yt));
        P[1].setXYZ(2 * i + 1, hx, -0.0022, Z(yb));
        P[2].setXYZ(2 * i, sx, sy + 0.0005, Z(yt - 0.35));
        P[2].setXYZ(2 * i + 1, sx, sy + 0.0005, Z(yt + 0.35));
        P[3].setXYZ(2 * i, sx, sy + 0.0005, Z(yb - 0.35));
        P[3].setXYZ(2 * i + 1, sx, sy + 0.0005, Z(yb + 0.35));
      });
      P.forEach((a) => (a.needsUpdate = true));
      strip.geometry.computeVertexNormals();
    };
    const key = r.setState ? 'setState' : 'setFold';
    const move = r[key].bind(r);
    r[key] = (t, o) => { pull(t); return move(t, o); };
    pull(0);
    return r;
  }

  // ---------- Sachet stand-up à zip et trou européen (160 × 36 × 230 mm, d'après des images, sans plan) : toujours fermé ----------
  function buildEuroPouch(s, art) {
    const W = s.width, D = s.depth, H = s.height;
    const SEAL = W * 0.075, xi = W / 2 - SEAL;
    const yZip = H * 0.79, yNotch = H * 0.855, yHole = H * 0.93;
    const k = SCENE_SIZE / Math.max(W, D, H);
    const content = new THREE.Group();
    const body = new THREE.Group();
    body.scale.setScalar(k);
    content.add(body);
    const tex = (printed) => makeMaterial(drawFace(W, H, s, { art: printed }), s.finish).map;
    const plain = tex(false);
    const g = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
    const step = (a, b, v) => { const r = Math.min(1, Math.max(0, (v - a) / (b - a))); return r * r * (3 - 2 * r); };
    // profil vu de côté [t, part de la demi-profondeur]
    const P = [[0, 0.82], [0.08, 0.93], [0.22, 1], [0.45, 0.98], [0.6, 0.84], [0.73, 0.4], [0.8, 0.16], [0.85, 0.03], [1, 0]];
    const depth = (t) => {
      let i = 0;
      while (i < P.length - 2 && t > P[i + 1][0]) i++;
      const [x1, y1] = P[i], [x2, y2] = P[i + 1];
      const slope = (j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
      const h = x2 - x1, r = Math.min(1, Math.max(0, (t - x1) / h)), r2 = r * r, r3 = r2 * r;
      return (2 * r3 - 3 * r2 + 1) * y1 + (r3 - 2 * r2 + r) * h * slope(i) + (-2 * r3 + 3 * r2) * y2 + (r3 - r2) * h * slope(i + 1);
    };
    const across = (x) => Math.max(0, 1 - (x / xi) ** 2) ** 0.42;
    const zAt = (x, y) => 0.35 + (D / 2) * Math.max(0, depth(y / H)) * across(x);
    // découpes : coins hauts arrondis, encoches, trou européen
    const cut = () => {
      const q = 6, c = document.createElement('canvas');
      c.width = Math.round(W * q); c.height = Math.round(H * q);
      const x = c.getContext('2d');
      const X = (mm) => (mm + W / 2) * q, Y = (mm) => (H - mm) * q;
      x.fillStyle = '#fff';
      x.beginPath();
      x.roundRect(0, 0, c.width, c.height, [7 * q, 7 * q, 0, 0]);
      x.fill();
      x.fillStyle = '#000';
      [-1, 1].forEach((e) => {
        x.beginPath();
        x.moveTo(X(e * (W / 2 + 0.5)), Y(yNotch + 1.6));
        x.lineTo(X(e * (W / 2 - 3.5)), Y(yNotch));
        x.lineTo(X(e * (W / 2 + 0.5)), Y(yNotch - 1.6));
        x.fill();
      });
      x.beginPath();
      x.ellipse(X(0), Y(yHole), 15.5 * q, 3.2 * q, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.roundRect(X(-4), Y(yHole + 6.6), 8 * q, 6 * q, 3.4 * q);
      x.fill();
      const m = new THREE.CanvasTexture(c);
      m.anisotropy = 8;
      return m;
    };
    const alpha = cut();
    const L = new THREE.Vector3(-0.5, 0.4, 0.76).normalize();
    const HALF = L.clone().add(new THREE.Vector3(0, 0, 1)).normalize();
    const RIM = new THREE.Vector3(0.78, 0.1, 0.62).normalize();
    const add = (pos, uv, col, idx, opts) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false, ...opts }));
      m.userData.noCast = true;
      body.add(m);
      return m;
    };
    const grid = (nu, nv, f, opts) => {
      const pos = [], uv = [], col = [], idx = [];
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const v = f(i / nu, j / nv);
          pos.push(...v.p);
          uv.push(...v.uv);
          col.push(v.c, v.c, v.c);
          if (i < nu && j < nv) {
            const q = j * (nu + 1) + i;
            idx.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1);
          }
        }
      add(pos, uv, col, idx, opts);
    };
    // colonnes serrées près des soudures, où le ventre se relève
    const column = (a) => (a < 0.06 ? -W / 2 + (a / 0.06) * SEAL : a > 0.94 ? xi + ((a - 0.94) / 0.06) * SEAL : xi * Math.sin(((a - 0.06) / 0.88 - 0.5) * Math.PI));
    [1, -1].forEach((side) => {
      const map = art.includes(side > 0 ? 'front' : 'back') ? tex(true) : plain;
      grid(130, 170, (a, b) => {
        const x = column(a), y = b * H, t = b;
        // normale vue de face (l'arrière est ombré comme l'avant)
        const e = 0.4;
        const zx = (zAt(x + e, y) - zAt(x - e, y)) / (2 * e), zy = (zAt(x, y + e) - zAt(x, y - e)) / (2 * e);
        const n = new THREE.Vector3(-zx, -zy, 1).normalize();
        const inside = Math.abs(x) < xi ? 1 : 0;
        // panneau bombé à coins arrondis, démarrant sous le zip
        const corner = Math.min(1, Math.max(0, (Math.abs(x) - (xi - 12)) / 12));
        const top = yZip - 7 - 11 * (1 - Math.sqrt(1 - corner * corner));
        const edge = 1 - 0.6 * step(0.86, 1, Math.abs(x) / xi) * step(H * 0.5, yZip - 10, y);
        const belly = inside * (1 - step(top - 9, top + 1, y)) * edge;
        let sh = 0.34 + 0.5 * Math.max(0, n.dot(L)) + 0.3 * Math.max(0, n.dot(HALF)) ** 30 + 0.14 * Math.max(0, n.dot(RIM)) ** 6;
        // film brillant : larges reflets doux
        const u = x / xi;
        sh += belly * (0.14 * g(u, -0.45, 0.2) * g(t, 0.55, 0.14) + 0.07 * g(u, 0.3, 0.16) * g(t, 0.3, 0.3) - 0.09 * g(u, -0.18, 0.11) * g(t, 0.24, 0.16) - 0.08 * g(u, 0.66, 0.14) * g(t, 0.45, 0.25));
        sh = sh * belly + 0.69 * (1 - belly);
        return { p: [side * x, y, side * zAt(x, y)], uv: [x / W + 0.5, y / H], c: Math.min(1, sh) };
      }, { map, alphaMap: alpha, alphaTest: 0.5 });
    });
    // fond : soufflet en lentille
    grid(100, 8, (a, b) => {
      const x = xi * Math.sin((a - 0.5) * Math.PI), z = (b * 2 - 1) * zAt(x, 0);
      return { p: [x, 0.05, z], uv: [x / W + 0.5, 0.3], c: 0.62 };
    }, { map: plain });
    // zip : bourrelet souple (reflet dessus, ombre fondue dessous), dans la teinte du film
    const bar = () => {
      const c = document.createElement('canvas');
      c.width = 2048; c.height = 192; // 16 px par mm
      const x = c.getContext('2d');
      // fuseau aux bouts arrondis et amincis
      const bead = (y0, y1, inset) => {
        const h = y1 - y0, mid = (y0 + y1) / 2, a = inset, b = c.width - inset, n = 150;
        x.beginPath();
        x.moveTo(a + h * 0.3, mid - h * 0.3);
        x.bezierCurveTo(a + n * 0.5, y0, a + n, y0, a + n * 2, y0);
        x.lineTo(b - n * 2, y0);
        x.bezierCurveTo(b - n, y0, b - n * 0.5, y0, b - h * 0.3, mid - h * 0.3);
        x.quadraticCurveTo(b, mid, b - h * 0.3, mid + h * 0.3);
        x.bezierCurveTo(b - n * 0.5, y1, b - n, y1, b - n * 2, y1);
        x.lineTo(a + n * 2, y1);
        x.bezierCurveTo(a + n, y1, a + n * 0.5, y1, a + h * 0.3, mid + h * 0.3);
        x.quadraticCurveTo(a, mid, a + h * 0.3, mid - h * 0.3);
        x.fill();
      };
      x.filter = 'blur(12px)';
      x.fillStyle = 'rgba(110,114,119,0.26)';
      bead(90, 146, 24);
      x.filter = 'blur(9px)';
      x.fillStyle = 'rgba(255,255,255,0.55)';
      bead(30, 62, 60);
      x.filter = 'blur(2px)';
      const gr = x.createLinearGradient(0, 46, 0, 132);
      [[0, '#d9dbdc'], [0.28, '#eeefef'], [0.55, '#dadcdd'], [0.82, '#c3c5c8'], [1, '#cdcfd1']].forEach(([o, v]) => gr.addColorStop(o, v));
      x.fillStyle = gr;
      bead(46, 132, 16);
      x.filter = 'blur(6px)';
      x.fillStyle = 'rgba(255,255,255,0.8)';
      bead(62, 80, 50);
      const m = new THREE.CanvasTexture(c);
      m.colorSpace = THREE.SRGBColorSpace;
      m.anisotropy = 8;
      return m;
    };
    const zipMap = bar(), hz = 6, zx = xi - 1.5;
    [1, -1].forEach((side) => {
      grid(90, 8, (a, b) => {
        const x = (a - 0.5) * 2 * zx, y = yZip + (b - 0.5) * 2 * hz;
        return { p: [side * x, y, side * (zAt(x, y) + 0.55)], uv: [a, b], c: 1 };
      }, { map: zipMap, transparent: true, depthWrite: false });
    });

    function still() {} // modèle sans pliage
    const zb = D / 2 + 30;
    const xr = W / 2 + 16;
    return finish(content, k, still, Q_FLAT, [
      ['A', [-W / 2, zb], [W / 2, zb], W],
      ['H', [xr, 0], [xr, H], H],
      ['B', [xr, -D / 2], [xr, D / 2], D],
    ]);
  }

  // ---------- Sachet oreiller à soudures (180 × 72 × 260 mm, d'après des images, sans plan) : toujours fermé ----------
  function buildPillowBag(s, art) {
    const W = s.width, D = s.depth, H = s.height;
    const hs = H * 0.048; // hauteur des soudures crantées
    const k = SCENE_SIZE / Math.max(W, D, H);
    const content = new THREE.Group();
    const body = new THREE.Group();
    body.scale.setScalar(k);
    content.add(body);
    const tex = (printed) => makeMaterial(drawFace(W, H, s, { art: printed }), s.finish).map;
    const plain = tex(false);
    // courbe lisse (Catmull-Rom) passant par des points [t, valeur]
    const curve = (P) => (t) => {
      let i = 0;
      while (i < P.length - 2 && t > P[i + 1][0]) i++;
      const [x1, y1] = P[i], [x2, y2] = P[i + 1];
      const slope = (j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
      const h = x2 - x1, r = Math.min(1, Math.max(0, (t - x1) / h)), r2 = r * r, r3 = r2 * r;
      return (2 * r3 - 3 * r2 + 1) * y1 + (r3 - 2 * r2 + r) * h * slope(i) + (-2 * r3 + 3 * r2) * y2 + (r3 - r2) * h * slope(i + 1);
    };
    const depth = curve([[0, 0.02], [0.06, 0.34], [0.18, 0.68], [0.33, 0.93], [0.52, 1], [0.73, 0.88], [0.88, 0.58], [0.95, 0.3], [1, 0.02]]);
    const width = curve([[0, 1], [0.025, 0.95], [0.07, 0.87], [0.13, 0.805], [0.29, 0.755], [0.47, 0.745], [0.58, 0.768], [0.73, 0.815], [0.84, 0.875], [0.95, 0.955], [1, 1]]);
    const CREASES = [
      [-0.82, 0.57, 0.12, 24, 4, -4.5], [-0.8, 0.53, -0.1, 18, 3.5, 2.5], [0.83, 0.56, -0.15, 24, 4, -4.5],
      [0.8, 0.6, 0.2, 16, 3, 2.2], [-0.78, 0.19, -0.45, 26, 4.5, -4], [0.76, 0.17, 0.5, 26, 4.5, -4],
      [-0.7, 0.13, -0.6, 20, 3, 2.4], [0.68, 0.84, -0.7, 24, 4, -2.8], [-0.66, 0.83, 0.75, 22, 4, -2.6],
      [-0.55, 0.7, 1.25, 22, 3, 1.4], [0.5, 0.3, 1.0, 26, 3.5, -1.6], [0.62, 0.42, 1.45, 20, 3, 1.3],
    ];
    const g = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
    const step = (a, b, v) => { const r = Math.min(1, Math.max(0, (v - a) / (b - a))); return r * r * (3 - 2 * r); };
    // point de la surface : u de -1 à 1 (de gauche à droite vu de la face), t de 0 (bas) à 1 (haut)
    const point = (u, t, side) => {
      const w = (W / 2) * (1 - 0.667 * (1 - width(t)) + 0.012 * (g(t, 0.56, 0.03) + g(t, 0.15, 0.025)));
      const puff = Math.max(0, 1 - u * u) ** 0.6;
      // film de chips : fronces en éventail sous les soudures, creux sur les flancs, froissures
      const x = u * w, y = hs + t * (H - 2 * hs);
      const inner = step(0.04, 0.2, Math.abs(u)); // le milieu reste lisse (aileron du dos)
      const ends = step(0, 0.035, t) * (1 - step(0.965, 1, t));
      const fan = (end, ph) => {
        const reach = g(t, end, 0.085);
        const q = u * (1 - 0.22 * Math.abs(t - end) * 6);
        return reach * (Math.sin(q * 21 + 2.3 * Math.sin(q * 6 + ph)) + 0.45 * Math.sin(q * 39 + ph));
      };
      let fold = 2.6 * ends * inner * (fan(0.955, 0.7) + fan(0.045, 2.9));
      CREASES.forEach(([cu, ct, ang, len, wid, amp]) => {
        const dx = x - cu * (W / 2), dy = y - ct * H;
        const along = dx * Math.cos(ang) + dy * Math.sin(ang), across = -dx * Math.sin(ang) + dy * Math.cos(ang);
        fold += amp * Math.exp(-((along / len) ** 2) - (across / wid) ** 2) * inner;
      });
      return [side * x, y, side * (0.6 + (D / 2) * depth(t) * puff + 0.55 * fold * Math.min(1, puff * 1.6))];
    };
    const L = new THREE.Vector3(-0.5, 0.45, 0.74).normalize();
    const HALF = L.clone().add(new THREE.Vector3(0, 0, 1)).normalize();
    const RIM = new THREE.Vector3(0.8, 0.1, 0.6).normalize();
    const mesh = (pos, uv, col, idx, map) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
      m.userData.noCast = true;
      body.add(m);
      return m;
    };
    const NU = 140, NV = 200;
    [1, -1].forEach((side) => {
      const map = art.includes(side > 0 ? 'front' : 'back') ? tex(true) : plain;
      const pos = [], uv = [], col = [], idx = [];
      for (let j = 0; j <= NV; j++)
        for (let i = 0; i <= NU; i++) {
          const u = Math.sin((i / NU - 0.5) * Math.PI), t = j / NV;
          const p = point(u, t, side);
          pos.push(...p);
          uv.push((side * p[0]) / W + 0.5, p[1] / H);
          // normale vue de face (l'arrière est ombré comme l'avant)
          const e = 0.004;
          const a = point(Math.max(-1, u - e), t, 1), b = point(Math.min(1, u + e), t, 1);
          const c = point(u, Math.max(0, t - e), 1), d = point(u, Math.min(1, t + e), 1);
          const n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(d[0] - c[0], d[1] - c[1], d[2] - c[2])).normalize();
          let sh = 0.42 + 0.52 * Math.max(0, n.dot(L));
          sh += 0.3 * Math.max(0, n.dot(HALF)) ** 36 + 0.1 * Math.max(0, n.dot(RIM)) ** 8; // reflets du film brillant
          sh *= 1 - 0.32 * (1 - step(0.02, 0.36, t)); // bas du sachet plus gris
          sh *= 1 - 0.07 * g(u, 0.62, 0.2) * step(0.05, 0.3, t);
          const near = step(0.9, 1, t) + (1 - step(0, 0.1, t));
          sh = sh * (1 - near * 0.5) + 0.8 * near * 0.5;
          const v = Math.min(1, sh);
          col.push(v, v, v);
          if (i < NU && j < NV) {
            const q = j * (NU + 1) + i;
            idx.push(q, q + 1, q + NU + 1, q + 1, q + NU + 2, q + NU + 1);
          }
        }
      mesh(pos, uv, col, idx, map);
    });
    // soudures crantées : bandes plates à quatre nervures (haut, bas, et aileron au milieu du dos)
    const ridges = (vertical) => {
      const c = document.createElement('canvas');
      c.width = vertical ? 128 : 8; c.height = vertical ? 8 : 128;
      const x = c.getContext('2d');
      const gr = vertical ? x.createLinearGradient(0, 0, 128, 0) : x.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, '#f4f4f4');
      for (let i = 0; i < 4; i++) {
        const a = 0.06 + i * 0.23;
        gr.addColorStop(a, '#ffffff');
        gr.addColorStop(a + 0.09, '#f6f6f6');
        gr.addColorStop(a + 0.15, '#d6d7d9');
        gr.addColorStop(a + 0.21, '#f4f4f4');
      }
      gr.addColorStop(1, '#eeeeee');
      x.fillStyle = gr;
      x.fillRect(0, 0, c.width, c.height);
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshBasicMaterial({ map, color: s.color, side: THREE.DoubleSide, toneMapped: false });
    };
    const flat = ridges(false);
    [[0, 0.93], [H - hs, 1]].forEach(([y0]) => {
      [1, -1].forEach((side) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(W, hs + 0.4), flat);
        m.position.set(0, y0 + hs / 2 + (y0 ? -0.2 : 0.2), side * 0.65);
        m.userData.noCast = true;
        body.add(m);
      });
    });
    // aileron du dos : suit la courbure au milieu, puis passe sur les soudures
    const fin = ridges(true);
    const fw = W * 0.07;
    {
      const pos = [], uv = [], idx = [];
      const rows = [[0, -2.4]];
      for (let j = 0; j <= NV; j++) {
        const t = j / NV;
        rows.push([hs + t * (H - 2 * hs), point(0, t, -1)[2] - 2.2]);
      }
      rows.push([H, -2.4]);
      rows.forEach(([y, z], j) => {
        pos.push(-fw / 2, y, z, fw / 2, y, z);
        uv.push(0, y / H, 1, y / H);
        if (j < rows.length - 1) { const q = j * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      const m = new THREE.Mesh(geo, fin);
      m.userData.noCast = true;
      body.add(m);
    }

    function still() {} // modèle sans pliage
    const zb = D / 2 + 30;
    const xr = W / 2 + 18;
    return finish(content, k, still, Q_FLAT, [
      ['A', [-W / 2, zb], [W / 2, zb], W],
      ['H', [xr, 0], [xr, H], H],
      ['B', [xr, -D / 2], [xr, D / 2], D],
    ]);
  }

  // ---------- Sac boutique à rubans (330 × 100 × 250 mm, d'après des images, sans plan) : toujours monté ----------
  function buildRibbonBag(s, art) {
    const W = s.width, D = s.depth, H = s.height;
    const G = D * 0.26; // rentrée des soufflets à l'ouverture
    const Ya = D * 0.55; // pointe du pli triangulaire au pied
    const T = 1.2; // épaisseur du papier
    const k = SCENE_SIZE / Math.max(W, D, H);
    const content = new THREE.Group();
    const body = new THREE.Group();
    body.scale.setScalar(k);
    content.add(body);
    const tex = (w, printed) => makeMaterial(drawFace(w, H, s, { art: printed }), s.finish).map;
    const plain = tex(W, false);
    const printed = (name) => (art.includes(name) ? tex(W, true) : plain);
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    // carreau réglé A-B (bas, haut côté 1) → E-C (bas, haut côté 2) ; tone(u, v) donne la luminosité
    const patch = (A, B, C, E, map, uvAt, tone, n = 24) => {
      const pos = [], uv = [], col = [], idx = [];
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const u = i / n, v = j / n;
          const p = mix(mix(A, B, v), mix(E, C, v), u);
          pos.push(...p);
          uv.push(...uvAt(u, v, p));
          const c = new THREE.Color(s.color).multiplyScalar(0).setScalar(tone(u, v, p));
          col.push(c.r, c.g, c.b);
          if (i < n && j < n) {
            const q = j * (n + 1) + i;
            idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1);
          }
        }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
      m.userData.noCast = true;
      body.add(m);
      return m;
    };
    const step = (a, b, v) => { const r = Math.min(1, Math.max(0, (v - a) / (b - a))); return r * r * (3 - 2 * r); };
    const planar = (u, v, p) => [p[0] / W + 0.5, p[1] / H];
    const sideUv = (u, v, p) => [p[2] / W + 0.5, p[1] / H];
    const flatUv = (u, v, p) => [p[0] / W + 0.5, p[2] / H + 0.5];
    const hx = W / 2, hz = D / 2;
    // faces avant et arrière : même modelé vu de face, et l'intérieur plus gris
    [1, -1].forEach((sz) => {
      const z = sz * hz;
      patch([-sz * hx, 0, z], [-sz * hx, H, z], [sz * hx, H, z], [sz * hx, 0, z], printed(sz > 0 ? 'front' : 'back'), (u, v) => [u, v],
        (u, v) => 0.86 - 0.13 * (1 - v) - 0.07 * step(0.55, 1, u) - 0.03 * step(0.85, 1, 1 - u) + 0.03 * Math.exp(-(((u - 0.3) / 0.3) ** 2)), 32);
      const zi = sz * (hz - T);
      patch([-hx + T, 1.5, zi], [-hx + T, H - 1, zi], [hx - T, H - 1, zi], [hx - T, 1.5, zi], plain, planar, (u, v) => 0.5 + 0.08 * v - 0.04 * (v > 0.93 ? 0 : 1));
    });
    // soufflets latéraux : deux pans de part et d'autre du pli central, triangle au pied
    [1, -1].forEach((sx) => {
      [1, -1].forEach((sz) => {
        const x = sx * hx, xc = sx * (hx - G), z = sz * hz;
        const base = sz > 0 ? 0.74 : 0.8;
        patch([x, 0, z], [x, H, z], [xc, H, 0], [x, Ya, 0], plain, sideUv, (u, v) => base - 0.06 * (1 - v) + 0.04 * u);
        const xi = sx * (hx - T), xci = sx * (hx - G - T);
        patch([xi, 1.5, z - sz * T], [xi, H - 1, z - sz * T], [xci, H - 1, 0], [xi, Ya, 0], plain, sideUv, (u, v) => (sz > 0 ? 0.62 : 0.52) + 0.06 * v);
        // chant du papier à l'ouverture
        patch([x, H, z], [xc, H, 0], [xci, H - 0.2, 0], [xi, H - 0.2, z - sz * T], plain, sideUv, () => 1.05, 2);
      });
      patch([sx * hx, 0, hz], [sx * hx, Ya, 0], [sx * hx, Ya, 0], [sx * hx, 0, -hz], plain, sideUv, () => 0.9, 8);
    });
    [1, -1].forEach((sz) => {
      patch([-hx, H, sz * hz], [-hx, H - 0.2, sz * (hz - T)], [hx, H - 0.2, sz * (hz - T)], [hx, H, sz * hz], plain, planar, () => 1.05, 2);
      // revers du bord : une bande intérieure un peu plus claire
      const zi = sz * (hz - T - 0.3);
      patch([-hx + T, H - 18, zi], [-hx + T, H - 1, zi], [hx - T, H - 1, zi], [hx - T, H - 18, zi], plain, planar, () => 0.66, 4);
    });
    // fond : dehors, rabat en trapèze posé sur les bouts ; dedans, plat
    patch([-hx, 0.2, -hz], [-hx, 0.2, hz], [hx, 0.2, hz], [hx, 0.2, -hz], plain, flatUv, () => 0.9, 2);
    const ins = W * 0.135, zm = -hz + D * 0.62;
    patch([-hx, 0, -hz], [-hx + ins, 0, zm], [hx - ins, 0, zm], [hx, 0, -hz], plain, flatUv, () => 0.77, 2);
    patch([-hx, 1.6, -hz], [-hx, 1.6, hz], [hx, 1.6, hz], [hx, 1.6, -hz], plain, flatUv, () => 0.56, 2);

    // rubans noirs : pans à plat sur la face, qui tournent d'un quart de tour au creux de la boucle
    const satin = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
    const RW = W * 0.096, cx = W * 0.224;
    const ribbon = (pts, widths, tone) => {
      const V = (a) => new THREE.Vector3(...a);
      const path = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal');
      const wide = new THREE.CatmullRomCurve3(widths.map(V), false, 'centripetal');
      const N = 160, pos = [], col = [], idx = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const c = path.getPoint(u), t = path.getTangent(u), w = wide.getPoint(u);
        w.addScaledVector(t, -w.dot(t)).normalize();
        const grey = new THREE.Color().setRGB(1, 1, 1).set(tone).multiplyScalar(0.85 + 0.3 * Math.exp(-(((u - 0.58) / 0.12) ** 2)) + 0.1 * Math.exp(-(((u - 0.3) / 0.1) ** 2)));
        [-1, 1].forEach((e) => {
          const p = c.clone().addScaledVector(w, (e * RW) / 2);
          pos.push(p.x, p.y, p.z);
          col.push(grey.r, grey.g, grey.b);
        });
        if (i < N) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      const m = new THREE.Mesh(geo, satin);
      m.userData.noCast = true;
      body.add(m);
    };
    const rivetMat = new THREE.MeshBasicMaterial({ color: 0xf2f3f4, toneMapped: false });
    [1, -1].forEach((sz) => {
      const o = (d) => sz * (hz + d);
      const X = [1, 0, 0];
      // boucle extérieure
      ribbon([[-cx, H + 1, o(0.6)], [-cx, H - 12, o(1.2)], [-cx + 4, H - 48, o(9)], [-cx + 13, H - 89, o(19)], [-cx + 35, H - 114, o(25)], [0, H - 122, o(27)], [cx - 35, H - 114, o(25)], [cx - 13, H - 89, o(19)], [cx - 4, H - 48, o(9)], [cx, H - 12, o(1.2)], [cx, H + 1, o(0.6)]],
        [X, X, X, [0.85, 0.35, -0.3 * sz], [0.3, 0.35, -0.9 * sz], [0, 0, -sz], [-0.3, 0.35, -0.9 * sz], [-0.85, 0.35, -0.3 * sz], [-1, 0, 0], [-1, 0, 0], [-1, 0, 0]], '#3f4040');
      // passage sur le chant et retour à l'intérieur
      [-cx, cx].forEach((x) => {
        ribbon([[x, H + 1, o(0.6)], [x, H + 2.2, o(-T / 2)], [x, H + 1, o(-T - 1)], [x, H - 14, o(-T - 1.2)], [x, H - 27, o(-T - 1.2)]], [X, X, X, X, X], '#353636');
        const r = new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 12), rivetMat);
        r.scale.z = 0.45;
        r.position.set(x, H - 20, o(-T - 1.8));
        r.userData.noCast = true;
        body.add(r);
      });
    });

    function still() {} // modèle sans pliage
    const zb = D / 2 + 34;
    const xr = W / 2 + 18;
    return finish(content, k, still, Q_FLAT, [
      ['A', [-W / 2, zb], [W / 2, zb], W],
      ['H', [xr, 0], [xr, H], H],
      ['B', [xr, -D / 2], [xr, D / 2], D],
    ]);
  }

  // ---------- Sachet stand-up kraft à zip (150 × 70 × 240 mm, d'après des images, sans plan) : toujours monté ----------
  function buildKraftPouch(s, art) {
    const W = s.width, D = s.depth, H = s.height;
    const SEAL = W * 0.06; // soudures latérales plates
    const yB = H * 0.84; // haut du ventre
    const yN = H * 0.933; // encoches de déchirure
    const k = SCENE_SIZE / Math.max(W, D, H);
    const content = new THREE.Group();
    const body = new THREE.Group();
    body.scale.setScalar(k);
    content.add(body);
    // profil relevé sur la vue de côté : goutte d'eau, plus large au quart inférieur
    const P = [[0, 0.7], [0.05, 0.89], [0.12, 0.98], [0.23, 1], [0.36, 0.93], [0.5, 0.76], [0.64, 0.52], [0.75, 0.27], [0.84, 0]];
    const profile = (y) => {
      const v = Math.min(0.84, Math.max(0, y / H));
      let i = 0;
      while (i < P.length - 2 && v > P[i + 1][0]) i++;
      const [x0, y0] = P[i], [x1, y1] = P[i + 1];
      const slope = (j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
      const h = x1 - x0, t = (v - x0) / h, t2 = t * t, t3 = t2 * t;
      return Math.max(0, (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * slope(i) + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * slope(i + 1));
    };
    const xi = W / 2 - SEAL;
    const across = (x) => { const u = x / xi; return Math.abs(u) >= 1 ? 0 : Math.pow(1 - u * u, 0.55); };
    const zAt = (x, y) => 0.3 + (D / 2) * profile(y) * across(x);
    // encoches : le bord se creuse de 3 mm
    const halfW = (y) => W / 2 - 3 * Math.max(0, 1 - Math.abs(y - yN) / 2.4);
    const ys = [];
    for (let j = 0; j <= 180; j++) ys.push((H * j) / 180);
    ys.push(yN - 2.4, yN, yN + 2.4);
    ys.sort((a, b) => a - b);
    const tex = (opts) => makeMaterial(drawFace(W, H, s, { art: opts }), s.finish).map;
    const plain = tex(false);
    const printed = (name) => (art.includes(name) ? tex(true) : plain);
    const base = s.finish === 'kraft' ? [1.08, 1.27, 1.14] : [0.95, 0.95, 0.95];
    const L = new THREE.Vector3(-0.6, 0.35, 0.72).normalize();
    const step = (a, b, v) => { const r = Math.min(1, Math.max(0, (v - a) / (b - a))); return r * r * (3 - 2 * r); };
    const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.userData.noCast = true; body.add(m); return m; };
    const grid = (cols, rows, at, uvAt, mat) => {
      const pos = [], uv = [], idx = [], nx = cols, ny = rows.length - 1;
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          pos.push(...at(i / nx, rows[j]));
          uv.push(...uvAt(i / nx, rows[j]));
          if (i < nx && j < ny) {
            const q = j * (nx + 1) + i;
            idx.push(q, q + 1, q + nx + 1, q + 1, q + nx + 2, q + nx + 1);
          }
        }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return add(geo, mat);
    };
    // face : ombrage selon la normale (identique devant et derrière), modelé doux du ventre, soudures en aplat
    const shadeFace = (m, side) => {
      const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, col = [];
      for (let i = 0; i < n.count; i++) {
        const x = p.getX(i), y = p.getY(i);
        const sign = n.getZ(i) * side < 0 ? -1 : 1;
        // lumière vue de face : on ramène le dos dans le repère de l'observateur
        const nx = n.getX(i) * sign * side, ny = n.getY(i) * sign, nz = n.getZ(i) * sign * side;
        // les deux côtés reçoivent l'ombrage du côté droit (demandé) : modelé symétrique, contour du ventre net à gauche comme à droite
        const ax = Math.sqrt(nx * nx + 0.01) - 0.1;
        let sh = 0.64 + 0.42 * Math.max(0, ax * L.x + ny * L.y + nz * L.z);
        const u = Math.abs(x) / xi;
        const belly = Math.pow(profile(y), 0.5);
        if (u < 1) sh *= 1 - belly * (0.13 * step(0.1, 0.9, u) - 0.04 * step(0.9, 1, u));
        if (u >= 1) sh = 0.93;
        if (y > yB) sh = 0.93 - 0.05 * (1 - step(yB, yB + 7, y));
        col.push(sh * base[0], sh * base[1], sh * base[2]);
      }
      m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    };
    const X = (u, y) => (2 * u - 1) * halfW(y);
    [1, -1].forEach((side) => {
      const mat = new THREE.MeshBasicMaterial({ map: printed(side > 0 ? 'front' : 'back'), vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
      shadeFace(grid(100, ys, (u, y) => [X(u, y), y, side * zAt(X(u, y), y)], (u, y) => [(side > 0 ? X(u, y) : -X(u, y)) / W + 0.5, y / H], mat), side);
    });
    // soufflet de fond en amande
    const bottom = new THREE.MeshBasicMaterial({ map: plain, color: new THREE.Color(0.66 * base[0], 0.66 * base[1], 0.66 * base[2]), side: THREE.DoubleSide, toneMapped: false });
    grid(100, [0, 1, 2, 3, 4], (u, j) => { const x = -xi + 2 * xi * u; return [x, 0.4, (j / 2 - 1) * zAt(x, 0)]; }, (u, j) => [u, j / 4], bottom);
    // fermeture à glissière : deux joncs en relief entre les soudures
    const zLo = H * 0.868, zHi = H * 0.915;
    const cv = document.createElement('canvas');
    cv.width = 4; cv.height = 512;
    const cx = cv.getContext('2d');
    const gr = cx.createLinearGradient(0, 0, 0, 512);
    const stop = (y, color) => gr.addColorStop(Math.min(1, Math.max(0, (zHi - y) / (zHi - zLo))), color);
    const light = (a) => 'rgba(255,232,190,' + a + ')', dark = (a) => 'rgba(70,45,15,' + a + ')';
    [H * 0.9, H * 0.885].forEach((y) => {
      stop(y + 1.7, light(0)); stop(y + 0.8, light(0.5)); stop(y + 0.15, light(0.2)); stop(y - 0.1, dark(0.1)); stop(y - 0.6, dark(0.4)); stop(y - 1.5, dark(0));
    });
    cx.fillStyle = gr;
    cx.fillRect(0, 0, 4, 512);
    const relief = new THREE.CanvasTexture(cv);
    relief.colorSpace = THREE.SRGBColorSpace;
    relief.anisotropy = 8;
    const zipMat = new THREE.MeshBasicMaterial({ map: relief, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    [1, -1].forEach((side) => {
      grid(4, [zLo, zHi], (u, y) => [-xi + 2 * xi * u, y, side * 0.45], (u, y) => [u, (y - zLo) / (zHi - zLo)], zipMat);
    });

    function still() {} // modèle sans pliage
    const zb = D / 2 + 22;
    const xr = W / 2 + 14;
    return finish(content, k, still, Q_FLAT, [
      ['A', [-W / 2, zb], [W / 2, zb], W],
      ['H', [xr, 0], [xr, H], H],
      ['B', [xr, -D / 2], [xr, D / 2], D],
    ]);
  }

  // ---------- Sachet kraft à fond plat et soufflets latéraux (130 × 80 × 270 mm, d'après des images, sans plan) : toujours monté ----------
  function buildFlatBag(s, art) {
    const W = s.width, D = s.depth, H = s.height;
    const yS = H * 0.9; // début de la soudure haute, plate
    const R = 5; // coins hauts arrondis
    const k = SCENE_SIZE / Math.max(W, D, H);
    const content = new THREE.Group();
    const body = new THREE.Group();
    body.scale.setScalar(k);
    content.add(body);
    // profil de profondeur relevé sur la vue de côté (hauteur / H, fraction de la demi-profondeur)
    const P = [[0, 0.95], [0.1, 0.98], [0.25, 1], [0.43, 0.95], [0.61, 0.79], [0.74, 0.54], [0.83, 0.29], [0.9, 0]];
    const profile = (y) => {
      const v = Math.min(0.9, Math.max(0, y / H));
      let i = 0;
      while (i < P.length - 2 && v > P[i + 1][0]) i++;
      const [x0, y0] = P[i], [x1, y1] = P[i + 1];
      const slope = (j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
      const h = x1 - x0, t = (v - x0) / h, t2 = t * t, t3 = t2 * t;
      return Math.max(0, (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * slope(i) + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * slope(i + 1));
    };
    const edgeZ = (y) => 0.4 + (D / 2) * profile(y);
    const halfW = (y) => (y <= H - R ? W / 2 : W / 2 - R + Math.sqrt(Math.max(0, R * R - (y - (H - R)) ** 2)));
    const faceZ = (x, y) => edgeZ(y) + 3 * profile(y) * Math.max(0, 1 - (x / (W / 2)) ** 2);
    const map = (opts) => makeMaterial(drawFace(opts.w, H, s, { art: opts.art }), s.finish).map;
    const plain = map({ w: W, art: false });
    const printed = (name) => (art.includes(name) ? map({ w: W, art: true }) : plain);
    // le kraft des références est plus clair et plus doré que le kraft du site
    const base = s.finish === 'kraft' ? [1.55, 1.95, 2.0] : [0.94, 0.94, 0.94];
    const L = new THREE.Vector3(-0.8, 0.3, 0.52).normalize();
    const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.userData.noCast = true; body.add(m); return m; };
    const grid = (nx, ny, at, uvAt, mat) => {
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          pos.push(...at(i / nx, j / ny));
          uv.push(...uvAt(i / nx, j / ny));
          if (i < nx && j < ny) {
            const q = j * (nx + 1) + i;
            idx.push(q, q + 1, q + nx + 1, q + 1, q + nx + 2, q + nx + 1);
          }
        }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return add(geo, mat);
    };
    // pellicule éclairée « à la main » : ombrage selon la normale, et reflet doux en haut de la face avant
    const panel = (nx, ny, at, uvAt, tex, out, gloss = 0, flat = 0, face = 0) => {
      const mat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
      const m = grid(nx, ny, at, uvAt, mat);
      const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, col = [];
      let dot = 0;
      for (let i = 0; i < n.count; i++) dot += n.getX(i) * out[0] + n.getY(i) * out[1] + n.getZ(i) * out[2];
      const sign = dot < 0 ? -1 : 1;
      const v = new THREE.Vector3();
      for (let i = 0; i < n.count; i++) {
        v.fromBufferAttribute(n, i).multiplyScalar(sign);
        // face avant ou arrière : même éclairage vu de face (lumière tournée d'un demi-tour pour le dos) et modelé doux du ventre
        const lit = face < 0 ? v.x * -L.x + v.y * L.y + v.z * -L.z : v.dot(L);
        let sh = flat || 0.66 + 0.38 * Math.max(0, lit);
        if (face) {
          const q = (face * p.getX(i)) / (W / 2), h = p.getY(i) / H;
          const step = (a, b, val) => { const r = Math.min(1, Math.max(0, (val - a) / (b - a))); return r * r * (3 - 2 * r); };
          sh *= 1 + 0.06 * Math.exp(-(((q + 0.35) / 0.35) ** 2)) - 0.15 * step(0.15, 1, q) - 0.06 * step(0.65, 1, -q) - 0.06 * step(0.16, 0, h);
        }
        const x = ((face || 1) * p.getX(i)) / W, y = p.getY(i) / H;
        const spot = (cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2);
        const hi = gloss * (spot(-0.16, 0.8, 0.09, 0.07) + 0.7 * spot(0.06, 0.78, 0.08, 0.06) + 0.8 * spot(0.34, 0.8, 0.14, 0.08));
        col.push(sh * base[0] + hi * 1.0, sh * base[1] + hi * 1.3, sh * base[2] + hi * 1.6);
      }
      m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      return m;
    };
    [1, -1].forEach((side) => {
      panel(48, 160, (u, v) => { const y = H * v, x = (2 * u - 1) * halfW(y); return [x, y, side * faceZ(x, y)]; }, (u, v) => [side > 0 ? u : 1 - u, v], printed(side > 0 ? 'front' : 'back'), [0, 0, side], s.finish === 'kraft' ? 0.55 : 0.1, 0, side);
    });
    // soufflets latéraux : en retrait du bord des deux faces (petite aile soudée), pli central profondément rentré
    const RIM = 4.5;
    const rimAt = (y) => { const q = Math.min(1, Math.max(0, (y - H * 0.5) / (H * 0.3))); return RIM + 9.5 * q * q * (3 - 2 * q); };
    const fold = (y) => 3 * Math.sin(Math.PI * Math.min(1, y / yS)); // pli droit : rejoint la pointe en haut et le bord du fond en bas
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sz) => {
        // la moitié du côté de la face visible est la plus sombre (images de référence) : même aspect vu de l’avant ou de l’arrière
        const half = panel(12, 160, (u, v) => {
          const y = yS * v;
          const xe = W / 2 - rimAt(y), ze = faceZ(xe, y) - 0.1;
          return [sx * (xe * u + (W / 2 - RIM - fold(y)) * (1 - u)), y, sz * u * ze]; // le pli reste droit
        }, (u, v) => [u * (D / 2) / W, (yS * v) / H], plain, [sx, 0, 0], 0, 1);
        const eye = new THREE.Vector3();
        half.onBeforeRender = (r, sc, camera) => {
          half.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld)).normalize();
          const q = Math.min(1, Math.max(0, (eye.z + 0.2) / 0.2));
          const front = q * q * (3 - 2 * q); // 1 : vu de l’avant ou de côté, 0 : vu de l’arrière
          const near = sz > 0 ? front : 1 - front;
          half.material.color.setScalar((0.99 - 0.19 * near) * (sx < 0 ? 1 : 0.95) * (s.finish === 'kraft' ? 1 : 0.91));
        };
        // envers de l'aile, visible depuis le côté
        panel(2, 160, (u, v) => {
          const y = yS * v, x = sx * (W / 2 - rimAt(y) * u);
          return [x, y, sz * (faceZ(x, y) - 0.2)];
        }, (u, v) => [u * RIM / W, (yS * v) / H], plain, [0, 0, -sz], 0, 0.69);
      });
    });
    // fond plat : rebord clair dépassant tout autour, parallèle au pied des faces (images de référence)
    const LIP = 3.6, xl = W / 2 + 1.6;
    const lipZ = (x) => faceZ(Math.max(-W / 2, Math.min(W / 2, x)), 0) + LIP;
    const lipX = (u) => (2 * u - 1) * xl;
    panel(48, 2, (u, v) => [lipX(u), 1.3, (2 * v - 1) * lipZ(lipX(u))], (u, v) => [u, v * D / H], plain, [0, -1, 0], 0, s.finish === 'kraft' ? 1.09 : 0.9);
    [1, -1].forEach((side) => {
      panel(48, 1, (u, v) => [lipX(u), 1.3 * v, side * lipZ(lipX(u))], (u, v) => [u, (1.3 * v) / H], plain, [0, 0, side], 0, s.finish === 'kraft' ? 0.93 : 0.82);
      panel(2, 1, (u, v) => [side * xl, 1.3 * v, (2 * u - 1) * lipZ(xl)], (u, v) => [u * D / W, (1.3 * v) / H], plain, [side, 0, 0], 0, s.finish === 'kraft' ? 0.93 : 0.82);
    });
    // arêtes soudées et stries de la soudure haute
    const tint = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    const kraft = s.finish === 'kraft';
    const light = tint(kraft ? 0xfff0cc : 0xffffff, kraft ? 0.42 : 0.7), dark = tint(kraft ? 0x5a3c18 : 0x6f737a, kraft ? 0.22 : 0.18);
    [1, -1].forEach((side) => {
      const line = (y, h, mat) => grid(48, 1, (u, v) => { const yy = y + h * v, x = (2 * u - 1) * halfW(yy); return [x, yy, side * (faceZ(x, yy) + 0.14)]; }, (u, v) => [u, v], mat);
      for (let i = 0; i < 5; i++) {
        line(H - 7 - i * 2.6, 0.7, dark);
        line(H - 8 - i * 2.6, 0.7, light);
      }
    });

    function still() {} // modèle sans pliage
    const zb = D / 2 + 22;
    const xr = W / 2 + 14;
    return finish(content, k, still, Q_FLAT, [
      ['A', [-W / 2, zb], [W / 2, zb], W],
      ['H', [xr, 0], [xr, H], H],
      ['B', [xr, -D / 2], [xr, D / 2], D],
    ]);
  }

  // ---------- Sachet zip à fond stand-up (130 × 50 × 220 mm, d'après des images, sans plan) : toujours monté ----------
  function buildStandPouch(s, art) {
    const W = s.width, D = s.depth, H = s.height;
    const SEAL = W * 0.062; // soudures latérales plates
    const zipY = H * 0.845; // fermeture à glissière
    const k = SCENE_SIZE / Math.max(W, D, H);
    const content = new THREE.Group();
    const body = new THREE.Group();
    body.scale.setScalar(k);
    content.add(body);
    const film = (color) => { const m = makeMaterial(drawFace(300, 300, { ...s, color }), s.finish); m.side = THREE.DoubleSide; return m; };
    const plain = film(s.color);
    const printed = (name) => { if (!art.includes(name)) return plain; const m = makeMaterial(drawFace(W, H, s, { art: true }), s.finish); m.side = THREE.DoubleSide; return m; };
    // demi-épaisseur : ventre au fond, nulle à la fermeture ; section en amande entre les soudures
    const depthAt = (y) => (y >= zipY ? 0 : (D / 2) * Math.pow(1 - Math.pow(y / zipY, 2.6), 0.7));
    const across = (x) => { const u = x / (W / 2 - SEAL); return Math.abs(u) >= 1 ? 0 : Math.pow(1 - u * u, 0.72); };
    const zAt = (x, y) => 0.25 + depthAt(y) * across(x);
    const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.userData.noCast = true; body.add(m); return m; };
    const surface = (nx, ny, at, uvAt, flip, mat) => {
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          pos.push(...at(i / nx, j / ny));
          uv.push(...uvAt(i / nx, j / ny));
          if (i < nx && j < ny) {
            const q = j * (nx + 1) + i;
            if (flip) idx.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2);
            else idx.push(q, q + 1, q + nx + 1, q + 1, q + nx + 2, q + nx + 1);
          }
        }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return add(geo, mat);
    };
    const X = (u) => -W / 2 + u * W;
    // échantillonnage resserré au fond
    const Y = (v) => H * v;
    // modelé peint sur la pellicule (comme les images de référence) : clair à gauche, ventre ombré vers la droite
    const step = (a, b, v) => { const q = Math.min(1, Math.max(0, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
    const shade = (x, y, side) => {
      const u = (side * x) / (W / 2 - SEAL);
      if (Math.abs(u) >= 1) return 0.83;
      const belly = Math.pow(Math.min(1, depthAt(y) / (D / 2)), 0.6);
      return 0.91 * (1 - belly * (0.32 * step(-0.15, 0.82, u) - 0.05 * step(0.82, 1, u) + 0.07 * step(0.55, 1, -u)));
    };
    [1, -1].forEach((side) => {
      const src = printed(side > 0 ? 'front' : 'back');
      const mat = new THREE.MeshBasicMaterial({ color: src === plain ? new THREE.Color(s.color) : 0xffffff, map: src === plain ? null : src.map, side: THREE.DoubleSide, vertexColors: true, toneMapped: false });
      const m = surface(96, 140, (u, v) => [X(u), Y(v), side * zAt(X(u), Y(v))], (u, v) => [side > 0 ? u : 1 - u, v], side < 0, mat);
      const p = m.geometry.attributes.position, col = [];
      for (let i = 0; i < p.count; i++) { const c = new THREE.Color().setScalar(shade(p.getX(i), p.getY(i), side)); col.push(c.r, c.g, c.b); }
      m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    });
    // fond : soufflet en amande
    const xi = W / 2 - SEAL;
    surface(96, 8, (u, v) => { const x = -xi + 2 * xi * u; return [x, 0.3, (2 * v - 1) * zAt(x, 0)]; }, (u, v) => [u, v], true, film('#e9e9e7'));
    // soudures et fermeture : fins liserés posés sur les deux faces
    const tint = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    const stripe = (x0, x1, y0, y1, color, opacity) => {
      [1, -1].forEach((side) => {
        surface(Math.max(1, Math.round((x1 - x0) / 2)), Math.max(1, Math.round((y1 - y0) / 2)), (u, v) => { const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * v; return [x, y, side * (zAt(x, y) + 0.12)]; }, (u, v) => [u, v], side < 0, tint(color, opacity));
      });
    };
    const grey = 0x6f737a, white = 0xffffff;
    [-1, 1].forEach((sx) => {
      const out = sx * (W / 2), inn = sx * (W / 2 - SEAL);
      stripe(Math.min(out, inn), Math.max(out, inn), 0.3, H, grey, 0.045);
      stripe(inn - 0.35, inn + 0.35, 0.3, H, grey, 0.2);
      stripe(inn + sx * 0.5, inn + sx * 1.3, 0.3, H, white, 0.8);
    });
    stripe(-W / 2, W / 2, H * 0.955, H * 0.955 + 0.5, grey, 0.12);
    // fermeture à glissière : relief en dégradés (images de référence) — reflet doux, arête claire doublée d'un trait sombre, ombre douce dessous
    const zLo = zipY - 8, zHi = zipY + 9;
    const cv = document.createElement('canvas');
    cv.width = 4; cv.height = 512;
    const cx = cv.getContext('2d');
    const gr = cx.createLinearGradient(0, 0, 0, 512);
    const stop = (mm, color) => gr.addColorStop((zHi - (zipY + mm)) / (zHi - zLo), color);
    const W0 = 'rgba(255,255,255,0)', G0 = 'rgba(95,100,108,0)';
    stop(8.4, W0); stop(6, 'rgba(255,255,255,0.75)'); stop(4.6, 'rgba(255,255,255,0.5)'); stop(3.4, W0);
    stop(2.4, W0); stop(1.5, 'rgba(255,255,255,1)'); stop(0.8, 'rgba(255,255,255,0.95)'); stop(0.55, G0);
    stop(0.1, 'rgba(95,100,108,0.42)'); stop(-0.6, 'rgba(95,100,108,0.3)'); stop(-1.4, G0);
    stop(-2, W0); stop(-2.8, 'rgba(255,255,255,0.45)'); stop(-3.6, G0);
    stop(-4.6, 'rgba(95,100,108,0.16)'); stop(-5.8, 'rgba(95,100,108,0.1)'); stop(-7.4, G0);
    cx.fillStyle = gr;
    cx.fillRect(0, 0, 4, 512);
    const relief = new THREE.CanvasTexture(cv);
    relief.colorSpace = THREE.SRGBColorSpace;
    relief.anisotropy = 8;
    const zipMat = new THREE.MeshBasicMaterial({ map: relief, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    [1, -1].forEach((side) => {
      surface(96, 34, (u, v) => { const x = X(u), y = zLo + (zHi - zLo) * v; return [x, y, side * (zAt(x, y) + 0.16)]; }, (u, v) => [u, v], side < 0, zipMat);
    });

    function fold() {} // modèle sans pliage
    const zb = D / 2 + 22;
    const xr = W / 2 + 14;
    return finish(content, k, fold, Q_FLAT, [
      ['A', [-W / 2, zb], [W / 2, zb], W],
      ['H', [xr, 0], [xr, H], H],
      ['B', [xr, -D / 2], [xr, D / 2], D],
    ]);
  }

  return { 'coffret-plateau-fenetre': buildWindowTray, 'sachet-zip': buildStandPouch, 'sachet-kraft': buildFlatBag, 'sachet-zip-kraft': buildKraftPouch, 'sac-ruban': buildRibbonBag, 'sachet-oreiller': buildPillowBag, 'sachet-zip-euro': buildEuroPouch, 'coffret-arrachage': buildZipBox, 'etui-accroche-fenetre': buildHangBox, 'coffret-cube': buildCubeBox, 'coffret-boule': buildBallBox, 'coffret-biseau': buildBevelBox, 'boite-pivotante': buildPivotBox, 'coffret-postal-securise': buildSafetyMailer, 'coffret-fenetre-anses': buildWindowHandleBox, 'coffret-cale': buildNeckBox, 'coffret-anses': buildHandleBox, 'coffret-6-cases': buildCrate6, 'boite-pliante': buildBox, 'boite-biscuits-fenetre': buildCookieFlip, 'coffret-livre': buildBookBox, 'boite-insertion-etroite': buildTuckSmall, 'boite-popcorn': buildPopcorn, 'boite-cadeau-fenetre': buildGiftWindow, 'caisse-carton-carree': buildSquareCarton, 'caisse-transport': buildShippingBox, 'coffret-rigide-rabat': buildRabatBox, 'boite-presentoir-emballage': buildDisplayPack, 'boite-pizza': buildPizzaBox, 'presentoir-efco': buildEfcoRack, 'boite-gateau-fenetre': buildCakeWindow, 'boite-presentoir-etui': buildDisplayBox, 'boite-cadeau-couvercle': buildGiftLid, 'boite-biais': buildTuckSkew, 'boite-tissu': buildTissueBox, 'boite-double-couche': buildDoubleSleeve, 'boite-couvercle': buildLidBox, 'boite-tube': (s, art) => buildLidBox(s, art, 'tube'), 'boite-cintree': (s, art) => buildLidBox(s, art, 'open'), 'boite-pignon': buildGable, 'boite-poignee': buildHandle, 'boite-suspendue': buildHanger, 'boite-haute': buildTall, 'boite-articulee': buildHinged, 'plateau-alveoles': buildTray, 'boite-fenetre': buildWindow, 'panier-cloisons': buildCaddy, 'porte-gobelets': buildCups, 'presentoir-ouvert': buildCorner, 'bac-echancre': buildTray2, 'boite-hexagonale': buildHexBox, 'presentoir-etages': buildTiers, 'coffret-couvercle': buildRigid, 'boite-evasee': buildFlared, 'boite-pignon-fenetre': buildGableWin, 'coffret-bijoux': buildJewel, 'boite-rabats': buildFlipBox, 'plateau-repas': buildFoodTray, 'boite-jeu': buildGameBox, 'boite-tiroir': buildDrawerBox, 'boite-biscuits': buildCookie, 'tiroir-fourreau': buildDrawer, 'boite-patisserie': buildBakery, 'boite-cadeau': buildGift, 'caisse-carree': buildSqBox, 'presentoir-retail': buildRetail, 'boite-poignee-carree': buildCarry, 'boite-gateau': buildCake, 'boite-carree': buildSquare, 'boite-burger': buildBurger, 'boite-essence': buildEssence, 'boite-rabat': buildFlap, 'boite-chaussures': buildShoe, 'boite-postale': buildMailer, 'porte-bouteilles': buildCarrier, 'presentoir-cloison': buildDivider, 'presentoir-dossier': buildStand, 'bac-dossier': buildRack, 'bac-pente': buildBin, 'coffret-rentrant': buildInsertLid, 'boite-coussin': buildPillow, 'coffret-ruban': buildRibbonBox, 'coffret-vin': buildWine, 'coffret-tiroir-long': buildLongSlide, sac: buildBag, coffret: buildCoffret, 'presentoir-trous': buildCounter };
}

// Zones imprimées (logo et texte) selon l'emplacement choisi.
export const DIELINE_ART = {
  'coffret-postal-securise': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR', 'lidTop'] },
  'boite-pivotante': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR', 'lidTop'] },
  'coffret-biseau': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR', 'lidTop'] },
  'coffret-boule': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'coffret-fenetre-anses': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR', 'lidTop'] },
  'coffret-cale': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR', 'lidTop'] },
  'coffret-cube': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR', 'lidTop'] },
  'coffret-plateau-fenetre': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'lidTop'] },
  'etui-accroche-fenetre': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'lidTop'] },
  'coffret-arrachage': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'lidTop'] },
  'sachet-zip': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back'] },
  'sachet-kraft': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back'] },
  'sachet-zip-kraft': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back'] },
  'sac-ruban': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back'] },
  'sachet-oreiller': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back'] },
  'sachet-zip-euro': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back'] },
  'coffret-anses': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR', 'lidTop'] },
  'coffret-6-cases': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR', 'lidTop'] },
  'coffret-vin': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR', 'lidTop'] },
  'coffret-ruban': { front: ['lidTop'], 'front-back': ['lidTop'], all: ['lidTop'] },
  'boite-coussin': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back'] },
  'boite-pliante': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR', 'lidTop'] },
  'boite-poignee': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-suspendue': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-haute': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-articulee': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-fenetre': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'panier-cloisons': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'coffret-tiroir-long': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'coffret-rentrant': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'bac-pente': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'bac-dossier': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'presentoir-dossier': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'presentoir-cloison': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'porte-bouteilles': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-postale': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-chaussures': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-rabat': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-essence': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-burger': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-carree': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-gateau': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-poignee-carree': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'presentoir-retail': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'caisse-carree': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-cadeau': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-patisserie': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'tiroir-fourreau': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-biscuits': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-tiroir': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-jeu': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'plateau-repas': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-rabats': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'coffret-bijoux': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-pignon-fenetre': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-evasee': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'coffret-couvercle': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'presentoir-etages': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-hexagonale': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-double-couche': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-tissu': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-biais': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-cadeau-couvercle': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-presentoir-etui': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-gateau-fenetre': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'presentoir-efco': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-pizza': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-presentoir-emballage': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'coffret-rigide-rabat': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'caisse-transport': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'caisse-carton-carree': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-cadeau-fenetre': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-popcorn': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-insertion-etroite': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'coffret-livre': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-biscuits-fenetre': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'bac-echancre': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'presentoir-ouvert': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'porte-gobelets': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'plateau-alveoles': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-pignon': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-cintree': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  'boite-tube': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR', 'lidTop'] },
  'boite-couvercle': { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR', 'lidTop'] },
  sac: { front: ['front'], 'front-back': ['front', 'back'], all: ['front', 'back', 'sideL', 'sideR'] },
  coffret: { front: ['lidTop'], 'front-back': ['lidTop', 'lidFront'], all: ['lidTop', 'lidFront', 'lidAll'] },
  'presentoir-trous': { front: ['back'], 'front-back': ['back', 'lip'], all: ['back', 'lip', 'tray'] },
};
