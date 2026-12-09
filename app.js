/* Se faire son propre avis — logique de l'exercice et de la démo « plusieurs angles ».
   Aucune requête réseau, aucun stockage, aucun suivi. */

(function () {
  'use strict';

  /* ---------- Données : exercice « Fait, opinion ou pub ? » ---------- */
  var LABELS = { fait: 'Fait', opinion: 'Opinion', pub: 'Pub' };
  var ORDER = ['fait', 'opinion', 'pub'];

  var QUIZ = [
    {
      text: '« Le parking de la gare est gratuit le dimanche. »',
      answer: 'fait',
      why: 'C’est un fait, donc on peut le vérifier. Exemple fictif : le panneau de la mairie indique que le parking est payant depuis janvier. Dans ce cas, ce fait était faux.'
    },
    {
      text: '« Notre rédaction a testé ce nouveau robot-cuiseur pendant un mois : un vrai coup de cœur. Article réalisé en partenariat avec la marque. »',
      answer: 'pub',
      why: 'Le ton est celui d’un article, mais la mention « en partenariat avec la marque » indique un contenu payé ou fourni par la marque. C’est une publicité.'
    },
    {
      text: '« Le conseil municipal a adopté le budget 2026 lors de sa séance du 12 mars. »',
      answer: 'fait',
      why: 'On peut le vérifier dans le compte rendu ou le procès-verbal de la séance, en général publié sur le site de la commune.'
    },
    {
      text: '« Tout le monde sait que les jeunes ne lisent plus. »',
      answer: 'opinion',
      why: '« Tout le monde sait que… » présente un avis comme une évidence. On ne peut pas vérifier ce que « tout le monde » sait : c’est une opinion déguisée en fait.'
    },
    {
      text: '« Selon une étude financée par un fabricant de sodas, 6 adultes sur 10 boivent au moins un soda par semaine. »',
      answer: 'fait',
      why: 'C’est vérifiable : on peut lire l’étude et sa méthode. Mais le financeur est un signal pour regarder qui a posé les questions, et comment.'
    },
    {
      text: '« Il est évident que la nouvelle piste cyclable est une erreur. »',
      answer: 'opinion',
      why: '« Il est évident que… » donne à un jugement l’allure d’un constat. D’autres peuvent penser l’inverse : c’est une opinion.'
    },
    {
      text: '« Code promo LINA20 : -20 % sur ma sélection, lien dans ma bio. #collaborationcommerciale »',
      answer: 'pub',
      why: 'Un code promo personnel et la mention « collaboration commerciale » : c’est une publication sponsorisée. C’est une publicité, même sous forme de publication personnelle.'
    },
    {
      text: '« Franchement, augmenter le prix du bus, c’est injuste pour ceux qui travaillent. »',
      answer: 'opinion',
      why: '« Injuste » est un jugement, et « franchement » montre que quelqu’un donne son point de vue.'
    }
  ];

  /* ---------- Données : démo « Une info, plusieurs angles » ---------- */
  var ANGLES = [
    {
      id: 'alarmiste',
      name: 'Alarmiste',
      headline: 'Coup de massue à la boulangerie : la baguette s’envole et pèse sur le budget des familles',
      words: [
        { w: 'Coup de massue', e: 'image violente qui fait penser à un choc subi.' },
        { w: 's’envole', e: 'suggère une hausse forte et incontrôlée, alors que la hausse est de 10 centimes.' },
        { w: 'pèse sur le budget des familles', e: 'insiste sur la difficulté et l’inquiétude.' }
      ],
      summary: 'Ce titre met en avant le poids de la hausse. Il ne dit rien de faux sur le prix, mais il pousse à s’inquiéter.'
    },
    {
      id: 'rassurant',
      name: 'Rassurant',
      headline: 'Baguette : une hausse légère de 10 centimes pour soutenir les boulangers artisans',
      words: [
        { w: 'légère', e: 'minimise la hausse ; pour un petit budget, 10 centimes peuvent compter.' },
        { w: 'pour soutenir les boulangers artisans', e: 'donne une raison positive, qui rend la hausse acceptable.' }
      ],
      summary: 'Ce titre présente la hausse comme petite et justifiée. Il oriente vers la compréhension, voire l’acceptation.'
    },
    {
      id: 'neutre',
      name: 'Neutre',
      headline: 'À Clairval, la baguette tradition passe de 1,20 € à 1,30 € le 1er mars',
      words: [
        { w: 'passe de… à…', e: 'donne les deux prix, sans adjectif qui juge.' },
        { w: 'le 1er mars', e: 'précise la date.' }
      ],
      summary: 'Ce titre donne le fait sans mot chargé d’émotion. À toi de juger si la hausse est importante ou non.'
    },
    {
      id: 'putaclic',
      name: 'Putaclic',
      headline: 'Ce qui arrive au prix de votre baguette va vous surprendre…',
      words: [
        { w: 'Ce qui arrive', e: 'ne dit pas quoi : il faut cliquer pour savoir.' },
        { w: 'votre baguette', e: 'parle au lecteur directement, pour qu’il se sente concerné.' },
        { w: 'va vous surprendre…', e: 'promet une émotion et les points de suspension créent du suspense.' }
      ],
      summary: 'Ce titre ne donne aucune information. Son but est de te faire cliquer. C’est ce qu’on appelle un titre « putaclic ».'
    }
  ];

  /* ---------- Logique pure (testable sans navigateur) ---------- */
  function checkAnswer(index, choice) {
    var q = QUIZ[index];
    if (!q) return null;
    var correct = q.answer === choice;
    return {
      correct: correct,
      answer: q.answer,
      answerLabel: LABELS[q.answer],
      explanation: q.why
    };
  }

  function score(results) {
    return results.filter(function (r) { return r && r.correct; }).length;
  }

  /* ---------- Interface ---------- */
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) { node.appendChild(c); });
    return node;
  }

  function initQuiz() {
    var root = document.getElementById('quiz');
    var progress = document.getElementById('quiz-progress');
    if (!root) return;

    var current = 0;
    var results = [];

    function renderQuestion() {
      var q = QUIZ[current];
      root.textContent = '';
      if (progress) progress.textContent = 'Question ' + (current + 1) + ' sur ' + QUIZ.length;

      var card = el('div', { class: 'quiz-card' });
      var group = el('div', { role: 'group', 'aria-labelledby': 'quiz-sentence' });
      var sentence = el('p', { class: 'quiz-sentence', id: 'quiz-sentence', text: q.text });
      group.appendChild(sentence);

      var answers = el('div', { class: 'quiz-answers' });
      var buttons = {};
      ORDER.forEach(function (choice) {
        var b = el('button', { type: 'button', class: 'btn', text: LABELS[choice] });
        b.addEventListener('click', function () { onAnswer(choice, buttons, card); });
        buttons[choice] = b;
        answers.appendChild(b);
      });
      group.appendChild(answers);
      card.appendChild(group);
      root.appendChild(card);
      sentence.setAttribute('tabindex', '-1');
      if (current > 0) sentence.focus();
    }

    function onAnswer(choice, buttons, card) {
      var res = checkAnswer(current, choice);
      results[current] = res;

      ORDER.forEach(function (c) {
        var b = buttons[c];
        b.disabled = true;
        if (c === res.answer) {
          b.classList.add('is-correct');
          b.appendChild(el('span', { class: 'mark', text: ' ✓' }));
          b.setAttribute('aria-label', LABELS[c] + ' : bonne réponse');
        }
        if (c === choice && !res.correct) {
          b.classList.add('is-wrong');
          b.appendChild(el('span', { class: 'mark', text: ' ✗' }));
          b.setAttribute('aria-label', LABELS[c] + ' : ta réponse, incorrecte');
        }
      });

      var fb = el('div', {
        class: 'feedback ' + (res.correct ? 'is-correct' : 'is-wrong'),
        role: 'status',
        tabindex: '-1'
      });
      fb.appendChild(el('p', {
        class: 'feedback-title',
        text: res.correct ? '✓ Bonne réponse.' : '✗ La réponse attendue est : ' + res.answerLabel + '.'
      }));
      fb.appendChild(el('p', { text: res.explanation }));
      card.appendChild(fb);

      var nav = el('div', { class: 'quiz-nav' });
      var last = current === QUIZ.length - 1;
      var next = el('button', {
        type: 'button',
        class: 'btn btn-primary',
        text: last ? 'Voir le bilan' : 'Question suivante'
      });
      next.addEventListener('click', function () {
        current += 1;
        if (current < QUIZ.length) renderQuestion();
        else renderSummary();
      });
      nav.appendChild(next);
      card.appendChild(nav);
      fb.focus();
    }

    function renderSummary() {
      root.textContent = '';
      if (progress) progress.textContent = 'Bilan';
      var card = el('div', { class: 'quiz-card' });
      var title = el('p', {
        class: 'quiz-score',
        tabindex: '-1',
        text: 'Tu as trouvé ' + score(results) + ' bonne' + (score(results) > 1 ? 's' : '') + ' réponse' + (score(results) > 1 ? 's' : '') + ' sur ' + QUIZ.length + '.'
      });
      card.appendChild(title);
      card.appendChild(el('p', { text: 'Le but n’est pas d’avoir tout juste, mais de prendre l’habitude de se demander : est-ce que je peux vérifier ça ? Est-ce un avis ? Est-ce qu’on essaie de me vendre quelque chose ?' }));

      var list = el('ul', { class: 'quiz-recap' });
      QUIZ.forEach(function (q, i) {
        var r = results[i];
        var li = el('li');
        li.appendChild(el('span', { text: q.text + ' ' }));
        li.appendChild(el('span', {
          class: r && r.correct ? 'r-ok' : 'r-ko',
          text: (r && r.correct ? '✓ ' : '✗ ') + 'Réponse : ' + LABELS[q.answer]
        }));
        list.appendChild(li);
      });
      card.appendChild(list);

      var nav = el('div', { class: 'quiz-nav' });
      var again = el('button', { type: 'button', class: 'btn', text: 'Recommencer l’exercice' });
      again.addEventListener('click', function () {
        current = 0;
        results = [];
        renderQuestion();
      });
      nav.appendChild(again);
      card.appendChild(nav);
      root.appendChild(card);
      title.focus();
    }

    renderQuestion();
  }

  function initAngles() {
    var buttonsRoot = document.getElementById('angle-buttons');
    var result = document.getElementById('angle-result');
    if (!buttonsRoot || !result) return;

    var buttons = {};

    function show(angle) {
      ANGLES.forEach(function (a) {
        buttons[a.id].setAttribute('aria-pressed', a.id === angle.id ? 'true' : 'false');
      });
      result.textContent = '';
      var box = el('div', { class: 'headline-box' });
      box.appendChild(el('p', { class: 'angle-name', text: 'Titre ' + angle.name.toLowerCase() }));
      var label = el('p', { class: 'example-label' });
      label.appendChild(el('span', { class: 'tag tag-fictif', text: 'Titre fictif' }));
      box.appendChild(label);
      box.appendChild(el('p', { class: 'headline', text: '« ' + angle.headline + ' »' }));

      box.appendChild(el('p', { text: 'Les mots qui orientent :' }));
      var ul = el('ul', { class: 'words' });
      angle.words.forEach(function (item) {
        var li = el('li');
        li.appendChild(el('strong', { text: '« ' + item.w + ' »' }));
        li.appendChild(document.createTextNode(' : ' + item.e));
        ul.appendChild(li);
      });
      box.appendChild(ul);
      box.appendChild(el('p', { text: angle.summary }));
      result.appendChild(box);
    }

    ANGLES.forEach(function (a) {
      var b = el('button', { type: 'button', class: 'btn', text: a.name, 'aria-pressed': 'false' });
      b.addEventListener('click', function () { show(a); });
      buttons[a.id] = b;
      buttonsRoot.appendChild(b);
    });

    result.appendChild(el('p', { class: 'small', text: 'Clique sur un des quatre titres ci-dessus.' }));
  }

  /* v4.2 : marge de la rubrique 01 — affiche le « Le réflexe » du réflexe en cours de lecture */
  /* v5 : bandeau « À retenir » (les 7 réflexes). Défile seulement si l’utilisateur n’a pas demandé moins d’animations ;
     bouton pause ; pause aussi au survol et au clavier (focus dans le bandeau). Sans JavaScript : liste statique. */
  function initTicker() {
    var ticker = document.querySelector('.ticker');
    var track = document.getElementById('ticker-track');
    var inner = ticker && ticker.querySelector('.ticker-inner');
    if (!ticker || !track || !inner) return;
    var list = track.querySelector('.ticker-list');
    if (!list) return;
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var button = null;
    var copy = null;

    function start() {
      if (copy) return;
      copy = list.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.classList.add('ticker-copy');
      Array.prototype.forEach.call(copy.querySelectorAll('a'), function (a) {
        var span = document.createElement('span');
        span.textContent = a.textContent;
        a.parentNode.replaceChild(span, a);
      });
      track.appendChild(copy);
      ticker.classList.add('is-animated');
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'ticker-pause';
      /* Un seul mécanisme d’état : le libellé visible change (Pause / Reprendre), sans état ARIA supplémentaire. */
      button.textContent = 'Pause';
      var paused = false;
      button.addEventListener('click', function () {
        paused = !paused;
        button.textContent = paused ? 'Reprendre' : 'Pause';
        ticker.classList.toggle('is-paused', paused);
      });
      inner.appendChild(button);
    }
    function stop() {
      if (!copy) return;
      track.removeChild(copy);
      copy = null;
      ticker.classList.remove('is-animated', 'is-paused');
      if (button) { inner.removeChild(button); button = null; }
    }
    function apply() {
      if (mq && mq.matches) stop(); else start();
    }
    apply();
    if (mq) {
      if (mq.addEventListener) mq.addEventListener('change', apply);
      else if (mq.addListener) mq.addListener(apply);
    }
  }

  /* ---------- Rubrique hebdomadaire : ligne « Prochaine édition en préparation » ----------
     Affichée seulement si l'édition date de plus de 10 jours. Sans JavaScript, elle reste cachée (attribut hidden). */
  function isEditionStale(isoDate, now, maxDays) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate || '');
    if (!m) return false;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return (now - d) / 86400000 > (maxDays || 10);
  }

  function initEditionNotice() {
    var el = document.querySelector('.cas-preparation[data-redige-le]');
    if (el && isEditionStale(el.getAttribute('data-redige-le'), new Date(), 10)) el.hidden = false;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { initQuiz(); initAngles(); initTicker(); initEditionNotice(); });
    } else {
      initQuiz();
      initAngles();
      initTicker();
      initEditionNotice();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { QUIZ: QUIZ, ANGLES: ANGLES, LABELS: LABELS, checkAnswer: checkAnswer, score: score, isEditionStale: isEditionStale };
  }
})();
