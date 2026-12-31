// Éditeur 3D : réglages, export PNG et demande de devis.
import { MathUtils } from 'three';
import { createStage } from './stage.js';
import { createPackaging, isStillType, isFlatRest, DEFAULT_STATE, TYPES, SCENE_SIZE, displayLayout, mountedDisplayHeight } from './box.js';
import { ease } from './dielines.js';
import { createMarkers } from './markers.js';
import { categoryOf, categoryUrl } from './catalog.js';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

const COLORS = [
  ['#ffffff', 'Blanc'],
  ['#f4efe6', 'Crème'],
  ['#12172a', 'Noir'],
  ['#2b5cff', 'Bleu'],
  ['#0f6b5c', 'Vert sapin'],
  ['#e8b4b8', 'Rose poudré'],
  ['#d9472b', 'Rouge'],
  ['#f2c230', 'Jaune'],
];
const FINISH_LABELS = { mat: 'Mat', brillant: 'Brillant', kraft: 'Kraft naturel' };

// Mesures détaillées du présentoir (en plus de A, B, H), avec leurs limites en mm.
const DETAILS = [
  ['headerH', 'Hauteur du fronton'],
  ['headerW', 'Largeur du fronton'],
  ['backH', 'Hauteur du dos du bac'],
  ['frontH', 'Hauteur du bord avant'],
  ['glue', 'Largeur des pattes de collage'],
];
const LIMITS = { headerH: [20, 1000], headerW: [80, 1200], backH: [30, 600], frontH: [10, 300], glue: [5, 80] };
const detailLabel = (key) => DETAILS.find(([k]) => k === key)?.[1] ?? '';
// Mesure détaillée proposée en premier selon la partie cliquée.
const PART_DETAILS = { fronton: ['headerH', 'headerW'], dos: ['backH'], bord: ['frontH'], patte: ['glue'] };
// Côté : hauteur du dos près de l'arrière, du bord avant près de l'avant (t = 0 arrière, 1 avant).
const sideDetail = (t) => (t == null ? [] : t < 0.3 ? ['backH'] : t > 0.7 ? ['frontH'] : []);

const typeOf = (key) => key.split(':')[0];

// ---------- Scène ----------
const stage = createStage($('#editor-canvas'));
const box = createPackaging();
stage.scene.add(box.group);
stage.setFitTarget(box.group);
const state = box.state;
const isDisplay = () => state.type === 'presentoir';
// patrons génériques dressés face à la caméra (comme dans la vidéo) : mêmes vues que la boîte hexagonale
const UPRIGHT_SHEETS = ['boite-pignon', 'boite-poignee', 'boite-popcorn', 'boite-insertion-etroite', 'coffret-vin', 'coffret-fenetre-anses', 'coffret-cale', 'coffret-6-cases', 'boite-cadeau-fenetre', 'caisse-carton-carree', 'boite-essence', 'coffret-cube'];
// pignon : même vue pour le patron à plat et la boîte montée, la caméra ne bouge pas pendant le pliage
const STILL_VIEW = { includes: isStillType }; // tous les emballages à patron plié (voir box.js / dielines.js)
// emballages tout blancs aux faces nombreuses (porte-gobelets) : contraste plus fort pour bien distinguer les faces
const STRONG_CONTRAST = ['porte-gobelets', 'tiroir-fourreau', 'boite-rabats']; // Tiroir à fourreau : rendu d'avant le niveau maximal (inchangé)
const MAX_CONTRAST = ['boite-tiroir', 'boite-tissu']; // rendu le plus contrasté (volumes et plis bien lisibles)
const contrastLevel = (type) => (type === 'coffret-bijoux' || type === 'coffret-couvercle' || type === 'coffret-livre' || type === 'coffret-rigide-rabat' ? 3 : MAX_CONTRAST.includes(type) ? 2 : STRONG_CONTRAST.includes(type));
// tiroirs à fourreau : caméra immobile pendant le pliage et le dépliage, un seul cadrage à plat et monté (pliage et dépliage exactement inverses)
const STATIC_CAM = (type) => type === 'coffret-arrachage' || type === 'etui-accroche-fenetre' || type === 'coffret-plateau-fenetre' || type === 'tiroir-fourreau' || type === 'boite-tiroir';
// plateau à fourreau : patron vu de dessus, boîte finie de trois quarts ; la caméra ne pivote que pendant que le fourreau s'enfile (plateau immobile)
const ORBIT = (type) => type === 'coffret-arrachage' || type === 'coffret-plateau-fenetre' || type === 'etui-accroche-fenetre';
// coffret à bijoux : vue de face fixe (jewel2d), aucune rotation pendant le pliage ni le dépliage (le cadrage, lui, suit la taille de l'emballage)
const DIR_LOCK = (type) => type === 'coffret-bijoux';
// boîte pignon à fenêtre : la caméra est une fonction pure de l'avancement f (direction entre les deux vues de repos, cadrage exact de la forme courante, sans recul progressif) : le dépliage est exactement le pliage à l'envers
// tous les emballages posés sur leur plancher (FLAT_REST) sauf ceux à caméra figée ou verrouillée : même défaut sans cela (applyFit avec retard, dépendant de l'historique)
const PURE_CAM = (type) => isFlatRest(type) && !STATIC_CAM(type) && !DIR_LOCK(type) && !FIXED_CAM(type);
// boîte cadeau à manchon : un seul cadrage pour tout le pliage (union des formes successives), la caméra ne bouge pas
const STATIC_FRAME = (type) => type === 'boite-cadeau-couvercle' || type === 'boite-gateau';
const ZOOM_LOCK = (type) => type === 'boite-biais' || type === 'boite-double-couche'; // boîte à insertion oblique : la distance et le centre de la caméra ne changent jamais pendant le pliage et le dépliage (aucun zoom), seule la direction passe doucement de la vue à plat à la vue de trois quarts
// présentoir de comptoir à dos haut : la caméra reste sur la vue finale (même direction, même angle) pendant tout le pliage et le dépliage
const FIXED_CAM = (type) => type === 'coffret-boule' || type === 'coffret-biseau' || type === 'boite-pivotante' || type === 'coffret-postal-securise' || type === 'coffret-ruban' || type === 'coffret-anses' || type === 'presentoir-retail' || type === 'boite-cadeau' || type === 'boite-chaussures' || type === 'boite-postale' || type === 'presentoir-cloison' || type === 'bac-dossier' || type === 'bac-pente' || type === 'coffret-rentrant' || type === 'caisse-carree' /* caisse : la caméra s'approche lentement sur tout le pliage et finit sur le cadrage de la boîte montée */ || type === 'boite-gateau-fenetre' || STATIC_FRAME(type) || ZOOM_LOCK(type); // boîte à gâteau : cadrage interpolé entre les deux vues de repos (fonction de l'avancement seul) : pas de secousse quand le couvercle monte ou glisse
const homeName = () => state.type === 'sachet-zip-euro' ? (stage.setLightFlip(false), stage.setFitScale(1), 'sachetZipEuro') : state.type === 'sachet-oreiller' ? (stage.setLightFlip(false), stage.setFitScale(1), 'sachetOreiller') : state.type === 'sac-ruban' ? (stage.setLightFlip(false), stage.setFitScale(1), 'sacRuban') : state.type === 'sachet-zip-kraft' ? (stage.setLightFlip(false), stage.setFitScale(1), 'sachetZipKraft') : state.type === 'sachet-kraft' ? (stage.setLightFlip(false), stage.setFitScale(1), 'sachetKraft') : state.type === 'sachet-zip' ? (stage.setLightFlip(false), stage.setFitScale(1), 'sachet') : state.type === 'coffret-arrachage' ? (stage.setLightFlip(false), stage.setFitScale(1), 'arrachage') : state.type === 'etui-accroche-fenetre' ? (stage.setLightFlip(false), stage.setFitScale(1), 'accroche') : ((stage.setLightFlip(state.type === 'coffret-plateau-fenetre' ? 'face' : state.type === 'boite-coussin' || state.type === 'coffret-ruban'), stage.setFitScale(state.type === 'boite-postale' ? 1.1 : state.type === 'boite-presentoir-etui' ? 1.1 : STILL_VIEW.includes(state.type) ? 1.25 : (state.type === 'coffret-livre' || state.type === 'coffret-rigide-rabat') ? 0.97 : 1), stage.setContrast(state.type !== 'presentoir', contrastLevel(state.type))), (state.type === 'coffret-livre' || state.type === 'coffret-rigide-rabat') ? 'bookfront' : state.type === 'coffret-bijoux' ? 'jewel2d' : state.type === 'boite-biscuits-fenetre' ? 'biscuit3q' : state.type === 'boite-presentoir-etui' ? 'etui3q' : STATIC_CAM(state.type) && !ORBIT(state.type) ? 'top' : state.type === 'boite-coussin' ? 'pillow3q' : state.type === 'coffret-vin' ? 'vin3q' : state.type === 'coffret-boule' ? 'boule' : state.type === 'coffret-plateau-fenetre' ? 'plateauFenetre' : state.type === 'coffret-biseau' ? 'biseau' : state.type === 'boite-pivotante' ? 'pivotante' : state.type === 'coffret-postal-securise' ? 'postalSecu' : state.type === 'coffret-fenetre-anses' ? 'fenetreAnses3q' : state.type === 'coffret-cale' ? 'cale3q' : state.type === 'coffret-ruban' ? 'ruban3q' : state.type === 'coffret-anses' ? 'anses3q' : state.type === 'coffret-6-cases' ? 'crate3q' : STILL_VIEW.includes(state.type) ? 'pignon3q' : state.type === 'boite-hexagonale' || UPRIGHT_SHEETS.includes(state.type) ? 'hex3d' : state.type === 'presentoir-etages' ? 'tiersfront' : state.type === 'coffret-couvercle' ? 'lidfront' : state.type === 'coffret-bijoux' ? 'jewel3d' : 'home'); // coffret à bijoux : vue de face, comme dans la vidéo ; tiroir à fourreau : un seul cadrage à plat et monté (la caméra ne bouge jamais : le dépliage est exactement le pliage à l'envers)
const flatName = () => state.type === 'coffret-arrachage' ? (stage.setLightFlip(false), stage.setFitScale(1), 'arrachagePlat') : state.type === 'etui-accroche-fenetre' ? (stage.setLightFlip(false), stage.setFitScale(1), 'accrochePlat') : state.type === 'coffret-tiroir-long' ? homeName() /* même vue avant et après l'insertion */ : ((stage.setLightFlip(state.type === 'coffret-plateau-fenetre' && 'face'), stage.setFitScale(state.type === 'boite-double-couche' ? 0.8 : state.type === 'boite-coussin' ? 1 : STILL_VIEW.includes(state.type) ? 0.88 : (state.type === 'coffret-livre' || state.type === 'coffret-rigide-rabat') ? 0.97 : 1), stage.setContrast(state.type !== 'presentoir', contrastLevel(state.type))), STILL_VIEW.includes(state.type) ? 'hexflat' : state.type === 'boite-hexagonale' || UPRIGHT_SHEETS.includes(state.type) ? 'hexflat' : state.type === 'presentoir-etages' ? 'tiersflat' : state.type === 'coffret-couvercle' ? 'lidfront' : (state.type === 'coffret-livre' || state.type === 'coffret-rigide-rabat') ? 'bookfront' : state.type === 'coffret-bijoux' ? 'jewel2d' : 'top'); // coffret à couvercle : même vue en 2D et en 3D, la caméra ne bouge pas
// Vue à plat : présentoir déplié, ou patron 2D des autres emballages.
const isFlatView = () => (isDisplay() ? state.flat : state.view2d);
const dimsTitle = (type) => (type === 'presentoir' ? 'Mesures principales' : 'Mesures internes');

