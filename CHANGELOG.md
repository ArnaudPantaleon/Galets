# Changelog

## 0.8.17

### Added
- Music card: on "This device" in the Android companion app, the volume slider of the full screen player follows the phone's media volume, and sets it. It needs the "Volume level music" sensor enabled in the app, and the Do Not Disturb access the app asks for on the first change.

## 0.8.16

### Fixed
- Music card: in the full screen player, the close button no longer sits under the phone's status bar.
- Cameras: full screen buttons also stay clear of the phone's system bars.

## 0.8.15

### Changed
- Music card: the artist radio, previous and next buttons turn into a loading ring until the music really starts. The play button shows it when sound is late between two tracks.
- Music card: starting an artist radio from the full screen player no longer closes it.

## 0.8.14

### Changed
- House card: lights now have three sliders: brightness, white (warm to cool) and colour. White-only lamps get the white slider too.

### Fixed
- House card: whites are sent as a colour temperature instead of a colour, so lamps reach their full brightness in white.

## 0.8.13

### Added
- Music card: pin a pasted YouTube Music link under a name (a personal mix, for example). Pins are shown first under "My playlists", are shared by all screens and survive restarts.
- Music card: artist radio, from an artist in the search results or from the player for the artist playing.

## 0.8.12

### Added
- Music card: a button shows all your playlists, followed by the "Mixed for you" rows of YouTube Music when the account is signed in.
- Music card: paste a YouTube Music link in the search field to play that playlist or track.

### Changed
- Music search lists your own playlists apart from the community ones.

## 0.8.11

### Added
- Player view: tap a title of the upcoming queue to play it.

### Changed
- House card: the colour buttons of a light are replaced by a slider with every colour, from warm and cold white to the whole colour wheel.

## 0.8.10

### Added
- Music card: artwork of the current track, and a full screen player with large artwork, controls, volume, synced lyrics and the upcoming titles.

### Changed
- Music card: track position and volume use the Liquid Galet slider.
- Light order is now set room by room: each room with several lights has its own pre-filled list to drag.

## 0.8.9

### Added
- House card setting to choose the order of light buttons (and pendant lamps) by dragging.

### Fixed
- Light buttons are ordered left then right when their names say so, matching the pendant lamps.

## 0.8.8

### Added
- Rooms with several lights show one pendant lamp per light (up to four), each following its own switch.

### Fixed
- Dogs no longer jump to their cushions: they walk there before sitting or sleeping.
- Dogs keep away from the walls when playing.

## 0.8.7

### Changed
- Dogs are now animated frame by frame (running, play bow, tail wag) and move at a steady pace.
- Darker brown coat, and no more shadow under the dogs.
- The bathroom duck no longer has a blue halo or ripples under it.

## 0.8.6

### Added
- 3D house: hallway decor (quarter-turn stairs, two dog cushions) for areas named "Entrée" or "Hallway"; optional dogs (`chiens` option) that play and sleep with the time of day.

### Changed
- 3D house: cameras are now rendered in the same style as the rooms.

### Fixed
- 3D house: the close-up of a garage, garden or terrace no longer cuts off the top of the room.

## 0.8.5

### Added
- 3D house: driveway decor (paved path, gate, letter box) for areas named "Allée" or "Driveway"; the gate opens when a gate sensor or cover says so (new `portail` option), with a second tap to drive it.

### Fixed
- 3D house: motion from cameras that only report events (Ring) now shows the alert.

## 0.8.4

### Added
- 3D house: cameras appear in their room, with a motion alert; the close-up shows the picture and opens the live view.

## 0.8.3

### Changed
- 3D house: the garage door is now on the back wall, behind the car, and drawn closed unless a sensor says it is open.
- 3D house: the garden, the terrace and up to three garages now stand apart from the house, each on its own plot (several garages join into one building under a single roof). 16:9 layout on tablets and large screens, annexes below the house on phones.
- New `jardin` option and garden decor; `garage` now accepts a number.

- House card: outdoor areas (terrace, garden, balcony…) get their own 3D decor. Every switch of a room can be controlled; outdoors, or in a room without a connected lamp, it lights the room. Switches that may drive a gate, a siren or an appliance ask for a second tap.
- House card: outdoor areas, garage, garage door and computers can be set in the visual editor.
- After an update, a page still holding older files offers to reload.

## 0.8.1

- The Galets dashboard can be edited with the pencil right away: it is saved the first time an administrator opens it. Its automatic lists still follow the devices of the home.
- New house card: a 3D home with one room per area and per floor. Lights, radiators, windows, shutters, skylights and the washing machine are animated from their state, with a decor per season; touch a room to see it up close and control it. A mezzanine office with animated PC screens and fans, and a garage with its sectional door. Options: `garage`, `porte_garage`, `pc`, `types` (decor per area), `exclure`, `velux`, `meteo`, `puissance`, `energie`.

