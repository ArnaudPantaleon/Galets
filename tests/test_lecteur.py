"""The queue and lyrics of the player view, against a fake Music Assistant client."""

from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, MagicMock

from homeassistant.config_entries import ConfigEntryState
from homeassistant.helpers import entity_registry as er
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.galets.lecteur import async_register


async def test_queue_and_lyrics(hass, hass_ws_client):
    """The current title is left out of the queue; lyrics are asked when missing."""
    await async_setup_component(hass, "websocket_api", {})
    entry = MockConfigEntry(domain="music_assistant")
    entry.add_to_hass(hass)
    track = NS(
        name="One",
        media_type="track",
        metadata=NS(lyrics=None, lrc_lyrics=None),
        to_dict=lambda: {},
    )
    mass = MagicMock()
    mass.player_queues.get_active_queue = AsyncMock(
        return_value=NS(queue_id="q", current_index=3, current_item=NS(media_item=track))
    )
    mass.player_queues.get_queue_items = AsyncMock(
        return_value=[
            NS(queue_item_id="a", name="One", duration=10, image=None),
            NS(queue_item_id="b", name="Two", duration=20, image=None),
        ]
    )
    mass.player_queues.play_index = AsyncMock()
    mix = NS(name="Supermix", uri="ytmusic://playlist/x", media_type="playlist", image=None)
    mass.music.recommendations = AsyncMock(
        return_value=[
            NS(provider="library", item_id="a", name="Recent", items=[mix]),
            NS(provider="ytmusic_free--1", item_id="m", name="Mixed for you", items=[]),
        ]
    )
    mass.music.recommendation_items = AsyncMock(return_value=[mix])
    mass.send_command = AsyncMock(return_value=["words", "[00:01.00]words"])
    entry.runtime_data = NS(mass=mass)
    entry.mock_state(hass, ConfigEntryState.LOADED)
    player = er.async_get(hass).async_get_or_create(
        "media_player", "music_assistant", "p1", config_entry=entry
    )
    async_register(hass)
    client = await hass_ws_client(hass)

    await client.send_json_auto_id(
        {"type": "galets/musique/file", "entity_id": player.entity_id}
    )
    result = (await client.receive_json())["result"]
    assert result == {"suivants": [{"id": "b", "titre": "Two", "duree": 20, "image": None}]}
    mass.player_queues.get_active_queue.assert_awaited_with("p1")

    await client.send_json_auto_id(
        {"type": "galets/musique/paroles", "entity_id": player.entity_id}
    )
    result = (await client.receive_json())["result"]
    assert result == {"titre": "One", "texte": "words", "synchro": "[00:01.00]words"}

    await client.send_json_auto_id(
        {"type": "galets/musique/jouer", "entity_id": player.entity_id, "item": "b"}
    )
    assert (await client.receive_json())["success"]
    mass.player_queues.play_index.assert_awaited_with("q", "b")

    async def artist():
        await client.send_json_auto_id(
            {"type": "galets/musique/artiste", "entity_id": player.entity_id}
        )
        return (await client.receive_json())["result"]["artiste"]

    assert await artist() is None  # a title without a known artist
    singer = MagicMock(uri="library://artist/7")
    singer.name = "Les Galets"
    track.artists = [singer]
    assert await artist() == {"uri": "library://artist/7", "name": "Les Galets"}

    await client.send_json_auto_id(
        {"type": "galets/musique/mixes", "entity_id": player.entity_id}
    )
    result = (await client.receive_json())["result"]
    assert [row["nom"] for row in result["rangees"]] == ["Mixed for you"]
    assert result["rangees"][0]["titres"][0]["uri"] == "ytmusic://playlist/x"

    await client.send_json_auto_id(
        {"type": "galets/musique/file", "entity_id": "media_player.other"}
    )
    assert (await client.receive_json())["error"]["code"] == "not_found"
    entry.mock_state(hass, ConfigEntryState.NOT_LOADED)


async def test_pins(hass, hass_ws_client, hass_storage):
    """A pasted link is kept under a name, renamed in place, then removed."""
    await async_setup_component(hass, "websocket_api", {})
    async_register(hass)
    client = await hass_ws_client(hass)
    mix = {"media_type": "playlist", "item": "RDTMAK5uy_abc-1"}

    async def send(kind, **data):
        await client.send_json_auto_id({"type": f"galets/musique/{kind}", **data})
        return await client.receive_json()

    assert (await send("epingles"))["result"] == {"epingles": []}
    await send("epingler", name=" Discover ", **mix)
    await send("epingler", name="Discoveries", **mix)
    assert hass_storage["galets.musique"]["data"]["pins"] == [
        {**mix, "name": "Discoveries"}
    ]
    assert not (await send("epingler", name="x", media_type="playlist", item="a/b"))[
        "success"
    ]
    assert (await send("desepingler", **mix))["result"] == {"epingles": []}