function displayDetails() {
  const L = displayLayout(state);
  return [
    ...DETAILS.map(([k, label]) => [label, `${Math.round(L[k])} mm`]),
    ['Format à plat', `${L.flatW} × ${L.flatL} mm`],
  ];
}

// Vue courante : les lettres sont rattachées à une vue (ex. présentoir monté ou déplié).
function viewKey() {
  if (isDisplay()) return `presentoir:${state.flat ? 'plat' : 'monte'}`;
  return `${state.type}:${state.view2d ? '2d' : '3d'}`;
}
function viewLabel(key) {
  const [type, view] = key.split(':');
  const extra = { plat: 'déplié', monte: 'monté', '2d': 'à plat (2D)', '3d': 'en 3D' }[view];
  return TYPES[type].label + (extra ? ` ${extra}` : '');
}

function fillList(list, rows) {
  list.replaceChildren(
    ...rows.map(([k, v]) => {
      const li = document.createElement('li');
      const a = document.createElement('span');
      const b = document.createElement('span');
      a.textContent = k;
      b.textContent = v;
      li.append(a, b);
      return li;
    })
  );
}

const ui = {
  seeMounted: $$('.see-mounted'),
  seeFlat: $('#see-flat'),
  bar: $('#vp-bar'),
  views: $$('[data-view]'),
  dims: $('#vp-dims'),
};

// emballages sans vue 2D (créés d'après des images, sans plan) : toujours la boîte montée
const NO_2D = (type) => type === 'sachet-zip-euro' || type === 'sachet-oreiller' || type === 'sac-ruban' || type === 'sachet-zip-kraft' || type === 'sachet-kraft' || type === 'sachet-zip' || type === 'boite-coussin' || type === 'coffret-ruban';

