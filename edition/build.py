#!/usr/bin/env python3
"""Rubrique hebdomadaire « L’info trompeuse de la semaine ».

Source unique : edition/semaine.json. Ce script (bibliothèque standard seulement) régénère le bloc HTML
placé entre les marqueurs <!-- SEMAINE:DEBUT --> et <!-- SEMAINE:FIN --> dans index.html.
Aucun JavaScript côté visiteur : le texte est directement dans la page.

Commandes :
  python3 edition/build.py build          valide le JSON puis réécrit le bloc dans index.html
  python3 edition/build.py archiver       range l’édition en cours dans « Éditions précédentes » (à faire AVANT de remplir la nouvelle)
  python3 edition/build.py liens          vérifie que chaque lien de l’édition répond 200
"""
import html
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "edition" / "semaine.json"
INDEX = ROOT / "index.html"
DEBUT, FIN = "<!-- SEMAINE:DEBUT -->", "<!-- SEMAINE:FIN -->"

REFLEXES = {
    1: "Qui parle, et qui paie ?",
    2: "De quand date l’info ?",
    3: "D’où viennent les chiffres ?",
    4: "Le titre joue-t-il sur l’émotion ?",
    5: "Qu’est-ce qui manque ?",
    6: "Vérifier ailleurs",
    7: "Fait, opinion ou pub ?",
}
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août",
        "septembre", "octobre", "novembre", "décembre"]


def e(s):
    return html.escape(s, quote=True)


def valider(d):
    """Arrête le script avec un message clair si le fichier est incomplet."""
    erreurs = []
    for k in ("rubrique", "intro", "methode", "edition", "archives"):
        if k not in d:
            erreurs.append("champ manquant : " + k)
    ed = d.get("edition", {})
    for k in ("semaine", "redige_le", "titre", "chapo", "circule", "origine", "deforme", "sources"):
        if not ed.get(k):
            erreurs.append("édition : champ vide ou manquant : " + k)
    if ed.get("sources") and len(ed["sources"]) < 1:
        erreurs.append("au moins une source est obligatoire")
    for s in ed.get("sources", []):
        if not s.get("url", "").startswith("https://"):
            erreurs.append("source sans lien https : " + s.get("nom", "?"))
        for k in ("nom", "titre", "date"):
            if not s.get(k):
                erreurs.append("source : champ manquant (%s) : %s" % (k, s.get("nom", "?")))
    for p in ed.get("deforme", {}).get("points", []):
        if p.get("reflexe") not in (None, *REFLEXES):
            erreurs.append("numéro de réflexe invalide : %r" % p.get("reflexe"))
    for a in d.get("archives", []):
        for k in ("semaine", "titre", "resume", "sources"):
            if not a.get(k):
                erreurs.append("archive : champ manquant (%s)" % k)
    import datetime
    try:
        datetime.date.fromisoformat(ed.get("redige_le", ""))
    except ValueError:
        erreurs.append("édition : « redige_le » doit être une date AAAA-MM-JJ")
    if erreurs:
        sys.exit("ERREUR dans semaine.json :\n - " + "\n - ".join(erreurs))


def lien_ext(url, texte):
    return ('<a href="%s" target="_blank" rel="noopener noreferrer">%s <span class="ext">(site externe)</span></a>'
            % (e(url), e(texte)))


def bloc_etape(num, titre, corps):
    return ('<div class="cas-etape">\n'
            '            <h4><span class="etape-num" aria-hidden="true">%d</span>%s</h4>\n'
            '            <div class="cas-etape-corps">\n%s\n            </div>\n'
            '          </div>' % (num, e(titre), corps))


def paragraphes(lst):
    return "\n".join("              <p>%s</p>" % e(t) for t in lst)


