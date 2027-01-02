<p align="center"><img src="custom_components/galets/brand/icon.png" width="110" alt=""></p>
<h1 align="center">Galets</h1>
<p align="center"><b>Un tableau de bord doux, organique et vivant pour Home Assistant.</b><br>Cartes, thèmes, notifications et page d'accueil prête à l'emploi, en une seule installation.</p>
<p align="center"><b>Français</b> · <a href="README.en.md">English</a></p>

![Une page d'accueil faite avec les cartes Galets](docs/home-fr.png)

> [!WARNING]
> Ceci est une version de test. Sauvegardez Home Assistant avant de l'installer, et signalez les problèmes dans les « issues ».

Chaque carte a les courbes irrégulières d'un galet poli par l'eau.

**Au sommaire :** [La maison en 3D](#la-maison-en-3d) · [Le chauffage](#le-chauffage) · [Les notifications](#des-notifications-pour-chacun) · [Installation](#installation) · [Toutes les cartes](#toutes-les-cartes) · [Vie privée](#vie-privée-et-sécurité)

## Pourquoi Galets

- **Une seule installation.** Pas de cartes à chercher une par une, pas de ressource à déclarer, pas de YAML à écrire.
- **Il se remplit tout seul.** Portes, caméras, piles, prises, lumières et températures apparaissent d'elles-mêmes, y compris celles que vous ajoutez plus tard.
- **Il range vos courses.** Chaque article de la liste va dans son rayon : fruits et légumes, frais, épicerie… Vous pouvez ajouter vos propres mots.
- **Il est vivant.** La neige se pose sur les cartes en hiver, puis viennent les pétales, les pissenlits et les feuilles mortes. Un interrupteur coupe ces effets.
- **Il respecte votre vie privée.** Aucun suivi, aucune police externe, aucun compte.

## Cinq thèmes

![Galets, Océan, Ambre, Prune et Tourmaline](docs/themes-fr.jpg)

## Quatre saisons

![Pétales au printemps, pissenlits en été, feuilles en automne, neige en hiver](docs/seasons-fr.jpg)

La saison suit la date. Si vous préférez le calme, coupez l'interrupteur « Effets de saison » :

![La même page, sans les effets puis avec la neige](docs/effects-fr.jpg)

## Avec le fond de votre choix

![La carte « Mon fond », devant les pierres reliées](docs/background-fr.jpg)

La carte « Mon fond » change ce qu'on voit derrière tous les tableaux de bord. Chaque personne a son fond, et le retrouve sur tous ses appareils.

- **Fournis avec Galets :** les pierres reliées et les halos de couleur, tous deux animés.
- **Le vôtre :** une image (PNG, JPG ou GIF, 10 Mo au maximum) ou une vidéo (MP4 ou WebM, 20 Mo au maximum). Pour un fond animé, préférez la vidéo, bien plus fluide qu'un GIF.
- **Pour toute la maison :** un administrateur peut partager ses fonds avec les autres comptes, tablette murale comprise.
- **À supprimer :** le bouton ✕ efface un fond que vous avez envoyé.

Home Assistant réserve aux administrateurs l'envoi de vidéos et la suppression des fichiers. Un fond animé demande un peu plus de travail à une tablette ancienne.

![Des pierres reliées par de la lumière, derrière les cartes](docs/demo-pierres.gif)

Avec un fond à vous, cela peut donner ceci. Ces deux images ne sont pas fournies :

![Une baie vue du ciel, où passent des bateaux](docs/demo-baie.gif)

![Un lac de montagne en automne](docs/demo-lac.jpg)

Pour changer le fond d'une seule page, choisissez les pierres ou les halos dans **Médias > Galets**, depuis les réglages de cette page.

## Vos appareils, déjà triés

![Interrupteurs, énergie, températures et humidité](docs/devices-fr.png)

## La maison en 3D

![La maison en 3D : les pièces, le jardin, la terrasse et deux garages](docs/house-fr.jpg)

La carte « Maison » dessine votre logement d'après les pièces de Home Assistant, et il vit au rythme des appareils : lampes, radiateurs, fenêtres, volets, télé, lave-linge, ordinateurs. Touchez une pièce pour la voir en grand et la commander.

- **La maison**, une pièce par pièce de Home Assistant, sur plusieurs niveaux, avec un toit, des Velux et des décors selon la saison.
- **À part**, sur leur parcelle : le jardin, la terrasse et jusqu'à trois garages. À partir de deux, les garages ne font qu'un bâtiment, avec une porte par place.
- **En 16/9** sur tablette et grand écran ; sur téléphone, les annexes passent sous la maison.

Pour démarrer : rangez vos appareils dans des pièces (**Paramètres > Pièces**), puis ajoutez la carte « Galets · Maison » sur une vue de type « Panneau (carte unique) ».

Le décor de chaque pièce se devine à son nom (salon, cuisine, chambre, salle de bain, bureau, garage, terrasse, jardin…). Dans l'éditeur de la carte, vous choisissez les terrasses et les jardins, les pièces à masquer, le nombre de garages sans pièce dans Home Assistant, les portes de garage, les ordinateurs et l’ordre des boutons de lumière. Une pièce « Entrée » a son escalier et ses deux coussins ; avec « Chiens dans l’entrée » (1 ou 2), des chiens y jouent et y dorment selon l’heure. Les interrupteurs d'une pièce sont tous commandables ; ceux qui peuvent actionner un portail, une sirène ou un appareil ménager demandent un second appui.

## Le chauffage

![Six radiateurs animés : fonte, panneau, sèche-serviettes, verre, convecteur, galets](docs/heating-fr.jpg)

Six dessins au choix, pour un radiateur ou tous à la fois. La température se règle en glissant le doigt.

## De la musique, et le quotidien

![Les cartes Musique, Minuteur, Électricité et Déchèterie](docs/everyday-fr.jpg)

**Musique** (avec Music Assistant) : touchez le micro et dites ce que vous voulez écouter, ou écrivez-le. Le son sort de l’appareil que vous tenez, ou du lecteur de votre choix, avec une barre de progression et les contrôles. Pour que le curseur de volume suive les boutons d’un téléphone Android, activez le capteur « Niveau du volume de la musique » dans l’application Home Assistant, et accordez l’accès « Ne pas déranger » qu’elle demande au premier réglage. **Minuteur** avec la cuisson des œufs, **Électricité** d’après votre compteur Linky (myEnedis) et **Déchèterie** avec ses horaires d’ouverture.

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

## Quand on sonne

![La fenêtre de sonnette : l'image de la porte, et trois boutons pour répondre, écouter ou fermer](docs/doorbell-fr.jpg)

La fenêtre s'ouvre toute seule sur les écrans allumés, avec la caméra en direct. Elle joue un carillon, puis annonce « Quelqu'un sonne à la porte » dans la langue de votre profil. Si vous avez plusieurs sonnettes, elle montre la bonne porte.

- Le volume, la phrase et la voix se règlent dans la carte « Fenêtre de sonnette ».
- L'application Android n'a pas de voix à elle : choisissez un moteur vocal de Home Assistant dans la carte. Sans lui, vous entendez seulement le carillon.
- Pour parler au visiteur, il faut une caméra et une version de Home Assistant qui acceptent l'audio dans les deux sens.

## Installation

Il faut Home Assistant 2026.10 ou plus récent.

1. Ajoutez ce dépôt au Marketplace, puis installez Galets.

   [![Open Galets in Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=ArnaudPantaleon&repository=Galets&category=integration)

2. Redémarrez Home Assistant si on vous le demande.
3. Ajoutez l'intégration et choisissez votre thème.

   [![Add the integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=galets)

Le tableau de bord Galets est maintenant dans le menu. Il se construit à partir de vos appareils à la première ouverture par un administrateur, et le crayon le modifie tout de suite. Ses listes automatiques (températures, prises, caméras, présence, mises à jour…) continuent de suivre la maison ; un nouveau type d’appareil (première alarme, premier agenda) s’ajoute à la main. Pour le reconstruire, remplacez tout le contenu de l’éditeur de configuration par `strategy: {type: "custom:galets", modifiable: true}`. Les cartes sont aussi dans « Ajouter une carte » pour vos propres tableaux de bord. Elles suivent la langue de votre profil : français, ou anglais pour toutes les autres langues.

Après une mise à jour, redémarrez Home Assistant. Une page restée ouverte propose alors de se recharger.

## Toutes les cartes

Chaque carte se règle avec l'éditeur visuel de Home Assistant, sans YAML.

| Pour | Cartes |
| --- | --- |
| La maison | Maison en 3D, Titre, Tuile, Présence, Prochaines heures, Cadre pour une caméra ou une autre carte |
| Le chauffage | Radiateur, Tous les radiateurs |
| La sécurité | Alarme, Sirènes, Caméras automatiques, Chronologie des vidéos, Fenêtre de sonnette |
| Les appareils | Liste automatique de capteurs, À surveiller, Batterie, Mises à jour |
| Le quotidien | Agenda, Liste de courses, Minuteur, Déchèterie, Électricité, Musique |
| Vos réglages | Mes notifications, Mon fond |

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

Home Assistant réserve `galets.notify` aux administrateurs et aux automatisations. Un script lancé par une personne qui n'est pas administrateur ne peut pas l'appeler. Tout le monde voit le nom de vos alertes : n'y mettez rien de confidentiel.

## Vie privée et sécurité

- Les cartes, la police et les fonds sont servis par votre Home Assistant.
- Les notifications passent par l'application Home Assistant. Hors de chez vous, leur titre et leur texte transitent donc par les serveurs de Nabu Casa et de Google ou d'Apple, comme toute notification de Home Assistant. Vous pouvez les couper dans « Mes notifications ».
- Si vous choisissez un moteur vocal en ligne pour la sonnette, il reçoit la phrase à dire, et rien d'autre.
- « Températures extérieures », dans la carte d'électricité détaillée, est désactivé par défaut. Il envoie la position de la maison, arrondie à deux décimales, à [Open-Meteo](https://open-meteo.com/).
- Chacun ne peut lire et changer que ses propres choix, sauf les administrateurs. Personne ne reçoit d'alerte sur un appareil qu'il n'a pas le droit de voir.

Vous avez trouvé un problème de sécurité ? [Signalez-le en privé](https://github.com/ArnaudPantaleon/Galets/security/advisories/new) plutôt que dans une « issue » publique.

## Bon à savoir

- Les cartes d'électricité sont faites pour le compteur Linky, avec l'intégration myEnedis.
- La carte de la déchèterie connaît les jours fériés français.

## Suppression

Supprimez l'intégration, puis désinstallez Galets depuis le Marketplace. Les cartes, le tableau de bord, les choix de notifications et le fichier `themes/galets_integration.yaml` partent avec. Vos autres thèmes ne sont pas touchés. Les images et les vidéos que vous avez envoyées restent dans Home Assistant.

## Licence

[MIT](LICENSE). Les marques citées appartiennent à leurs propriétaires. La police Montserrat est sous [licence SIL Open Font](custom_components/galets/www/MONTSERRAT-LICENSE.txt).

La licence MIT ne couvre pas les images de fond de ces deux démonstrations, qui ne sont pas à réutiliser depuis ce dépôt :

- La baie (`docs/demo-baie.gif`) : photo de truongdinhanh, [Pixabay](https://pixabay.com/), animée pour la démonstration.
- Le lac (`docs/demo-lac.jpg`) : [Designed by Magnific](https://www.magnific.com/).
