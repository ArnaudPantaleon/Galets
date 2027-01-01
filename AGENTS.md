# Galets : consignes pour les agents de code

Intégration Home Assistant (`custom_components/galets`) : cartes, thèmes, notifications et tableau de bord, installés d'un coup.
Interface en JavaScript natif, serveur en Python. Home Assistant 2026.10 au minimum.
Le dépôt est **public**. Réponds en français.

## Règles à ne jamais casser

1. **Clé en main.** Une carte ajoutée sans réglage doit marcher : elle trouve seule ses appareils et suit ceux qu'on ajoute. S'il en manque un, elle affiche un message (`vide.js`), jamais une erreur.
2. **Aucune dépendance tierce** (ni Bubble Card, ni card-mod, ni CDN, ni police externe) et aucune étape de compilation. Seule exception : `www/sendspin.js`, bibliothèque fournie telle quelle. Ne pas la lire ni la modifier (470 Ko).
3. **Rien ne se perd au redémarrage.** Ce qui doit durer va dans un `Store` côté serveur, pas dans la mémoire ni dans `localStorage`, réservé au confort d'un seul appareil et entouré de `try/catch`.
4. **Français et anglais, toujours.** Voir « Textes ».
5. **Rien de personnel dans le dépôt** : ni nom, adresse, IP, jeton, identifiant d'appareil réel, ni capture d'une vraie maison.
6. **Ne pas retirer une fonction** ni renommer une option de carte, un type de carte ou un `translation_key` sans demander : des tableaux de bord déjà installés s'en servent.

## Style visuel

- Organique, doux, vivant : verre dépoli, coins irréguliers, formes de galet. Ni sobre et triste, ni copie d'Apple ou de YouTube.
- Couleurs de l'interface par les variables du thème (`--primary-color`, `--accent-color`, `--primary-text-color`…). Une couleur fixe seulement pour un dessin ou un accent déjà employé ailleurs. Vérifier les cinq thèmes.
- Curseur par défaut : le **Liquid Galet**. Ne pas ajouter de `<input type="range">`. Modèles : `curseur()` dans `musique.js`, `vague` et `LECTEUR` exportés par `galets.js`.
- Un appareil qui n'a pas encore répondu montre une animation d'attente (attribut `attente` dans `galets.js`), même pour deux secondes.
- Respecter `prefers-reduced-motion`. Rester fluide sur une vieille tablette : arrêter minuteurs, écouteurs et animations dans `disconnectedCallback`.
- Tester téléphone, tablette et grand écran. Navigation au clavier et `aria-label` sur les boutons sans texte.

## Où se trouve quoi

Dans `custom_components/galets/` :

| Fichier | Rôle |
|---|---|
| `www/index.js` | Point d'entrée, importe chaque carte |
| `www/galets.js` | Socle `Galet` et cartes de base. Gros fichier : chercher avant de lire |
| `www/editeur.js` | Éditeur visuel et liste « Ajouter une carte » (`CARTES`) |
| `www/tableau.js` | Tableau de bord automatique |
| `www/langue.js` | Traductions des cartes, fonction `tr()` |
| `www/maison.js`, `www/maison3d/` | Maison en 3D et ses images |
| `www/musique.js`, `lecteur.py`, `sendspin.py` | Musique, file d'attente, paroles |
| `www/notifs.js`, `notifications.py`, `preferences.py`, `messages.py` | Alertes et choix de chaque personne |
| `api.py` | Commandes WebSocket et action `galets.notify` |
| `themes.yaml`, `themes.py` | Les cinq thèmes |
| `dashboard.py` | Tableau de bord dans la barre latérale |

## Conventions de code

- **JavaScript** : modules natifs, noms et commentaires en français, commentaires courts qui disent pourquoi. Redessiner seulement si une entité suivie change.
- **Python** : noms, docstrings et commentaires en anglais, types partout, code asynchrone. Aucun accès disque ou réseau bloquant dans la boucle.
- **Sécurité** : un nom d'appareil ou un texte reçu s'affiche avec `textContent`, jamais `innerHTML`. Toute commande WebSocket vérifie ses données et les droits de la personne. Seul un administrateur agit pour quelqu'un d'autre.
- Changer le moins possible : pas de reformatage ni de réécriture hors sujet.

### Textes

- Cartes : `tr("Texte en français")`, le français sert de clé. Ajouter l'anglais dans `EN` de `www/langue.js`.
- Intégration : modifier `strings.json`, `translations/en.json` (copie **identique** de `strings.json`) et `translations/fr.json`.

### Ajouter une carte

1. Créer `www/<nom>.js` avec l'élément `galets-<nom>`, puis l'importer dans `www/index.js`.
2. L'ajouter à `CARTES` dans `www/editeur.js`.
3. Traduire les textes. L'ajouter à `www/tableau.js` si elle a sa place dans le tableau automatique.
4. La présenter dans `README.md` **et** `README.en.md`.

## Vérifier avant de rendre

Préparer l'environnement, une seule fois (Python 3.14 et `uv`) :

```sh
uv venv --python 3.14 ../galets-venv
PY=../galets-venv/bin/python
uv pip install --python $PY pytest-homeassistant-custom-component
C=$($PY -c "import homeassistant, os; print(os.path.dirname(homeassistant.__file__))")/package_constraints.txt
uv pip install --python $PY -c $C habluetooth PyTurboJPEG hassil home-assistant-intents gazetteer_matcher \
  mutagen ha-ffmpeg pymicro-vad pyspeex-noise home-assistant-frontend pynacl
```

À chaque changement :

```sh
../galets-venv/bin/python -m pytest -q
for f in custom_components/galets/www/*.js; do node --input-type=module --check < "$f" || echo "ERREUR $f"; done
cmp custom_components/galets/strings.json custom_components/galets/translations/en.json
```

- Un bug corrigé côté Python a son test. `tests/test_review.py` garde les défauts déjà trouvés : ne jamais l'affaiblir pour faire passer un changement.
- Les cartes n'ont pas de tests automatiques : dire ce qui a été vérifié à l'écran et ce qui ne l'a pas été. Ne jamais annoncer « testé » sans l'avoir fait.

## Git et versions

- Une branche par outil et par sujet : `claude/<sujet>` ou `codex/<sujet>`. Ne pas toucher à la branche de l'autre outil.
- Message de commit en anglais, court, avec la carte concernée : `Music card: pin pasted links`.
- **Demander avant** de fusionner dans `main`, de pousser une étiquette, de publier une version ou d'installer sur un vrai Home Assistant.
- Nouvelle version : changer `version` dans `manifest.json` (elle est dans l'adresse des fichiers et évite l'ancien cache), compléter `CHANGELOG.md` en anglais sous `Added`, `Changed`, `Fixed`, puis créer l'étiquette `vX.Y.Z`.

## Économiser les tokens

- Chercher avec `grep` et lire seulement la partie utile de `galets.js`, `maison.js`, `musique.js` et `notifications.py`.
- Ne pas ouvrir `sendspin.js`, `marques.js`, `maison3d/` ni les images de `docs/` sans raison.
- Une demande claire et réversible : la faire directement. Un choix de design important : proposer deux ou trois pistes courtes avant de coder.
