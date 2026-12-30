# Changelog

## 0.5.19

- **Music**: a progress bar in the card, tap or drag it to jump in the track.

## 0.5.18

- **Music**: the progress bar of the lock screen can be tapped to jump in the track, and the counter waits for the sound to start.

## 0.5.17

- **Music**: while something plays, the player choice sits in the now-playing strip, next to the artist and the buttons.

## 0.5.16

- **Music**: the lock screen shows the cover and the real length and position of the track.
- **Music**: after a restart of Home Assistant, a page left open no longer retries the sound relay with an expired address.

## 0.5.15

- **Music**: in a browser, the lock screen and notifications show the track, with previous, pause and next buttons.

## 0.5.14

- **Music**: the icon of "This device" shows a phone, a tablet or a computer.

## 0.5.13

- **Music**: the player label has an icon and more room around its arrow.

- **Music**: playing on "This device" from a browser now starts. Music Assistant gives the player its own identifier, so the card finds it by its name.

## 0.5.12

- **Music**: "This device" is always offered and selected by default. A browser that is not already a Music Assistant player plays the sound itself; Home Assistant relays it, so it also works over https. Uses [sendspin-js](https://github.com/Sendspin/sendspin-js) (Apache-2.0).

## 0.5.11

- **Music**: on an Android tablet or phone, its own player is selected by default when it carries the device model in its name.
- **Music**: screens that cannot play music are no longer listed as players.

## 0.5.10

- **Music**: choosing another player moves the music that is playing to it.

## 0.5.9

- **New card, Music**: tap the field and say what you want to hear (or type it), then pick from the results to play it on a Music Assistant player.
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
