#!/usr/bin/env node
/* Contrôle de la mini-app Telegram (tg/) avec Chrome headless (protocole DevTools), sans dépendance.
   Usage : node qa/tg-check.js [dossier-captures]
   Lance un petit serveur local sur /workspace/avis-actu, vérifie les vues, le partage, le bouton retour
   (avec une fausse API Telegram injectée avant le chargement) et enregistre des captures 360 px et 1280 px. */
'use strict';
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.argv[2] || '/workspace/avis-actu-shots';
const PORT = 18791, DBG = 19393;
let failures = 0;
const check = (name, ok, detail) => { console.log((ok ? 'OK   ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) failures++; };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const getJson = (u) => new Promise((res, rej) => http.get(u, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } }); }).on('error', rej));

const FAKE_TG = `
(function () {
  var calls = window.__tgCalls = [];
  var handlers = {};
  function btn(name) { return { isVisible: false, show: function () { this.isVisible = true; calls.push(name + '.show'); }, hide: function () { this.isVisible = false; calls.push(name + '.hide'); },
    onClick: function (f) { handlers[name] = f; }, setParams: function (p) { this.params = p; calls.push(name + '.setParams:' + p.text); } }; }
  window.Telegram = { WebApp: {
    platform: 'android', colorScheme: window.__tgDark ? 'dark' : 'light', version: '8.0',
    themeParams: {},
    ready: function () { calls.push('ready'); }, expand: function () { calls.push('expand'); },
    isVersionAtLeast: function () { return true; }, setHeaderColor: function (c) { calls.push('setHeaderColor:' + c); }, setBackgroundColor: function (c) { calls.push('setBackgroundColor:' + c); },
    openTelegramLink: function (u) { calls.push('openTelegramLink:' + u); }, openLink: function (u) { calls.push('openLink:' + u); },
    onEvent: function (n, f) { handlers['ev:' + n] = f; },
    BackButton: btn('BackButton'), MainButton: btn('MainButton'),
    HapticFeedback: { impactOccurred: function (t) { calls.push('haptic:' + t); } }
  } };
  window["__tgTrigger"] = function (k) { if (handlers[k]) handlers[k](); };
})();`;

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
  const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=' + DBG, 'about:blank'], { stdio: 'ignore' });
  try {
    let targets;
    for (let i = 0; i < 40; i++) { try { targets = await getJson('http://127.0.0.1:' + DBG + '/json'); break; } catch (e) { await sleep(250); } }
    const page = targets.find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    let id = 0; const pending = {}; const events = [];
    const send = (method, params = {}) => new Promise(res => { const i = ++id; pending[i] = res; ws.send(JSON.stringify({ id: i, method, params })); });
    let fakeDark = false;
    ws.onmessage = (m) => { const d = JSON.parse(m.data);
      if (d.id && pending[d.id]) { pending[d.id](d.result); delete pending[d.id]; }
      else if (d.method === 'Fetch.requestPaused') {
        send('Fetch.fulfillRequest', { requestId: d.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/javascript' }], body: Buffer.from(fakeFor(fakeDark)).toString('base64') });
      } else if (d.method) events.push(d); };
    await new Promise(r => ws.onopen = r);
    await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
    /* Le script telegram.org est chargé par tg.js seulement si la page est ouverte dans Telegram
       (fragment #tgWebApp…). Pour simuler Telegram, on ajoute ce fragment et on remplace la réponse
       de telegram.org par la fausse API (aucune requête vers Telegram). */
    const TG_HASH = '#tgWebAppData=test&tgWebAppVersion=8.0&tgWebAppPlatform=android';
    await send('Fetch.enable', { patterns: [{ urlPattern: '*telegram.org/js/*' }] });
    const fakeFor = (dark) => (dark ? 'window.__tgDark = true;\n' : '') + FAKE_TG;

    const evaluate = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (!r) throw new Error('pas de réponse CDP pour : ' + expr.slice(0, 120)); if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description)); return r.result ? r.result.value : undefined; };
    const shot = async (file, full) => {
      const p = { format: 'png', captureBeyondViewport: !!full };
      if (full) { const m = await send('Page.getLayoutMetrics'); p.clip = { x: 0, y: 0, width: m.cssContentSize.width, height: Math.min(m.cssContentSize.height, 6000), scale: 1 }; }
      const r = await send('Page.captureScreenshot', p);
      fs.writeFileSync(path.join(SHOTS, file), Buffer.from(r.data, 'base64'));
    };
    const open = async (width, opts = {}) => {
      fakeDark = !!opts.dark;
      try { await evaluate('sessionStorage.clear()'); } catch (e) {}
      await send('Emulation.setDeviceMetricsOverride', { width, height: width < 600 ? 780 : 900, deviceScaleFactor: 1, mobile: width < 600 });
      events.length = 0;
      events.length = 0;
      open.n = (open.n || 0) + 1;
      /* paramètre ?qa= pour forcer un vrai rechargement (sinon seul le fragment changerait) */
      await send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/tg/?qa=' + open.n + (opts.tg ? TG_HASH : '') + (opts.hash || '') });
      await sleep(1800);
    };

    /* 1. Navigateur normal, 360 px */
    await open(360);
    const base = await evaluate(`(() => {
      const vues = [...document.querySelectorAll('.tg-vue')].map(v => v.getAttribute('data-vue') + (v.hidden ? ':cachée' : ':visible'));
      const sem = document.querySelector('.tg-vue[data-vue="semaine"]');
      return {
        vues, etat: document.getElementById('tg-etat').hidden,
        titreCas: (sem.querySelector('#titre-cas') || {}).textContent || '',
        etapes: sem.querySelectorAll('.cas-etape').length,
        sources: sem.querySelectorAll('.cas-sources a').length,
        scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
        partage: !!document.getElementById('tg-partager'), site: (document.getElementById('tg-site') || {}).href,
        quiz: !!document.getElementById('quiz') && document.querySelectorAll('#quiz .quiz-answers .btn').length,
        angles: document.querySelectorAll('#angle-buttons .btn').length,
        rails: document.querySelectorAll('.tg-vue aside.rail, .tg-vue figure.photo').length,
        telegram: [...document.scripts].some(s => s.src === 'https://telegram.org/js/telegram-web-app.js'),
        requetesTelegram: 0,
        boutonsPartage: [...document.querySelectorAll('button, a')].filter(b => /partager/i.test(b.textContent) && !b.hidden && getComputedStyle(b).display !== 'none').map(b => b.textContent.trim()),
        pied: document.getElementById('tg-footer').textContent
      }; })()`);
    const reqTg = () => events.filter(e => e.method === 'Network.requestWillBeSent' && /telegram\.org/.test(e.params.request.url)).length;
    check('Mini-app : contenu chargé (message « Chargement… » masqué)', base.etat === true);
    check('Mini-app : 5 rubriques (semaine, réflexes, exercice, angles, outils), seule « semaine » visible au départ',
      base.vues.join(',') === 'semaine:visible,reflexes:cachée,exercice:cachée,angles:cachée,outils:cachée', base.vues.join(', '));
    const semaine = JSON.parse(fs.readFileSync(path.join(ROOT, 'edition', 'semaine.json'), 'utf8'));
    check('Mini-app : titre du cas réel identique à semaine.json', base.titreCas === semaine.edition.titre, base.titreCas);
    check('Mini-app : 3 étapes et les sources du cas réel', base.etapes === 3 && base.sources === semaine.edition.sources.length, base.etapes + ' étapes, ' + base.sources + ' sources');
    check('Mini-app 360 px : pas de débordement horizontal', base.scrollW <= base.innerW, base.scrollW + ' / ' + base.innerW);
    check('Mini-app : bouton « Partager » et lien « Ouvrir le site complet » (https://meilleursia.fr/)', base.partage && base.site === 'https://meilleursia.fr/', base.site);
    check('Mini-app : exercice animé par app.js (3 boutons de réponse) et 4 angles', base.quiz === 3 && base.angles === 4, base.quiz + ' / ' + base.angles);
    check('Mini-app : colonnes de marge et cadres photo retirés', base.rails === 0, String(base.rails));
    check('Hors Telegram : le script telegram.org n’est PAS chargé (aucune requête vers telegram.org)', !base.telegram && reqTg() === 0, 'requêtes telegram.org : ' + reqTg());
    check('Hors Telegram : un seul bouton de partage dans la page', base.boutonsPartage.length === 1, base.boutonsPartage.join(' | '));
    const aNavigatorShare = await evaluate(`!!navigator.share`);
    check('Hors Telegram : libellé du bouton conforme (' + (aNavigatorShare ? 'partage du navigateur → « Partager »' : 'sans partage navigateur → « Partager sur Telegram »') + ')',
      base.boutonsPartage[0] === (aNavigatorShare ? 'Partager' : 'Partager sur Telegram'), base.boutonsPartage[0]);
    check('Hors Telegram : pas de mention Telegram dans le pied de page (script non chargé)', !/telegram/i.test(base.pied));
    for (const W of [320, 360]) {
      if (W !== 360) { await open(W); }
      const tabs = await evaluate(`(() => { const ul = document.getElementById('tg-tabs-list'); const r = ul.getBoundingClientRect();
        const items = [...ul.querySelectorAll('a')].map(a => { const b = a.getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(a); const t = range.getBoundingClientRect();
          return { txt: a.textContent, visible: b.left >= r.left - 0.5 && b.right <= r.right + 0.5 && t.left >= 0 && t.right <= window.innerWidth }; });
        return { scroll: ul.scrollWidth, client: ul.clientWidth, items, mask: getComputedStyle(ul).maskImage + ' ' + getComputedStyle(ul).webkitMaskImage }; })()`);
      check('Onglets ' + W + ' px : les 5 onglets entièrement visibles, sans défilement ni fondu',
        tabs.items.length === 5 && tabs.items.every(i => i.visible) && tabs.scroll <= tabs.client && !/gradient/.test(tabs.mask),
        tabs.items.map(i => i.txt + (i.visible ? '' : ' (coupé)')).join(', ') + ' — ' + tabs.scroll + '/' + tabs.client);
      if (W === 320) { await shot('tg-320-onglets.png', false); await open(360); }
    }
    await shot('tg-360-semaine.png', false);
    await shot('tg-360-semaine-page.png', true);

    for (const v of ['reflexes', 'exercice', 'angles', 'outils']) {
      await evaluate(`document.querySelector('#tg-tabs-list a[data-vue="${v}"]').click()`);
      await sleep(300);
      const st = await evaluate(`(() => { const vis = [...document.querySelectorAll('.tg-vue')].filter(x => !x.hidden).map(x => x.getAttribute('data-vue'));
        return { vis, cur: (document.querySelector('#tg-tabs-list a[aria-current="page"]') || {}).dataset.vue, sw: document.documentElement.scrollWidth, iw: window.innerWidth,
        apres: !!document.querySelector('.tg-vue[data-vue="outils"] #apres') }; })()`);
      check('Mini-app : onglet « ' + v +' » affiche seulement cette rubrique', st.vis.length === 1 && st.vis[0] === v && st.cur === v, st.vis.join(','));
      check('Mini-app 360 px : pas de débordement horizontal (' + v + ')', st.sw <= st.iw, st.sw + ' / ' + st.iw);
      if (v === 'outils') check('Mini-app : rubrique « Et après ? » placée sous « Outils »', st.apres);
      await shot('tg-360-' + v + '.png', false);
    }
    /* lien « Réflexe n » dans le cas réel → bascule vers la rubrique Réflexes */
    await evaluate(`document.querySelector('#tg-tabs-list a[data-vue="semaine"]').click()`); await sleep(200);
    const lien = await evaluate(`(() => { const a = document.querySelector('.tg-vue[data-vue="semaine"] a.reflexe-lien'); if (!a) return null; a.click();
      return { href: a.getAttribute('href'), vis: [...document.querySelectorAll('.tg-vue')].filter(x => !x.hidden).map(x => x.getAttribute('data-vue'))[0] }; })()`);
    check('Mini-app : un lien « Réflexe n » du cas réel ouvre la rubrique Réflexes', !!lien && lien.vis === 'reflexes', lien ? lien.href + ' → ' + lien.vis : 'aucun lien');

    /* partage hors Telegram : pas d'erreur */
    const share = await evaluate(`(() => { const opened = []; const orig = window.open; window.open = (u) => { opened.push(u); return null; };
      const origShare = navigator.share; try { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); } catch (e) {}
      document.getElementById('tg-partager').click(); window.open = orig; try { Object.defineProperty(navigator, 'share', { value: origShare, configurable: true }); } catch (e) {}
      return opened; })()`);
    check('Partage (navigateur, BOT_USERNAME = avisactu_bot) : lien partagé = https://t.me/avisactu_bot?startapp',
      share.length === 1 && share[0].startsWith('https://t.me/share/url?url=' + encodeURIComponent('https://t.me/avisactu_bot?startapp') + '&'), share[0] || 'rien');
    const shareNat = await evaluate(`(async () => { const got = []; const orig = navigator.share;
      Object.defineProperty(navigator, 'share', { value: (d) => { got.push(d.url); return Promise.resolve(); }, configurable: true });
      document.getElementById('tg-partager').click(); await new Promise(r => setTimeout(r, 100));
      Object.defineProperty(navigator, 'share', { value: orig, configurable: true }); return got; })()`);
    check('Partage (navigateur avec navigator.share, BOT_USERNAME = avisactu_bot) : partage https://t.me/avisactu_bot?startapp', shareNat.length === 1 && shareNat[0] === 'https://t.me/avisactu_bot?startapp', shareNat.join(' | '));

    /* 2. Dans Telegram (fausse API), 360 px */
    await open(360, { tg: true });
    let t = await evaluate(`(window.__tgCalls || []).slice()`);
    const tgLoaded = await evaluate(`[...document.scripts].some(s => s.src === 'https://telegram.org/js/telegram-web-app.js')`);
    check('Dans Telegram (fragment #tgWebApp…) : le script officiel Telegram est chargé', tgLoaded);
    check('Telegram : ready() et expand() appelés', t.includes('ready') && t.includes('expand'), t.join(' | '));
    check('Telegram : bouton principal « Partager » affiché', t.includes('MainButton.setParams:Partager'));
    const vis = `(() => ({ vue: [...document.querySelectorAll('.tg-vue')].filter(x => !x.hidden).map(x => x.getAttribute('data-vue'))[0], hash: location.hash,
      partagePage: [...document.querySelectorAll('#tg-partager, .tg-share-top')].filter(b => !b.hidden && getComputedStyle(b).display !== 'none').length,
      mention: [...document.querySelectorAll('.tg-vue p')].map(p => p.textContent).filter(x => /nouvel onglet|dans ton navigateur/.test(x)),
      pied: document.getElementById('tg-footer').textContent }))()`;
    const backVisible = `(window.__tgCalls.filter(c => /^BackButton\.(show|hide)$/.test(c)).pop() || '')`;
    let v = await evaluate(vis);
    check('Telegram : bouton retour masqué à la racine (Semaine)', (await evaluate(backVisible)) === 'BackButton.hide', await evaluate(backVisible));
    check('Telegram : aucun bouton de partage dans la page (seul le bouton principal de Telegram)', v.partagePage === 0, String(v.partagePage));
    check('Telegram : « Les liens s’ouvrent dans un nouvel onglet » remplacé par « … dans ton navigateur »',
      v.mention.length >= 1 && v.mention.every(x => !/nouvel onglet/.test(x) && /dans ton navigateur/.test(x)), v.mention.length + ' mention(s)');
    check('Telegram : pied de page avec la mention mini-app (GitHub + script telegram.org reçoivent l’IP, rien enregistré par la mini-app)',
      /GitHub enregistre l’adresse IP/.test(v.pied) && /script depuis telegram\.org/.test(v.pied) && /Telegram reçoit alors l’adresse IP/.test(v.pied) && /n’enregistre aucune donnée de son côté/.test(v.pied));
    /* pile : Semaine → Réflexes → Outils → retour → Réflexes → retour → Semaine (racine) */
    await evaluate(`document.querySelector('#tg-tabs-list a[data-vue="reflexes"]').click()`); await sleep(300);
    await evaluate(`document.querySelector('#tg-tabs-list a[data-vue="outils"]').click()`); await sleep(300);
    const b1 = await evaluate(backVisible);
    await evaluate(`window["__tgTrigger"]('BackButton')`); await sleep(500);
    v = await evaluate(vis); const r1 = v.vue;
    await evaluate(`window["__tgTrigger"]('BackButton')`); await sleep(500);
    v = await evaluate(vis); const r2 = v.vue; const b2 = await evaluate(backVisible);
    check('Telegram : bouton retour affiché après avoir changé de rubrique', b1 === 'BackButton.show', b1);
    check('Telegram : retour depuis Outils → rubrique précédente (Réflexes)', r1 === 'reflexes', r1);
    check('Telegram : retour encore → Semaine (racine), bouton retour caché', r2 === 'semaine' && b2 === 'BackButton.hide', r2 + ' / ' + b2);
    check('Telegram : le fragment #tgWebApp… est conservé pendant la navigation', /tgWebAppData=test/.test(v.hash), v.hash);
    await evaluate(`window["__tgTrigger"]('MainButton')`);
    await evaluate(`document.querySelector('.tg-vue[data-vue="semaine"] .cas-sources a').click();`);
    t = await evaluate(`window.__tgCalls.slice()`);
    check('Telegram : bouton principal « Partager » → openTelegramLink vers t.me/share/url?url=https://t.me/avisactu_bot?startapp',
      t.some(c => c.startsWith('openTelegramLink:https://t.me/share/url?url=' + encodeURIComponent('https://t.me/avisactu_bot?startapp') + '&')),
      t.filter(c => c.startsWith('openTelegramLink')).join(' | '));
    check('Telegram : un lien externe (source) s’ouvre avec openLink', t.some(c => c.startsWith('openLink:https://')));
    check('Telegram : retour haptique léger utilisé', t.some(c => c.startsWith('haptic:')));

    /* Captures « dans Telegram » : bas de page (pas de bouton de partage dans la page, mention confidentialité) et mention des liens */
    await evaluate(`window.scrollTo(0, document.body.scrollHeight)`); await sleep(300);
    await shot('tg-360-telegram-bas.png', false);
    await evaluate(`(() => { const p = [...document.querySelectorAll('.tg-vue[data-vue="semaine"] p')].find(p => /dans ton navigateur/.test(p.textContent)); if (p) p.scrollIntoView({ block: 'center' }); })()`); await sleep(300);
    await shot('tg-360-telegram-sources.png', false);

    const piedTel = await evaluate(`document.getElementById('tg-footer').textContent`);
    check('Mini-app : le pied de page repris du site contient « Téléphone : +1 877 448 4820 »', /Téléphone : \+1 877 448 4820/.test(piedTel));

    /* 3. Thème sombre Telegram */
    await open(360, { tg: true, dark: true });
    await evaluate(`(() => { const s = document.documentElement.style; s.setProperty('--tg-theme-bg-color', '#212121'); s.setProperty('--tg-theme-secondary-bg-color', '#181818'); s.setProperty('--tg-theme-text-color', '#ffffff'); s.setProperty('--tg-theme-hint-color', '#aaaaaa'); })()`);
    const dark = await evaluate(`({ cls: document.documentElement.className, bg: getComputedStyle(document.body).backgroundColor, fg: getComputedStyle(document.body).color })`);
    check('Telegram thème sombre : classe tg-sombre et fond sombre', /tg-sombre/.test(dark.cls) && dark.bg === 'rgb(33, 33, 33)', dark.cls + ' / ' + dark.bg + ' / ' + dark.fg);
    await shot('tg-360-sombre-semaine.png', false);

    /* 4. Ordinateur 1280 px */
    await open(1280);
    const desk = await evaluate(`({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, w: document.querySelector('.tg-main').getBoundingClientRect().width })`);
    check('Mini-app 1280 px : pas de débordement horizontal, colonne centrée', desk.sw <= desk.iw && desk.w <= 46 * 17 + 1, desk.sw + ' / ' + desk.iw + ', colonne ' + Math.round(desk.w) + ' px');
    await shot('tg-1280-semaine.png', false);
    await shot('tg-1280-semaine-page.png', true);
    await evaluate(`window.scrollTo(0, document.body.scrollHeight)`); await sleep(300);
    await shot('tg-1280-bas-partager.png', false);
    await evaluate(`document.querySelector('#tg-tabs-list a[data-vue="reflexes"]').click()`); await sleep(300);
    await shot('tg-1280-reflexes.png', false);
    await open(360);
    await evaluate(`window.scrollTo(0, document.body.scrollHeight)`); await sleep(300);
    await shot('tg-360-bas-partager.png', false);
    await open(360, { tg: true, dark: true });
    await evaluate(`(() => { const s = document.documentElement.style; s.setProperty('--tg-theme-bg-color', '#212121'); s.setProperty('--tg-theme-secondary-bg-color', '#181818'); s.setProperty('--tg-theme-text-color', '#ffffff'); s.setProperty('--tg-theme-hint-color', '#aaaaaa'); })()`);
    for (const v of ['reflexes', 'exercice', 'angles', 'outils']) {
      await evaluate(`document.querySelector('#tg-tabs-list a[data-vue="${v}"]').click()`); await sleep(300);
      await shot('tg-360-sombre-' + v + '.png', false);
    }

    ws.close();
  } catch (e) {
    check('Erreur du contrôle', false, e.message);
  } finally {
    chrome.kill(); server.kill();
  }
  console.log('\n' + (failures === 0 ? 'RÉSULTAT mini-app : tout est OK' : 'RÉSULTAT mini-app : ' + failures + ' échec(s)'));
  process.exit(failures === 0 ? 0 : 1);
})();
