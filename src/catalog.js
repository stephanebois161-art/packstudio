// Catalogue : catégories principales (page d'accueil) et leurs variantes
// (page categorie.html). Chaque variante ouvre l'éditeur avec son type.
// Pour ajouter une variante : ajoutez une entrée dans `variants`, avec le
// `type` de l'éditeur (voir TYPES dans box.js).

const ICONS = {
  boite: '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 14 98 32v58L60 108 22 90V32z" fill="#fff" stroke="#c9d3ee"/><path d="M60 14 98 32 60 50 22 32z" fill="#eef2fc" stroke="#c9d3ee"/><path d="M60 50v58L22 90V32z" fill="#dfe6f8" stroke="#c9d3ee"/><circle cx="79" cy="66" r="9" fill="#2b5cff"/></svg>',
  sac: '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M44 40c0-12 7-20 16-20s16 8 16 20" fill="none" stroke="#9aa8cc" stroke-width="4"/><path d="M28 38h64l6 72H22z" fill="#fff" stroke="#c9d3ee"/><path d="M92 38l6 72-14-8z" fill="#dfe6f8"/></svg>',
  coffret: '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 30 104 46v36L60 100 16 82V46z" fill="#fff" stroke="#c9d3ee"/><path d="M60 22 106 40v10L60 66 14 50V40z" fill="#eef2fc" stroke="#c9d3ee"/><path d="M60 56v10L14 50V40z" fill="#dfe6f8"/></svg>',
  presentoir: '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M30 14h60v48H30z" fill="#fff" stroke="#c9d3ee"/><path d="M30 62h60l12 34H18z" fill="#eef2fc" stroke="#c9d3ee"/><path d="M18 96h84v12H18z" fill="#fff" stroke="#c9d3ee"/><path d="M30 62 18 96v12" fill="none" stroke="#c9d3ee"/><circle cx="60" cy="38" r="9" fill="#2b5cff"/></svg>',
  presentoirTrous: '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M34 12h52v46H34z" fill="#dfe6f8" stroke="#c9d3ee"/><path d="M34 58h52l14 30H20z" fill="#fff" stroke="#c9d3ee"/><path d="M20 88h80v16H20z" fill="#eef2fc" stroke="#c9d3ee"/><g fill="#2b5cff"><circle cx="46" cy="68" r="3.2"/><circle cx="60" cy="68" r="3.2"/><circle cx="74" cy="68" r="3.2"/><circle cx="44" cy="76" r="3.2"/><circle cx="60" cy="76" r="3.2"/><circle cx="76" cy="76" r="3.2"/><circle cx="41" cy="84" r="3.2"/><circle cx="60" cy="84" r="3.2"/><circle cx="79" cy="84" r="3.2"/></g></svg>',
};