function refresh(patch) {
  if (NO_2D(patch?.type ?? state.type)) patch = { ...patch, view2d: false };
  box.update(patch);
  stage.focus(box.sceneHeight());
  const display = isDisplay();
  markers.relayout();
  renderCotes();
  syncDetails();
  // Bouton « Voir le résultat monté » / « Revoir à plat » (présentoir uniquement).
  ui.seeMounted.forEach((b) => (b.hidden = !display || !state.flat));
  ui.seeFlat.hidden = !display || state.flat;
  // Barre 3D / 2D et curseur d'ouverture (boîte, sac, coffret).
  ui.bar.hidden = display;
  $('.vp-seg').style.display = NO_2D(state.type) ? 'none' : ''; // le zoom reste
  ui.views.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.view === '2d') === !!state.view2d)));
  setKnob(state.view2d ? 1 : 0);
  const flat = box.flatSize();
  let dims = `A ${state.width} × B ${state.depth} × H ${state.height} mm`;
  if (display && state.flat) {
    const L = displayLayout(state);
    dims = `Déplié : ${L.flatW} × ${L.flatL} mm`;
  } else if (display) dims = `${state.width} × ${state.depth} × ${state.height} mm`;
  else if (state.view2d && flat) dims = `Format à plat : ${flat.w} × ${flat.l} mm`;
  ui.dims.textContent = dims;
  // Plan technique téléchargeable : présentoir 12 trous (avec légende des traits) et boîte à couvercle.
  const PLANS = { 'coffret-arrachage': 'plans/coffret-arrachage-plan.svg', 'etui-accroche-fenetre': 'plans/etui-accroche-fenetre-plan.svg', 'coffret-plateau-fenetre': 'plans/coffret-plateau-fenetre-plan.svg', 'coffret-cube': 'plans/coffret-cube-plan.svg', 'coffret-boule': 'plans/coffret-boule-plan.svg', 'coffret-biseau': 'plans/coffret-biseau-plan.svg', 'boite-pivotante': 'plans/boite-pivotante-plan.svg', 'coffret-postal-securise': 'plans/coffret-postal-securise-plan.svg', 'coffret-fenetre-anses': 'plans/coffret-fenetre-anses-plan.svg', 'coffret-cale': 'plans/coffret-cale-plan.svg', 'coffret-anses': 'plans/coffret-anses-plan.svg', 'coffret-6-cases': 'plans/coffret-6-cases-plan.svg', 'coffret-vin': 'plans/coffret-vin-plan.svg', 'coffret-tiroir-long': 'plans/coffret-tiroir-long-plan.svg', 'coffret-rentrant': 'plans/coffret-rentrant-plan.svg', 'presentoir-trous': 'plans/presentoir-12-trous-plan.svg', 'boite-couvercle': 'plans/boite-couvercle-plan.svg', 'boite-tube': 'plans/boite-tube-plan.svg', 'boite-cintree': 'plans/boite-cintree-plan.svg', 'boite-pignon': 'plans/boite-pignon-plan.svg', 'boite-poignee': 'plans/boite-poignee-plan.svg', 'boite-suspendue': 'plans/boite-suspendue-plan.svg', 'boite-haute': 'plans/boite-haute-plan.svg', 'boite-articulee': 'plans/boite-articulee-plan.svg', 'boite-fenetre': 'plans/boite-fenetre-plan.svg', 'panier-cloisons': 'plans/panier-cloisons-plan.svg', 'porte-gobelets': 'plans/porte-gobelets-plan.svg', 'presentoir-ouvert': 'plans/presentoir-ouvert-plan.svg', 'bac-echancre': 'plans/bac-echancre-plan.svg', 'boite-biscuits-fenetre': 'plans/boite-biscuits-fenetre-plan.svg', 'coffret-livre': 'plans/coffret-livre-plan.svg', 'boite-insertion-etroite': 'plans/boite-insertion-etroite-plan.svg', 'boite-popcorn': 'plans/boite-popcorn-plan.svg', 'boite-cadeau-fenetre': 'plans/boite-cadeau-fenetre-plan.svg', 'caisse-carton-carree': 'plans/caisse-carton-carree-plan.svg', 'caisse-transport': 'plans/caisse-transport-plan.svg', 'coffret-rigide-rabat': 'plans/coffret-rigide-rabat-plan.svg', 'boite-presentoir-emballage': 'plans/boite-presentoir-emballage-plan.svg', 'boite-pizza': 'plans/boite-pizza-plan.svg', 'presentoir-efco': 'plans/presentoir-efco-plan.svg', 'boite-gateau-fenetre': 'plans/boite-gateau-fenetre-plan.svg', 'boite-presentoir-etui': 'plans/boite-presentoir-etui-plan.svg', 'boite-cadeau-couvercle': 'plans/boite-cadeau-couvercle-plan.svg', 'boite-biais': 'plans/boite-biais-plan.svg', 'boite-tissu': 'plans/boite-tissu-plan.svg', 'boite-double-couche': 'plans/boite-double-couche-plan.svg', 'boite-hexagonale': 'plans/boite-hexagonale-plan.svg', 'presentoir-etages': 'plans/presentoir-etages-plan.svg', 'coffret-couvercle': 'plans/coffret-couvercle-plan.svg', 'boite-evasee': 'plans/boite-evasee-plan.svg', 'boite-pignon-fenetre': 'plans/boite-pignon-fenetre-plan.svg', 'coffret-bijoux': 'plans/coffret-bijoux-plan.svg', 'boite-rabats': 'plans/boite-rabats-plan.svg', 'plateau-repas': 'plans/plateau-repas-plan.svg', 'boite-jeu': 'plans/boite-jeu-plan.svg', 'boite-tiroir': 'plans/boite-tiroir-plan.svg', 'boite-biscuits': 'plans/boite-biscuits-plan.svg', 'tiroir-fourreau': 'plans/tiroir-fourreau-plan.svg', 'boite-patisserie': 'plans/boite-patisserie-plan.svg', 'boite-cadeau': 'plans/boite-cadeau-plan.svg', 'caisse-carree': 'plans/caisse-carree-plan.svg', 'presentoir-retail': 'plans/presentoir-retail-plan.svg', 'boite-poignee-carree': 'plans/boite-poignee-carree-plan.svg', 'boite-gateau': 'plans/boite-gateau-plan.svg', 'boite-carree': 'plans/boite-carree-plan.svg', 'boite-burger': 'plans/boite-burger-plan.svg', 'boite-essence': 'plans/boite-essence-plan.svg', 'boite-rabat': 'plans/boite-rabat-plan.svg', 'boite-chaussures': 'plans/boite-chaussures-plan.svg', 'boite-postale': 'plans/boite-postale-plan.svg', 'porte-bouteilles': 'plans/porte-bouteilles-plan.svg', 'presentoir-cloison': 'plans/presentoir-cloison-plan.svg', 'presentoir-dossier': 'plans/presentoir-dossier-plan.svg', 'bac-dossier': 'plans/bac-dossier-plan.svg', 'bac-pente': 'plans/bac-pente-plan.svg', 'plateau-alveoles': 'plans/plateau-alveoles-plan.svg' };
  $('#vp-legend').hidden = !(state.view2d && PLANS[state.type]);
  $$('#vp-legend span').forEach((x) => (x.hidden = state.type !== 'presentoir-trous'));
  const planLink = $('#vp-legend a');
  if (PLANS[state.type]) planLink.href = PLANS[state.type];
}

function applyFlat(flat) {
  $$('[data-flat]').forEach((x) => x.setAttribute('aria-pressed', String((x.dataset.flat === 'yes') === flat)));
  refresh({ flat });
  stage.setPreset(isDisplay() && flat ? 'top' : homeName());
}

// ---------- Précisions (lettres libres) ----------
const markers = createMarkers(stage, box, {
  viewKey,
  onChange: (added) => {
    renderCotes();
    if (!added) return;
    // Une lettre libre est une simple précision : on invite à la décrire.
    toast(`Précision ${added.letter} ajoutée : décrivez-la`);
    const field = document.querySelector(`[data-cote="${added.id}"] .plabel`);
    field?.focus({ preventScroll: true });
    field?.closest('.cote-row')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  },
  // Clic sur le patron ou la maquette : choix entre une mesure principale (A, B, H) et une précision.
  onPick: (hit, e) => openPick(e, hit),
  // Clic sur une étiquette de cote du patron : saisie directe de la mesure.
  onDim: (letter, e) => openPick(e, null, { A: 'width', B: 'depth', H: 'height' }[letter]),
});
// Lettres de l'emballage choisi (toutes ses vues).
const myMarkers = () => markers.list.filter((m) => typeOf(m.key) === state.type);

// ---------- Fenêtre de saisie au clic ----------
// Mesures principales A, B, H (le présentoir parle de profondeur et de hauteur totale).
function mainDims(type = state.type) {
  const display = type === 'presentoir';
  return [
    ['width', 'A', 'dim-a', 'Largeur'],
    ['depth', 'B', 'dim-b', display ? 'Profondeur' : 'Longueur'],
    ['height', 'H', 'dim-h', display ? 'Hauteur totale' : 'Hauteur'],
  ];
}

// Partie de l'emballage touchée par le clic, et position le long d'un côté (0 = arrière, 1 = avant).
function partOf(hit) {
  let o = hit?.object;
  while (o && !o.userData.part) o = o.parent;
  if (!o) return {};
  let t = null;
  if (o.userData.zRange) {
    const [z0, z1] = o.userData.zRange;
    t = (o.worldToLocal(hit.point.clone()).z - z0) / (z1 - z0);
  }
  return { part: o.userData.part, t };
}
const pick = $('#pick');
let pickHit = null;

function openPick(e, hit, key = null) {
  pickHit = hit;
  if (key) showDimInput(key);
  else showPickMenu();
  // Positionne la fenêtre près du clic, sans déborder de la vue.
  const vr = $('.viewport').getBoundingClientRect();
  pick.hidden = false;
  const x = Math.min(e.clientX - vr.left + 12, vr.width - pick.offsetWidth - 12);
  const y = Math.min(e.clientY - vr.top + 12, vr.height - pick.offsetHeight - 12);
  pick.style.left = `${Math.max(12, x)}px`;
  pick.style.top = `${Math.max(12, y)}px`;
}