def rendre(d):
    ed = d["edition"]
    c, o, f = ed["circule"], ed["origine"], ed["deforme"]

    corps1 = paragraphes(c["paragraphes"])
    if c.get("chiffres"):
        corps1 += '\n              <ul class="cas-chiffres">\n' + "\n".join(
            "                <li>%s</li>" % e(t) for t in c["chiffres"]) + "\n              </ul>"
    corps2 = paragraphes(o["paragraphes"])
    pts = []
    for p in f["points"]:
        lien = ""
        if p.get("reflexe"):
            n = p["reflexe"]
            lien = (' <a class="reflexe-lien" href="#reflexe-%d">Réflexe %d · %s</a>' % (n, n, e(REFLEXES[n])))
        pts.append("                <li><p>%s%s</p></li>" % (e(p["texte"]), lien))
    corps3 = '              <ul class="cas-points">\n' + "\n".join(pts) + "\n              </ul>"

    src = "\n".join(
        '              <li>%s — %s, %s</li>' % (lien_ext(s["url"], s["titre"]), e(s["nom"]), e(s["date"]))
        for s in ed["sources"])

    n_arch = len(d["archives"])
    if n_arch:
        items = []
        for a in d["archives"]:
            liens = " ; ".join(lien_ext(s["url"], s["nom"]) for s in a["sources"])
            items.append('              <li><strong>%s</strong> — %s<br><span class="small">%s Sources : %s</span></li>'
                         % (e(a["semaine"]), e(a["titre"]), e(a["resume"]), liens))
        archives = '            <ul class="archives-liste">\n' + "\n".join(items) + "\n            </ul>"
    if n_arch:
        bloc_archives = """
        <details class="more archives">
          <summary>Éditions précédentes (%d)</summary>
          <div class="archives-corps">
%s
          </div>
        </details>
""" % (n_arch, archives)
    else:
        bloc_archives = ""   # aucune édition précédente : le bloc reste masqué

    return f"""{DEBUT}
    <!-- Ce bloc est généré par edition/build.py à partir de edition/semaine.json : ne pas le modifier à la main. -->
    <section id="semaine" aria-labelledby="titre-semaine">
      <div class="wrap">
        <p class="kicker">{e(d.get("kicker", "Rubrique hebdomadaire"))}</p>
        <h2 id="titre-semaine">{e(d["rubrique"])}</h2>
        <p class="semaine-intro">{e(d["intro"])}</p>

        <article class="cas" aria-labelledby="titre-cas">
          <header class="cas-tete">
            <p class="cas-labels"><span class="label-reel">Cas réel</span><span class="cas-date">{e(ed["semaine"])}</span></p>
            <!-- Sans JavaScript, cette ligne reste cachée. app.js l'affiche seulement si l'édition a plus de 10 jours. -->
            <p class="cas-preparation" data-redige-le="{e(ed["redige_le"])}" hidden>{e(d.get("en_preparation", "Prochaine édition en préparation"))}</p>
            <h3 id="titre-cas">{e(ed["titre"])}</h3>
            <p class="cas-chapo">{e(ed["chapo"])}</p>
          </header>
          {bloc_etape(1, c["titre"], corps1)}
          {bloc_etape(2, o["titre"], corps2)}
          {bloc_etape(3, f["titre"], corps3)}
          <footer class="cas-sources">
            <h4>Sources</h4>
            <ul>
{src}
            </ul>
            <p class="small">Texte rédigé à partir de ces articles. Les liens s’ouvrent dans un nouvel onglet.</p>
          </footer>
        </article>

        <p class="semaine-methode small">{e(d["methode"])}</p>
{bloc_archives}
      </div>
    </section>
    {FIN}"""


def build():
    d = json.loads(DATA.read_text(encoding="utf-8"))
    valider(d)
    page = INDEX.read_text(encoding="utf-8")
    bloc = rendre(d)
    if DEBUT in page and FIN in page:
        page = re.sub(re.escape(DEBUT) + r"[\s\S]*?" + re.escape(FIN), lambda m: bloc.strip(), page, count=1)
    else:
        sys.exit("Marqueurs SEMAINE:DEBUT / SEMAINE:FIN introuvables dans index.html")
    INDEX.write_text(page, encoding="utf-8")
    print("OK : bloc régénéré —", d["edition"]["semaine"], "—", len(d["archives"]), "édition(s) précédente(s)")


def archiver():
    d = json.loads(DATA.read_text(encoding="utf-8"))
    valider(d)
    ed = d["edition"]
    if any(a["semaine"] == ed["semaine"] for a in d["archives"]):
        sys.exit("Cette édition est déjà dans les archives : " + ed["semaine"])
    d["archives"].insert(0, {
        "semaine": ed["semaine"],
        "titre": ed["titre"],
        "resume": ed["chapo"],
        "sources": [{"nom": s["nom"], "url": s["url"]} for s in ed["sources"]],
    })
    DATA.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("OK : « %s » rangée dans les archives (%d au total). Remplace maintenant le bloc « edition » puis lance : build" % (ed["semaine"], len(d["archives"])))


def liens():
    d = json.loads(DATA.read_text(encoding="utf-8"))
    valider(d)
    urls = [s["url"] for s in d["edition"]["sources"]] + [s["url"] for a in d["archives"] for s in a["sources"]]
    ko = 0
    for u in urls:
        req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) Firefox/120.0"})
        try:
            code = urllib.request.urlopen(req, timeout=25).status
        except urllib.error.HTTPError as err:
            code = err.code
        except Exception as err:  # réseau
            code = "erreur : %s" % err
        ko += code != 200
        print(code, u)
    sys.exit(1 if ko else 0)


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "build"
    {"build": build, "archiver": archiver, "liens": liens}.get(cmd, lambda: sys.exit(__doc__))()
