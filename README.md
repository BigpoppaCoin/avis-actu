# Se faire son propre avis sur l’actu — version 5.3.1 (rubrique hebdomadaire + mini-app Telegram)

Page web gratuite, en français, qui aide chacun à **vérifier une info par soi-même**.
Elle ne dit jamais quoi penser, ne vise aucun parti, aucun média ni aucun gouvernement,
et ne relaie aucune théorie du complot.

**Statut : la v5.3.1 est en ligne** sur `https://meilleursia.fr` depuis le 9 décembre 2026 (GitHub Pages, dépôt `BigpoppaCoin/avis-actu`, branche `main`, racine ; le fichier `CNAME` contient `meilleursia.fr`). Elle comprend la rubrique hebdomadaire « L’info trompeuse de la semaine » et la mini-app Telegram `https://meilleursia.fr/tg/`. Le dossier `qa/` (scripts de contrôle) est lui aussi dans le dépôt public depuis cette publication. Le fichier `CNAME` est conservé pour que la publication ne casse pas le domaine.

## v5.3 — rubrique hebdomadaire « L’info trompeuse de la semaine » (publiée le 9 décembre 2026, avec la v5.3.1)

- **Où** : section `#semaine`, juste après l’intro et avant « Les 7 réflexes ». Entrée « Cas réel » dans le sommaire. La note « À savoir » de l’intro distingue maintenant les exemples inventés (étiquette « Exemple fictif ») et le cas réel (étiquette « Cas réel »).
- **Principe** : une seule source de vérité, `edition/semaine.json`. Le script `edition/build.py` (Python 3, bibliothèque standard) écrit le bloc HTML entre `<!-- SEMAINE:DEBUT -->` et `<!-- SEMAINE:FIN -->` dans `index.html`. Pas de JavaScript côté visiteur, pas de requête réseau : le texte est dans la page (donc visible sans JS). Ne pas modifier ce bloc à la main : il est réécrit à chaque `build`.
- **Structure d’une édition** : (1) Ce qui a circulé (affirmation reformulée, où elle a circulé, chiffres seulement s’ils sont donnés par la vérification) ; (2) D’où vient l’info (source d’origine) ; (3) Ce qui ne tient pas (faux, truqué ou déformé), chaque point pouvant renvoyer à l’un des 7 réflexes (`"reflexe": 1` à `7`) ; puis Sources (liens + date) et « Éditions précédentes (n) ».
- **Dossiers** : `edition/semaine.json` (contenu), `edition/build.py` (génération, archivage, vérification des liens). `qa/` est maintenant dans le dépôt public (depuis la publication du 9 décembre 2026) ; `edition/` peut être publié ou non (il n’est pas nécessaire au fonctionnement du site).

### v5.3.1 — retours de relecture
- Chapô recentré sur les vérifications (franceinfo, TF1 Info) ; erreurs linguistiques attribuées à Agentstvo (cité par franceinfo) ; argument de date présenté comme un indice, sans lien vers le réflexe 2 ; « Telegra.ph » écrit en clair ; chiffres Telegram des deux sources (1 900 Agentstvo/franceinfo, 1 200 TF1 Info/Visibrain).
- « Éditions précédentes » n’est rendu par `build.py` que si `archives` n’est pas vide.
- « Chaque semaine » n’apparaît qu’une fois (étiquette de la rubrique). Ligne « Prochaine édition en préparation » : présente dans le HTML avec l’attribut `hidden` et `data-redige-le` ; `app.js` (`isEditionStale`) l’affiche seulement si `redige_le` date de plus de 10 jours. Sans JavaScript, elle reste cachée. **Penser à mettre `redige_le` à jour à chaque édition.**

### Procédure de mise à jour chaque lundi