function closePick() {
  pick.hidden = true;
  pickHit = null;
}

function showPickMenu() {
  // Présentoir : la mesure de la partie cliquée d'abord (fronton, dos, bord avant, côté, pattes).
  let details = [];
  if (isDisplay()) {
    const { part, t } = partOf(pickHit);
    details = part === 'cote' ? sideDetail(t) : PART_DETAILS[part] ?? [];
  }
  const detailBtn = (k) =>
    `<button class="pick-opt pick-detail" data-k="${k}"><span class="dimtag dim-x">↕</span>${detailLabel(k)}<b>${currentValue(k)} mm</b></button>`;
  pick.innerHTML =
    '<p class="pick-title">Préciser une dimension</p>' +
    details.map(detailBtn).join('') +
    mainDims().map(
      ([k, l, c, label]) =>
        `<button class="pick-opt" data-k="${k}"><span class="dimtag ${c}">${l}</span>${label}<b>${state[k]} mm</b></button>`
    ).join('') +
    '<button class="pick-opt pick-other" data-k="other">＋ Autre précision<small>ajoute une lettre à cet endroit</small></button>';
  pick.querySelectorAll('.pick-opt').forEach((b) =>
    b.addEventListener('click', () => {
      const k = b.dataset.k;
      if (k === 'other') {
        const hit = pickHit;
        closePick();
        if (hit) markers.add(hit);
      } else if (b.classList.contains('pick-detail')) showDetailInput(k);
      else showDimInput(k);
    })
  );
}

// Champ de saisie de la fenêtre : OK ou Entrée valide, Échap ferme.
function bindPickInput(ok) {
  const input = pick.querySelector('input');
  pick.querySelector('button').addEventListener('click', () => ok(input));
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') ok(input);
    if (ev.key === 'Escape') closePick();
  });
  setTimeout(() => {
    input.focus();
    input.select();
  });
}

// Saisie d'une mesure détaillée du présentoir.
function showDetailInput(key) {
  const label = detailLabel(key);
  const [min, max] = LIMITS[key];
  pick.innerHTML = `<p class="pick-title"><span class="dimtag dim-x">↕</span>${label}</p>
    <div class="pick-row"><div class="num"><input type="number" min="${min}" max="${max}" step="1" value="${currentValue(key)}" aria-label="${label} en mm" /><span>mm</span></div>
    <button class="btn btn-primary btn-sm">OK</button></div>
    <p class="note">Entre ${min} et ${max} mm${key === 'frontH' || key === 'glue' ? ', sans dépasser la hauteur du dos' : ''}</p>`;
  bindPickInput((input) => {
    applyMeasure(key, Number(input.value));
    closePick();
    toast(`${label} : ${currentValue(key)} mm`);
  });
}

function showDimInput(key) {
  const [, letter, cls, label] = mainDims().find(([k]) => k === key);
  const src = document.querySelector(`input[type=number][data-dim="${key}"]`);
  pick.innerHTML = `<p class="pick-title"><span class="dimtag ${cls}">${letter}</span>${label} <small>${isDisplay() ? 'mesure principale' : 'mesure interne'}</small></p>
    <div class="pick-row"><div class="num"><input type="number" min="${src.min}" max="${src.max}" step="1" value="${state[key]}" aria-label="${label} en mm" /><span>mm</span></div>
    <button class="btn btn-primary btn-sm">OK</button></div>
    <p class="note">Entre ${src.min} et ${src.max} mm</p>`;
  bindPickInput((input) => {
    // Même champ que dans le panneau : une seule valeur, deux façons de la saisir.
    src.value = input.value;
    src.dispatchEvent(new Event('change'));
    closePick();
    toast(`${letter} · ${label} : ${state[key]} mm`);
  });
}

document.addEventListener('pointerdown', (ev) => {
  if (!pick.hidden && !pick.contains(ev.target)) closePick();
});

function renderCotes() {
  const list = $('#cotes-list');
  const current = viewKey();
  const existing = new Map([...list.children].map((r) => [Number(r.dataset.cote), r]));
  const mine = myMarkers();
  const rows = mine.map((m) => {
    let row = existing.get(m.id);
    if (!row) {
      row = document.createElement('div');
      row.className = 'param-row cote-row';
      row.dataset.cote = m.id;
      row.innerHTML = `<span class="letter"></span><label><input type="text" class="plabel" maxlength="40" /><small></small></label>
        <div class="num"><input type="number" min="0" step="1" placeholder="—" /><span>mm</span></div>
        <button class="del" title="Supprimer cette cote" aria-label="Supprimer">×</button>`;
      row.querySelector('.letter').textContent = m.letter;
      const label = row.querySelector('.plabel');
      label.placeholder = `Ce que mesure ${m.letter} (ex. : languette)`;
      label.setAttribute('aria-label', `Description de la précision ${m.letter}`);
      label.value = m.label ?? '';
      label.addEventListener('input', () => (m.label = label.value));
      const input = row.querySelector('input[type=number]');
      input.setAttribute('aria-label', `Dimension ${m.letter} en mm`);
      input.addEventListener('input', () => markers.setValue(m.id, input.value.trim()));
      input.addEventListener('change', () => {
        markers.setValue(m.id, input.value.trim());
        input.value = m.value;
      });
      row.querySelector('.del').addEventListener('click', () => markers.remove(m.id));
    }
    row.querySelector('small').textContent = m.key === current ? viewLabel(m.key) : `${viewLabel(m.key)} · autre vue`;
    row.classList.toggle('off', m.key !== current);
    return row;
  });
  list.replaceChildren(...rows);
  $('#cotes-empty').hidden = mine.length > 0;
  $('#cotes-clear').hidden = mine.length === 0;
}

// Valeur actuelle d'une mesure détaillée du présentoir.
const currentValue = (key) => Math.round(displayLayout(state)[key]);

// Applique un jeu de mesures au présentoir. Bord avant et pattes ne dépassent pas la hauteur du dos.
function applyDisplay(d) {
  d.frontH = Math.min(d.frontH, d.backH);
  d.glue = Math.min(d.glue, d.backH);
  Object.keys(d).forEach((k) => (d[k] = Math.round(d[k])));
  refresh({ display: d, width: d.W, depth: d.D, height: d.backH + d.headerH });
}

// Applique une mesure détaillée du présentoir (fronton, dos, bord avant, pattes).
function applyMeasure(key, raw) {
  const [min, max] = LIMITS[key];
  const value = MathUtils.clamp(Math.round(raw), min, max);
  if (!Number.isFinite(value)) return;
  const { W, D, backH, headerH, frontH, glue, headerW } = displayLayout(state);
  applyDisplay({ W, D, backH, headerH, frontH, glue, headerW, [key]: value });
  syncSliders();
}

// ---------- Détail du présentoir (panneau) ----------
const detailInputs = {};
DETAILS.forEach(([key, label]) => {
  const [min, max] = LIMITS[key];
  const row = document.createElement('div');
  row.className = 'dim-row detail-row';
  row.innerHTML = `<label for="d-${key}">${label}</label><span></span>
    <div class="num"><input type="number" id="d-${key}" min="${min}" max="${max}" step="1" /><span>mm</span></div>`;
  const input = row.querySelector('input');
  detailInputs[key] = input;
  input.addEventListener('input', () => {
    const v = Number(input.value);
    if (input.value !== '' && v >= min && v <= max) applyMeasure(key, v);
  });
  input.addEventListener('change', () => {
    applyMeasure(key, Number(input.value) || min);
    input.value = currentValue(key);
  });
  $('#detail-list').append(row);
});

function syncDetails() {
  if (!isDisplay()) return;
  DETAILS.forEach(([key]) => {
    const input = detailInputs[key];
    if (document.activeElement !== input) input.value = currentValue(key);
  });
}

function syncSliders() {
  ['width', 'depth', 'height'].forEach((k) => $$(`[data-dim="${k}"]`).forEach((el) => (el.value = state[k])));
}

