# PackStudio — règles de travail (à lire avant toute modification)

## Collaboration
- Répondre en chinois, court et direct. Dire honnêtement ce qui n'a **pas** été vérifié ou qui n'est qu'une approximation.
- Ne changer **que** ce que l'utilisateur demande. Quand il signale une *catégorie* de défaut (trait parasite, arête sombre, couleur différente…), balayer toute la boîte concernée pour cette catégorie, sans qu'il ait à le répéter.
- Après chaque modification : `git add -A`, commit (message en français, fin : `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`), `git push origin main`.
- Quand l'utilisateur envoie une capture sans texte, c'est qu'un détail visible lui paraît faux : l'identifier, ne pas deviner la boîte (demander si ambigu).
- Une question dont la réponse change le comportement et qui a déjà fait rater deux essais → poser la question (ex. sens de pliage de la languette).

## Schémas numérotés de l'utilisateur (erreur récurrente : la mauvaise pièce modifiée)
- **Fiche de contrôle** : avant de toucher au pliage d'un type, régénérer sa fiche (`node scripts/fold-spec.cjs <CFG_buildXxx> docs/fold-spec/<type>.svg docs/fold-spec/<type>.labels.json` ; le fichier `.labels.json` associe chaque pièce au numéro du schéma de l'utilisateur) et la lui montrer ; une fois qu'il a confirmé ou corrigé les numéros, ne plus rediscuter le mapping. Mettre à jour le `.labels.json` dès qu'il envoie un nouveau schéma.
- Avant toute modification d'un pliage, écrire en tête de réponse : « numéro → pièce (taille, position sur le patron) → sens (vers la face imprimée ou non) → pose finale ». La numérotation change d'un schéma à l'autre : se fier au schéma le plus récent, jamais à un numéro d'un schéma précédent.
- Après la modification, donner la pose finale **mesurée** de cette pièce précise (normale, position monde) et le sens de balayage pendant le pliage.
- Si l'utilisateur répète la même consigne ou dit « rien n'a changé » / « toujours pareil » : ne pas défendre mes mesures. Supposer d'abord que j'ai modifié la mauvaise pièce ou mal lu le numéro, redire laquelle j'avais prise, et vérifier avec lui avant un nouvel essai. Jamais un troisième essai deviné.

## Vérifier avant de dire « c'est fait »
- Ouvrir `http://127.0.0.1:5173/editor.html?type=<slug>&debug=1&t=<0..1>&view=<front|3q|left|right|back|top|crest|corner>` (voir `src/debug.js`).
- Console : `await __dbg.shot(1, "crest")` → UNE grande vignette cadrée automatiquement (à privilégier pour juger un détail) ; `await __dbg.sheet([0,0.2,0.5,0.8,1], "3q")` → planche contact (enchaînement seulement) ; `__dbg.lines()` compte les traits visibles ; `__dbg.parts()` / `__dbg.hide(nom)` pour cacher une pièce ; `__dbg.inside(true/false)` colore en rouge la face intérieure ; `__dbg.reset()` remet tout en état.
- Mesurer avant de supposer : positions monde des pièces (le nom `frontF` / `backF` ne dit rien de leur place après rotation ou miroir).
- Ne pas affirmer qu'un défaut a disparu sans l'avoir regardé au même cadrage que la capture de l'utilisateur.

## Conventions des boîtes « debout » (boîte pignon, boîte à poignée)
- `finish(..., { noLines, noTurn, pin, still })` + noms dans `STILL_VIEW` et `UPRIGHT_SHEETS` (editor.js) : patron debout face caméra, caméra figée pendant l'animation, pas de rotation automatique.
- Pendant le pliage **et** le dépliage (dès la première image) : aucun trait ni cote (`group.userData.animating`). Traits seulement à plat et, éventuellement, sur la boîte terminée (`keepLine` / `paperLine` / `tearDetail` sont les exceptions).
- Le dépliage est le pliage à l'envers : tout est fonction de l'avancement `p`, y compris le trajet de caméra (`camAt` dans `setView`, bornes mesurées avec `stage.measureFit()`).
- Plis du corps vers la caméra (schéma numéroté de l'utilisateur) ; la boîte à poignée est retournée par `content.scale.y = -1`, ne pas inverser les signes de rotation à la main.
- Ces réglages ne concernent que les boîtes listées ; ne pas les propager aux autres sans demande.

## Pièges de rendu déjà rencontrés
- Deux faces qui se rejoignent à angle droit ou deux pans sur le faîte laissent une fente d'un pixel (trait sombre ou pointillé). Remèdes qui ont marché : prolonger légèrement une pièce sous l'autre, rentrer légèrement la pièce voisine, ou un plan de coupe sur la face intérieure qui dépasse (`clippingPlanes`, `renderer.localClippingEnabled`).
- Face intérieure plus sombre qui dépasse sur une crête : la rogner ou donner la même couleur aux deux faces (`sameBothSides`) — mais cela change aussi l'intérieur visible par les fentes.
- Le tampon de profondeur logarithmique est désactivé (il cassait l'antialiasing MSAA : arêtes en pointillés qui scintillent à la rotation) ; `?log=1` le réactive. `polygonOffset` ne sert à rien avec lui. Mesure du scintillement : rendre ~10 images en tournant la caméra de 0,0025 rad et compter les pixels dont la valeur monte puis descend.
- `finish()` installe sur **tous** les traits un test d'occlusion par rayons qui peut cacher un bout de trait à tort : exclure un trait avec un drapeau dans `userData` (voir `tearDetail`). Il remplace aussi `onBeforeRender` des traits.
- Changer `opacity` dans `onBeforeRender` d'un matériau partagé demande `material.uniformsNeedUpdate = true`.
- Un trait à 0,01 de la surface flotte vu de côté : le faire disparaître en vue rasante (voir la bande de déchirure).
- Ne pas ajouter de crochet provisoire dans editor.js (l'ancien script de commit supprimait les lignes `DEBUGTMP`) : utiliser `?debug=1`.

## Agents (`.claude/agents/`)
- `box-qa` : audit en lecture seule d'**un** type de boîte (planches contact, comptage de traits, liste de contrôle) ; rapport court. Un type à la fois (le navigateur intégré est unique : en parallèle les agents se volent les captures). Liste des types : `docs/box-types.txt`.
- `plan-matcher` : rend le patron à plat d'**un** type identique au plan d'origine (coupes, plis, encoches) ; ne met jamais le patron en miroir.
- `self-reflect` : relit les commits récents et le contexte donné pour repérer erreurs répétées, affirmations non vérifiées et effets de bord non signalés ; propose (sans les appliquer) des règles pour ce fichier. Lecture seule.
- `box-fixer` : corrige **un** défaut sur **une** boîte dans un worktree séparé, vérifie, commit sans push ; la session principale fusionne et pousse.
- On ne lance ces agents que sur demande de l'utilisateur. Le serveur de développement (`npm run dev`, port 5173) doit tourner.
- Sortie d'un audit : trier les défauts par gravité, ne corriger qu'avec l'accord de l'utilisateur.

## Orientation du produit fini
- Le mode « patron dressé » (`isStillType`, dielines.js) ne convient qu'aux emballages dont le patron est dressé dans son orientation finale (boîtes hautes, pignon, poignée, tube…). Les emballages posés sur leur plancher (boîtes plates, plateaux, présentoirs, porte-gobelets… : liste `FLAT_REST`) finiraient sur la tranche : ils gardent leur orientation d'origine, avec seulement « aucun trait pendant le pliage » et le rendu contrasté.
- Comparer à l'ancien rendu : ajouter `&nostill=1` à l'URL.
