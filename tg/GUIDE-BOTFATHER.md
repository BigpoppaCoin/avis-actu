# Créer le bot Telegram de la mini-app « Avis actu » (avec @BotFather)

Ce guide est pour toi, Nicolas. Tout se fait dans Telegram, sur ton téléphone ou ton ordinateur. C’est gratuit.

> **Avant de commencer :** la mini-app doit être en ligne à l’adresse **https://meilleursia.fr/tg/**.
> Aujourd’hui, elle est seulement préparée sur l’ordinateur : elle n’est pas encore publiée. Tant qu’elle n’est pas en ligne, le bot s’ouvrira sur une page introuvable.

---

## Étape 1 — Créer le bot

1. Ouvre Telegram et cherche **@BotFather** (le compte officiel, avec la coche bleue).
2. Appuie sur **Démarrer** (ou **Start**).
3. Envoie la commande : `/newbot`
4. BotFather demande un **nom** (celui que les gens voient). Exemple : `Avis actu`
5. BotFather demande ensuite un **nom d’utilisateur**. Il doit finir par `bot`. Exemple : `avisactu_bot`
   - Lettres latines, chiffres et tiret bas seulement, entre 5 et 32 caractères.
   - **Ce nom ne pourra plus être changé** : choisis-le bien.
6. BotFather répond avec un **jeton** (« token »). **Ne le donne à personne et ne le colle pas dans une conversation.** La mini-app n’en a pas besoin.

## Étape 2 — Mettre la mini-app sur le bouton « Menu » du bot

C’est la façon la plus simple : un bouton en bas de la conversation avec le bot ouvre la mini-app.

1. Toujours dans @BotFather, envoie : `/setmenubutton`
2. Choisis ton bot dans la liste.
3. BotFather demande l’adresse (URL). Envoie : `https://meilleursia.fr/tg/`
4. BotFather demande le texte du bouton. Exemple : `Ouvrir Avis actu`

Autre chemin possible, avec les boutons au lieu des commandes :
**@BotFather → `/mybots` → ton bot → Bot Settings → Menu Button**, puis donne la même adresse.

## Étape 3 (facultatif) — Ajouter le bouton « Lancer l’app » sur le profil du bot

Telegram permet aussi de définir une **« Main Mini App »** (mini-app principale). Un bouton **Launch app** apparaît alors sur le profil du bot, et on peut ouvrir la mini-app avec un lien direct de la forme `https://t.me/nom_du_bot?startapp`.

- Dans @BotFather, ouvre les réglages de ton bot et cherche l’option de la mini-app principale (« Main Mini App »).
- Donne l’adresse : `https://meilleursia.fr/tg/`

## Étape 3 bis — Nom du bot dans la mini-app (pour le bouton « Partager »)

Ton bot existe : **@avisactu_bot**. Son nom est déjà inscrit dans la mini-app, dans le fichier **`tg/tg.js`**, tout en haut sous « RÉGLAGE » :
`var BOT_USERNAME = 'avisactu_bot';`

Grâce à cela, le bouton **Partager** partage le lien `https://t.me/avisactu_bot?startapp`.

**Attention :** ce lien n’ouvre directement la mini-app que si la **« Main Mini App »** du bot est configurée dans @BotFather (étape 3). Tant qu’elle ne l’est pas, le lien ouvre **la conversation avec le bot** ; là, le bouton **Menu** ouvre la mini-app. Ce n’est pas grave, c’est acceptable.

Si un jour tu changes de bot, remplace `avisactu_bot` par le nouveau nom, sans le @. Si la ligne est vide (`''`), le bouton « Partager » partage le site complet `https://meilleursia.fr/`.

## Étape 4 — Tester

1. Ouvre la conversation avec ton bot.
2. Appuie sur le bouton **Menu** en bas, à côté de la zone où l’on écrit.
3. La mini-app « Avis actu » doit s’ouvrir dans Telegram.

---

## À propos de la commande `/newapp`

`/newapp` sert, d’après des guides non officiels, à créer une mini-app avec un lien direct du type `https://t.me/nom_du_bot/nom_de_l_app`.
**La documentation officielle de Telegram sur les mini-apps ne décrit pas cette commande.** Elle décrit en revanche le bouton Menu (étape 2) et la mini-app principale (étape 3). Tu n’as pas besoin de `/newapp` : les étapes 1 et 2 suffisent.

## Sources officielles vérifiées (9 décembre 2026)

- Mini-apps, bouton Menu (`/setmenubutton` ou Bot Settings > Menu Button), mini-app principale, liens directs :
  https://core.telegram.org/bots/webapps
- Création d’un bot avec `/newbot` (section « BotFather ») :
  https://core.telegram.org/bots/features

## Bon à savoir

- La mini-app est une page web : elle n’a pas besoin de serveur, de paiement ni de code secret.
- Dans Telegram, la page suit le thème clair ou sombre choisi par l’utilisateur.
- Il n’y a qu’un seul bouton de partage : dans Telegram, c’est le bouton principal de Telegram en bas de l’écran ; hors Telegram, c’est un bouton dans la page.
- Le lien partagé est `https://t.me/avisactu_bot?startapp` (`BOT_USERNAME` dans `tg/tg.js`, voir étape 3 bis). Sans « Main Mini App » configurée, il ouvre la conversation avec le bot, où le bouton Menu ouvre la mini-app.
- Le script officiel de Telegram n’est chargé que lorsque la page est ouverte dans Telegram. Hors Telegram, le navigateur ne contacte pas telegram.org.
- Le contenu vient de la page principale du site : quand une nouvelle édition de « L’info trompeuse de la semaine » est publiée sur le site, la mini-app l’affiche aussi, sans rien refaire.