$('#cotes-clear').addEventListener('click', () => myMarkers().forEach((m) => markers.remove(m.id)));

$('#annotate').addEventListener('click', (e) => {
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', String(on));
  markers.setEnabled(on);
  $('.viewport').classList.toggle('annotate', on);
  $('#vp-hint').textContent = on
    ? 'Cliquez pour placer une lettre · Glissez pour tourner'
    : 'Glissez pour tourner · Molette pour zoomer';
});
$('.viewport').classList.add('annotate');

// ---------- Dimensions ----------
$$('[data-dim]').forEach((input) => {
  input.value = state[input.dataset.dim];
  const apply = (commit) => {
    const key = input.dataset.dim;
    let v = Number(input.value);
    if (!Number.isFinite(v)) return;
    const min = Number(input.min);
    const max = Number(input.max);
    if (commit) v = MathUtils.clamp(Math.round(v), min, max);
    else if (v < min || v > max) return; // saisie en cours dans le champ numérique
    $$(`[data-dim="${key}"]`).forEach((el) => el !== input && (el.value = v));
    if (commit) input.value = v;
    if (isDisplay() && state.display) {
      // Cotes précises en place : on ajuste les panneaux concernés.
      const d = { ...state.display };
      if (key === 'width') {
        if (d.headerW === d.W) d.headerW = v;
        d.W = v;
      } else if (key === 'depth') d.D = v;
      else {
        // Hauteur totale = dos + fronton : on garde leurs proportions.
        d.backH = Math.round((d.backH * v) / (d.backH + d.headerH));
        d.headerH = v - d.backH;
      }
      applyDisplay(d);
    } else refresh({ [key]: v });
  };
  input.addEventListener('input', () => apply(input.type === 'range'));
  input.addEventListener('change', () => apply(true));
});

