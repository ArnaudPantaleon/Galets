<p align="center"><img src="custom_components/galets/brand/icon.png" width="110" alt=""></p>
<h1 align="center">Galets</h1>
<p align="center"><b>A soft, organic and lively dashboard for Home Assistant.</b><br>Cards, themes, notifications and a ready-made home page, in a single installation.</p>
<p align="center"><a href="README.md">Français</a> · <b>English</b></p>

![The Galets home page in winter](docs/home.png)

> [!WARNING]
> This is a test version. Back up Home Assistant before you install it, and please report what goes wrong in the issues.

*Galets* is French for pebbles: every card has the uneven curves of a stone polished by water.

## Why Galets

- **One installation.** No separate cards to hunt down, no resources to declare, no YAML to write.
- **It fills itself in.** Doors, cameras, batteries, plugs, lights and temperatures appear on their own, including those you add later.
- **It sorts your shopping.** Each item of the list goes to its aisle: fruit and vegetables, chilled, groceries… You can add your own words.
- **It is alive.** Snow settles on your cards in winter, then come petals, dandelion seeds and falling leaves. One switch turns it off.
- **It stays at home.** No tracking, no external fonts, no account.

## Five themes

![Galets, Océan, Ambre, Prune and Tourmaline](docs/themes.png)

## Four seasons

![Petals in spring, dandelion seeds in summer, leaves in autumn, snow in winter](docs/seasons.jpg)

The season follows the date. If you prefer it calm, turn off the "Seasonal effects" switch:

![The same page with seasonal effects turned off](docs/effects-off.jpg)

## With an animated background

The themes let the picture you put behind them show through. These backgrounds are not installed with Galets.

![Stones linked by light, behind the cards](docs/demo-pierres.gif)

Two original backgrounds can be downloaded here: the linked stones, as [SVG](docs/fond-pierres.svg) or [GIF](docs/fond-pierres.gif), and the [colour halos](docs/fond-anime.gif).

![A bay seen from above, with boats sailing by](docs/demo-baie.gif)

![A mountain lake in autumn](docs/demo-lac.jpg)

## Your devices, sorted for you

![Switches, energy, temperatures and humidity](docs/devices.png)

## Shopping sorted by aisle

![The shopping list, with a heading and a colour for each aisle](docs/courses-fr.jpg)

The card knows about 800 words and 600 brands sold in France. The sorting happens in your browser and sends nothing out. An item in the wrong aisle? Add your word in the options of the card, for example `kombucha = Drinks`.

## Notifications for each person

![The notifications page](docs/notifications.png)

Everyone chooses their own alerts, from their own account:

| Alert | What it does |
| --- | --- |
| Cameras | Picture when something moves, with "only if I am away" and "only a person" when the camera can tell |
| Doors and windows | Opened, closed, or left open for 10 minutes |
| Doorbell | Notification, and a live window on your screens |
| Empty home | Everyone has left and the alarm is off: one button arms it |
| Batteries, tampering, cold rooms | Before it becomes a problem |
| Calendar, bins, timers | At the right time, with words to ignore |

**Alerts are on for everyone as soon as Galets is installed.** Each person turns off the ones they do not want, or all of them at once. To receive them, the phone must have the Home Assistant app and be linked to the person in **Settings > People**.

Calendars, bin collection, timers and rooms to keep warm are chosen in the options of the integration.

## Installation

Home Assistant 2026.10 or later is required.

1. Add this repository to the Marketplace, then install Galets.

   [![Open Galets in Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=ArnaudPantaleon&repository=Galets&category=integration)

2. Restart Home Assistant if you are asked to.
3. Add the integration and choose your theme.

   [![Add the integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=galets)

The Galets dashboard is now in your sidebar. The cards are also in "Add card" for your own dashboards. They follow the language of your profile: French, or English for every other language.

## In your automations

Send your own alerts. They join the list, and each person can turn them off:

```yaml
action: galets.notify
data:
  alert: Backup late
  title: Backup late
  message: No backup for 24 hours.
```

The low battery threshold, the seasonal effects and "Someone is ringing" are ordinary entities, so your automations can use them too.

## Privacy and security

- Everything is served by your own Home Assistant, including the font.
- One feature contacts the outside, and it is off by default: "Outdoor temperatures" in the detailed electricity card sends the location of your home, rounded to two decimals, to [Open-Meteo](https://open-meteo.com/).
- People can only read and change their own choices, except administrators. Nobody receives an alert about a device they are not allowed to see.

Found a security problem? Please [report it privately](https://github.com/ArnaudPantaleon/Galets/security/advisories/new) rather than in a public issue.

## Good to know

- The electricity cards are for the French Linky meter, with the myEnedis integration.
- The recycling center card knows French public holidays.

## Removal

Remove the integration, then uninstall Galets from the Marketplace. The cards, the dashboard, the notification choices and the `themes/galets_integration.yaml` file go with it. Your other themes are not touched.

## License

[MIT](LICENSE). The Montserrat font is under the [SIL Open Font License](custom_components/galets/www/MONTSERRAT-LICENSE.txt).

The MIT license does not cover the background pictures in these two demos, which are not to be reused from this repository:

- The bay (`docs/demo-baie.gif`): photo by truongdinhanh, [Pixabay](https://pixabay.com/), animated for the demo.
- The lake (`docs/demo-lac.jpg`): [Designed by Magnific](https://www.magnific.com/).
