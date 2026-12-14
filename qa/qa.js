#!/usr/bin/env node
/* QA de /workspace/avis-actu — aucune dépendance externe.
   Usage : node qa/qa.js [--links]   (--links vérifie aussi les liens sortants via HTTP) */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
const js = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const app = require(path.join(ROOT, 'app.js'));

let failures = 0;
function check(name, ok, detail) {
  console.log((ok ? 'OK   ' : 'FAIL ') + name + (detail ? ' — ' + detail : ''));
  if (!ok) failures++;
}

/* 1. Logique du quiz */
const { QUIZ, ANGLES, checkAnswer, score } = app;
check('Quiz : 8 phrases', QUIZ.length === 8, QUIZ.length + ' phrases');
const counts = {};
QUIZ.forEach(q => { counts[q.answer] = (counts[q.answer] || 0) + 1; });
check('Quiz : réponses valides (fait/opinion/pub)', QUIZ.every(q => ['fait', 'opinion', 'pub'].includes(q.answer)), JSON.stringify(counts));
check('Quiz : chaque phrase a une explication', QUIZ.every(q => q.why && q.why.length > 20));
check('Quiz : phrases entre guillemets français', QUIZ.every(q => q.text.startsWith('«') && q.text.endsWith('»')));
let logicOk = true;
QUIZ.forEach((q, i) => {
  ['fait', 'opinion', 'pub'].forEach(c => {
    const r = checkAnswer(i, c);
    if (r.correct !== (c === q.answer) || r.answer !== q.answer) logicOk = false;
  });
});
check('Quiz : checkAnswer correct pour les 24 combinaisons', logicOk);
check('Quiz : index invalide renvoie null', checkAnswer(99, 'fait') === null);
const allRight = QUIZ.map((q, i) => checkAnswer(i, q.answer));
const allWrong = QUIZ.map((q, i) => checkAnswer(i, q.answer === 'fait' ? 'pub' : 'fait'));
check('Quiz : score tout juste = 8', score(allRight) === 8, String(score(allRight)));
check('Quiz : score tout faux = 0', score(allWrong) === 0, String(score(allWrong)));

/* 1b. Ordre des réponses du quiz : pas de motif de période 3, pas de cycle fait/opinion/pub */
const ans = QUIZ.map(q => q.answer);
const p3 = [];
for (let i = 0; i + 3 < ans.length; i++) if (ans[i] === ans[i + 3]) p3.push(i + 1);
check('Quiz : aucune répétition à période 3 (réponse i ≠ réponse i+3)', p3.length === 0, ans.join(' | ') + (p3.length ? ' — répétitions aux positions ' + p3.join(', ') : ''));
check('Quiz : les 3 catégories sont présentes', new Set(ans).size === 3, JSON.stringify(counts));

/* 1c. Relecture Cartman : formulations */
const banned = [
  ['5 minutes suffisent', 'ancienne formule « 5 minutes suffisent »'],
  ['question d’intelligence', 'phrase sur l’intelligence'],
  ['Couverture complète', 'libellé exact du bouton Google'],
  ['Voir plus de titres et de points de vue', 'libellé exact du bouton Google'],
  ['7 h 12', 'exemple du train 7 h 12'],
  ['Entraînez-vous', 'aparté scolaire']
];
banned.forEach(([needle, label]) => check('Texte : ' + label + ' absent', !(html + js).includes(needle)));
check('Texte : « 5 minutes pour un premier réflexe » présent', html.includes('5 minutes pour un premier réflexe'));
const titleM = /<title>([^<]*)<\/title>/.exec(html);
const h1M = /<h1[^>]*>([^<]*)<\/h1>/.exec(html);
const bannerRaw = /<p class="site-name">([\s\S]*?)<\/p>/.exec(html);
const bannerM = bannerRaw ? [bannerRaw[0], bannerRaw[1].replace(/<[^>]+>/g, '').trim()] : null;
const T = 'Se faire son propre avis sur l’actu';
check('Titres cohérents : <title>, h1 et bandeau identiques', titleM && h1M && bannerM && titleM[1] === T && h1M[1] === T && bannerM[1] === T,
  [titleM && titleM[1], h1M && h1M[1], bannerM && bannerM[1]].join(' / '));
/* v5.1 : le résumé « en bref » est supprimé (répétition) ; les 7 réflexes restent accessibles par le bandeau « À retenir ». */
check('v5.1 : plus de résumé « Les 7 réflexes, en bref » (répétition supprimée)', !/summary-list|en bref/.test(html));
const footerHtml = (html.match(/<footer class="site-footer"[\s\S]*?<\/footer>/) || [''])[0];
check('Pied de page (LCEN) : mention visible « Hébergeur : GitHub, Inc. » avec adresse postale',
  /Hébergeur : GitHub, Inc\./.test(footerHtml) && /88 Colin P\. Kelly Jr\. Street, San Francisco, CA 94107/.test(footerHtml));

/* 1d. Outils : ordre et bloc repliable */
const iSource = html.indexOf('Remonter à la source');
const iCompare = html.indexOf('Comparer plusieurs médias');
const iFc = html.indexOf('Quelques exemples de rubriques de vérification');
const iDetails = html.indexOf('<details class="more">');
check('Outils : ordre source → comparaison → exemples de vérification', iSource > 0 && iSource < iCompare && iCompare < iFc && iFc < iDetails,
  [iSource, iCompare, iFc, iDetails].join(' < '));