export const CATEGORIES = [
  {
    id: 'boites',
    title: 'Boîtes pliantes',
    intro: 'Cosmétiques, alimentaire, électronique : la boîte carton à rabats, livrée à plat.',
    icon: ICONS.boite,
    variants: [
      { type: 'boite-pliante', title: 'Boîte à rabats', text: 'Boîte carton classique, rabats rentrants en haut et en bas.', icon: ICONS.boite },
      { type: 'boite-fenetre', title: 'Boîte à fenêtre', text: 'Boîte haute à grande fenêtre sur trois faces, couvercle avec languette dans la fente et fond à rabats en V (modèle 100242).', icon: ICONS.boite },
      { type: 'boite-articulee', title: 'Boîte à couvercle articulé', text: 'Boîte à couvercle oblique articulé sur la face avant, ligne de déchirure perforée, fond à verrouillage (modèle 106016).', icon: ICONS.boite },
      { type: 'boite-haute', title: 'Boîte haute', text: 'Boîte haute à fond automatique, couvercle à languette et rabat à trou rond (modèle 110430).', icon: ICONS.boite },
      { type: 'boite-suspendue', title: 'Boîte à suspendre', text: 'Boîte à couvercle avec languette de suspension à fente européenne, fond à languette (modèle 100027).', icon: ICONS.boite },
      { type: 'boite-poignee', title: 'Boîte à poignée', text: 'Boîte à poignée à rabats fendus et languette de fermeture, fond à verrouillage (modèle 112043).', icon: ICONS.boite },
      { type: 'boite-pignon', title: 'Boîte pignon', text: 'Boîte à toit à deux pans avec ailette de scellage et bande de déchirure (modèle 112044).', icon: ICONS.boite },
      { type: 'boite-cintree', title: 'Boîte cintrée', text: 'Boîte ouverte en haut, faces avant et arrière en arc, fond à dents (modèle 171495).', icon: ICONS.boite },
      { type: 'boite-tube', title: 'Boîte tube', text: 'Boîte tube kraft à couvercle avec languette, rabats latéraux et fond à dents (modèle 102010).', icon: ICONS.boite },
      { type: 'boite-couvercle', title: 'Boîte à couvercle arrondi', text: 'Couvercle arrondi avec encoche pour le pouce et fond à verrouillage automatique.', icon: ICONS.boite },
      { type: 'boite-carree', title: 'Boîte postale carrée ouverte', text: 'Boîte postale carrée ouverte : fond à quatre parois, paroi arrière doublée, couvercle articulé à languette (300 × 300 × 50 mm).', icon: ICONS.boite },
      { type: 'caisse-carree', title: 'Caisse carrée à fond automatique', text: 'Caisse carrée à fond automatique : quatre faces collées, dessus à grand rabat et languette, fond à quatre rabats emboîtés (250 × 250 × 130 mm).', icon: ICONS.boite },
      { type: 'boite-cadeau', title: 'Boîte cadeau haute', text: 'Boîte cadeau haute et étroite : quatre faces collées, dessus à grand rabat et languette, encoche pour le doigt, fond à quatre rabats emboîtés (80 × 80 × 204 mm).', icon: ICONS.boite },
      { type: 'boite-burger', title: 'Boîte hamburger à couvercle', text: 'Boîte à couvercle articulé pour restauration rapide : fond et couvercle à parois et ailettes de coin, languette de verrouillage (95,6 × 103,6 × 65,6 mm).', icon: ICONS.boite },
      { type: 'boite-essence', title: 'Boîte à insertion (tuck)', text: 'Étui en carton à rabats de bout et languette d’insertion, avec cloison intérieure (35,6 × 25,6 × 121,6 mm).', icon: ICONS.boite },
    ],
  },
  {
    id: 'sacs',
    title: 'Sacs',
    intro: 'Sacs papier et kraft à poignées, pour la boutique comme pour l\'événementiel.',
    icon: ICONS.sac,
    variants: [
      { type: 'sac', title: 'Sac à poignées', text: 'Sac papier avec soufflets et poignées, fond renforcé.', icon: ICONS.sac },
    ],
  },
  {
    id: 'coffrets',
    title: 'Coffrets',
    intro: 'Coffrets rigides avec couvercle, pour un déballage premium et mémorable.',
    icon: ICONS.coffret,
    variants: [
      { type: 'coffret', title: 'Coffret à couvercle', text: 'Fond et couvercle séparés, pour un déballage premium.', icon: ICONS.coffret },
      { type: 'boite-poignee-carree', title: 'Coffret à poignée', text: 'Étui à poignée : faces de 302 mm à grand rabat à trou, côtés à pignon fendu, fond à quatre rabats (302 × 152 × 182 mm).', icon: ICONS.coffret },
      { type: 'boite-patisserie', title: 'Boîte pâtisserie à fenêtre', text: 'Boîte pâtisserie à couvercle à fenêtre : plateau à côtés doublés, couvercle articulé avec volet et languette, présentoir surélevé replié dans la boîte (200 × 150 × 51 mm).', icon: ICONS.boite },
      { type: 'tiroir-fourreau', title: 'Tiroir à fourreau', text: 'Coffret tiroir à fourreau : tiroir à parois doublées et ailettes d angle, fourreau à quatre faces dans lequel il coulisse (200,6 × 110,6 × 51 mm).', icon: ICONS.boite },
      { type: 'boite-tiroir', title: 'Boîte tiroir à fourreau', text: 'Boîte tiroir à fourreau : tiroir à parois doublées et ailettes d angle, fourreau à quatre faces dans lequel il coulisse (201,6 × 101,6 × 50,6 mm).', icon: ICONS.boite },
      { type: 'boite-jeu', title: 'Boîte de jeu à couvercle', text: 'Boîte de jeu à couvercle : fond et couvercle à parois doublées, ailerons et rabats d’angle ; le couvercle se retourne sur le fond (361 × 261 × 52 mm).', icon: ICONS.boite },
      { type: 'plateau-repas', title: 'Plateau alimentaire en papier', text: 'Plateau alimentaire en papier : une seule feuille, parois inclinées et oreilles d’angle rabattues contre les côtés (120 × 75 × 35 mm).', icon: ICONS.boite },
      { type: 'boite-rabats', title: 'Boîte à rabats croisés', text: 'Boîte à rabats croisés : quatre parois, deux ailes en S qui se rabattent sur le dessus, rabats à dents devant et derrière (306 × 201 × 61 mm).', icon: ICONS.boite },
      { type: 'coffret-bijoux', title: 'Coffret à bijoux à deux ailes', text: 'Coffret à bijoux de luxe : fond et parois latérales, deux ailes à parois et rabats qui se rabattent sur le dessus et se rejoignent au milieu (130 × 100 × 45 mm utiles).', icon: ICONS.boite },
      { type: 'boite-pignon-fenetre', title: 'Boîte pignon à fenêtre et poignée', text: 'Boîte pignon à fenêtre et poignée : quatre faces collées, fond automatique, épaules et poignée sur les grandes faces, fenêtre arrondie (300 × 150 × 180 mm).', icon: ICONS.boite },
      { type: 'boite-evasee', title: 'Boîte évasée à bord festonné', text: 'Boîte évasée à bord festonné : quatre parois trapézoïdales collées par une patte, fond automatique, grande ouverture (80,6 × 68,6 × 121,1 mm).', icon: ICONS.boite },
      { type: 'coffret-couvercle', title: 'Coffret rigide à couvercle', text: 'Coffret rigide à couvercle : plateau et col en carton gris recouvert de papier, couvercle qui coiffe le col (184 × 104 × 84 mm).', icon: ICONS.boite },
      { type: 'boite-insertion-etroite', title: 'Étui à insertion étroit', text: 'Étui à insertion en carton blanc : quatre faces collées, rabats de bout et languette d’insertion (56,6 × 22,6 × 86,6 mm, modèle 112401).', icon: ICONS.coffret },
      { type: 'boite-popcorn', title: 'Boîte à pop-corn', text: 'Boîte à pop-corn évasée en carton kraft : quatre faces trapézoïdales collées, fond à rabats (64 × 106 mm).', icon: ICONS.coffret },
      { type: 'boite-cadeau-fenetre', title: 'Boîte cadeau haute à fenêtre', text: 'Étui cadeau haut en carton blanc à fenêtre : quatre faces collées, fond et dessus à rabats emboîtés (120 × 60 × 180 mm).', icon: ICONS.coffret },
      { type: 'caisse-carton-carree', title: 'Caisse carton à fond automatique', text: 'Caisse en carton ondulé à fond automatique : quatre faces collées, rabats de dessus et de fond à emboîter (252 × 155 × 258 mm).', icon: ICONS.coffret },
      { type: 'caisse-transport', title: 'Caisse de transport pliante', text: 'Caisse de transport en carton ondulé : quatre faces, rabats croisés et grands rabats de fermeture, livrée à plat (354 × 354 × 208 mm).', icon: ICONS.coffret },
      { type: 'coffret-rigide-rabat', title: 'Coffret rigide à rabat', text: 'Coffret rigide de luxe à couvercle rabattable : plateau, couvercle articulé et parois recouvertes, avec encoches (254 × 200 × 100 mm).', icon: ICONS.coffret },
      { type: 'boite-presentoir-emballage', title: 'Présentoir d’emballage', text: 'Présentoir en carton ondulé : dos haut, flancs inclinés et plateaux à rabats, livré à plat (300 × 200 × 300 mm).', icon: ICONS.coffret },
      { type: 'boite-pizza', title: 'Boîte à pizza', text: 'Boîte à pizza en carton kraft : couvercle et plateau reliés par une charnière, parois à pattes d’angle et languettes de fermeture (215 × 217 × 47 mm).', icon: ICONS.coffret },
      { type: 'presentoir-efco', title: 'Présentoir carton EFCO 0840', text: 'Présentoir en carton ondulé en cinq pièces : deux flancs à étagères, façade, bandeaux et traverses à plier et emboîter (304 × 211 × 805 mm, modèle EFCO 0840).', icon: ICONS.coffret },
      { type: 'boite-gateau-fenetre', title: 'Boîte à gâteau à fenêtre', text: 'Boîte à gâteau haute : plateau carré à quatre parois et couvercle à grande fenêtre qui coiffe l’ensemble (200,6 × 200,6 × 150,3 mm).', icon: ICONS.coffret },
      { type: 'boite-presentoir-etui', title: 'Étui présentoir à grand rabat', text: 'Étui présentoir en carton blanc : quatre faces collées par une patte, fond à rabats emboîtés et très grand rabat arrière à encoche pour le doigt (220 × 105 × 131 mm).', icon: ICONS.coffret },
      { type: 'boite-cadeau-couvercle', title: 'Boîte cadeau à couvercle manchon', text: 'Boîte cadeau cubique : plateau à quatre parois et coins rabattus avec rabat articulé, et couvercle manchon à rabats qui coiffe l’ensemble (100,6 × 100,6 × 100,6 mm).', icon: ICONS.coffret },
      { type: 'boite-biais', title: 'Boîte à insertion oblique', text: 'Étui carré à insertion oblique : quatre faces et une patte en biais à trou rond, rabats de bout et languettes d’insertion (120,6 × 100,6 × 121,1 mm, modèle 110500).', icon: ICONS.coffret },
      { type: 'boite-tissu', title: 'Boîte à mouchoirs à fenêtre ovale', text: 'Boîte à mouchoirs en carton blanc : quatre faces collées par une patte, dessus à ouverture ovale, rabats de bout et grandes languettes d’insertion, deux ergots de verrouillage (120,6 × 50,6 × 201,6 mm).', icon: ICONS.coffret },
      { type: 'boite-double-couche', title: 'Manchon à double paroi', text: 'Manchon plat à double paroi : fond, paroi avant, dessus et paroi arrière, chacun doublé par deux ailes rabattues à plat (200 × 101 × 51 mm).', icon: ICONS.coffret },
      { type: 'boite-hexagonale', title: 'Boîte hexagonale', text: 'Boîte hexagonale en carton blanc : six panneaux et patte de collage, quatre rabats d’angle, fond et couvercle hexagonaux à languette (côté 120,6 × hauteur 160,6 mm, modèle 112700).', icon: ICONS.boite },
      { type: 'boite-biscuits', title: 'Boîte à biscuits à fenêtre', text: 'Étui à biscuits à fenêtre arrondie : quatre faces collées, fond à rabats emboîtés, dessus à grand rabat et languette (120,6 × 60,6 × 161,1 mm).', icon: ICONS.boite },
      { type: 'boite-gateau', title: 'Boîte carrée à couvercle', text: 'Boîte carrée à couvercle indépendant : fond et couvercle à parois doublées et ailettes d’angle (102 × 101 × 25 mm).', icon: ICONS.coffret },
      { type: 'boite-rabat', title: 'Boîte à couvercle rabattable', text: 'Boîte en carton à couvercle rabattable : fond à pattes d’angle et couvercle articulé sur la paroi (305 × 202 × 62 mm).', icon: ICONS.coffret },
      { type: 'boite-chaussures', title: 'Boîte à couvercle (chaussures)', text: 'Boîte en carton avec couvercle indépendant : fond et couvercle à parois et pattes d’angle (302 × 204 × 61 mm).', icon: ICONS.coffret },
      { type: 'boite-postale', title: 'Boîte postale à couvercle', text: 'Coffret d’expédition en carton ondulé : fond, parois, flancs doubles et couvercle à languette.', icon: ICONS.coffret },
    ],
  },
  {
    id: 'presentoirs',
    title: 'Présentoirs',
    intro: 'Présentoirs de comptoir pour mettre vos produits en avant en magasin.',
    icon: ICONS.presentoir,
    variants: [
      { type: 'presentoir', title: 'Présentoir à fronton', text: 'Présentoir de comptoir avec fronton imprimé et bac pour vos produits.', icon: ICONS.presentoir },
      { type: 'presentoir-trous', title: 'Présentoir 12 trous', text: 'Présentoir d\'une seule pièce, avec dos imprimé et plateau percé pour douze produits.', icon: ICONS.presentoirTrous },
      { type: 'plateau-alveoles', title: 'Présentoir à alvéoles', text: 'Plateau de comptoir en carton ondulé avec dos haut, parois doublées et cloisons croisées en 3 × 3 alvéoles (modèle 170310).', icon: ICONS.presentoir },
      { type: 'presentoir-retail', title: 'Présentoir de comptoir à dos haut', text: 'Présentoir ouvert à dos haut doublé, parois latérales en pente à rebord doublé et paroi avant basse (311 × 207,5 × 102 mm).', icon: ICONS.presentoir },
      { type: 'panier-cloisons', title: 'Panier à poignée centrale', text: 'Panier ouvert en carton ondulé : fond et cloisons croisées dans une seule bande, grande cloison centrale à poignée ovale (modèle 120221).', icon: ICONS.presentoir },
      { type: 'porte-gobelets', title: 'Porte-gobelets à poignée', text: 'Porte-gobelets en carton ondulé : dessus à quatre trous, cloison centrale avec poignée, volets formant la cuvette du milieu (modèle 171210).', icon: ICONS.presentoir },
      { type: 'presentoir-ouvert', title: 'Présentoir ouvert à plateau', text: 'Présentoir haut en carton ondulé : dos, côtés et bandeau à arc sous un couvercle à languette, plancher prolongé en plateau à lèvre (modèle 171140).', icon: ICONS.presentoir },
      { type: 'bac-echancre', title: 'Bac ouvert à échancrure', text: 'Bac de comptoir en kraft : quatre parois dont une à échancrure arrondie, fond à quatre rabats rabattus à l’intérieur (modèle 171050).', icon: ICONS.presentoir },
      { type: 'porte-bouteilles', title: 'Porte-bouteilles à poignée', text: 'Porte-bouteilles en carton ondulé : manchon collé, poignée à volet double et fond à quatre rabats (modèle 170050).', icon: ICONS.presentoir },
      { type: 'presentoir-cloison', title: 'Présentoir à cloison centrale', text: 'Présentoir de comptoir en carton ondulé : dos haut, flancs inclinés et cloison centrale à double épaisseur (modèle 170110).', icon: ICONS.presentoir },
      { type: 'presentoir-dossier', title: 'Présentoir tube à dossier haut', text: 'Présentoir tube en carton ondulé : dos haut, flancs inclinés, fond à rabats et deux ailes repliées à l’intérieur (modèle 170180).', icon: ICONS.presentoir },
      { type: 'bac-dossier', title: 'Bac à dossier haut', text: 'Bac de comptoir en carton ondulé : paroi avant échancrée, dossier haut à double pli, flancs à double épaisseur et pattes d’angle (modèle 170311).', icon: ICONS.presentoir },
      { type: 'bac-pente', title: 'Bac ouvert à flancs inclinés', text: 'Bac de comptoir en carton ondulé : flancs inclinés, parois d’extrémité à double épaisseur et pattes d’angle (modèle 171002).', icon: ICONS.presentoir },
      { type: 'presentoir-etages', title: 'Présentoir à trois étages', text: 'Présentoir de comptoir en carton ondulé : manchon à dos haut à double pli, trois liserés avant, deux tablettes soutenues par des goussets et fond à rabats (150 × 100 × 300 mm, modèle 175010).', icon: ICONS.presentoir },
    ],
  },
];

export const categoryOf = (type) => CATEGORIES.find((c) => c.variants.some((v) => v.type === type));

export const categoryUrl = (cat) => `categorie.html?cat=${cat.id}`;
