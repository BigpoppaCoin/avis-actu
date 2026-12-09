#!/usr/bin/env node
/* Test d'interface dans un DOM simulé (jsdom). Usage : NODE_PATH=/tmp/qa-dom/node_modules node qa/dom-test.js */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
let failures = 0;
const check = (n, ok, d) => { console.log((ok ? 'OK   ' : 'FAIL ') + n + (d ? ' — ' + d : '')); if (!ok) failures++; };

const js = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('<script src="app.js"></script>', '<script>' + js + '</script>');
const errors = [];
const { VirtualConsole } = require('jsdom');
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push(String(e.message)));
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc });
const w = dom.window;
w.addEventListener('error', e => errors.push(String(e.message)));
const d = w.document;
const app = require(path.join(ROOT, 'app.js'));

setTimeout(function () {
  // Exercice
  const quiz = d.getElementById('quiz');
  const progress = d.getElementById('quiz-progress');
  check('Exercice : question 1 affichée', quiz.querySelectorAll('.quiz-answers .btn').length === 3 && progress.textContent === 'Question 1 sur 8', progress.textContent);

  let expectedScore = 0;
  for (let i = 0; i < app.QUIZ.length; i++) {
    const q = app.QUIZ[i];
    const sentence = quiz.querySelector('.quiz-sentence').textContent;
    check('Q' + (i + 1) + ' : phrase affichée', sentence === q.text);
    const btns = [...quiz.querySelectorAll('.quiz-answers .btn')];
    // alterne bonne et mauvaise réponse
    const pick = i % 3 === 0 ? q.answer : ['fait', 'opinion', 'pub'].find(c => c !== q.answer);
    if (pick === q.answer) expectedScore++;
    btns.find(b => b.textContent.trim() === app.LABELS[pick]).click();
    const fb = quiz.querySelector('.feedback');
    check('Q' + (i + 1) + ' : retour affiché (' + (pick === q.answer ? 'juste' : 'faux') + ')',
      fb && fb.classList.contains(pick === q.answer ? 'is-correct' : 'is-wrong') && fb.textContent.includes(q.why));
    check('Q' + (i + 1) + ' : boutons désactivés après réponse', btns.every(b => b.disabled));
    check('Q' + (i + 1) + ' : bonne réponse marquée ✓', btns.find(b => b.textContent.includes(app.LABELS[q.answer])).textContent.includes('✓'));
    quiz.querySelector('.quiz-nav .btn').click();
  }
  const scoreText = quiz.querySelector('.quiz-score');
  check('Bilan affiché', !!scoreText, scoreText ? scoreText.textContent : '');
  check('Bilan : score attendu ' + expectedScore, scoreText && scoreText.textContent.includes(' ' + expectedScore + ' '));
  check('Bilan : récapitulatif de 8 lignes', quiz.querySelectorAll('.quiz-recap li').length === 8);
  quiz.querySelector('.quiz-nav .btn').click();
  check('Recommencer : retour à la question 1', progress.textContent === 'Question 1 sur 8' && quiz.querySelectorAll('.quiz-answers .btn:not([disabled])').length === 3);

  // Angles
  const ab = [...d.querySelectorAll('#angle-buttons .btn')];
  check('Angles : 4 boutons', ab.length === 4, ab.map(b => b.textContent).join(', '));
  ab.forEach((b, i) => {
    b.click();
    const a = app.ANGLES.find(x => x.name === b.textContent);
    const hl = d.querySelector('#angle-result .headline');
    check('Angle « ' + b.textContent + ' » : titre affiché et expliqué',
      hl && hl.textContent.includes(a.headline) && d.querySelectorAll('#angle-result .words li').length === a.words.length);
    check('Angle « ' + b.textContent + ' » : aria-pressed correct',
      ab.every(x => x.getAttribute('aria-pressed') === (x === b ? 'true' : 'false')));
  });

  // v5 : bandeau « À retenir »
  const tk = d.querySelector('.ticker');
  check('Bandeau : défilement activé par le script (sans préférence de mouvement réduit)', tk.classList.contains('is-animated'));
  const copy = d.querySelector('.ticker-copy');
  check('Bandeau : copie de la liste masquée aux lecteurs d’écran, sans lien ni élément focalisable',
    copy && copy.getAttribute('aria-hidden') === 'true' && copy.querySelectorAll('a, button, [tabindex]').length === 0 && copy.querySelectorAll('li').length === 7);
  check('Bandeau : la liste d’origine garde ses 7 liens', d.querySelectorAll('.ticker-list:not(.ticker-copy) a').length === 7);
  const pb = d.querySelector('.ticker-pause');
  check('Bandeau : bouton pause présent, libellé « Pause », sans aria-pressed ni aria-label (un seul mécanisme)', pb && pb.textContent.trim() === 'Pause' && !pb.hasAttribute('aria-pressed') && !pb.hasAttribute('aria-label'));
  pb.click();
  check('Bandeau : clic sur pause → is-paused, libellé « Reprendre », toujours sans aria-pressed',
    tk.classList.contains('is-paused') && pb.textContent.trim() === 'Reprendre' && !pb.hasAttribute('aria-pressed') && !pb.hasAttribute('aria-label'));
  pb.click();
  check('Bandeau : second clic → reprise, libellé « Pause »', !tk.classList.contains('is-paused') && pb.textContent.trim() === 'Pause');

  // v5.1 : plus de résumé « en bref » ni de note « Le réflexe » recopiée dans la marge
  check('v5.1 : pas de résumé « Les 7 réflexes, en bref » ni de note recopiée dans la marge',
    !d.querySelector('.summary') && !d.querySelector('.rail-reflexe') && d.querySelectorAll('.ticker-list:not(.ticker-copy) a').length === 7);
  check('v5.1 : les 8 étiquettes « Exemple fictif » sont dans leur blockquote, classe label-fictif',
    d.querySelectorAll('.reflexes blockquote > .example-label > .label-fictif').length === 8 && !/tag-fictif">Exemple fictif/.test(d.body.innerHTML));

  // v5 : préférence de mouvement réduit → aucun défilement, aucun bouton
  const html2 = html.replace('<script>', '<script>window.matchMedia = function () { return { matches: true, addEventListener: function () {} }; };');
  const dom2 = new JSDOM(html2, { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
  setTimeout(function () {
    const d2 = dom2.window.document;
    const tk2 = d2.querySelector('.ticker');
    check('Mouvement réduit : pas de défilement, pas de copie, pas de bouton',
      !tk2.classList.contains('is-animated') && !d2.querySelector('.ticker-copy') && !d2.querySelector('.ticker-pause') && d2.querySelectorAll('.ticker-list a').length === 7);

    check('Aucune erreur JavaScript', errors.length === 0, errors.join(' | '));
    console.log('\n' + (failures === 0 ? 'RÉSULTAT DOM : tout est OK' : 'RÉSULTAT DOM : ' + failures + ' échec(s)'));
    process.exit(failures ? 1 : 0);
  }, 300);

}, 500);
