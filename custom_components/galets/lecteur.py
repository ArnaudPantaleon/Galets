"""What the player view of the music card needs and Home Assistant does not expose.

The queue and the lyrics are only known to Music Assistant: they are read through
the client that the Music Assistant integration already holds.
"""

import asyncio
from typing import Any

import probatio
from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import Unauthorized
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import entity_registry as er

MUSIC_ASSISTANT = "music_assistant"
NEXT_ITEMS = 20
MIX_ROWS = 4
MIX_ITEMS = 24


def _player(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    entity_id: str,
    policy: str = POLICY_READ,
) -> tuple[Any, str] | None:
    """Return the Music Assistant client and player behind a media player."""
    if not connection.user.permissions.check_entity(entity_id, policy):
        raise Unauthorized
    entity = er.async_get(hass).async_get(entity_id)
    if not entity or entity.platform != MUSIC_ASSISTANT:
        return None
    for entry in hass.config_entries.async_loaded_entries(MUSIC_ASSISTANT):
        if entry.entry_id == entity.config_entry_id:
            return entry.runtime_data.mass, entity.unique_id
    return None


def _image(item: Any) -> str | None:
    """Keep only pictures a page served over https may load."""
    image = item.image
    if image and image.remotely_accessible and image.path.startswith("https:"):
        return image.path
    return None


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "galets/musique/file",
        probatio.Required("entity_id"): cv.entity_id,
    }
)
@websocket_api.async_response
async def ws_queue(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Send the titles that follow the one playing."""
    if not (found := _player(hass, connection, msg["entity_id"])):
        connection.send_error(msg["id"], "not_found", "Not a Music Assistant player")
        return
    mass, player_id = found
    try:
        async with asyncio.timeout(10):
            queue = await mass.player_queues.get_active_queue(player_id)
            items = []
            if queue and queue.current_index is not None:
                items = await mass.player_queues.get_queue_items(
                    queue.queue_id,
                    limit=NEXT_ITEMS + 1,
                    offset=queue.current_index,
                )
    except Exception as err:  # noqa: BLE001 - whatever the server answers
        connection.send_error(msg["id"], "unavailable", str(err))
        return
    connection.send_result(
        msg["id"],
        {
            "suivants": [
                {
                    "id": item.queue_item_id,
                    "titre": item.name,
                    "duree": item.duration,
                    "image": _image(item),
                }
                for item in items[1:]
            ]
        },
    )


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "galets/musique/paroles",
        probatio.Required("entity_id"): cv.entity_id,
    }
)
@websocket_api.async_response
async def ws_lyrics(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Send the lyrics of the title playing, timed (LRC) when known."""
    if not (found := _player(hass, connection, msg["entity_id"])):
        connection.send_error(msg["id"], "not_found", "Not a Music Assistant player")
        return
    mass, player_id = found
    text = timed = title = None
    try:
        async with asyncio.timeout(20):
            queue = await mass.player_queues.get_active_queue(player_id)
            item = queue.current_item if queue else None
            track = item.media_item if item else None
            if track and track.media_type == "track":
                title = track.name
                text = track.metadata.lyrics
                timed = track.metadata.lrc_lyrics
                if not timed:
                    found_text, timed = await mass.send_command(
                        "metadata/get_track_lyrics", track=track.to_dict()
                    )
                    text = found_text or text
    except Exception as err:  # noqa: BLE001 - an older server has no such command
        if not text:
            connection.send_error(msg["id"], "unavailable", str(err))
            return
    connection.send_result(
        msg["id"], {"titre": title, "texte": text, "synchro": timed}
    )


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "galets/musique/jouer",
        probatio.Required("entity_id"): cv.entity_id,
        probatio.Required("item"): cv.string,
    }
)
@websocket_api.async_response
async def ws_play(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Jump to a title of the queue."""
    found = _player(hass, connection, msg["entity_id"], POLICY_CONTROL)
    if not found:
        connection.send_error(msg["id"], "not_found", "Not a Music Assistant player")
        return
    mass, player_id = found
    try:
        async with asyncio.timeout(20):
            queue = await mass.player_queues.get_active_queue(player_id)
            await mass.player_queues.play_index(queue.queue_id, msg["item"])
    except Exception as err:  # noqa: BLE001 - whatever the server answers
        connection.send_error(msg["id"], "unavailable", str(err))
        return
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "galets/musique/mixes",
        probatio.Required("entity_id"): cv.entity_id,
    }
)
@websocket_api.async_response
async def ws_mixes(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Send the rows YouTube Music proposes to this account (mixes first).

    They only exist when the YouTube Music source is signed in.
    """
    if not (found := _player(hass, connection, msg["entity_id"])):
        connection.send_error(msg["id"], "not_found", "Not a Music Assistant player")
        return
    mass = found[0]
    rows = []
    try:
        async with asyncio.timeout(30):
            folders = [
                folder
                for folder in await mass.music.recommendations()
                if folder.provider.startswith("ytmusic")
            ]
            folders.sort(key=lambda folder: "mix" not in folder.name.lower())
            for folder in folders[:MIX_ROWS]:
                items = folder.items or await mass.music.recommendation_items(
                    folder.provider, folder.item_id
                )
                titles = [
                    {
                        "name": item.name,
                        "uri": item.uri,
                        "media_type": str(item.media_type),
                        "image": _image(item),
                    }
                    for item in items
                    if str(item.media_type) != "folder"
                ]
                if titles:
                    rows.append({"nom": folder.name, "titres": titles[:MIX_ITEMS]})
    except Exception as err:  # noqa: BLE001 - whatever the server answers
        connection.send_error(msg["id"], "unavailable", str(err))
        return
    connection.send_result(msg["id"], {"rangees": rows})


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the commands of the player view."""
    websocket_api.async_register_command(hass, ws_queue)
    websocket_api.async_register_command(hass, ws_lyrics)
    websocket_api.async_register_command(hass, ws_play)
    websocket_api.async_register_command(hass, ws_mixes)
