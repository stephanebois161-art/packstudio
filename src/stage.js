// Scène 3D partagée : rendu, lumières, sol, caméra et contrôles.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Positions de caméra : vue 3/4 classique, et vue de dessus pour les patrons à plat.
const PRESETS = {
  home: new THREE.Vector3(4.3, 3.0, 5.6),
  homeRear: new THREE.Vector3(-4.3, 3.0, -5.6), // vue de l'autre côté : la paroi du dessus du patron (avant du bac) fait face à la caméra
  top: new THREE.Vector3(0, 6.6, 1.6),
  tiersfront: new THREE.Vector3(0, 2.4, 7),
  tiersflat: new THREE.Vector3(0, 2.4, 7),
  hexflat: new THREE.Vector3(0, 1, 4.5),
  pignon3q: new THREE.Vector3(1, 0.4, 2.5), // calculée dans presetPosition (boîte pignon)
  hex3d: new THREE.Vector3(0.5, 0.9, 1.8),
  crate3q: new THREE.Vector3(0.1, 0.55, 1), // caisse à 6 cases (calculée dans presetPosition)
  anses3q: new THREE.Vector3(0.6, 0.7, 1), // coffret à anses (calculée dans presetPosition)
  cale3q: new THREE.Vector3(-0.4, 0.8, 1), // coffret à cale percée (calculée dans presetPosition)
  ruban3q: new THREE.Vector3(-0.7, 0.7, 1), // coffret à ruban (calculée dans presetPosition)
  fenetreAnses3q: new THREE.Vector3(0.7, 0.55, 1), // coffret à fenêtre et anses (calculée dans presetPosition)
  postalSecu: new THREE.Vector3(0.59, 0.44, 0.68), // coffret postal à languette (calculée dans presetPosition)
  pivotante: new THREE.Vector3(0.13, 0.47, 0.87), // boîte à volet pivotant (calculée dans presetPosition)
  biseau: new THREE.Vector3(0.5, 0.41, 0.77), // coffret à rabat biseauté (calculée dans presetPosition)
  plateauFenetre: new THREE.Vector3(0, 0.56, 0.83), // plateau à fourreau (calculée dans presetPosition)
  accroche: new THREE.Vector3(0.37, 0.18, 0.91), // étui à accroche monté (calculée dans presetPosition)
  accrochePlat: new THREE.Vector3(0, 0.2, 1), // étui à accroche à plat (calculée dans presetPosition)
  arrachage: new THREE.Vector3(0.4, 0.47, 0.79), // coffret à bande d'arrachage monté (calculée dans presetPosition)
  arrachagePlat: new THREE.Vector3(0, 0, 1), // coffret à bande d'arrachage à plat (calculée dans presetPosition)
  sachetKraft: new THREE.Vector3(-0.52, 0.14, 0.84), // sachet kraft (calculée dans presetPosition)
  sachetZipKraft: new THREE.Vector3(0.33, 0.2, 0.92), // sachet zip kraft (calculée dans presetPosition)
  sacRuban: new THREE.Vector3(0.05, 0.22, 0.97), // sac à rubans (calculée dans presetPosition)
  sachetOreiller: new THREE.Vector3(0.08, 0.1, 0.99), // sachet oreiller (calculée dans presetPosition)
  sachetZipEuro: new THREE.Vector3(0.1, 0.24, 0.97), // sachet à trou européen (calculée dans presetPosition)
  sachet: new THREE.Vector3(0.16, 0.26, 0.95), // sachet zip (calculée dans presetPosition)
  boule: new THREE.Vector3(0, 0.45, 0.89), // coffret boule (calculée dans presetPosition)
  vin3q: new THREE.Vector3(1, 0.85, 1.2), // coffret à vin (calculée dans presetPosition)
  pillow3q: new THREE.Vector3(-1, 0.4, 1.8), // boîte coussin : de trois quarts par la gauche (calculée dans presetPosition)
  lidfront: new THREE.Vector3(0, 1.8, 6.5), // calculée dans presetPosition (coffret à couvercle)
  bookfront: new THREE.Vector3(0, 3, 4), // calculée dans presetPosition (coffret livre rigide : de face, ≈25° de plongée)
  biscuit3q: new THREE.Vector3(0, 3, 4), // calculée dans presetPosition (boîte à biscuits à couvercle rabattable : de face, ≈38° de plongée)
  jewel2d: new THREE.Vector3(0, 3, 4), // calculée dans presetPosition (coffret à bijoux : vue de face fixe)
  jewel3d: new THREE.Vector3(0, 3.5, 3), // calculée dans presetPosition (coffret à bijoux)
  etui3q: new THREE.Vector3(0.5, 0.85, 1), // étui présentoir à grand rabat : vue finale de trois quarts (face longue à gauche, petit côté à droite, un peu de plongée)
  front: new THREE.Vector3(0, 3.7, 5.2), // de face, en plongée douce : la face avant du présentoir reste visible pendant le pliage
};