1. **Choisir le cas** : une affaire qui a beaucoup circulé en France ou concernant la France, **déjà vérifiée** par AFP Factuel, Les Décodeurs (Le Monde), franceinfo (Vrai ou Faux), Libération CheckNews, 20 Minutes Fake Off ou une rédaction de vérification équivalente. Publiée dans les 7 derniers jours si possible ; sinon, prendre le plus récent et écrire sa date honnêtement.
2. **Lire les articles en entier** : chaque phrase de l’édition doit venir d’une source citée. Ne rien inventer (citation, chiffre, lien, date). Attribuer (« selon franceinfo… »), ne jamais écrire « X ment » ; ne pas nommer les particuliers visés par la rumeur ; ne pas conclure à la place des vérificateurs.
3. **Archiver l’édition en cours** : `python3 edition/build.py archiver` (la range en tête de `archives` ; refuse de l’ajouter deux fois).
4. **Remplacer le bloc `"edition"`** dans `edition/semaine.json` (semaine, redige_le, titre, chapo, circule, origine, deforme, sources). Les chiffres doivent porter leur source entre parenthèses.
5. **Vérifier les liens** : `python3 edition/build.py liens` (chaque lien doit répondre 200 ; certains sites — Le Monde, AFP, France 24 — refusent les scripts avec un 402/403 : ouvrir le lien dans un navigateur et ne le citer que s’il s’affiche).
6. **Générer** : `python3 edition/build.py build` (valide le JSON : champs obligatoires, liens https, numéros de réflexe).
7. **Contrôler** : `node qa/qa.js`, `NODE_PATH=qa/node_modules node qa/dom-test.js`, `node qa/overflow.js`, `node qa/contrast.js`.
8. **Relecture Cartman**, puis **validation de Nicolas** (« OK »). **Publier seulement après son OK** : copier `index.html`, `style.css`, `app.js`, `fonts/`, `CNAME` (et `edition/`) dans le dépôt, commit, push sur `main`.

## v5.2 — version de publication