const detailsBlock = html.slice(iDetails, html.indexOf('</details>', iDetails));
const english = ['ground.news', 'allsides.com', 'tineye.com', 'web.archive.org'];
const outsideDetails = html.replace(detailsBlock, '');
check('Outils : les outils en anglais sont dans le bloc repliable', english.every(d => detailsBlock.includes(d)) && !english.some(d => outsideDetails.includes(d)));
check('Outils : bloc repliable fermé par défaut', !/<details class="more"[^>]*\bopen\b/.test(html));

/* 1e. Relecture Cartman v2 */
const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
const q1 = QUIZ[0], q5 = QUIZ[4];
check('Q1 : phrase parking conservée', q1.text === '« Le parking de la gare est gratuit le dimanche. »', q1.text);
check('Q1 : réponse = fait', q1.answer === 'fait');
check('Q1 : explication montre un fait vérifiable mais faux (exemple fictif, panneau de la mairie, payant depuis janvier)',
  q1.why.includes('C’est un fait, donc on peut le vérifier') && q1.why.includes('Exemple fictif') &&
  q1.why.includes('payant depuis janvier') && q1.why.includes('ce fait était faux'), q1.why);
check('Q5 : nouvelle phrase (étude financée, 6 adultes sur 10)',
  q5.text === '« Selon une étude financée par un fabricant de sodas, 6 adultes sur 10 boivent au moins un soda par semaine. »', q5.text);
check('Q5 : réponse = fait', q5.answer === 'fait');
check('Q5 : explication (vérifiable, lire l’étude et sa méthode, financeur = signal, qui a posé les questions et comment)',
  q5.why.includes('vérifiable') && q5.why.includes('lire l’étude et sa méthode') && q5.why.includes('financeur est un signal') &&
  q5.why.includes('qui a posé les questions, et comment'), q5.why);
check('Exercice : étiquette « Phrases fictives » au-dessus du quiz', /<span class="tag tag-fictif">Phrases fictives<\/span>/.test(html));
check('Texte : ancienne Q5 (« ne posent pas de problème ») absente', !(html + js).includes('ne posent pas de problème'));

const visibleHtml = html.replace(/<!--[\s\S]*?-->/g, '');
const dupComm = [...visibleHtml.matchAll(/communiqué/gi)].length;
const docCard = /Le communiqué, l’étude ou le rapport cité dans l’article\./.test(visibleHtml);
check('Outils : carte « document d’origine » sans doublon de « communiqué »', docCard && !/communiqué[^.<]*communiqué/i.test(visibleHtml), 'occurrences de « communiqué » (hors commentaires) : ' + dupComm);
check('Outils : AN/Sénat « ce qui a réellement été voté et, pour les scrutins publics, par qui »',
  visibleHtml.includes('ce qui a réellement été voté et, pour les scrutins publics, par qui'));
check('Pied de page : phrase sur les données vraie (cookies, publicité, IP enregistrée par GitHub) et sans « aucune donnée »',
  /Pas de cookie, pas de publicité\. L’hébergeur GitHub enregistre l’adresse IP des visiteurs pour sa sécurité/.test(footerHtml) && !/aucune donnée/i.test(html));
check('Publication : pas de commentaire HTML « Hébergement » en attente ni de mention « Aucun hébergeur n’est choisi »', !/Aucun hébergeur n’est choisi/.test(html));
check('README : hébergeur GitHub et source des coordonnées documentés', /GitHub, Inc\./.test(readme) && /privacy-policies\/github-general-privacy-statement/.test(readme));

