<p align="center"><img src="custom_components/galets/brand/icon.png" width="110" alt=""></p>
<h1 align="center">Galets</h1>
<p align="center"><b>Un tableau de bord doux, organique et vivant pour Home Assistant.</b><br>Cartes, thèmes, notifications et page d'accueil prête à l'emploi, en une seule installation.</p>
<p align="center"><b>Français</b> · <a href="README.en.md">English</a></p>

![La page d'accueil de Galets en hiver](docs/home-fr.png)

> [!WARNING]
> Ceci est une version de test. Sauvegardez Home Assistant avant de l'installer, et signalez les problèmes dans les « issues ».

Chaque carte a les courbes irrégulières d'un galet poli par l'eau.

## Pourquoi Galets

- **Une seule installation.** Pas de cartes à chercher une par une, pas de ressource à déclarer, pas de YAML à écrire.
- **Il se remplit tout seul.** Portes, caméras, piles, prises, lumières et températures apparaissent d'elles-mêmes, y compris celles que vous ajoutez plus tard.
- **Il range vos courses.** Chaque article de la liste va dans son rayon : fruits et légumes, frais, épicerie… Vous pouvez ajouter vos propres mots.
- **Il est vivant.** La neige se pose sur les cartes en hiver, puis viennent les pétales, les pissenlits et les feuilles mortes. Un interrupteur coupe tout.
- **Il reste chez vous.** Aucun suivi, aucune police externe, aucun compte.

## Cinq thèmes

![Galets, Océan, Ambre, Prune et Tourmaline](docs/themes.png)

## Quatre saisons

![Pétales au printemps, pissenlits en été, feuilles en automne, neige en hiver](docs/seasons-fr.jpg)

La saison suit la date. Si vous préférez le calme, coupez l'interrupteur « Effets de saison » :

![La même page, effets de saison désactivés](docs/effects-off-fr.jpg)

## Avec un fond animé

Les thèmes laissent voir l'image que vous placez derrière. Ces fonds ne sont pas installés avec Galets.

![Des pierres reliées par de la lumière, derrière les cartes](docs/demo-pierres.gif)

Deux fonds originaux sont à télécharger ici : les pierres reliées, en [SVG](docs/fond-pierres.svg) ou en [GIF](docs/fond-pierres.gif), et les [halos de couleur](docs/fond-anime.gif).

![Une baie vue du ciel, où passent des bateaux](docs/demo-baie.gif)

![Un lac de montagne en automne](docs/demo-lac.jpg)

## Vos appareils, déjà triés

![Interrupteurs, énergie, températures et humidité](docs/devices-fr.png)

## Des courses rangées par rayon

![La liste de courses, avec un titre et une couleur par rayon](docs/courses-fr.jpg)

La carte connaît environ 800 mots et 600 marques vendues en France. Le tri se fait dans votre navigateur, sans rien envoyer. Un article mal rangé ? Ajoutez votre mot dans les options de la carte, par exemple `kombucha = Boissons`.

## Des notifications pour chacun

![La page des notifications](docs/notifications-fr.png)

Chacun choisit ses alertes, depuis son propre compte :

| Alerte | Ce qu'elle fait |
| --- | --- |
| Caméras | Photo au moindre mouvement, avec « si absent » et « si humain » quand la caméra sait faire la différence |
| Portes et fenêtres | Ouverture, fermeture, ou restée ouverte 10 minutes |
| Sonnette | Notification, et fenêtre en direct sur vos écrans |
| Maison vide | Tout le monde est parti sans armer l'alarme : un bouton l'arme |
| Piles, sabotage, pièces froides | Avant que cela devienne un problème |
| Agenda, poubelles, minuteurs | Au bon moment, avec des mots à ignorer |

**Les alertes sont activées pour tout le monde dès l'installation.** Chacun coupe celles qu'il ne veut pas, ou toutes d'un coup. Pour les recevoir, le téléphone doit avoir l'application Home Assistant et être associé à la personne dans **Paramètres > Personnes**.

L'agenda, les poubelles, les minuteurs et les pièces à garder au chaud se choisissent dans les options de l'intégration.

## Installation

Il faut Home Assistant 2026.10 ou plus récent.

1. Ajoutez ce dépôt au Marketplace, puis installez Galets.

   [![Open Galets in Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=ArnaudPantaleon&repository=Galets&category=integration)

2. Redémarrez Home Assistant si on vous le demande.
3. Ajoutez l'intégration et choisissez votre thème.

   [![Add the integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=galets)

Le tableau de bord Galets est maintenant dans le menu. Les cartes sont aussi dans « Ajouter une carte » pour vos propres tableaux de bord. Elles suivent la langue de votre profil : français, ou anglais pour toutes les autres langues.

## Dans vos automatisations

Envoyez vos propres alertes. Elles rejoignent la liste, et chacun peut les couper :

```yaml
action: galets.notify
data:
  alert: Sauvegarde en retard
  title: Sauvegarde en retard
  message: Aucune sauvegarde depuis 24 h.
```

Le seuil des piles faibles, les effets de saison et « Quelqu'un sonne » sont des entités ordinaires : vos automatisations peuvent aussi s'en servir.

## Vie privée et sécurité

- Tout est servi par votre Home Assistant, police comprise.
- Une seule fonction contacte l'extérieur, et elle est désactivée par défaut : « Températures extérieures », dans la carte d'électricité détaillée, envoie la position de la maison, arrondie à deux décimales, à [Open-Meteo](https://open-meteo.com/).
- Chacun ne peut lire et changer que ses propres choix, sauf les administrateurs. Personne ne reçoit d'alerte sur un appareil qu'il n'a pas le droit de voir.

Vous avez trouvé un problème de sécurité ? [Signalez-le en privé](https://github.com/ArnaudPantaleon/Galets/security/advisories/new) plutôt que dans une « issue » publique.

## Bon à savoir

- Les cartes d'électricité sont faites pour le compteur Linky, avec l'intégration myEnedis.
- La carte de la déchèterie connaît les jours fériés français.

## Suppression

Supprimez l'intégration, puis désinstallez Galets depuis le Marketplace. Les cartes, le tableau de bord, les choix de notifications et le fichier `themes/galets_integration.yaml` partent avec. Vos autres thèmes ne sont pas touchés.

## Licence

[MIT](LICENSE). Les marques citées appartiennent à leurs propriétaires. La police Montserrat est sous [licence SIL Open Font](custom_components/galets/www/MONTSERRAT-LICENSE.txt).

La licence MIT ne couvre pas les images de fond de ces deux démonstrations, qui ne sont pas à réutiliser depuis ce dépôt :

- La baie (`docs/demo-baie.gif`) : photo de truongdinhanh, [Pixabay](https://pixabay.com/), animée pour la démonstration.
- Le lac (`docs/demo-lac.jpg`) : [Designed by Magnific](https://www.magnific.com/).