- **LCEN (hébergeur)** : le commentaire d’attente du pied de page est remplacé par une mention visible : « Hébergeur : GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis », avec le lien de contact `https://support.github.com/contact`. Source de l’adresse : déclaration de confidentialité de GitHub, https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement (rubrique « Contact Us »). **Aucun numéro de téléphone officiel n’est publié par GitHub** : ses conditions d’utilisation précisent « We do not offer telephone support » (https://docs.github.com/en/site-policy/github-terms/github-terms-of-service, section N.3). Aucun numéro n’a donc été inscrit ; à revoir si Nicolas veut en faire figurer un.
- **Données** : la phrase « Cette page ne collecte aucune donnée » (devenue fausse avec un hébergeur) est remplacée par : « Pas de cookie, pas de publicité. L’hébergeur GitHub enregistre l’adresse IP des visiteurs pour sa sécurité. » Source : documentation GitHub Pages, section « Data collection » — « When a GitHub Pages site is visited, the visitor's IP address is logged and stored for security purposes » — https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection
- **Maquette retirée** : `<body>` n’a plus la classe `maquette`. Les 4 cadres photo vides et les légendes « Photo à venir » sont masqués par le CSS (le balisage reste dans le HTML, caché, pour accueillir de vraies photos : voir plus bas). Les 8 exemples restent marqués « Exemple fictif ».
- Plus de commentaire interne en attente dans le pied de page.

## Mise en ligne et domaine

- Hébergement : GitHub Pages (gratuit), dépôt public `BigpoppaCoin/avis-actu`, branche `main`, dossier racine. Site de projet : les chemins sont relatifs (`style.css`, `app.js`, `fonts/…`), donc le même contenu fonctionne sous `/avis-actu/` et, plus tard, à la racine de `meilleursia.fr`.
- Domaine personnalisé : **ne pas** ajouter de `CNAME` ni régler de domaine personnalisé tant que le DNS de `meilleursia.fr` ne pointe pas vers GitHub (sinon l’adresse github.io redirigerait vers un domaine qui ne répond pas encore).
- Plan DNS pour brancher `meilleursia.fr` (état actuel relevé, enregistrements à supprimer / créer, vérification du domaine) : `DNS-meilleursia-fr.md`.
- Pour mettre une vraie photo : placer un `<img>` (avec un texte alternatif) dans le cadre `.cadre-photo` correspondant et retirer la classe `cadre-vide` de ce cadre.

## Tests (dossier `qa/`, présent dans le dépôt public depuis le 9 décembre 2026)

`qa/dom-test.js` a besoin de `jsdom` : `cd qa && npm install` (installe `jsdom` d’après `qa/package.json`, dans `qa/node_modules`, non versionné), puis `NODE_PATH=qa/node_modules node qa/dom-test.js`. `qa/contrast.js` et `qa/overflow.js` ont besoin de Google Chrome (headless). Le dépôt public contient aussi les scripts de test du dossier `qa/` (`qa/node_modules` n’est pas versionné).

Les versions précédentes sont sauvegardées dans `/workspace/avis-actu-v1-backup/`, `/workspace/avis-actu-v2-backup/`, `/workspace/avis-actu-v3-backup/`, `/workspace/avis-actu-v4-backup/`, `/workspace/avis-actu-v41-backup/` `/workspace/avis-actu-backup-v42/` (la v4.2, avant le changement de style) et `/workspace/avis-actu-backup-v5/` (la v5) et `/workspace/avis-actu-backup-v51/` (la v5.1, avant la publication).

## v5.1 — retours de Cartman sur la v5

Le style « info en continu » de la v5 est conservé (barre bleu nuit, bandeau rouge « À retenir » qui défile, titres Archivo gras et serrés).

**Graves**
- **Répétitions supprimées** : la colonne « Les 7 réflexes, en bref » de l’ouverture est supprimée. Dans la marge de la rubrique 01, la note « Le réflexe » qui recopiait mot pour mot les « Le réflexe : » des exemples est supprimée (ainsi que son script `initRailReflexe`) ; il ne reste que le cadre photo. Le bandeau « À retenir » reste : il est voulu par le style, et c’est désormais le seul sommaire des 7 réflexes en haut de page.
- **Effet gabarit** : les 7 réflexes ne sont plus 7 cartes blanches identiques (fond blanc + filet bleu nuit + étiquette rouge « Réflexe N »). La rubrique est sur fond blanc et chaque réflexe a son propre dessin :
  1. pleine largeur, gros filet rouge en haut, texte sur deux colonnes (dès 48 rem), grand numéro rouge ;
  2. double filet bleu nuit en haut, numéro dans un carré à contour bleu nuit ;
  3. bloc bleu nuit, texte blanc ;
  4. encadré bleu nuit épais ;
  5. filet rouge épais à gauche ;
  6. numéro dans un carré bleu nuit plein ;
  7. double filet rouge en haut et en bas.
- **5 traitements d’exemples renforcés**, visibles sur mobile comme sur desktop : `pull` = filets épais en haut et en bas, très grand texte ; `clip` = extrait décalé vers la droite, filet fin à gauche, bloc gris ; `rule` = une ligne fine au-dessus, texte en italique ; `une` = filet double en haut, filet simple en bas, titre très grand et très serré (filets blancs dans le bloc bleu nuit du réflexe 3) ; `box` = cadre bleu nuit avec bandeau épais en haut.
- **Étiquette « Exemple fictif »** : placée **à l’intérieur** de chacun des 8 `<blockquote>`, pour rester avec la citation si on la recadre. Classe uniformisée en `label-fictif` (la ligne du réflexe 4 utilisait `tag tag-fictif`). L’étiquette garde son style droit même dans l’exemple en italique.

**Mineurs**
- **Sommaire mobile (< 600 px)** : la barre passe sur deux lignes (trois à 320 px), les 5 rubriques sont visibles, rien n’est coupé.
- **Cadre photo de l’intro (grand écran)** : il n’est plus sous le titre en grand format ; il est déplacé dans la colonne de droite (19 rem de large, paysage 16/9), à côté du titre. Hors maquette, s’il est vide, il est masqué et la colonne disparaît (le titre prend toute la largeur).
- **Bouton Pause** : un seul mécanisme d’état, le libellé visible qui change (« Pause » / « Reprendre »). `aria-pressed` et `aria-label` sont retirés.
- Note LCEN : inchangée (bloquant seulement pour la publication).

**Cadres photo (formats actuels)** : intro **paysage (16/9)**, réflexes portrait (3/4), angles carré (1/1), « Et après ? » paysage (16/9).

## Historique — v5 — style « info en continu » (demande de Nicolas : « Modifier dans le style BFM.fr. LCI.fr »)

**Cette direction artistique remplace celle des v4 à v4.2** (journal local crème / vert sapin / brique, Fraunces + Atkinson). Les sections « v4 », « v4.1 » et « v4.2 » plus bas gardent l’historique ; leurs couleurs, polices et règles d’arrondi / dégradé ne sont plus d’actualité. Le contenu, le « tu », les 5 repères de marge, les 8 exemples fictifs, la logique de `maquette` et la note LCEN sont conservés.

**Ce qui est repris du genre « chaîne d’info »** : barre de navigation colorée en haut ; bandeau rouge qui défile ; titres gras, étroits et serrés ; grand visuel d’ouverture avec le titre posé dessus ; grille de cartes denses avec étiquettes colorées ; colonne « l’essentiel » à côté ; fort contraste.

**Ce qui n’est PAS repris** : aucun logo, nom, slogan, capture, mise en page copiée ni couleur exacte d’une chaîne. La page garde son propre nom. Aucun « EN DIRECT », aucun « flash », aucune fausse actu : le bandeau s’appelle **« À retenir »** et fait défiler uniquement les 7 réflexes (jamais de titres d’actualité). Les 8 exemples restent marqués « Exemple fictif ».

- **Palette (4 couleurs)** : bleu nuit `#0B1B3B`, rouge cramoisi `#CC1F36`, blanc `#FFFFFF`, gris-bleu clair `#EEF1F6`. Teintes secondaires = `color-mix()` de ces quatre. Dégradés, ombres et arrondis ne sont pas utilisés.
- **Police** : **Archivo** (variable, graisse 400–900, largeur 62–100 %), auto-hébergée dans `fonts/archivo-variable.woff2` et `fonts/archivo-italic-variable.woff2` (sous-ensemble latin + français), licence **SIL OFL 1.1** (`fonts/OFL-Archivo.txt`). Titres en graisse 800–900 et largeur réduite ; texte en largeur normale. Aucun CDN.
- **Barre du haut** (`.masthead`) : fond bleu nuit, nom de la page (masqué sous 64 rem, le titre est juste en dessous) et navigation vers les 5 rubriques.
- **Bandeau « À retenir »** (`.ticker`) : les 7 réflexes (liens vers `#reflexe-1` … `#reflexe-7`).
  - Défilement en CSS (`@keyframes`) activé **seulement par le JavaScript** (classe `is-animated`). La liste est dupliquée pour la boucle ; la copie est en `aria-hidden` et sans lien (pas de doublon pour les lecteurs d’écran ni de tabulation en double).
  - **Bouton Pause / Reprendre** (`aria-pressed`, nom accessible « Pause du défilement » / « Reprendre le défilement », contenant le texte visible). Le défilement s’arrête aussi au survol et quand un lien du bandeau a le focus.
  - **`prefers-reduced-motion: reduce`** : aucune animation, pas de bouton, la liste s’affiche en bande défilable à la main. Le changement de réglage en cours de visite est suivi. Sans JavaScript : même liste fixe.
  - Vérifié dans Chrome : l’animation tourne, le bouton la met en pause (position figée) puis la relance ; en mouvement réduit, `animation: none`.
- **Ouverture** (`.hero`) : titre en gros sur le grand cadre photo (≥ 64 rem) ; sur mobile, ordre titre → texte → résumé → cadre, pour que la première phrase utile soit dans les 640 premiers pixels. Résumé des 7 réflexes en colonne « Les 7 réflexes, en bref » à droite.
- **Cartes** : les 7 réflexes sont en grille de cartes (1 colonne sur mobile, 2 dès 48 rem ; le réflexe 1, le plus long, sur 2 colonnes). Étiquette rouge « Réflexe N » (pseudo-élément). Les 5 traitements d’exemples (`example--pull / clip / rule / une / box`) sont redessinés dans cette palette.
- **Colonne latérale (≥ 64 rem)** : les 5 `aside.rail` deviennent des boîtes « l’essentiel » (barre de titre bleu nuit). La note « Le réflexe » suit toujours la carte survolée, focalisée ou lue (`initRailReflexe`). Sous 64 rem, seuls les cadres photo restent.
- **Photos** : 4 cadres vides inchangés (intro paysage, réflexes portrait, angles carré, après paysage), toujours pilotés par `body.maquette` (légendes « Photo à venir » et cadres vides masqués quand on retire la classe).
- **Accessibilité** : focus visible rouge sur fond clair, blanc sur les barres sombres ; contrastes AA (le plus faible : rouge #CC1F36 sur gris #EEF1F6 = **4,86:1**) ; pas de défilement horizontal de la page de 320 à 1440 px (la barre de navigation et le bandeau défilent dans leur zone).
- Hauteur de la page à 360 px : environ 14 600 px (v4.2 : 17 800) ; à 1280 px : environ 7 900 px (v4.2 : 11 900).
- Note LCEN : inchangée.

## Historique — refonte visuelle v4 (remplacée par la v5)

Ambiance : journal local imprimé, sobre et chaleureux, éditorial.

- **3 couleurs seulement** : papier crème `#F3EDE2`, vert sapin très foncé `#1E3328` (texte), rouge brique `#B4472C` (accents et liens). Les teintes secondaires (texte secondaire, filets, intérieur des cadres photo, fond des retours de l’exercice) sont des `color-mix()` de ces trois couleurs.
- **Polices auto-hébergées** dans `fonts/` (woff2, sous-ensemble latin + caractères français), téléchargées depuis le dépôt officiel `google/fonts` sur GitHub :
  - Fraunces (variable : opsz, wght, SOFT, WONK) pour les titres — `fonts/fraunces-variable.woff2`, licence `fonts/OFL-Fraunces.txt` ;
  - Atkinson Hyperlegible (Regular, Bold, Italic, BoldItalic) pour le texte — `fonts/atkinson-hyperlegible-*.woff2`, licence `fonts/OFL-AtkinsonHyperlegible.txt`.
  - Aucun CDN au chargement.
- **Mise en page** : colonne de texte calée à gauche (jusqu’à 40 rem), grande marge à droite qui accueille les cadres photo sur grand écran (≥ 64 rem) ; sur mobile et tablette les cadres passent dans le flux. Rubriques numérotées 01–05, filets de journal, double filet sous le titre, aucun arrondi, aucune ombre, aucun dégradé.
- **Cadres photo vides** (4), pour de vraies photos plus tard :
  - paysage (16/9) depuis la v5 (portrait en v4), introduction : « Photo à venir : quelqu’un lit le journal au café, le matin. »
  - paysage (3/2), fin des 7 réflexes : « Photo à venir : un kiosque à journaux, plusieurs unes côte à côte. »
  - carré (1/1), « Une info, plusieurs angles » : « Photo à venir : gros plan sur des titres de journaux. »
  - paysage (16/9) depuis la v5 (portrait en v4), « Et après ? » : « Photo à venir : deux personnes discutent autour d’une table. »
- **Tutoiement** : le texte qui s’adresse au lecteur est passé au « tu ». Les titres fictifs cités entre « » gardent leur « vous » d’origine.
- Contenus, fonctionnalités (exercice, démo des angles, bloc repliable), neutralité, mention de l’IA et note LCEN : conservés.

## v4.1 — retours de Cartman sur la v4

Direction artistique v4 conservée (journal local, 3 couleurs, Fraunces + Atkinson auto-hébergées).

- **Premier écran mobile (< 600 px)** : le titre de la manchette (`.site-name`) est masqué, pour ne pas répéter le h1 ; le sommaire reste. Le cadre photo de l’intro n’est plus placé entre le titre et le texte : il vient après tout le texte d’introduction, en petit (8,5 rem de large). La phrase « On travaille dur… » commence vers 430 px du haut (contre ~1 020 px en v4).
- **Cadres photo sur mobile (< 600 px)** : les trois autres cadres sont réduits (9,5 à 12 rem de large), alignés à droite.
- **Exemples fictifs des 7 réflexes** : les 8 encadrés identiques sont remplacés par 5 traitements éditoriaux :
  - `example--pull` : citation en exergue, grand caractère, filets haut et bas (réflexes 1 et 7) ;
  - `example--clip` : coupure de presse, extrait décalé avec un filet fin à gauche (réflexes 1 et 5) ;
  - `example--rule` : simple filet au-dessus, texte en italique (réflexes 2 et 6) ;
  - `example--une` : manchette de une, filet double, très grand titre (réflexe 3) ;
  - `example--box` : l’encart encadré d’origine, conservé une seule fois (réflexe 4).
  Chaque exemple garde l’étiquette « Exemple fictif » (en texte simple, ou encadrée pour l’encart).
- **Colonne de marge droite (≥ 64 rem)** : les numéros de rubrique 01–05 y sont affichés en grand, et chaque rubrique a un bloc de repères (`<aside class="rail">`) qui reprend uniquement du contenu déjà présent dans la page :
  - 01 : sommaire des 7 réflexes (collant au défilement) + cadre photo ;
  - 02 : « Rappel » des définitions fait / opinion / pub (collant) ;
  - 03 : citation « Repérer l’angle, c’est garder la liberté de choisir le tien. » + cadre photo ;
  - 04 : « Dans l’ordre », les 3 étapes des outils (collant) ;
  - 05 : cadre photo.
  Sous 64 rem, ces repères sont masqués (ils répètent le texte principal) ; les cadres photo restent dans le flux.
- **Légendes « Photo à venir »** : elles portent la classe `photo-a-venir` et sont visibles tant que `<body class="maquette">`.
  **Avant publication** : retirer la classe `maquette` du `<body>` masque toutes ces légendes (règle `body:not(.maquette) .photo-a-venir { display: none; }`). Pour les remplacer par une vraie légende, modifier le texte du `<figcaption>`.
- Note LCEN : inchangée.

## v4.2 — retours de Cartman sur la v4.1

- **Marge de la rubrique 01 (grand écran)** : le sommaire des 7 réflexes, qui répétait « Les 7 réflexes, en bref », est remplacé par une note « Le réflexe » qui suit la lecture. Elle affiche la phrase « Le réflexe : » de l’exemple du réflexe en cours (reprise mot pour mot), et change au défilement (`initRailReflexe` dans `app.js`, écouteur de scroll passif). Sans JavaScript, la note du réflexe 1 reste affichée. Le grand numéro 01 est conservé, ainsi que le cadre photo. Sous 64 rem, la note est masquée comme les autres repères de marge.
- **Cadres photo vides hors maquette** : les 4 cadres vides portent `class="photo-frame cadre-photo cadre-vide"`. Quand on retire `maquette` du `<body>` (avant publication), les légendes « Photo à venir » **et** les cadres vides sont masqués : plus de rectangles beiges.
  - **Pour mettre une vraie photo** : placer un `<img>` (avec un texte alternatif) dans le cadre `.cadre-photo`, puis retirer la classe `cadre-vide` de ce cadre.
  - Dans les navigateurs qui gèrent `:has()`, un cadre contenant un `<img>` ou un `<picture>` reste visible même si `cadre-vide` a été oublié (bloc `@supports selector(:has(img))`). La règle de base, sans `:has()`, masque tout cadre encore marqué `cadre-vide`.
  - Testé dans Chrome : en mode publication, les 4 cadres vides disparaissent (leur figure mesure 0 px) ; un cadre avec une image reste affiché.
- Couleurs inchangées (rouge brique #B4472C, contraste minimum 4,65:1). Note LCEN inchangée.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Contenu de la page |
| `style.css` | Mise en forme (mobile d’abord, gros texte, contraste élevé) |
| `app.js` | Exercice « Fait, opinion ou pub ? », démo « Une info, plusieurs angles », bandeau « À retenir » (défilement + pause) |
| `qa/qa.js` | Contrôles automatiques (logique du quiz, ordre des réponses, formulations, outils, ressources externes, ancres, liens) |
| `qa/dom-test.js` | Test des interactions dans un DOM simulé (nécessite `jsdom`) |
| `qa/contrast.js` | Contraste WCAG des textes réellement affichés, à 1280 et 360 px (Chrome headless via CDP) |
| `qa/overflow.js` | Débordement horizontal de la page à 320, 360, 768, 1024, 1280, 1440 px (Chrome headless) |
| `fonts/` | Police Archivo (woff2, auto-hébergée) + licence OFL (les polices des v4 ont été retirées) |

## Structure de la page

1. **Introduction** — « Se faire son propre avis sur l’actu » (même texte dans `<title>`, le h1 et le bandeau). « 5 minutes pour un premier réflexe. » Puis un **résumé en 7 lignes** des 7 réflexes, chaque ligne menant au réflexe détaillé.
2. **Les 7 réflexes** (ancres `#reflexe-1` à `#reflexe-7`) — qui parle et qui paie (propriétaire du média, financeur de l’étude, contenu sponsorisé / partenariat / publi-rédactionnel, toute source a des intérêts) ; la date ; la source des chiffres ; l’émotion ou l’urgence ; ce qui manque ; vérifier ailleurs ; fait / opinion / pub. Un fait = quelque chose qu’on peut vérifier, qui peut s’avérer vrai ou faux. Tous les exemples sont marqués **« Exemple fictif »**.
3. **Exercice : fait, opinion ou pub ?** — 8 phrases fictives plus difficiles (pub déguisée en article, opinion déguisée en fait, fait vérifiable qui peut être faux — Q1 parking : « le panneau de la mairie indique que le parking est payant depuis janvier », publication sponsorisée d’influenceur, étude financée par un fabricant — Q5 : « 6 adultes sur 10 boivent au moins un soda par semaine »), dans un ordre fixe sans motif de période 3.
4. **Une info, plusieurs angles** — inchangé depuis la v1 : un fait fictif (baguette à Clairval) et 4 titres fictifs.
5. **Des outils pour vérifier par vous-même**, dans cet ordre :
   1. **Remonter à la source** : Légifrance, Insee, data.gouv.fr, Assemblée nationale / Sénat, le document d’origine, un média d’une autre sensibilité.
   2. **Comparer plusieurs médias** : Google Actualités (sans libellé de bouton précis), CLEMI (lien avec le ministère de l’Éducation nationale indiqué), recherche d’image inversée (Google Lens, Google Images).
   3. **Quelques exemples de rubriques de vérification** : AFP Factuel, Les Décodeurs, CheckNews, Vrai ou faux, avec la note qu’elles sont elles aussi des médias.
   - Bloc repliable **« Pour aller plus loin (en anglais) »** : Ground News, AllSides, TinEye, Wayback Machine.
6. **Et après ?** — inchangé.
7. **Pied de page** — projet personnel, non commercial et non partisan de Nicolas Lanfrey, réalisé avec l’aide de l’intelligence artificielle, aucune affiliation politique ; commentaire « Hébergement » (LCEN).

## Principes techniques

- Site statique : pas de serveur, pas de base de données.
- Aucune ressource externe chargée (pas de CDN, pas de police en ligne), aucun cookie, aucun stockage, aucun suivi, aucune publicité.
- Seuls des liens sortants (nouvel onglet, `rel="noopener noreferrer"`).
- Sans JavaScript, tout le contenu reste lisible, y compris le bloc repliable `<details>` (natif).

## Lancer en local

Ouvrir `index.html` dans un navigateur, ou :

```bash
cd /workspace/avis-actu && python3 -m http.server 8080
```

## Contrôles qualité

```bash
node qa/qa.js --links                                  # logique + formulations + outils + ressources + ancres + statut des liens
NODE_PATH=qa/node_modules node qa/dom-test.js           # (après `cd qa && npm install`) clics dans l’exercice et la démo (jsdom)
node qa/contrast.js                                    # contrastes WCAG AA des textes affichés
node qa/overflow.js                                    # pas de défilement horizontal de la page
```

## Limites connues

- Tous les exemples sont fictifs et signalés comme tels ; aucune statistique ni citation réelle.
- Légifrance, AFP Factuel, Le Monde (402), Libération, AllSides et TinEye bloquent les vérifications automatiques (403/402) : leur existence a été confirmée par lecture de page ou recherche web.
- Les outils en anglais sont rangés dans un bloc repliable ; ils portent surtout sur des médias internationaux ou américains.
- Certains articles des rubriques de vérification (Le Monde, Libération) sont réservés aux abonnés.
- **LCEN : numéro de téléphone de l’hébergeur absent** : GitHub n’en publie aucun (pas de support téléphonique). La mention visible donne le nom, l’adresse postale et un lien de contact ; à compléter si Nicolas retient un numéro.

## Pied de page (LCEN) — numéro de téléphone de l’hébergeur (9 décembre 2026)

- **Numéro ajouté à la demande de Nicolas le 9 décembre 2026** (accord explicite de Nicolas pour la publication) : « Téléphone : +1 877 448 4820 », dans la ligne « Hébergeur : GitHub, Inc. » du pied de page, à côté de l’adresse postale ; le lien support.github.com/contact est conservé. La mini-app `/tg/` reprend le pied de page du site, donc elle l’affiche aussi.
- **Origine du numéro** : c’est la ligne **commerciale** (ventes) de GitHub, telle que la citent des tiers, par exemple https://www.demandetesdonnees.fr/company/github/ ; d’anciennes pages d’aide GitHub Enterprise et la fiche GitHub sur le Data Privacy Framework (https://www.dataprivacyframework.gov/participant/6174) le mentionnent aussi.
- **GitHub ne propose pas de support téléphonique** (« We do not offer telephone support », conditions d’utilisation de GitHub). Ce numéro n’est donc pas une ligne d’assistance.