## 0.7.0

- New heating card for connected radiators (climate entities): six animated designs, target temperature by sliding on the liquid bar or on the drawing, modes and presets as icons on one line.
- New card for all radiators at once: one line per radiator, and whole-home orders confirmed with a second tap.

## 0.6.6

- The kitchen timer card works without setup: it uses the first timer of the home, or creates one by itself.
- Every card now works without settings: it picks the matching device of the home, and says so plainly when there is none, instead of showing an error.

## 0.6.5

- New: the Galets dashboard can be edited from the interface. It stays automatic until you take control of it.

## 0.6.4

- Lighter animations: snow drawn at 30 frames per second, background glows and card icons move in small steps.
- Disarming the alarm from its card now takes two taps.
- The egg chosen on the kitchen timer survives a page reload, even without a helper.
- A restart no longer resets the "left open for 10 minutes" reminder, repeats the "empty home" or "cold room" alerts, or disables the "Arm" button of a notification.
- The 18:07 and 19:00 summaries missed while Home Assistant was off are sent after it starts.
- A kitchen timer that ends while the page reloads still rings on screen.

## 0.6.3

- **Loading animation**: while a device has not answered yet (after a restart, for example), its card pulses until the state arrives. After 90 seconds it shows the device as offline.

## 0.6.2

- **Video timeline**: each clip in the list shows its date as well as its time, with the seconds.

## 0.6.1

- **Your own outdoor thermometer**: the "now" line of the weather header and the detailed electricity card can use it (option `temperature`).

## 0.6.0

- **New card, Music**: tap the microphone and say what you want to hear, or type it in the field, then pick from the results. It needs Music Assistant.
- **This device** is the default player: a browser plays the sound itself, relayed by Home Assistant (with [sendspin-js](https://github.com/Sendspin/sendspin-js), Apache-2.0). Another player can be chosen at any time, and the music moves to it.
- **Now playing**: title, artist, buttons, and a progress bar to jump in the track.
- **Lock screen and notifications** (in a browser): cover, position, previous, pause and next.
- The video background starts again when the app comes back to the foreground.

## 0.5.8

- **Timer**: the card follows the theme like the others, and the durations fit on one line.

## 0.5.7

- With a Galets theme, checkboxes across Home Assistant are pebble-shaped and input fields are rounded.

## 0.5.6

- **Shopping list**: "Delete all" only shows when "Already bought" is unfolded.

## 0.5.5

- **Shopping list**: the checked items are now under a real button, "Already bought", and "Delete all" asks for a second tap.

## 0.5.4

- **Shopping list** knows more words: vinaigrette and other sauces, a few spices and common ready-made foods no longer fall in "Other".

## 0.5.3

- **Shopping list** redesigned for long lists: the field to add an item is at the top, aisles are folded with their number of items and open one at a time, and checked items are folded at the bottom.

## 0.5.2

- An administrator can share a background with the whole home: a wall tablet with an ordinary account can then use a video.
- When a video has been deleted, the page gets its own background back.

## 0.5.1

- **My background** also takes a video (MP4 or WebM), much smoother than a GIF.
- Your own backgrounds are kept in the card, and can be deleted there.

## 0.5.0

- **My background**: a new card where each person picks the picture behind their dashboards. Two animated ones are included, and also listed in the media.
- **Doorbell**: a much louder chime, then a voice says that someone is at the door, in the language of each person. Volume, sentence and voice engine are options of the card.
- With several doorbells, the window shows the camera of the one that rings.

Fixes from an independent review:

- "My notifications" lists exactly the doors and cameras that can alert you. Hidden devices no longer alert.
- A device with several sensors, such as an alarm panel, has one line per sensor. If you had turned off such a device, please set it again.
- One faulty calendar no longer silences the others, and reminders always show the local time.
- Cold rooms work in Fahrenheit. A sensor out of reach no longer sends an alert.
- Reminders, doors left open and the empty home check survive a restart.
- The microphone stays off when the doorbell window is closed while it connects.
- Long lists of sensors appear at once.
- The README says what goes through the notification servers.

## 0.4.2

Fixes from a full security review:

- An appointment or a device whose name is an order of the phone app, such as `command_screen_on`, is now shown instead of obeyed.
- The daily summary of low batteries only names the devices each person may see.
- Outside temperatures accept numbers only.
- Custom alerts with a very long name can be turned off.

## 0.4.1

- The shopping list knows about 800 words and 600 brands sold in France.

## 0.4.0

- The shopping list groups its items by aisle, on its own, in French and in English. An option of the card turns it off, another one adds your own words.

## 0.3.2

- The items of the shopping list follow the colours of the theme.
- New pictures in the README, and two original animated backgrounds to download.

## 0.3.1

First public test version.

- Cards, five themes and a ready-made dashboard in a single integration.
- Notifications set by each person.
- French and English.
