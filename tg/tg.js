/* Avis actu — mini-app Telegram (https://meilleursia.fr/tg/)
   Contenu : repris tel quel de la page principale (../index.html), rubrique par rubrique.
   L'exercice et la démo « plusieurs angles » sont animés par ../app.js (chargé après l'insertion du contenu).
   Aucun serveur, aucune donnée envoyée par nous, aucun stockage écrit par nous. Fonctionne aussi dans un navigateur normal. */
(function () {
  'use strict';

  /* ======================= RÉGLAGE =======================
     Nom d'utilisateur du bot Telegram, SANS le @ (exemple : 'avisactu_bot').
     - Renseigné : le bouton « Partager » partage https://t.me/<BOT_USERNAME>?startapp,
       qui ouvre la mini-app dans Telegram (à condition que la « Main Mini App » du bot soit configurée).
     - Vide : le bouton « Partager » partage le site complet https://meilleursia.fr/ .
     Voir GUIDE-BOTFATHER.md. */
  var BOT_USERNAME = 'avisactu_bot';
  /* ======================================================= */

  var SITE = 'https://meilleursia.fr/';
  var SCRIPT_TELEGRAM = 'https://telegram.org/js/telegram-web-app.js';
  var VUES = ['semaine', 'reflexes', 'exercice', 'angles', 'outils'];

  var tg = null;
  var dansTelegram = false;
  var scriptTelegramCharge = false;

  /* ---------- Détection « ouvert dans Telegram » AVANT de charger le script Telegram ----------
     Telegram transmet ses paramètres de lancement dans le fragment d'URL (#tgWebAppData=…&tgWebAppPlatform=…)
     et les garde dans sessionStorage (clé « __telegram__initParams ») pour les rechargements.
     Les applis mobiles et de bureau ajoutent aussi un objet « proxy » à la fenêtre. */
  function hashTelegram() {
    return /[#&?]tgWebApp(Data|Platform|Version|ThemeParams)=/.test(location.hash || '');
  }
  function stockageTelegram() {
    try {
      var s = window.sessionStorage && sessionStorage.getItem('__telegram__initParams');
      return !!(s && /tgWebApp/.test(s));
    } catch (e) { return false; }
  }
  function proxyTelegram() {
    return typeof window.TelegramWebviewProxy !== 'undefined' ||
      !!(window.external && typeof window.external.notify === 'function');
  }
  function ouvertDansTelegram() {
    return hashTelegram() || stockageTelegram() || proxyTelegram();
  }
  /* On ne touche jamais au fragment d'URL s'il contient les paramètres de Telegram. */
  function hashEstAncre() {
    var h = (location.hash || '').replace(/^#/);
    return !!h && !/tgWebApp/.test(h) && !!document.getElementById(h);
  }

  function chargerTelegram() {
    return new Promise(function (resolve) {
      if (!ouvertDansTelegram()) { resolve(false); return; }
      var s = document.createElement('script');
      s.src = SCRIPT_TELEGRAM;
      s.onload = function () { scriptTelegramCharge = true; resolve(true); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
  }

  /* ---------- Telegram : thème ---------- */
  function appliquerTheme() {
    if (!tg) return;
    var sombre = tg.colorScheme === 'dark';
    document.documentElement.classList.toggle('tg-sombre', sombre);
    try {
      if (tg.isVersionAtLeast && tg.isVersionAtLeast('6.1') && tg.setHeaderColor) tg.setHeaderColor(sombre ? 'secondary_bg_color' : '#0B1B3B');
      if (tg.isVersionAtLeast && tg.isVersionAtLeast('6.1') && tg.setBackgroundColor) tg.setBackgroundColor(sombre ? 'bg_color' : '#FFFFFF');
    } catch (e) { /* anciennes versions : on garde les couleurs par défaut */ }
  }

  function retourHaptique(type) {
    try {
      if (dansTelegram && tg.HapticFeedback && tg.HapticFeedback.impactOccurred) tg.HapticFeedback.impactOccurred(type || 'light');
    } catch (e) { /* ignoré */ }
  }

  /* ---------- Navigation entre rubriques : pile d'historique ----------
     Chaque changement de rubrique ajoute une entrée à l'historique du navigateur (sans modifier l'URL,
     pour ne pas effacer les paramètres de Telegram). Le bouton retour de Telegram et le bouton
     « précédent » du navigateur reviennent à la rubrique précédente ; à la racine, le bouton retour est caché. */
  var vueCourante = 'semaine';
  var pile = ['semaine'];   /* notre pile de rubriques (le 1er élément est la racine) */
  var entreesNav = 0;       /* entrées d'historique du navigateur ajoutées par nous au-dessus de la racine */
  function profondeur() { return pile.length - 1; }

  function afficherVue(nom, cible) {
    if (VUES.indexOf(nom) === -1) nom = 'semaine';
    vueCourante = nom;
    VUES.forEach(function (v) {
      var vue = document.querySelector('.tg-vue[data-vue="' + v + '"]');
      if (vue) vue.hidden = v !== nom;
    });
    var liens = document.querySelectorAll('#tg-tabs-list a');
    Array.prototype.forEach.call(liens, function (a) {
      if (a.getAttribute('data-vue') === nom) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (cible && cible.id !== nom && cible.scrollIntoView) cible.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
    majBoutonsTelegram();
  }

  function allerVers(nom, cible) {
    if (nom !== vueCourante) {
      pile.push(nom);
      entreesNav += 1;
      try { history.pushState({ tgNav: true, entreesNav: entreesNav, vue: nom }, ''); } catch (e) { /* ignoré */ }
    }
    afficherVue(nom, cible);
  }

  function majBoutonsTelegram() {
    if (!dansTelegram) return;
    try {
      if (tg.BackButton) {
        if (profondeur() > 0) tg.BackButton.show();
        else tg.BackButton.hide();
      }
    } catch (e) { /* ignoré */ }
  }

  /* ---------- Partage ---------- */
  function urlPartagee() {
    var bot = String(BOT_USERNAME || '').replace(/^@/, '').trim();
    return bot ? 'https://t.me/' + encodeURIComponent(bot) + '?startapp' : SITE;
  }

  function lienPartageTelegram() {
    var texte = 'Avis actu — Se faire son propre avis sur l’actu';
    return 'https://t.me/share/url?url=' + encodeURIComponent(urlPartagee()) + '&text=' + encodeURIComponent(texte);
  }

  function partager() {
    retourHaptique('light');
    if (dansTelegram && tg.openTelegramLink) { tg.openTelegramLink(lienPartageTelegram()); return; }
    if (navigator.share) {
      navigator.share({ title: 'Avis actu', text: 'Se faire son propre avis sur l’actu', url: urlPartagee() }).catch(function () {});
      return;
    }
    window.open(lienPartageTelegram(), '_blank', 'noopener');
  }

  /* Un seul bouton de partage :
     - dans Telegram : le bouton principal de Telegram (« Partager ») ;
     - hors Telegram : un seul bouton dans la page, « Partager » si le partage du navigateur existe,
       sinon « Partager sur Telegram » (ouvre la page de partage t.me). */
  function reglerBoutonPartage() {
    var b = document.getElementById('tg-partager');
    if (!b) return;
    if (dansTelegram) { b.hidden = true; return; }
    b.hidden = false;
    b.textContent = navigator.share ? 'Partager' : 'Partager sur Telegram';
  }

  /* ---------- Contenu repris de la page principale ---------- */
  function nettoyer(section) {
    Array.prototype.forEach.call(section.querySelectorAll('aside.rail, figure.photo, noscript'), function (n) { n.remove(); });
    return section;
  }

  /* Dans Telegram, les liens externes s'ouvrent dans le navigateur (openLink), pas dans un nouvel onglet. */
  function adapterMentionLiens(racine) {
    if (!dansTelegram) return;
    var tous = racine.querySelectorAll('p, li, span');
    Array.prototype.forEach.call(tous, function (el) {
      if (el.querySelector('a, strong, em, span')) return;
      if (el.textContent.indexOf('Les liens s’ouvrent dans un nouvel onglet') !== -1) {
        el.textContent = el.textContent.replace('Les liens s’ouvrent dans un nouvel onglet', 'Les liens s’ouvrent dans ton navigateur');
      }
    });
  }

  function construireVues(doc) {
    var conteneur = document.getElementById('tg-vues');
    var groupes = {
      semaine: ['semaine'],
      reflexes: ['reflexes'],
      exercice: ['exercice'],
      angles: ['angles'],
      outils: ['outils', 'apres']
    };
    VUES.forEach(function (v) {
      var vue = document.createElement('div');
      vue.className = 'tg-vue';
      vue.setAttribute('data-vue', v);
      vue.hidden = v !== 'semaine';
      groupes[v].forEach(function (id) {
        var s = doc.getElementById(id);
        if (s) vue.appendChild(nettoyer(document.importNode(s, true)));
      });
      adapterMentionLiens(vue);
      conteneur.appendChild(vue);
    });

    var cible = document.getElementById('tg-footer');
    var pied = doc.querySelector('footer.site-footer .footer-inner');
    if (pied) {
      Array.prototype.forEach.call(pied.children, function (p) {
        if (p.classList.contains('footer-title')) return;
        cible.appendChild(document.importNode(p, true));
      });
    }
    /* Mention propre à la mini-app : le script officiel de Telegram n'est chargé que dans Telegram. */
    if (scriptTelegramCharge) {
      var p = document.createElement('p');
      p.className = 'tg-confidentialite';
      p.textContent = 'Mini-app Telegram : cette page charge aussi un script depuis telegram.org. ' +
        'Comme pour tout fichier téléchargé sur Internet, le serveur de Telegram reçoit alors l’adresse IP de l’appareil. ' +
        'Cette mini-app n’enregistre aucune donnée de son côté.';
      cible.appendChild(p);
    }
  }

  function chargerScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.body.appendChild(s);
    });
  }

  /* ---------- Liens internes (#…) et liens externes ---------- */
  function gererClics() {
    document.addEventListener('click', function (ev) {
      var a = ev.target.closest ? ev.target.closest('a') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (href.charAt(0) === '#') {
        var id = href.slice(1);
        var el = document.getElementById(id);
        if (!el) return;
        ev.preventDefault();
        var vue = el.closest('.tg-vue');
        if (a.closest('#tg-tabs-list')) retourHaptique('light');
        allerVers(vue ? vue.getAttribute('data-vue') : vueCourante, el);
        return;
      }
      if (/^https?:\/\//i.test(href) && dansTelegram) {
        if (a.id === 'tg-site') { ev.preventDefault(); tg.openLink ? tg.openLink(SITE) : window.open(SITE, '_blank', 'noopener'); return; }
        if (tg.openLink) { ev.preventDefault(); tg.openLink(href); }
      }
    });

    window.addEventListener('popstate', function (e) {
      var st = e.state;
      if (st && st.tgNav && typeof st.entreesNav === 'number') {
        /* Retour dans NOS entrées : on dépile d'autant (sans descendre sous la racine). */
        var n = Math.max(0, entreesNav - st.entreesNav);
        entreesNav = Math.min(entreesNav, st.entreesNav);
        while (n > 0 && pile.length > 1) { pile.pop(); n -= 1; }
      } else {
        /* Entrée antérieure à la mini-app : retour à la racine. */
        entreesNav = 0;
        pile = [pile[0]];
      }
      afficherVue(pile[pile.length - 1], null);
    });
  }

  function vueDeLAncre() {
    var el = document.getElementById((location.hash || '').replace(/^#/, ''));
    var vue = el && el.closest ? el.closest('.tg-vue') : null;
    return vue ? vue.getAttribute('data-vue') : 'semaine';
  }

  function initTelegram() {
    tg = (window.Telegram && window.Telegram.WebApp) ? window.Telegram.WebApp : null;
    dansTelegram = !!(tg && tg.platform && tg.platform !== 'unknown');
    document.documentElement.classList.toggle('tg-dans-telegram', dansTelegram);
    if (!tg) return;
    try { tg.ready(); } catch (e) { /* ignoré */ }
    try { tg.expand(); } catch (e) { /* ignoré */ }
    appliquerTheme();
    if (tg.onEvent) tg.onEvent('themeChanged', appliquerTheme);
    if (dansTelegram && tg.BackButton && tg.BackButton.onClick) {
      tg.BackButton.onClick(function () {
        if (profondeur() <= 0) return;
        retourHaptique('light');
        if (entreesNav > 0) {
          history.back(); /* déclenche popstate, qui dépile et affiche la rubrique précédente */
        } else {
          /* Aucune entrée à nous : on dépile nous-mêmes, sans quitter la mini-app. */
          pile.pop();
          afficherVue(pile[pile.length - 1], null);
        }
      });
    }
    if (dansTelegram && tg.MainButton) {
      try {
        tg.MainButton.setParams({ text: 'Partager', is_visible: true });
        tg.MainButton.onClick(partager);
      } catch (e) { /* ignoré */ }
    }
  }

  function demarrer() {
    chargerTelegram().then(function () {
      initTelegram();
      reglerBoutonPartage();
      var b = document.getElementById('tg-partager');
      if (b) b.addEventListener('click', partager);
      gererClics();

      var etat = document.getElementById('tg-etat');
      fetch('../index.html', { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (txt) {
          var doc = new DOMParser().parseFromString(txt, 'text/html');
          construireVues(doc);
          etat.hidden = true;
          return chargerScript('../app.js');
        })
        .then(function () {
          var ancre = hashEstAncre();
          var cible = ancre ? document.getElementById(location.hash.slice(1)) : null;
          var depart = ancre ? vueDeLAncre() : 'semaine';
          pile = [depart];
          entreesNav = 0;
          try { history.replaceState({ tgNav: true, entreesNav: 0, vue: depart }, ''); } catch (e) { /* ignoré */ }
          afficherVue(depart, cible);
        })
        .catch(function () {
          etat.hidden = false;
          etat.textContent = '';
          etat.appendChild(document.createTextNode('Le contenu n’a pas pu être chargé ici. '));
          var a = document.createElement('a');
          a.href = SITE;
          a.textContent = 'Ouvrir le site complet';
          etat.appendChild(a);
        });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();
})();