// ---------- Type d'emballage ----------
function setType(type) {
  stage.holdView(false); // une caméra figée par l'emballage précédent ne doit pas le rester
  if (!TYPES[type]) type = 'boite-pliante';
  const def = TYPES[type];
  const display = type === 'presentoir';
  $$('[data-type]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === type)));
  $('#view-group').hidden = !display;
  // Boîte, sac, coffret : « Mesures internes » A, B, H (comme sur le patron 2D).
  $('#dims-title').textContent = dimsTitle(type);
  const dimLabels = mainDims(type).map(([, l, c, label]) => `<span class="dimtag ${c}">${l}</span>${label}`);
  $('#detail-group').hidden = !display;
  $$('#dims-group .dim-row label').forEach((l, i) => (l.innerHTML = dimLabels[i]));
  $('#cotes-title').textContent = 'Précisions';
  $('#cotes-note').textContent = display
    ? "Les mesures se règlent ci-dessus, ou en cliquant sur le présentoir ou sur ses cotes A, B, H en vue dépliée. Pour toute autre information (emplacement d'un visuel, encoche…), cliquez sur le présentoir puis « Autre précision » : une lettre apparaît à cet endroit."
    : "Les mesures A, B, H se règlent ci-dessus, ou en cliquant sur le patron 2D. Pour toute autre dimension (languette, fenêtre, emplacement du logo…), cliquez sur l'emballage puis « Autre précision » : une lettre apparaît à cet endroit.";
  $('#vp-hint').textContent = 'Cliquez pour préciser une dimension · Glissez pour tourner';
  closePick();
  // Libellés d'emplacement propres au type.
  [...$('#placement').options].forEach((o) => (o.textContent = def.placements[o.value]));
  // Dimensions par défaut du type.
  Object.entries(def.dims).forEach(([key, v]) => $$(`[data-dim="${key}"]`).forEach((el) => (el.value = v)));
  refresh({ type, ...def.dims, display: null });
  if (def.finish && state.finish !== def.finish) $(`[data-finish="${def.finish}"]`)?.click(); // ex. kraft pour la boîte tube
  stage.setPreset(isFlatView() ? flatName() : homeName());
  const url = new URL(location.href);
  url.searchParams.set('type', type);
  history.replaceState(null, '', url);
  // Lien retour : vers la catégorie du modèle (ex. « ← Présentoirs »).
  const cat = categoryOf(type);
  const back = $('#back-link');
  back.href = cat ? categoryUrl(cat) : './';
  back.textContent = `← ${cat ? cat.title : 'Accueil'}`;
}
$$('[data-type]').forEach((b) => b.addEventListener('click', () => setType(b.dataset.type)));

// ---------- Animation de pliage (boîte, sac, coffret : 3D ↔ 2D ; présentoir : voir monté) ----------
let folding = false;
// Plie ou déplie en `duration` ms : fold(t) reçoit l'avancement (0 → 1), done() s'exécute à la fin.
// Pause / reprise du pliage : bouton « Pause » (visible pendant l'animation) ou barre d'espace. En pause, la vue reste libre.
let paused = false;
const pauseFold = $('#pause-fold');
function togglePause() {
  if (!folding) return;
  paused = !paused;
  pauseFold.textContent = paused ? '▶ Reprendre' : '⏸ Pause';
  pauseFold.setAttribute('aria-pressed', String(paused));
}
pauseFold.addEventListener('click', togglePause);
document.addEventListener('keydown', (ev) => {
  if (ev.code !== 'Space' || !folding || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(document.activeElement?.tagName ?? '')) return;
  ev.preventDefault();
  togglePause();
});
// Curseur 3D ↔ 2D : p = 0 (boîte montée) … 1 (patron à plat) ; il suit le pliage en direct
const seg = $('.vp-seg');
function setKnob(p) {
  seg.style.setProperty('--p', String(p));
  seg.dataset.mode = p >= 0.5 ? '2d' : '3d';
}
let foldId = 0;
// anim : animation en cours (pour que le curseur puisse la mettre en pause et la faire avancer ou reculer à la main, en synchronisme)
let anim = null;
function animateFold(duration, fold, done, to2d = false) {
  const myId = ++foldId;
  box.group.userData.animating = true; // pendant l'animation, aucun trait (même sur le patron à plat de départ)
  folding = true;
  paused = false;
  pauseFold.textContent = '⏸ Pause';
  pauseFold.setAttribute('aria-pressed', 'false');
  pauseFold.disabled = false;
  markers.setVisible(false);
  markers.setEnabled(false);
  let elapsed = 0;
  let last = null;
  anim = { duration, fold, to2d, setT: (t) => (elapsed = t * duration) };
  requestAnimationFrame(function step(now) {
    if (myId !== foldId) return; // animation interrompue (clic sur 3D / 2D)
    if (last !== null && !paused) elapsed += now - last;
    last = now;
    const t = Math.min(1, elapsed / duration);
    if (!paused) fold(t);
    if (t < 1) return requestAnimationFrame(step);
    box.group.userData.animating = false;
    done();
    markers.setVisible(true);
    markers.setEnabled($('#annotate').getAttribute('aria-pressed') === 'true');
    pauseFold.disabled = true;
    pauseFold.textContent = '⏸ Pause';
    pauseFold.setAttribute('aria-pressed', 'false');
    folding = false;
    anim = null;
  });
}

// Clic sur « 3D » / « 2D » : affiche tout de suite la vue finale (boîte montée) ou la vue de départ (patron à plat), sans animation
function jumpView(to2d) {
  if (isDisplay() || NO_2D(state.type)) return;
  stage.holdView(false);
  foldId++;
  folding = false;
  paused = false;
  pauseFold.disabled = true;
  pauseFold.textContent = '⏸ Pause';
  pauseFold.setAttribute('aria-pressed', 'false');
  markers.setVisible(true);
  markers.setEnabled($('#annotate').getAttribute('aria-pressed') === 'true');
  box.group.userData.animating = false;
  box.setFold(to2d ? 0 : 1);
  refresh({ view2d: to2d });
  stage.focus(box.sceneHeight());
  stage.setPreset(to2d ? flatName() : homeName());
  stage.controls.autoRotate = false;
}
function setView(to2d) {
  if (folding || isDisplay() || NO_2D(state.type) || !!state.view2d === to2d) return;
  const duration = { 'coffret-arrachage': 9000, 'etui-accroche-fenetre': 10000, 'coffret-plateau-fenetre': 10000, 'coffret-cube': 10000, 'coffret-boule': 10000, 'coffret-biseau': 10000, 'boite-pivotante': 10000, 'coffret-postal-securise': 10000, 'coffret-fenetre-anses': 10000, 'coffret-cale': 10000, 'coffret-anses': 10000, 'coffret-6-cases': 10000, 'coffret-vin': 10000, 'boite-coussin': 8000, 'coffret-tiroir-long': 4000, 'coffret-rentrant': 12000, 'presentoir-trous': 5000, 'boite-couvercle': 11000, 'boite-tube': 9000, 'boite-cintree': 9000, 'boite-pignon': 12000, 'boite-poignee': 6500, 'boite-suspendue': 12000, 'boite-haute': 7000, 'boite-articulee': 9000, 'boite-fenetre': 12000, 'panier-cloisons': 8000, 'porte-gobelets': 8000, 'presentoir-ouvert': 8000, 'bac-echancre': 10000, 'boite-biscuits-fenetre': 8000, 'coffret-livre': 8000, 'boite-insertion-etroite': 8000, 'boite-popcorn': 8000, 'boite-cadeau-fenetre': 8000, 'caisse-carton-carree': 8000, 'caisse-transport': 8000, 'coffret-rigide-rabat': 8000, 'boite-presentoir-emballage': 8000, 'boite-pizza': 8000, 'presentoir-efco': 12000, 'boite-gateau-fenetre': 10000, 'boite-presentoir-etui': 8000, 'boite-cadeau-couvercle': 10000, 'boite-biais': 8000, 'boite-tissu': 8000, 'boite-double-couche': 8000, 'boite-hexagonale': 5000, 'presentoir-etages': 5000, 'coffret-couvercle': 8000, 'boite-evasee': 8000, 'boite-pignon-fenetre': 12000, 'coffret-bijoux': 12000, 'boite-rabats': 12000, 'plateau-repas': 10000, 'boite-jeu': 14000, 'boite-tiroir': 8000, 'boite-biscuits': 8000, 'tiroir-fourreau': 12000, 'boite-patisserie': 8000, 'boite-cadeau': 8000, 'caisse-carree': 8000, 'presentoir-retail': 8000, 'boite-poignee-carree': 8000, 'boite-gateau': 8000, 'boite-carree': 8000, 'boite-burger': 8000, 'boite-essence': 8000, 'boite-rabat': 8000, 'boite-chaussures': 8000, 'boite-postale': 8000, 'porte-bouteilles': 8000, 'presentoir-cloison': 8000, 'presentoir-dossier': 8000, 'bac-dossier': 8000, 'bac-pente': 8000, 'plateau-alveoles': 8000 }[state.type] ?? 1600; // 5 plis à enchaîner : plus lent
  // La caméra suit le pliage (même courbe) et reste braquée sur le centre de l'emballage : il se transforme en place.
  if (state.type === 'plateau-alveoles') stage.setPreset(to2d ? 'home' : 'top'); // départ toujours de face, même si la vue a été tournée à la souris
  if (state.type === 'coffret-bijoux') {
    // coffret à bijoux : toujours la même vue de face (même si la vue tournait toute seule ou à la souris) ; la direction ne change plus pendant le pliage, seul le cadrage suit la taille de l'emballage
    stage.setPreset(homeName());
  }
  // Présentoir à alvéoles : le patron ne se retourne pas ; la caméra passe tout de suite de face (la face avant à échancrure reste
  // visible pendant tout le pliage, on ne voit jamais le dessous), puis rejoint la vue finale une fois le plateau monté.
  const fly = state.type === 'plateau-alveoles'
    ? stage.beginPath(to2d ? [[0, 'home'], [0.12, 'front'], [0.85, 'front'], [1, 'top']] : [[0, 'top'], [0.15, 'front'], [0.88, 'front'], [1, 'home']], 0.2)
    : STATIC_CAM(state.type) || DIR_LOCK(state.type)
      ? () => {} // la caméra ne tourne pas (beginFly la déplacerait dès la première image)
      : stage.beginFly(to2d ? flatName() : homeName());
  // La rotation automatique est suspendue pendant le pliage (sinon la vue tourne et on voit l'arrière du présentoir) ; rétablie ensuite.
  const wasRotating = $('#auto-rotate').getAttribute('aria-pressed') === 'true';
  stage.controls.autoRotate = false;
  if (STILL_VIEW.includes(state.type) || FIXED_CAM(state.type) || STATIC_CAM(state.type) || DIR_LOCK(state.type) || PURE_CAM(state.type)) stage.holdView(true); // (tiroir à fourreau : la caméra ne bouge pas du tout, seul le pliage s'anime) cadrage figé pendant le pliage : l'image ne bouge pas
  // boîte pignon : pendant le pliage / dépliage la caméra pivote de 15° vers la gauche puis revient (0 au début et à la fin)
  // Le trajet de la caméra est une fonction de l'avancement du pliage p (0 = à plat, de face ; 1 = monté, de trois quarts) : le dépliage rejoue exactement le pliage à l'envers.
  let camAt = null;
  if (STILL_VIEW.includes(state.type) || FIXED_CAM(state.type) || DIR_LOCK(state.type) || PURE_CAM(state.type) || ORBIT(state.type)) {
    const cam = stage.camera;
    const tg = stage.controls.target;
    const keep = cam.position.clone();
    const keepFold = to2d ? 1 : 0;
    // les deux cadrages de repos (patron à plat / boîte montée) : le trajet de la caméra est une fonction de p seulement, donc le dépliage est le pliage à l'envers
    box.setFold(0);
    const flatNm = flatName(); // règle aussi l’échelle de cadrage du patron à plat (plus grand que la boîte montée)
    const m0 = stage.measureFit();
    stage.beginFly(flatNm)(1);
    const da = cam.position.clone().sub(tg.clone().set(0, box.sceneHeight() / 2, 0)).normalize(); // direction de repos : vue prédéfinie vue depuis le centre de cadrage (comme jumpView)
    box.setFold(1);
    const homeNm = homeName();
    const m1 = stage.measureFit();
    stage.beginFly(homeNm)(1);
    const db = cam.position.clone().sub(tg.clone().set(0, box.sceneHeight() / 2, 0)).normalize();
    // cadrage de la boîte cadeau : fonction de l'avancement seul (le dépliage est le pliage à l'envers). Pour chaque avancement, étendue écran (vue finale) de toutes les formes dans une fenêtre de ±10 % autour : le cadrage suit lentement, sans à-coup, et l'emballage reste grand dans l'image
    const sf = STATIC_FRAME(state.type) ? (() => {
      const V = tg.constructor;
      const rt = new V(0, 1, 0).cross(db).normalize();
      const up = db.clone().cross(rt).normalize();
      const N = 40;
      const E = [];
      const v = new V();
      for (let i = 0; i <= N; i++) {
        box.setFold(i / N);
        box.group.updateMatrixWorld(true);
        const e = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
        box.group.traverseVisible((o) => {
          const pos = o.isMesh && o.geometry && o.geometry.attributes.position;
          if (!pos) return;
          for (let n = 0; n < pos.count; n++) {
            v.fromBufferAttribute(pos, n).applyMatrix4(o.matrixWorld);
            const r = v.dot(rt), u = v.dot(up), w = v.dot(db);
            if (r < e[0]) e[0] = r; if (r > e[1]) e[1] = r; if (u < e[2]) e[2] = u; if (u > e[3]) e[3] = u; if (w < e[4]) e[4] = w; if (w > e[5]) e[5] = w;
          }
        });
        E.push(e);
      }
      const th = Math.tan((cam.fov * Math.PI) / 360);
      let tbl = E.map((_, i) => {
        const e = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
        for (let j = Math.max(0, i - 4); j <= Math.min(N, i + 4); j++) E[j].forEach((x, k) => { e[k] = k % 2 ? Math.max(e[k], x) : Math.min(e[k], x); });
        return e;
      });
      for (let pass = 0; pass < 2; pass++) tbl = tbl.map((e, i) => e.map((x, k) => (tbl[Math.max(0, i - 1)][k] + 2 * x + tbl[Math.min(N, i + 1)][k]) / 4));
      return { rt, up, th, tbl, N };
    })() : null;
    box.setFold(keepFold);
    cam.position.copy(keep);
    camAt = ORBIT(state.type) ? (p) => { const [a, w] = state.type === 'coffret-arrachage' ? [0, 0.1] : [0.72, 0.26]; const u = Math.min(1, Math.max(0, (p - a) / w)); const k = u * u * u * (u * (6 * u - 15) + 10); const c = tg.copy(m0.c).lerp(m1.c, k); cam.position.copy(da).lerp(db, k).normalize().multiplyScalar(m0.d + (m1.d - m0.d) * k).add(c); } : ZOOM_LOCK(state.type) ? (p) => { const u = Math.min(1, p / 0.2); const zk = state.type === 'boite-double-couche' ? 0.58 : 1; const zs = Math.min(1, p / 0.04); const dd = m0.d * (1 - (1 - zk) * zs * zs * (3 - 2 * zs)); /* cadrage plus serré, atteint avant le premier pli (p = 0,04) puis constant : des pièces peuvent sortir un instant de l'image */ cam.position.copy(da).lerp(db, u * u * u * (u * (6 * u - 15) + 10)).normalize().multiplyScalar(dd).add(m0.c); tg.copy(m0.c); } : sf ? (p) => {
      const x = Math.min(sf.N - 1e-6, Math.max(0, p * sf.N));
      const i = Math.floor(x), t = x - i;
      const e = sf.tbl[i].map((a, k) => a + (sf.tbl[i + 1][k] - a) * t);
      const c = sf.rt.clone().multiplyScalar((e[0] + e[1]) / 2).add(sf.up.clone().multiplyScalar((e[2] + e[3]) / 2)).add(db.clone().multiplyScalar((e[4] + e[5]) / 2));
      let d = Math.max((e[3] - e[2]) / 2 / sf.th, (e[1] - e[0]) / 2 / (sf.th * cam.aspect)) * 1.08 + (e[5] - e[4]) / 4;
      const sm = (a, b, u) => { const y = Math.min(1, Math.max(0, (u - a) / (b - a))); return y * y * (3 - 2 * y); };
      const s0 = sm(0, 0.12, p), s1 = sm(0.9, 1, p); // aux deux bouts : exactement le cadrage de repos (pas de saut)
      c.copy(m0.c.clone().lerp(c, s0)).lerp(m1.c, s1);
      d = (m0.d + (d - m0.d) * s0) * (1 - s1) + m1.d * s1;
      const u = Math.min(1, p / 0.2);
      cam.position.copy(da).lerp(db, u * u * u * (u * (6 * u - 15) + 10)).normalize().multiplyScalar(d).add(c);
      tg.copy(c);
    } : PURE_CAM(state.type) ? (p) => { const m = stage.measureFit(); cam.position.copy(da).lerp(db, ease(p)).normalize().multiplyScalar(m.d).add(m.c); tg.copy(m.c); } : FIXED_CAM(state.type) ? (p) => { const s = p * p * (3 - 2 * p); const u = Math.min(1, p / 0.2); cam.position.copy(da).lerp(db, u * u * u * (u * (6 * u - 15) + 10)).normalize().multiplyScalar(m0.d + (m1.d - m0.d) * s).add(tg.copy(m0.c).lerp(m1.c, s)); } : (p) => { // patron à plat de dessus (bien droit) ; la caméra rejoint la vue finale sur le premier cinquième du pliage, puis la direction ne bouge plus
      const s = p * p * (3 - 2 * p);
      const u = Math.min(1, p / 0.3); // la caméra passe du patron de face à la vue de trois quarts en douceur, sur le premier tiers du pliage (aucun à-coup)
      const c = tg.copy(m0.c).lerp(m1.c, s);
      cam.position.copy(da).lerp(db, u * u * u * (u * (6 * u - 15) + 10)).normalize().multiplyScalar(m0.d + (m1.d - m0.d) * s).add(c);
    };
  }
  // Boîte à couvercle articulé : les 3 dernières secondes, une fois montée, le couvercle s'ouvre puis se referme (comme dans la vidéo de référence) ; le dépliage rejoue tout à l'envers.
  const OPEN_MS = state.type === 'boite-articulee' ? 3000 : 0;
  const total = duration + OPEN_MS;
  const sm = (a, b, u) => {
    const x = Math.min(1, Math.max(0, (u - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  animateFold(
    total,
    (T) => {
      const tt = to2d ? 1 - T : T; // temps « vers l'avant » : 0 = à plat, 1 = montée et couvercle refermé
      const f = Math.min(1, (tt * total) / duration); // avancement du pliage
      if (OPEN_MS) {
        const u = Math.max(0, (tt * total - duration) / OPEN_MS);
        box.state.open = 0.88 * (sm(0.17, 0.62, u) - sm(0.62, 1, u)); // ouvre en ≈1,35 s (≈58°), se referme en ≈1,15 s
      }
      box.setFold(f);
      setKnob(1 - f);
      stage.focus(box.sceneHeight());
      camAt?.(f);
      if (!stage.isHeld()) fly(state.type === 'plateau-alveoles' ? T : ease(T));
    },
    () => {
      if (OPEN_MS) box.state.open = 0;
      const still = STILL_VIEW.includes(state.type) || FIXED_CAM(state.type) || DIR_LOCK(state.type) || PURE_CAM(state.type) || ORBIT(state.type);
      const camStatic = STATIC_CAM(state.type); // la caméra reste exactement où elle est
      if (!still && !camStatic) stage.holdView(false); // boîtes à caméra figée : la caméra reste figée pendant refresh() (qui recadre), elle n'est libérée qu'ensuite (sinon saut de la caméra à la fin)
      box.setFold(to2d ? 0 : 1); // animation terminée : les traits de la vue à plat réapparaissent
      refresh({ view2d: to2d });
      if (still) stage.beginFly(to2d ? flatName() : homeName()); // la caméra est déjà au cadrage de repos : on retient seulement le nom de la vue (pas de saut)
      else if (!camStatic && !DIR_LOCK(state.type)) stage.setPreset(to2d ? flatName() : homeName());
      stage.controls.autoRotate = wasRotating && !to2d;
      if (still && !ZOOM_LOCK(state.type)) stage.holdView(false); // boîte à insertion oblique : le cadrage reste exactement où il est (aucun zoom en fin de pliage)
    },
    to2d
  );
}
$$('[data-view]').forEach((b) => b.addEventListener('click', () => jumpView(b.dataset.view === '2d')));
// Curseur : un clic lance l'animation (ou la met en pause / la reprend en cours de route) ; on peut aussi le faire glisser à la main
const track = $('#view-slider');
let drag = null;
track.addEventListener('pointerdown', (ev) => {
  if (isDisplay()) return;
  const r = track.getBoundingClientRect();
  // pendant l'animation : un clic met en pause / reprend, un glissement la met en pause et fait avancer ou reculer le pliage en synchronisme
  drag = { x0: ev.clientX, left: r.left, w: r.width - 14, origin: state.view2d ? 1 : 0, moved: false, fly: null, live: folding && !!anim };
  try { track.setPointerCapture(ev.pointerId); } catch { /* pointeur déjà relâché */ }
});
track.addEventListener('pointermove', (ev) => {
  if (!drag) return;
  if (!drag.moved && Math.abs(ev.clientX - drag.x0) < 4) return;
  if (drag.live) {
    drag.moved = true;
    stage.holdView(true); // la caméra ne bouge pas pendant qu'on fait glisser le curseur
    if (!paused) togglePause();
    const p = Math.min(1, Math.max(0, (ev.clientX - drag.left - 7) / drag.w));
    const t = anim.to2d ? p : 1 - p;
    anim.setT(t);
    anim.fold(t);
    return;
  }
  if (!drag.moved) {
    drag.moved = true;
    stage.controls.autoRotate = false;
    stage.holdView(true); // la caméra ne bouge pas pendant qu'on fait glisser le curseur
  }
  const p = Math.min(1, Math.max(0, (ev.clientX - drag.left - 7) / drag.w));
  drag.p = p;
  box.setFold(1 - p);
  setKnob(p);
});
track.addEventListener('pointerup', () => {
  if (!drag) return;
  const d = drag;
  drag = null;
  stage.holdView(false);
  if (d.live) return d.moved ? undefined : togglePause();
  if (!d.moved) return setView(!state.view2d);
  const to2d = d.p >= 0.5;
  box.group.userData.animating = false;
  box.setFold(to2d ? 0 : 1);
  refresh({ view2d: to2d });
  stage.setPreset(to2d ? flatName() : homeName());
});

function zoomBy(f) {
  const c = stage.controls;
  const d = stage.camera.position.clone().sub(c.target);
  const len = Math.min(c.maxDistance, Math.max(c.minDistance, d.length() * f));
  stage.camera.position.copy(c.target).add(d.setLength(len));
  c.update();
}
$('#zoom-in').addEventListener('click', () => zoomBy(0.8));
$('#zoom-out').addEventListener('click', () => zoomBy(1.25));

$$('[data-flat]').forEach((b) => b.addEventListener('click', () => applyFlat(b.dataset.flat === 'yes')));

function showMounted() {
  if (folding || !isDisplay() || !state.flat) return;
  const duration = 2000;
  const fly = stage.beginFly('home');
  animateFold(
    duration,
    (t) => {
      box.setFold(ease(t));
      stage.focus(box.sceneHeight());
      fly(ease(t));
    },
    () => {
      applyFlat(false);
      toast('Voici votre présentoir monté, à vos dimensions');
    }
  );
}
$$('.see-mounted').forEach((b) => b.addEventListener('click', showMounted));
$('#see-flat').addEventListener('click', () => applyFlat(true));


// ---------- Couleur ----------
const swatches = $('#swatches');
COLORS.forEach(([hex, name]) => {
  const b = document.createElement('button');
  b.className = 'swatch';
  b.style.background = hex;
  b.title = name;
  b.setAttribute('aria-label', name);
  b.dataset.color = hex;
  b.addEventListener('click', () => setColor(hex));
  swatches.append(b);
});
const custom = document.createElement('label');
custom.className = 'swatch swatch-custom';
custom.title = 'Couleur personnalisée';
custom.innerHTML = '<input type="color" aria-label="Couleur personnalisée" />';
custom.querySelector('input').addEventListener('input', (e) => setColor(e.target.value));
swatches.append(custom);

function setColor(hex) {
  $$('.swatch').forEach((s) => s.setAttribute('aria-pressed', String(s.dataset.color === hex)));
  if (!COLORS.some(([c]) => c === hex)) custom.setAttribute('aria-pressed', 'true');
  refresh({ color: hex });
}

// ---------- Finition ----------
$$('[data-finish]').forEach((b) =>
  b.addEventListener('click', () => {
    $$('[data-finish]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const kraft = b.dataset.finish === 'kraft';
    swatches.classList.toggle('disabled', kraft);
    $('#kraft-note').hidden = !kraft;
    refresh({ finish: b.dataset.finish });
  })
);

// ---------- Logo ----------
const logoInput = $('#logo-input');
const drop = $('#drop');

function loadLogo(file) {
  if (!file || !file.type.startsWith('image/')) return toast('Format non pris en charge : choisissez une image.');
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      $('#logo-thumb').src = reader.result;
      $('#logo-name').textContent = file.name;
      $('#logo-file').classList.add('on');
      drop.hidden = true;
      refresh({ logo: img, logoName: file.name });
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}
logoInput.addEventListener('change', () => loadLogo(logoInput.files[0]));
['dragenter', 'dragover'].forEach((ev) =>
  drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('drag'); })
);
['dragleave', 'drop'].forEach((ev) =>
  drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('drag'); })
);
drop.addEventListener('drop', (e) => loadLogo(e.dataTransfer.files[0]));
$('#logo-remove').addEventListener('click', () => {
  logoInput.value = '';
  $('#logo-file').classList.remove('on');
  drop.hidden = false;
  refresh({ logo: null, logoName: '' });
});

const logoScale = $('#logo-scale');
logoScale.value = state.logoScale;
logoScale.addEventListener('input', () => refresh({ logoScale: Number(logoScale.value) }));
$('#text-input').addEventListener('input', (e) => refresh({ text: e.target.value }));
$('#placement').addEventListener('change', (e) => refresh({ placement: e.target.value }));

// ---------- Vue ----------
$('#reset-view').addEventListener('click', () => stage.resetView());
$('#auto-rotate').addEventListener('click', (e) => {
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', String(on));
  stage.controls.autoRotate = on;
});

// ---------- Téléchargement ----------
function download() {
  const url = stage.snapshot({ scale: 3, transparent: $('#transparent').checked });
  const a = document.createElement('a');
  a.href = url;
  a.download = `maquette-${state.type}-${state.width}x${state.depth}x${state.height}mm.png`;
  a.click();
  toast('Maquette téléchargée ✓');
}
$$('[data-action="download"]').forEach((b) => b.addEventListener('click', download));

// ---------- Devis ----------
const dialog = $('#quote');

function summary() {
  const def = TYPES[state.type];
  const flat = box.flatSize();
  const extra = isDisplay() ? displayDetails() : flat ? [['Format à plat', `${flat.w} × ${flat.l} mm`]] : [];
  const cotes = myMarkers().map((m) => [
    `Précision ${m.letter} – ${m.label?.trim() || 'sans description'} (${viewLabel(m.key)})`,
    m.value ? `${m.value} mm` : '—',
  ]);
  return [
    ['Type', def.label],
    [dimsTitle(state.type), `A ${state.width} × B ${state.depth} × H ${state.height} mm`],
    ...extra,
    ['Finition', FINISH_LABELS[state.finish]],
    ['Couleur', state.finish === 'kraft' ? 'Kraft naturel' : state.color.toUpperCase()],
    ['Logo', state.logoName || 'Aucun'],
    ['Texte', state.text.trim() || 'Aucun'],
    ['Emplacement', def.placements[state.placement]],
    ...cotes,
  ];
}

function openQuote() {
  $('#recap-img').src = stage.snapshot({ scale: 1, maxWidth: 600 });
  fillList($('#recap-list'), summary());
  $('#quote-fields').hidden = false;
  $('#quote-success').hidden = true;
  dialog.showModal();
}
$$('[data-action="quote"]').forEach((b) => b.addEventListener('click', openQuote));
$('#quote-close').addEventListener('click', () => dialog.close());
$('#quote-done').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

$('#quote-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  const request = {
    ...data,
    maquette: Object.fromEntries(summary()),
    image: $('#recap-img').src,
    date: new Date().toISOString(),
  };
  // À brancher : envoi réel (e-mail, service de formulaires ou serveur).
  console.info('Demande de devis prête à être envoyée :', { ...request, image: '[image PNG]' });
  $('#quote-fields').hidden = true;
  $('#quote-success').hidden = false;
  e.target.reset();
});

// ---------- Utilitaires ----------
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

// ---------- Démarrage ----------
setColor(DEFAULT_STATE.color);
setType(new URLSearchParams(location.search).get('type') || DEFAULT_STATE.type);
document.fonts?.ready.then(() => refresh());
if (new URLSearchParams(location.search).has('debug')) import('./debug.js').then((m) => m.installDebug({ box, stage })); // outil de vérification : voir src/debug.js
if (location.hash === '#devis') setTimeout(openQuote, 400);