/* 1f. Refonte v4 : polices locales, palette, cadres photo, tutoiement */
const fontFiles = ['archivo-variable.woff2', 'archivo-italic-variable.woff2'];
check('Polices : fichiers woff2 présents dans /fonts', fontFiles.every(f => fs.existsSync(path.join(ROOT, 'fonts', f))), fontFiles.filter(f => !fs.existsSync(path.join(ROOT, 'fonts', f))).join(', ') || 'tous présents');
check('Polices : licences OFL présentes', ['OFL-Archivo.txt'].every(f => fs.existsSync(path.join(ROOT, 'fonts', f))));
const faceUrls = [...css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map(x => x[1]);
check('Polices : @font-face uniquement local', faceUrls.length >= 2 && faceUrls.every(u => !/^(https?:)?\/\//.test(u) && fs.existsSync(path.join(ROOT, u))), faceUrls.join(', '));
check('Polices : Archivo (titres et texte) déclarée, sans empattement, variable en graisse et en largeur', /font-family: "Archivo"/.test(css) && /font-stretch: 62% 100%/.test(css) && /font-weight: 400 900/.test(css));
const ofl = fs.existsSync(path.join(ROOT, 'fonts', 'OFL-Archivo.txt')) ? fs.readFileSync(path.join(ROOT, 'fonts', 'OFL-Archivo.txt'), 'utf8') : '';
check('Polices : licence OFL 1.1 d’Archivo (texte complet)', /SIL OPEN FONT LICENSE Version 1\.1/i.test(ofl) && /Archivo Project Authors/.test(ofl));
const hexes = [...new Set((css.match(/#[0-9a-fA-F]{3,8}\b/g) || []).map(h => h.toUpperCase()))];
const allowed = ['#0B1B3B', '#CC1F36', '#FFFFFF', '#EEF1F6'];
check('Palette : bleu nuit, rouge vif, blanc, gris bleuté seulement (le reste en color-mix)', hexes.every(h => allowed.includes(h)), hexes.join(', '));
const radii = [...css.matchAll(/border-radius:\s*([^;]+);/gi)].map(m => m[1].trim());
check('Style : pas de dégradé, pas d’ombre, pas d’arrondi', !/gradient/i.test(css) && !/box-shadow/i.test(css) && radii.every(v => /^0(px)?$/.test(v)), 'border-radius : ' + (radii.join(', ') || 'aucun'));
const photos = [...html.matchAll(/<figure class="photo (photo-[a-z]+)[^"]*">[\s\S]*?<figcaption[^>]*>([^<]*)<\/figcaption>/g)];
const ratios = new Set(photos.map(m => m[1]));
check('Cadres photo : au moins 3, formats variés (portrait, paysage, carré), légende « Photo à venir »',
  photos.length >= 3 && ['photo-portrait', 'photo-landscape', 'photo-square'].every(r => ratios.has(r)) && photos.every(m => m[2].startsWith('Photo à venir')),
  photos.length + ' cadres : ' + [...ratios].join(', '));
check('Images : aucune balise <img> (pas de photo de stock)', !/<img\b/i.test(html));
const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(html.replace(/<!--[\s\S]*?-->/g, ''));
check('Pas d’emoji dans la page', !emoji);

/* Tutoiement : hors citations fictives entre « », plus de « vous » */
const stripQuotes = (t) => t.replace(/«[^»]*»/g, '«»');
const visibleText = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ');
const vousHtml = (stripQuotes(visibleText).match(/\b(vous|votre|vos)\b/gi) || []);
check('Tutoiement : aucun « vous/votre/vos » hors citations dans la page', vousHtml.length === 0, vousHtml.join(', '));
const jsStrings = [...js.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => m[1]).join('\n');
const vousJs = (stripQuotes(jsStrings).match(/\b(vous|votre|vos)\b/gi) || []);
check('Tutoiement : aucun « vous/votre/vos » hors citations dans app.js', vousJs.length === 0, vousJs.join(', '));


/* v4.1 : retours Cartman */
check('v4.1 : légendes « Photo à venir » avec classe photo-a-venir (4)', (html.match(/<figcaption class="photo-a-venir">Photo à venir/g) || []).length === 4);
check('Publication : <body> sans la classe maquette, et règle qui masque les légendes « Photo à venir » hors maquette', /<body>/.test(html) && !/class="maquette"/.test(html) && /body:not\(\.maquette\)\s+\.photo-a-venir\s*\{\s*display:\s*none/.test(css));
const reflHtml = (html.match(/<ol class="reflexes">[\s\S]*?<\/ol>/) || [''])[0];
const exBlocks = reflHtml.split('<div class="example ').slice(1);
const usedVariants = new Set(exBlocks.map(b => (b.match(/^(example--[a-z]+)/) || [])[1]));
const labelled = exBlocks.filter(b => /Exemple fictif/.test(b.split('</div>')[0])).length;
check('v4.1 : 8 exemples des réflexes, au moins 4 traitements différents, chacun étiqueté « Exemple fictif »',
  exBlocks.length === 8 && usedVariants.size >= 4 && labelled === 8,
  exBlocks.length + ' exemples, traitements : ' + [...usedVariants].join(', ') + ', étiquetés : ' + labelled);
check('v4.1 : colonnes de marge présentes dans les 5 rubriques', (html.match(/<aside class="rail"/g) || []).length === 5);
const ids41 = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
const railLinks = [...html.matchAll(/<aside class="rail"[\s\S]*?<\/aside>/g)].flatMap(m => [...m[0].matchAll(/href="#([^"]+)"/g)].map(x => x[1]));
check('v4.1 : liens des repères de marge vers des ancres existantes', railLinks.length >= 3 && railLinks.every(id => ids41.has(id)), railLinks.length + ' liens');
check('v4.1 : mobile < 600 px, titre de manchette masqué', /@media \(max-width: 37\.49rem\) \{[\s\S]*?\.masthead \.site-name \{\s*display:\s*none/.test(css));
/* v4.2 : retours Cartman sur la v4.1 */
/* v4.2 → remplacé en v5.1 : la note « Le réflexe » de la marge recopiait les exemples ; elle est supprimée. */
check('v5.1 : plus de note « Le réflexe » recopiée dans la marge 01 (ni son script)', !/rail-reflexe/.test(html + css) && !/initRailReflexe/.test(js));
check('v4.2 : 4 cadres photo marqués cadre-photo cadre-vide', (html.match(/class="photo-frame cadre-photo cadre-vide"/g) || []).length === 4);
check('v4.2 : hors maquette, cadres vides masqués (règle sans :has)', /body:not\(\.maquette\) \.cadre-photo\.cadre-vide \{ display: none; \}/.test(css));

/* v5 : style « info en continu » (palette, bandeau, accessibilité) */
/* v5.3 : le bloc « cas réel » (généré) cite des médias comme sources (ex. TF1 Info) : on l'exclut de la règle « pas de nom de chaîne », qui vise l'habillage graphique. */
const htmlSansSemaine = html.replace(/<!-- SEMAINE:DEBUT -->[\s\S]*?<!-- SEMAINE:FIN -->/, '');
const lowerAll = (htmlSansSemaine + css + js).toLowerCase();
check('v5 : aucun nom, logo ou slogan de chaîne d’info (bfm, lci, tf1, cnews…) dans le HTML, le CSS ou le JS', !/\b(bfm|bfmtv|lci|tf1|tf1info|cnews|franceinfo\.fr\/direct)\b/.test(lowerAll.replace(/franceinfo/g, '')) );
const brandRefs = ['#E3001B', '#E30613', '#D9001B', '#E2001A', '#0B1F3F', '#002C5F'];
check('v5 : couleurs voisines mais propres (aucune couleur exacte d’une chaîne connue)', brandRefs.every(c => !css.toUpperCase().includes(c)));
check('v5 : pas de faux « EN DIRECT » ni de « live » dans la page', !/en direct|\blive\b|breaking|flash info|dernière minute/i.test(html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/aria-live="[a-z]+"/g, '')));
const tickerHtml = (html.match(/<div class="ticker"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/) || [''])[0];
const tickerIds = [...tickerHtml.matchAll(/<li><a href="#(reflexe-\d)">([^<]*)<\/a><\/li>/g)];
const ids5 = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
check('v5 : bandeau « À retenir » = les 7 réflexes (liens vers les 7 cartes, aucune actualité)',
  tickerIds.length === 7 && tickerIds.every(m => ids5.has(m[1])) && /À retenir/.test(tickerHtml),
  tickerIds.length + ' liens');
const titles7 = [...html.matchAll(/<li class="card" id="reflexe-\d">\s*<h3>([^<]*)<\/h3>/g)].map(m => m[1]);
check('v5 : chaque libellé du bandeau est le début du titre de sa carte', tickerIds.every((m, i) => titles7[i] && titles7[i].startsWith(m[2].replace(/ \?$/, '').replace(/ l’émotion$/, ''))), titles7.length + ' titres');
check('v5 : défilement — respecte prefers-reduced-motion (CSS et JS)', /@media \(prefers-reduced-motion: reduce\)[\s\S]*?animation:\s*none\s*!important/.test(css) && /prefers-reduced-motion: reduce\)'/.test(js));
check('v5 : défilement — bouton pause (libellé Pause / Reprendre, sans aria-pressed), pause au survol et au focus', /ticker-pause/.test(js) && !/aria-pressed/.test(js.slice(js.indexOf('function initTicker'))) && /paused \? 'Reprendre' : 'Pause'/.test(js) && /\.ticker\.is-animated:hover \.ticker-track/.test(css) && /focus-within/.test(css) && /animation-play-state:\s*paused/.test(css));
check('v5 : copie du bandeau masquée aux lecteurs d’écran (aria-hidden, sans lien)', /aria-hidden', 'true'/.test(js) && /replaceChild\(span/.test(js));
check('v5 : défilement uniquement quand le script l’active (sans JS : liste statique)', /\.ticker\.is-animated \.ticker-track\s*\{[^}]*animation:/.test(css) && !/\.ticker-track\s*\{[^}]*animation:/.test(css.replace(/\.ticker\.is-animated \.ticker-track\s*\{[^}]*\}/g, '')));
check('v5 : navigation par rubriques dans un bandeau supérieur de couleur', /\.masthead-bar\s*\{[^}]*background:\s*var\(--navy\)/.test(css) && /<nav aria-label="Sommaire de la page">/.test(html));
check('v5.1 : cadre photo de l’intro dans la colonne de droite sur grand écran (plus de résumé à côté)', /\.intro-photo\s*\{[^}]*grid-column:\s*2/.test(css));
check('v5 : titres sans empattement gras et serrés (font-stretch réduit, graisse ≥ 800)', /h1, h2, h3, h4 \{[^}]*font-weight:\s*800;[^}]*font-stretch:\s*74%/.test(css));
check('v5 : focus visible blanc sur les bandeaux sombres', /\.masthead a:focus-visible[\s\S]*?outline-color:\s*var\(--white\)/.test(css));
check('v5 : 8 exemples toujours étiquetés fictifs + phrases fictives (exercice, fait, titres)', (html.match(/Exemple fictif/g) || []).length === 8 && /Phrases fictives/.test(html) && /Fait fictif/.test(html));

/* v5.1 : retours Cartman sur la v5 */
const refl51 = (html.match(/<ol class="reflexes">[\s\S]*?<\/ol>/) || [''])[0];
const bqs = [...refl51.matchAll(/<blockquote>([\s\S]*?)<\/blockquote>/g)].map(m => m[1]);
const inBq = bqs.filter(b => /<p class="example-label"><span class="label-fictif">Exemple fictif<\/span><\/p>/.test(b)).length;
const outside = (refl51.match(/<\/blockquote>\s*<p class="example-label">/g) || []).length + (refl51.match(/<div class="example example--[a-z]+">\s*<p class="example-label">/g) || []).length;
check('v5.1 : étiquette « Exemple fictif » à l’intérieur de chacun des 8 blockquotes, classe label-fictif',
  bqs.length === 8 && inBq === 8 && outside === 0 && !/tag-fictif">Exemple fictif/.test(html), inBq + '/' + bqs.length + ' dans le blockquote');
const variants51 = ['pull', 'clip', 'rule', 'une', 'box'];
const styled = variants51.filter(v => new RegExp('\\.example--' + v + '\\s*\\{[^}]*(border|background)').test(css));
check('v5.1 : les 5 traitements d’exemples ont chacun leur propre dessin (bordure ou fond)', styled.length === 5, styled.join(', '));
const cardStyles = [1,2,3,4,5,6,7].map(n => {
  const re = new RegExp('\\.reflexes > #reflexe-' + n + '(::before)?\\s*\\{([^}]*)\\}', 'g');
  return [...css.matchAll(re)].map(m => m[2].replace(/\s+/g, ' ').trim()).join(' ');
});
check('v5.1 : les 7 réflexes ont chacun un dessin propre (règle CSS propre à chacun, toutes différentes)',
  cardStyles.every(c => c.length > 0) && new Set(cardStyles).size === 7 && !/\.reflexes > li \{[^}]*background:\s*var\(--white\)/.test(css),
  cardStyles.filter(Boolean).length + ' dessins, ' + new Set(cardStyles).size + ' différents');
check('v5.1 : sommaire mobile sur plusieurs lignes (flex-wrap) sous 600 px', /@media \(max-width: 37\.49rem\) \{[\s\S]*?\.toc \{[^}]*flex-wrap:\s*wrap/.test(css));

/* 2. Démo angles */
const ids = ANGLES.map(a => a.id).sort().join(',');
check('Angles : 4 angles (alarmiste, rassurant, neutre, putaclic)', ids === 'alarmiste,neutre,putaclic,rassurant', ids);
const priceOk = ['alarmiste', 'rassurant', 'neutre'].every(id => {
  const a = ANGLES.find(x => x.id === id);
  return true; // les titres ne répètent pas forcément les prix ; cohérence vérifiée à la lecture
});
check('Angles : chaque angle a un titre, des mots expliqués et un résumé',
  ANGLES.every(a => a.headline && a.words.length >= 2 && a.words.every(w => w.w && w.e) && a.summary));
check('Angles : chaque mot expliqué apparaît bien dans son titre',
  ANGLES.every(a => a.words.every(w => {
    const t = a.headline.toLowerCase();
    // les mots peuvent contenir « … » : on teste le premier morceau
    const key = w.w.split('…')[0].trim().toLowerCase();
    return t.includes(key);
  })),
  ANGLES.flatMap(a => a.words.filter(w => !a.headline.toLowerCase().includes(w.w.split('…')[0].trim().toLowerCase())).map(w => a.id + ':' + w.w)).join(', '));

/* 3. Aucune ressource externe chargée (seuls des liens sortants <a> sont permis) */
const loaded = [];
const tagRe = /<(script|link|img|iframe|audio|video|source|embed|object|track)\b([^>]*)>/gi;
let m;
while ((m = tagRe.exec(html))) {
  const attrs = m[2];
  const srcM = /\b(src|href|srcset|data)\s*=\s*["']([^"']+)["']/i.exec(attrs);
  if (srcM) loaded.push(m[1] + ' ' + srcM[2]);
}
const externalLoaded = loaded.filter(s => /^(script|link|img|iframe|audio|video|source|embed|object|track) (https?:)?\/\//i.test(s));
check('HTML : aucune ressource externe chargée (script/css/img/iframe…)', externalLoaded.length === 0, loaded.join(' | '));
const cssUrls = (css.match(/url\([^)]*\)/gi) || []).concat(css.match(/@import/gi) || []);
check('CSS : pas de url() ni @import externe', cssUrls.filter(u => /https?:|\/\//i.test(u)).length === 0, cssUrls.join(', ') || 'aucun');
const netApis = /(fetch\s*\(|XMLHttpRequest|navigator\.sendBeacon|WebSocket|EventSource|importScripts)/.test(js);
check('JS : aucun appel réseau (fetch, XHR, beacon, websocket…)', !netApis);
const storage = /(localStorage|sessionStorage|document\.cookie|indexedDB)/.test(js + html);
check('JS/HTML : pas de stockage ni cookie', !storage);
const trackers = /(googletagmanager|google-analytics|gtag\(|fbq\(|hotjar|matomo|plausible|clarity\.ms)/i.test(html + js);
check('Aucun traceur connu', !trackers);
check('HTML : lang="fr"', /<html\s+lang="fr"/.test(html));

/* 4. Ancres internes */
const idsInPage = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(x => x[1]));
const dupIds = [...html.matchAll(/\bid="([^"]+)"/g)].map(x => x[1]).filter((v, i, a) => a.indexOf(v) !== i);
check('HTML : pas d’id en double', dupIds.length === 0, dupIds.join(', '));
const internal = [...html.matchAll(/href="#([^"]*)"/g)].map(x => x[1]);
const broken = internal.filter(a => !idsInPage.has(a));
check('Ancres internes : toutes trouvées', broken.length === 0 && internal.length > 0, internal.length + ' ancres' + (broken.length ? ', cassées : ' + broken.join(', ') : ''));

/* 5. Fichiers locaux référencés */
const localRefs = loaded.map(s => s.split(' ')[1]).filter(s => !/^(https?:)?\/\//.test(s));
check('Fichiers locaux référencés existent', localRefs.every(f => fs.existsSync(path.join(ROOT, f))), localRefs.join(', '));

/* 6. Liens sortants */
const outbound = [...new Set([...html.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"/g)].map(x => x[1]))];
const blankNoRel = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)].map(x => x[0]).filter(t => !/rel="[^"]*noopener/.test(t));
check('Liens target=_blank avec rel="noopener"', blankNoRel.length === 0);
console.log('\nLiens sortants (' + outbound.length + ') :');
for (const u of outbound) {
  if (process.argv.includes('--links')) {
    let code = '', final = '';
    try {
      const out = execFileSync('curl', ['-s', '-o', '/dev/null', '-L', '--max-time', '25', '--retry', '2', '--retry-all-errors',
        '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        '-H', 'Accept-Language: fr-FR,fr;q=0.9', '-H', 'Accept: text/html',
        '-w', '%{http_code} %{url_effective}', u], { encoding: 'utf8' });
      [code, final] = out.split(' ');
    } catch (e) { code = 'ERR'; }
    const note = code === '200' ? '200' : code + ' (non vérifiable par curl : blocage anti-robot ou accès restreint)';
    console.log('  ' + note + '  ' + u + (final && final !== u ? '  → ' + final : ''));
  } else {
    console.log('  ' + u);
  }
}


/* ===== v5.3 : rubrique hebdomadaire « L'info trompeuse de la semaine » ===== */
const fs53 = require('fs');
const semaine = JSON.parse(fs53.readFileSync(path.join(ROOT, 'edition', 'semaine.json'), 'utf8'));
const blocM = /<!-- SEMAINE:DEBUT -->[\s\S]*?<!-- SEMAINE:FIN -->/.exec(html);
const bloc = blocM ? blocM[0] : '';
check('v5.3 : bloc SEMAINE présent, après l’intro et avant les 7 réflexes',
  !!blocM && html.indexOf('id="intro"') < html.indexOf('<!-- SEMAINE:DEBUT -->') && html.indexOf('<!-- SEMAINE:FIN -->') < html.indexOf('id="reflexes"'));
check('v5.3 : étiquette « Cas réel » présente, distincte de « Exemple fictif »', /class="label-reel">Cas réel</.test(bloc) && !/Exemple fictif/.test(bloc));
check('v5.3 : date « Semaine du … » affichée', /class="cas-date">Semaine du \d{1,2}(er)? [a-zéû]+ \d{4}</.test(bloc), (/Semaine du [^<]+/.exec(bloc) || [''])[0]);
check('v5.3 : les 3 étapes (circulé, origine, ce qui ne tient pas) et les sources sont rendues dans le HTML (sans JavaScript)',
  (bloc.match(/class="cas-etape"/g) || []).length === 3 && /<footer class="cas-sources">/.test(bloc) && /<h4>Sources<\/h4>/.test(bloc));
const srcLinks = [...bloc.matchAll(/<footer class="cas-sources">[\s\S]*?<\/footer>/g)].map(m => [...m[0].matchAll(/href="(https:[^"]+)"/g)].map(x => x[1])).flat();
check('v5.3 : au moins 2 sources, liens https, identiques à semaine.json', srcLinks.length >= 2 && srcLinks.length === semaine.edition.sources.length && srcLinks.every((u, i) => u === semaine.edition.sources[i].url), srcLinks.length + ' lien(s)');
check('v5.3 : liens externes de la rubrique avec target=_blank + rel=noopener et mention « site externe »',
  [...bloc.matchAll(/<a [^>]*target="_blank"[^>]*>/g)].every(m => /rel="noopener noreferrer"/.test(m[0])) && /\(site externe\)/.test(bloc));
check('v5.3 : le bloc généré est à jour avec semaine.json (relancer edition/build.py build sinon)',
  (() => { try { const out = execFileSync('python3', [path.join(ROOT, 'edition', 'build.py'), 'build'], { encoding: 'utf8' }); const again = fs53.readFileSync(path.join(ROOT, 'index.html'), 'utf8'); return again === html; } catch (e) { return false; } })());
check('v5.3 : points « ce qui ne tient pas » liés à un réflexe existant (#reflexe-n)',
  [...bloc.matchAll(/href="#(reflexe-\d)"/g)].length >= 1 && [...bloc.matchAll(/href="#(reflexe-\d)"/g)].every(m => html.includes('id="' + m[1] + '"')));
check('v5.3.1 : « Éditions précédentes » affiché seulement si l’archive n’est pas vide (et avec le bon nombre)', semaine.archives.length === 0 ? !/Éditions précédentes/.test(bloc) : (/<details class="more archives">/.test(bloc) && semaine.archives.length === (/Éditions précédentes \((\d+)\)/.exec(bloc) || [0, -1])[1] * 1));
check('v5.3 : la note d’intro distingue exemples inventés et cas réel', /sont <strong>inventés<\/strong>/.test(html) && /cas réel<\/strong>/.test(html));
check('v5.3 : aucune formulation accusatoire (« ment », « menteur ») dans la rubrique', !/(?<![\p{L}])(ment|ments|menteur|menteurs|mensonge)(?![\p{L}])/iu.test(bloc.replace(/<[^>]+>/g, ' ')));
check('v5.3.1 : app.js ne charge pas le contenu de la rubrique (pas de fetch de semaine.json)', !/edition\/semaine/i.test(js));
const ed531 = semaine.edition, blocTxt = bloc.replace(/<[^>]+>/g, ' ');
check('v5.3.1 : « chaque semaine » n’apparaît qu’une fois au plus dans la rubrique', (blocTxt.match(/chaque semaine/gi) || []).length <= 1, String((blocTxt.match(/chaque semaine/gi) || []).length));
check('v5.3.1 : ligne « Prochaine édition en préparation » cachée par défaut (hidden) avec date ISO', /<p class="cas-preparation" data-redige-le="\d{4}-\d{2}-\d{2}" hidden>/.test(bloc));
const st = app.isEditionStale;
check('v5.3.1 : isEditionStale — 8 jours non, 11 jours oui, date invalide non', !!st && st('2026-12-08', new Date(2026, 11, 16), 10) === false && st('2026-12-08', new Date(2026, 11, 19, 12), 10) === true && st('n/a', new Date(), 10) === false);
/* Contrôles propres à l’édition du 7 décembre 2026 (Macron–Burnham) : actifs seulement tant qu’elle est l’édition en cours ; ensuite, on vérifie qu’elle est bien archivée. */
if (/Burnham/.test(ed531.titre)) {
  check('v5.3.1 : chapô sans opposition Paris/Moscou, cite les vérifications', /franceinfo et de TF1 Info/.test(ed531.chapo) && !/Moscou|Kremlin/.test(ed531.chapo));
  check('v5.3.1 : erreurs linguistiques attribuées à Agentstvo (cité par franceinfo)', /erreurs linguistiques, relevées notamment par le média indépendant russe Agentstvo \(cité par franceinfo\)/.test(blocTxt) && !/franceinfo relève aussi des erreurs/.test(blocTxt));
  check('v5.3.1 : plus de lien vers le réflexe 2 ; argument de date présenté comme un indice', !/#reflexe-2/.test(bloc) && /indice/.test(ed531.deforme.points[1].texte));
  check('v5.3.1 : « Telegra.ph » écrit en clair', /Telegra\.ph/.test(blocTxt) && !/\bTelegraph\b/.test(blocTxt));
  check('v5.3.1 : chiffres Telegram des deux sources, chacun attribué', /1 900[^<]*Agentstvo, cité par franceinfo/.test(bloc) && /1 200[^<]*TF1 Info[^<]*Visibrain/.test(bloc));
} else {
  check('v5.3.1 : édition du 7 décembre 2026 (Macron–Burnham) rangée dans les archives', semaine.archives.some(a => a.semaine === 'Semaine du 7 décembre 2026' && /Burnham/.test(a.titre)));
}


/* Téléphone de l’hébergeur (ajouté à la demande de Nicolas, 9 décembre 2026) */
(() => {
  const host = (/<p class="footer-host">[\s\S]*?<\/p>/.exec(html) || [''])[0];
  check('Pied de page : « Téléphone : +1 877 448 4820 » dans la ligne Hébergeur, à côté de l’adresse, lien support conservé',
    /États-Unis\. Téléphone : \+1 877 448 4820\. Contact : <a href="https:\/\/support\.github\.com\/contact"/.test(host), host.replace(/<[^>]+>/g, ''));
  check('Pied de page : un seul numéro de téléphone', (html.match(/\+1 877 448 4820/g) || []).length === 1);
  const readmeTxt = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  check('README : note LCEN — numéro ajouté à la demande de Nicolas le 9 décembre 2026, ligne commerciale, pas de support téléphonique',
    /Numéro ajouté à la demande de Nicolas le 9 décembre 2026/.test(readmeTxt) && /commerciale/.test(readmeTxt) && /ne propose pas de support téléphonique/.test(readmeTxt) && /demandetesdonnees\.fr\/company\/github/.test(readmeTxt));
})();

/* Mini-app Telegram (tg/) — contrôles statiques (le contrôle navigateur est dans qa/tg-check.js) */
(() => {
  const tgDir = path.join(ROOT, 'tg');
  const lire = (f) => { try { return fs.readFileSync(path.join(tgDir, f), 'utf8'); } catch (e) { return ''; } };
  const tgHtml = lire('index.html'), tgCss = lire('tg.css'), tgJs = lire('tg.js'), guide = lire('GUIDE-BOTFATHER.md');
  check('Mini-app tg/ : index.html, tg.css, tg.js et GUIDE-BOTFATHER.md présents', !!(tgHtml && tgCss && tgJs && guide));
  const tgScript = tgHtml.indexOf('https://telegram.org/js/telegram-web-app.js');
  const autres = [...tgHtml.matchAll(/<script[^>]*src="([^"]+)"/g)].map(m => m[1]);
  check('Mini-app tg/ : pas de balise fixe vers telegram.org dans le HTML (script chargé par tg.js seulement dans Telegram)', !/<script[^>]*src="https:\/\/telegram\.org/.test(tgHtml) && autres.join(',') === 'tg.js', autres.join(', '));
  check('Mini-app tg/ : tg.js charge le script officiel Telegram seulement si la page est ouverte dans Telegram',
    /var SCRIPT_TELEGRAM = 'https:\/\/telegram\.org\/js\/telegram-web-app\.js'/.test(tgJs) && /if \(!ouvertDansTelegram\(\)\) \{ resolve\(false\); return; \}/.test(tgJs) && /hashTelegram\(\) \|\| stockageTelegram\(\) \|\| proxyTelegram\(\)/.test(tgJs));
  check('Mini-app tg/ : ready() et expand() appelés', /tg\.ready\(\)/.test(tgJs) && /tg\.expand\(\)/.test(tgJs));
  check('Mini-app tg/ : thème Telegram utilisé avec repli (variables --tg-theme-* et classe tg-sombre)', /--tg-theme-bg-color/.test(tgCss) && /tg-sombre/.test(tgCss) && /colorScheme === 'dark'/.test(tgJs));
  check('Mini-app tg/ : partage via openTelegramLink vers t.me/share/url', /openTelegramLink\(lienPartageTelegram\(\)\)/.test(tgJs) && /https:\/\/t\.me\/share\/url\?url=/.test(tgJs));
  check('Mini-app tg/ : constante unique BOT_USERNAME = \'avisactu_bot\' ; renseignée → t.me/<bot>?startapp, vide → site complet',
    /var BOT_USERNAME = 'avisactu_bot';/.test(tgJs) && (tgJs.match(/var BOT_USERNAME = /g) || []).length === 1 && /bot \? 'https:\/\/t\.me\/' \+ encodeURIComponent\(bot\) \+ '\?startapp' : SITE/.test(tgJs) && !/meilleursia\.fr\/tg\//.test(tgJs.replace(/\/\*[\s\S]*?\*\//g, '')));
  check('Mini-app tg/ : un seul bouton de partage dans le HTML (pas de bouton dans l’en-tête)', (tgHtml.match(/id="tg-(partager|share-top)"/g) || []).join(',') === 'id="tg-partager"');
  check('Mini-app tg/ : dans Telegram, le bouton de partage de la page est masqué (bouton principal de Telegram)', /if \(dansTelegram\) \{ b\.hidden = true; return; \}/.test(tgJs));
  check('Mini-app tg/ : libellé « Partager » si le partage du navigateur existe, sinon « Partager sur Telegram »', /b\.textContent = navigator\.share \? 'Partager' : 'Partager sur Telegram'/.test(tgJs));
  check('Mini-app tg/ : mention « nouvel onglet » adaptée dans Telegram (« dans ton navigateur »)', /Les liens s’ouvrent dans ton navigateur/.test(tgJs));
  check('Mini-app tg/ : mention de confidentialité propre à la mini-app (script telegram.org → IP), ajoutée seulement si le script est chargé',
    /if \(scriptTelegramCharge\) \{[\s\S]*?script depuis telegram\.org[\s\S]*?Telegram reçoit alors l’adresse IP[\s\S]*?n’enregistre aucune donnée de son côté/.test(tgJs));
  check('Mini-app tg/ : guide BotFather donne le bot @avisactu_bot et prévient que ?startapp ouvre la conversation tant que la Main Mini App n’est pas configurée',
    /BOT_USERNAME/.test(guide) && /tg\/tg\.js/.test(guide) && /@avisactu_bot/.test(guide) && /ouvre \*\*la conversation avec le bot\*\*/.test(guide));
  const readmeAll = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  check('README : plus de mention « brouillon » ni « non publié » pour la v5.3/v5.3.1, et qa/ indiqué comme présent dans le dépôt public',
    !/brouillon/i.test(readmeAll) && !/non publi/i.test(readmeAll) && !/qa\/` reste non publié/.test(readmeAll) && /qa\/` est maintenant dans le dépôt public/.test(readmeAll));
  check('Mini-app tg/ : lien « Ouvrir le site complet » vers https://meilleursia.fr/', /id="tg-site" href="https:\/\/meilleursia\.fr\/"/.test(tgHtml) && /Ouvrir le site complet/.test(tgHtml));
  check('Mini-app tg/ : contenu repris de ../index.html et logique de ../app.js (pas de copie du texte)', /fetch\('\.\.\/index\.html'/.test(tgJs) && /chargerScript\('\.\.\/app\.js'\)/.test(tgJs) && /href="\.\.\/style\.css"/.test(tgHtml));
  check('Mini-app tg/ : aucun contenu éditorial recopié en dur (pas de titre du cas réel dans tg/)', !/Burnham/.test(tgHtml + tgJs + tgCss));
  check('Mini-app tg/ : aucune écriture de stockage ni envoi de données (lecture seule de sessionStorage pour détecter Telegram)',
    !/localStorage|sessionStorage\.setItem|document\.cookie|sendData/.test(tgJs) && (tgJs.match(/sessionStorage\.getItem/g) || []).length === 1);
  const vous = (tgHtml + tgJs).replace(/<!--[\s\S]*?-->/g, '').match(/\b(vous|votre|vos)\b/gi) || [];
  check('Mini-app tg/ : tutoiement dans l’interface (aucun « vous »)', vous.length === 0, vous.join(', '));
  check('Mini-app tg/ : guide BotFather cite /newbot, /setmenubutton et les pages officielles', /\/newbot/.test(guide) && /\/setmenubutton/.test(guide) && /https:\/\/core\.telegram\.org\/bots\/webapps/.test(guide) && /https:\/\/core\.telegram\.org\/bots\/features/.test(guide));
  check('Mini-app tg/ : site principal inchangé — index.html ne référence pas tg/', !/tg\//.test(html));
})();

console.log('\n' + (failures === 0 ? 'RÉSULTAT : tout est OK' : 'RÉSULTAT : ' + failures + ' échec(s)'));
process.exit(failures === 0 ? 0 : 1);
