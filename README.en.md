<p align="center"><img src="custom_components/galets/brand/icon.png" width="110" alt=""></p>
<h1 align="center">Galets</h1>
<p align="center"><b>A soft, organic and lively dashboard for Home Assistant.</b><br>Cards, themes, notifications and a ready-made home page, in a single installation.</p>
<p align="center"><a href="README.md">Français</a> · <b>English</b></p>

![A home page built with the Galets cards](docs/home.png)

> [!WARNING]
> This is a test version. Back up Home Assistant before you install it, and please report what goes wrong in the issues.

*Galets* is French for pebbles: every card has the uneven curves of a stone polished by water.

**Contents:** [Your home in 3D](#your-home-in-3d) · [Heating](#heating) · [Notifications](#notifications-for-each-person) · [Installation](#installation) · [All the cards](#all-the-cards) · [Privacy](#privacy-and-security)

## Why Galets

- **One installation.** No separate cards to hunt down, no resources to declare, no YAML to write.
- **It fills itself in.** Doors, cameras, batteries, plugs, lights and temperatures appear on their own, including those you add later.
- **It sorts your shopping.** Each item of the list goes to its aisle: fruit and vegetables, chilled, groceries… You can add your own words.
- **It is alive.** Snow settles on your cards in winter, then come petals, dandelion seeds and falling leaves. One switch turns these effects off.
- **It respects your privacy.** No tracking, no external fonts, no account.

## Five themes

![Galets, Océan, Ambre, Prune and Tourmaline](docs/themes.jpg)

## Four seasons

![Petals in spring, dandelion seeds in summer, leaves in autumn, snow in winter](docs/seasons.jpg)

The season follows the date. If you prefer it calm, turn off the "Seasonal effects" switch:

![The same page, effects off and then with snow](docs/effects.jpg)

## With the background you like

![The "My background" card, in front of the linked stones](docs/background.jpg)

The "My background" card changes what you see behind all your dashboards. Each person has their own background, on all their devices.

- **Included with Galets:** the linked stones and the colour halos, both animated.
- **Your own:** a picture (PNG, JPG or GIF, 10 MB at most) or a video (MP4 or WebM, 20 MB at most). For an animated background, prefer a video, much smoother than a GIF.
- **For the whole home:** an administrator can share backgrounds with the other accounts, wall tablet included.
- **Easy to delete:** the ✕ button removes a background you sent.

Home Assistant only lets administrators send videos and delete files. An animated background gives an older tablet a little more work.

![Stones linked by light, behind the cards](docs/demo-pierres.gif)

With a background of your own, it can look like this. These two pictures are not included:

![A bay seen from above, with boats sailing by](docs/demo-baie.gif)

![A mountain lake in autumn](docs/demo-lac.jpg)

To change the background of a single page, choose the stones or the halos in **Media > Galets**, from the settings of that page.

## Your devices, sorted for you

![Switches, energy, temperatures and humidity](docs/devices.png)

## Your home in 3D

![The home in 3D: rooms, garden, terrace and two garages](docs/house.jpg)

The "House" card draws your home from the areas of Home Assistant, and it lives along with your devices: lamps, radiators, windows, shutters, TV, washing machine, computers. Touch a room to see it up close and control it.

- **The house**, one room per area, on several floors, with a roof, roof windows and seasonal scenery.
- **Set apart**, each on its own plot: the garden, the terrace and up to three garages. From two on, the garages form a single building with one door per bay.
- **16:9** on tablets and large screens; on a phone, the outbuildings move below the house.

To start: put your devices in areas (**Settings > Areas**), then add the "Galets · House" card to a view of type "Panel (single card)".

The decor of each room is guessed from its name (living room, kitchen, bedroom, bathroom, office, garage, terrace, garden…). In the card editor you choose the terraces and gardens, the areas to hide, the number of garages that have no area in Home Assistant, the garage doors and the computers. Every switch of a room can be controlled; those that may drive a gate, a siren or an appliance ask for a second tap.

## Heating

![Six animated radiators: cast iron, panel, towel rail, glass, convector, pebbles](docs/heating.jpg)

Six drawings to choose from, for one radiator or all of them. Slide your finger to set the temperature.

## Music and everyday life

![The Music, Timer, Electricity and Recycling center cards](docs/everyday.jpg)

**Music** (with Music Assistant): tap the microphone and say what you want to hear, or type it. It plays on the device in your hand, or on the player you choose, with a progress bar and controls. For the volume slider to follow the buttons of an Android phone, enable the “Volume level music” sensor in the Home Assistant app, and grant the “Do Not Disturb” access it asks for on the first change. **Timer** with egg cooking, **Electricity** from a Linky meter (myEnedis, France) and **Recycling center** with its opening hours.

## Shopping sorted by aisle

![The shopping list, with a heading and a colour for each aisle](docs/groceries.jpg)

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

## When someone rings

![The doorbell window: the picture of the door, and three buttons to answer, listen or close](docs/doorbell.jpg)

The window opens on its own on the screens that are on, with the live camera. It plays a chime, then says "Someone is at the door" in the language of your profile. If you have several doorbells, it shows the right door.

- The volume, the sentence and the voice are set in the "Doorbell window" card.
- The Android app has no voice of its own: choose a Home Assistant voice engine in the card. Without one, you only hear the chime.
- To talk to the visitor, you need a camera and a version of Home Assistant that support two-way audio.

## Installation

Home Assistant 2026.10 or later is required.

1. Add this repository to the Marketplace, then install Galets.

   [![Open Galets in Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=ArnaudPantaleon&repository=Galets&category=integration)

2. Restart Home Assistant if you are asked to.
3. Add the integration and choose your theme.

   [![Add the integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=galets)

The Galets dashboard is now in your sidebar. It is built from your devices the first time an administrator opens it, and the pencil edits it right away. Its automatic lists (temperatures, outlets, cameras, presence, updates…) keep following your home; a new kind of device (first alarm, first calendar) is added by hand. To rebuild it, replace the whole content of the raw configuration editor with `strategy: {type: "custom:galets", modifiable: true}`. The cards are also in "Add card" for your own dashboards. They follow the language of your profile: French, or English for every other language.

After an update, restart Home Assistant. A page left open then offers to reload.

## All the cards

Each card is set up in the visual editor of Home Assistant, without YAML.

| For | Cards |
| --- | --- |
| The home | 3D house, Title, Tile, Presence, Next hours, Frame for a camera or another card |
| Heating | Radiator, All radiators |
| Security | Alarm, Sirens, Automatic cameras, Video timeline, Doorbell window |
| Devices | Automatic sensor list, Needs attention, Battery, Updates |
| Everyday life | Calendar, Shopping list, Timer, Recycling center, Electricity, Music |
| Your settings | My notifications, My background |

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

Home Assistant keeps `galets.notify` for administrators and automations. A script started by someone who is not an administrator cannot call it. Everyone sees the names of your alerts, so put nothing confidential there.

## Privacy and security

- The cards, the font and the backgrounds are served by your own Home Assistant.
- Notifications go through the Home Assistant app. Away from home, their title and text therefore pass through the servers of Nabu Casa and of Google or Apple, like any Home Assistant notification. You can turn them off in "My notifications".
- If you choose an online voice engine for the doorbell, it receives the sentence to say, and nothing else.
- "Outdoor temperatures" in the detailed electricity card is off by default. It sends the location of your home, rounded to two decimals, to [Open-Meteo](https://open-meteo.com/).
- People can only read and change their own choices, except administrators. Nobody receives an alert about a device they are not allowed to see.

Found a security problem? Please [report it privately](https://github.com/ArnaudPantaleon/Galets/security/advisories/new) rather than in a public issue.

## Good to know

- The electricity cards are for the French Linky meter, with the myEnedis integration.
- The recycling center card knows French public holidays.

## Removal

Remove the integration, then uninstall Galets from the Marketplace. The cards, the dashboard, the notification choices and the `themes/galets_integration.yaml` file go with it. Your other themes are not touched. The pictures and videos you sent stay in Home Assistant.

## License

[MIT](LICENSE). The Montserrat font is under the [SIL Open Font License](custom_components/galets/www/MONTSERRAT-LICENSE.txt).

The MIT license does not cover the background pictures in these two demos, which are not to be reused from this repository:

- The bay (`docs/demo-baie.gif`): photo by truongdinhanh, [Pixabay](https://pixabay.com/), animated for the demo.
- The lake (`docs/demo-lac.jpg`): [Designed by Magnific](https://www.magnific.com/).