export function createStage(canvas, { autoRotate = false, interactive = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, logarithmicDepthBuffer: new URLSearchParams(location.search).has('log') }) // profondeur précise même sur les cartes graphiques à tampon de profondeur réduit : un trait situé derrière une paroi à quelques millièmes ne transparaît plus;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.localClippingEnabled = true; // plans de coupe propres à certains matériaux
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.3, 40);
  let preset = 'home';
  camera.position.copy(PRESETS.home);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 2.6;
  controls.maxDistance = 16;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.target.set(0, 0.8, 0);
  controls.enabled = interactive;
  controls.autoRotate = autoRotate;
  controls.autoRotateSpeed = 1.4;

  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(3, 7, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.002;
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.ShadowMaterial({ opacity: 0.14, depthWrite: false }) // le sol n’écrit pas la profondeur : une pièce qui descend sous le sol (patron à plat, rabats du fond) reste entièrement visible
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const container = canvas.parentElement;
  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  // Cadrage automatique : la caméra recule ou avance pour que l'emballage tienne toujours en entier (patron à plat, pliage, boîte montée),
  // avec une taille moyenne ; la direction de vue et le zoom choisi à la souris sont conservés.
  let fitObj = null;
  let zoomFactor = 1;
  let fitR = 0;
  let fitFirst = true;
  let hold = false; // curseur 3D / 2D en cours de glissement : caméra et cadrage restent fixes
  const fitBox = new THREE.Box3();
  const tmpBox = new THREE.Box3();
  const fitC = new THREE.Vector3();
  const tmpV = new THREE.Vector3();
  let fitScale = 1; // éloigne un peu la caméra (boîte plus petite dans le cadre)
  const fitDistance = (r) => {
    const v = (camera.fov * Math.PI) / 360;
    const h = Math.atan(Math.tan(v) * camera.aspect);
    return (r / Math.sin(Math.min(v, h))) * 1.3 * fitScale;
  };
  function applyFit() {
    fitBox.makeEmpty();
    fitObj.updateMatrixWorld(true);
    fitObj.traverseVisible((o) => {
      if (!o.isMesh || !o.geometry || o.userData.noFit) return; // noFit : pièce mobile qui ne doit pas changer le cadrage (ex. couvercle dressé du coffret livre)
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      fitBox.union(tmpBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
    });
    if (fitBox.isEmpty()) return;
    fitBox.getCenter(fitC);
    fitR = tmpV.copy(fitBox.max).sub(fitBox.min).length() / 2;
    const want = fitDistance(fitR) * zoomFactor;
    const dir = camera.position.clone().sub(controls.target);
    const cur = dir.length() || want;
    dir.normalize();
    const dist = fitFirst ? want : cur + (want - cur) * 0.35;
    fitFirst = false;
    controls.target.copy(fitC);
    camera.position.copy(fitC).addScaledVector(dir, dist);
  }
  controls.addEventListener('end', () => {
    if (!fitObj || !fitR) return;
    zoomFactor = Math.min(3, Math.max(0.4, camera.position.distanceTo(controls.target) / fitDistance(fitR)));
  });
  function setFitTarget(obj) {
    fitObj = obj;
    controls.minDistance = 0.8;
  }

  renderer.setAnimationLoop(() => {
    if (fitObj && !hold) applyFit();
    controls.update();
    renderer.render(scene, camera);
  });

  // Centre la caméra sur l'emballage (hauteur en unités de scène).
  function focus(height) {
    if (hold) return;
    controls.target.set(0, height / 2, 0);
  }

  function presetPosition(name) {
    if (name === 'top') {
      // Vue de dessus : recule la caméra pour que tout le patron tienne à l'écran.
      const d = Math.max(7.6, 8 / camera.aspect);
      return new THREE.Vector3(0, d * 0.97, d * 0.24);
    }
    // boîte hexagonale : patron dressé face à la caméra, puis vue de trois quarts sur la boîte fermée
    if (name === 'hexflat') {
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(0, d * 0.1, d * 0.62).multiplyScalar(fitScale);
    }
    // boîte pignon : une seule vue de trois quarts (face large à gauche, côté étroit à droite), patron à plat comme boîte montée
    if (name === 'pignon3q') {
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.32, d * 0.17, d * 0.62).multiplyScalar(fitScale);
    }
    if (name === 'pillow3q') {
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(-d * 0.42, d * 0.09, d * 0.5).multiplyScalar(fitScale);
    }
    if (name === 'crate3q') {
      // caisse à 6 cases : presque de face, assez plongeante pour voir les cloisons
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.06, d * 0.36, d * 0.55).multiplyScalar(fitScale);
    }
    if (name === 'anses3q') {
      // coffret à anses : de trois quarts par la droite, vu d'un peu plus haut (vidéo de référence)
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.3, d * 0.36, d * 0.5).multiplyScalar(fitScale);
    }
    if (name === 'ruban3q') {
      // coffret à ruban : côté gauche et face au nœud, en plongée (images de référence)
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(-d * 0.3, d * 0.3, d * 0.42).multiplyScalar(fitScale);
    }
    if (name === 'cale3q') {
      // coffret à cale percée : presque de face, un peu par la gauche et en plongée pour voir la cale (vidéo de référence)
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(-d * 0.18, d * 0.4, d * 0.45).multiplyScalar(fitScale);
    }
    if (name === 'fenetreAnses3q') {
      // coffret à fenêtre et anses : trois quarts par la droite, légèrement en plongée (vidéo de référence)
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.36, d * 0.3, d * 0.52).multiplyScalar(fitScale);
    }
    if (name === 'postalSecu') {
      // coffret postal à languette : vue de trois quarts choisie par l’utilisateur (petit côté à gauche, façade à fente à droite)
      const d = Math.max(9.5, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.576, d * 0.43, d * 0.664).multiplyScalar(fitScale);
    }
    if (name === 'pivotante') {
      // boîte plate à volet pivotant : presque de face, légèrement en plongée (vidéo de référence)
      const d = Math.max(9.5, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.13, d * 0.47, d * 0.87).multiplyScalar(fitScale);
    }
    if (name === 'biseau') {
      // coffret à rabat biseauté : vue de trois quarts (capture de l'utilisateur)
      const d = Math.max(10, 14 / camera.aspect);
      return new THREE.Vector3(d * 0.5, d * 0.41, d * 0.77).multiplyScalar(fitScale);
    }
    if (name === 'plateauFenetre') {
      // plateau à fourreau : trois quarts par la droite, plongée d'environ 23° (capture de l'utilisateur)
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.252, d * 0.386, d * 0.887).multiplyScalar(fitScale);
    }
    if (name === 'accrochePlat') {
      // étui à accroche à plat : de face
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(0, d * 0.16, d * 0.82).multiplyScalar(fitScale);
    }
    if (name === 'accroche') {
      // étui à accroche monté : trois quarts par la droite (capture de l'utilisateur)
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.307, d * 0.147, d * 0.762).multiplyScalar(fitScale);
    }
    if (name === 'arrachage') {
      // coffret à bande d'arrachage monté et pendant le pliage : trois quarts par la droite, en plongée (capture de l'utilisateur)
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.4, d * 0.52, d * 0.75).multiplyScalar(fitScale);
    }
    if (name === 'arrachagePlat') {
      // coffret à bande d'arrachage à plat : bien de face
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(0, 0.5, d * 0.85).multiplyScalar(fitScale);
    }
    if (name === 'sachetKraft') {
      // sachet kraft : de trois quarts par la gauche (images de référence)
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(-d * 0.57, d * 0.11, d * 0.58).multiplyScalar(fitScale);
    }
    if (name === 'sachetZipKraft') {
      // sachet zip kraft : léger trois quarts par la droite, un peu plongeant (images de référence)
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.27, d * 0.19, d * 0.78).multiplyScalar(fitScale);
    }
    if (name === 'sacRuban') {
      // sac à rubans : presque de face, un peu plongeant pour voir l’ouverture (images de référence)
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.04, d * 0.27, d * 0.8).multiplyScalar(fitScale);
    }
    if (name === 'sachetOreiller') {
      // sachet oreiller : presque de face, très légèrement de côté et de dessus (image de référence)
      const d = Math.max(9, 12 / camera.aspect);
      return new THREE.Vector3(d * 0.07, d * 0.09, d * 0.84).multiplyScalar(fitScale);
    }
    if (name === 'sachetZipEuro') {
      // sachet à trou européen : presque de face, un peu plongeant (image de référence)
      const d = Math.max(9, 12 / camera.aspect);
      return new THREE.Vector3(d * 0.08, d * 0.2, d * 0.82).multiplyScalar(fitScale);
    }
    if (name === 'sachet') {
      // sachet zip : presque de face, légère plongée (images de référence)
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.13, d * 0.22, d * 0.8).multiplyScalar(fitScale);
    }
    if (name === 'boule') {
      // coffret surprise boule : de face, en plongée (vidéo de référence)
      const d = Math.max(11, 15 / camera.aspect);
      return new THREE.Vector3(0, d * 0.45, d * 0.89).multiplyScalar(fitScale);
    }
    if (name === 'vin3q') {
      // coffret à vin : vu d'un angle et d'un peu plus haut, comme la vidéo de référence
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.31, d * 0.46, d * 0.31).multiplyScalar(fitScale);
    }
    if (name === 'hex3d') {
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.1, d * 0.14, d * 0.36);
    }
    // présentoir à trois étages : patron dressé face à la caméra, vue de face (la caméra ne bouge pas)
    if (name === 'tiersfront') {
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(d * 0.19, d * 0.2, d * 0.37); // vue finale : de face, un peu de la droite et d’en haut
    }
    if (name === 'tiersflat') {
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(0, d * 0.24, d * 0.36);
    }
    // coffret à couvercle : face avant en plein cadre, caméra fixe, comme dans la vidéo
    if (name === 'lidfront') {
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(0, d * 0.1, d * 0.4); // presque de face (≈10° de plongée), comme l'image de départ validée
    }
    if (name === 'bookfront') {
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(0, d * 0.19, d * 0.4); // de face, ≈25° de plongée, comme la vidéo (coffret ouvert puis fermé sous la même caméra)
    }
    if (name === 'biscuit3q') {
      const d = Math.max(9, 13 / camera.aspect);
      return new THREE.Vector3(0, d * 0.32, d * 0.4); // de face, ≈38° de plongée : on voit le dessus avec sa fenêtre et la face avant
    }
    // coffret à bijoux : vues de face, proches de celles de la vidéo (départ : coffret monté ; fin : coffret fermé vu d'en haut)
    if (name === 'jewel2d' || name === 'jewel3d') {
      const d = Math.max(9, 13 / camera.aspect);
      return name === 'jewel2d' ? new THREE.Vector3(0, d * 0.42, d * 0.55) : new THREE.Vector3(0, d * 0.55, d * 0.4);
    }
    return PRESETS[name].clone();
  }

  // Annule l'élan d'une rotation à la souris (sinon la vue continue de tourner après un changement de vue).
  function stopInertia() {
    const damping = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = damping;
  }

  function resetView() {
    zoomFactor = 1;
    stopInertia();
    camera.position.copy(presetPosition(preset));
    controls.update();
  }

  // Déplace la caméra en douceur vers une vue (pendant une animation).
  function flyTo(name, duration, targetY = 0) {
    stopInertia();
    const from = camera.position.clone();
    const to = presetPosition(name);
    const tFrom = controls.target.clone();
    const tTo = new THREE.Vector3(0, targetY, 0);
    const start = performance.now();
    preset = name;
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      camera.position.lerpVectors(from, to, e);
      controls.target.lerpVectors(tFrom, tTo, e);
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // Prépare un changement de vue synchronisé avec une animation de pliage : renvoie une fonction (e : 0 → 1) qui place la
  // caméra ; la cible reste, elle, calée sur le centre de l'emballage (stage.focus) pour qu'il ne bouge pas à l'écran.
  // pull : recul supplémentaire (proportion de la distance) au milieu du trajet, pour les patrons dont les pièces se déploient largement.
  function beginFly(name, pull = 0) {
    stopInertia();
    const from = camera.position.clone();
    const to = presetPosition(name);
    preset = name;
    // e : avancement du trajet de la caméra ; w : avancement du pliage (le recul est maximal à mi-pliage)
    return (e, w = e) => {
      camera.position.lerpVectors(from, to, e);
      if (pull) camera.position.sub(controls.target).multiplyScalar(1 + pull * Math.sin(Math.PI * w)).add(controls.target);
    };
  }

  // Trajet de caméra par étapes : stops = [[t, nom de vue], …] (t croissant, de 0 à 1) ; entre deux étapes, interpolation douce.
  // pull : recul supplémentaire, maximal à mi-parcours. Renvoie une fonction (t : 0 → 1).
  function beginPath(stops, pull = 0) {
    stopInertia();
    const pts = stops.map(([t, name]) => [t, presetPosition(name)]);
    preset = stops[stops.length - 1][1];
    return (t) => {
      let i = 0;
      while (i < pts.length - 2 && t > pts[i + 1][0]) i++;
      const [t0, a] = pts[i];
      const [t1, b] = pts[i + 1];
      const u = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 1;
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      camera.position.lerpVectors(a, b, e);
      if (pull) camera.position.sub(controls.target).multiplyScalar(1 + pull * Math.sin(Math.PI * t)).add(controls.target);
    };
  }

  function setPreset(name) {
    if (!PRESETS[name]) return;
    preset = name;
    resetView();
  }

  // Exporte la vue actuelle en PNG haute définition.
  function snapshot({ scale = 2, transparent = false, maxWidth = 0 } = {}) {
    const prev = renderer.getPixelRatio();
    renderer.setPixelRatio(scale);
    renderer.render(scene, camera);
    const src = renderer.domElement;
    let w = src.width;
    let h = src.height;
    if (maxWidth && w > maxWidth) {
      h = Math.round((h * maxWidth) / w);
      w = maxWidth;
    }
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d');
    if (!transparent) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#f7f9fd');
      g.addColorStop(1, '#e9eef8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(src, 0, 0, w, h);
    renderer.setPixelRatio(prev);
    resize();
    renderer.render(scene, camera);
    return out.toDataURL('image/png');
  }

  const holdView = (on) => { hold = on; };
  const isHeld = () => hold;
  const setFitScale = (s) => { fitScale = s; };
  // cadrage de repos de l'état courant de l'emballage (centre et distance), sans bouger la caméra : sert à relier les deux vues de repos par un trajet réversible
  const measureFit = () => {
    fitBox.makeEmpty();
    fitObj.updateMatrixWorld(true);
    fitObj.traverseVisible((o) => {
      if (!o.isMesh || !o.geometry || o.userData.noFit) return; // noFit : pièce mobile qui ne doit pas changer le cadrage (ex. couvercle dressé du coffret livre)
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      fitBox.union(tmpBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
    });
    const c = fitBox.getCenter(new THREE.Vector3());
    return { c, d: fitDistance(tmpV.copy(fitBox.max).sub(fitBox.min).length() / 2) * zoomFactor };
  };
  // rendu contrasté (pliage lisible) : moins de lumière ambiante, soleil plus fort, ombres portées plus marquées
  let sunFlip = 1; // -1 : soleil de l'autre côté (vue de l'arrière du modèle : sinon les deux faces visibles sont à contre-jour)
  const setLightFlip = (on) => { sunFlip = on === 'face' ? 0 : on ? -1 : 1; }; // 'face' : soleil au milieu (les deux petits côtés ont la même teinte)
  const setContrast = (on, strong = false) => {
    // strong === 2 : niveau maximal (tiroirs à fourreau) : peu de lumière ambiante, soleil net, ombres franches
    scene.environmentIntensity = on ? (strong === 3 ? 0.26 : strong === 2 ? 0.38 : strong ? 0.16 : 0.4) : 0.75; // niveau 2 : assez de lumière ambiante pour que les faces à l'ombre restent claires (pas de gris sale)
    sun.intensity = on ? (strong === 3 ? 2.6 : strong === 2 ? 2.2 : strong ? 3.1 : 2.4) : 1.6;
    // niveau 2 : ombres nettes (carte d'ombre 4096, biais ajustés) et rendu suréchantillonné x2 (arêtes et traits nets, sans crénelage)
    if (!sunFlip) { scene.environmentIntensity = 0.46; sun.intensity = 2.2; } // soleil au milieu : plus de lumière ambiante, les petits côtés restent clairs
    const sharp = strong >= 2; // niveau 3 : un cran de plus (coffret à bijoux)
    sun.position.set((sharp ? 1.8 : 3) * sunFlip, sharp ? 9 : 7, (sharp ? 2.4 : 4) * (sunFlip || 0.45)); // niveau 2 : soleil plus haut, ombre portée courte et nette, faces intérieures mieux éclairées
    if (sun.shadow.mapSize.x !== (sharp ? 4096 : 2048)) { sun.shadow.mapSize.set(sharp ? 4096 : 2048, sharp ? 4096 : 2048); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    sun.shadow.bias = sharp ? -0.0004 : -0.002;
    const pr = sharp ? 2 : Math.min(window.devicePixelRatio, 2);
    if (renderer.getPixelRatio() !== pr) { renderer.setPixelRatio(pr); resize(); }
    sun.shadow.normalBias = on ? (sharp ? 0.015 : 0.03) : 0; // évite le grain d’auto-ombrage sur les faces presque parallèles à la lumière
    ground.material.opacity = on ? (strong === 3 ? 0.26 : strong === 2 ? 0.2 : strong ? 0.34 : 0.26) : 0.14;
  };
  return { renderer, scene, camera, controls, setFitScale, measureFit, setContrast, setLightFlip, holdView, isHeld, focus, resetView, setPreset, flyTo, beginFly, beginPath, snapshot, setFitTarget };
}
