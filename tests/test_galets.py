"""Tests against a real Home Assistant core."""

from pathlib import Path

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, mock_restore_cache_with_extra_data

from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL, async_panel_exists
from homeassistant.core import State
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import issue_registry as ir
from homeassistant.setup import async_setup_component

URL = "galets-maison"


@pytest.fixture
def config_dir(hass, tmp_path):
    hass.config.config_dir = str(tmp_path)
    (tmp_path / "configuration.yaml").write_text("frontend:\n  themes: !include_dir_merge_named themes\n")
    (tmp_path / "themes").mkdir()
    return tmp_path


async def start(hass, options):
    for c in ("http", "frontend", "lovelace"):
        assert await async_setup_component(hass, c, {})
    entry = MockConfigEntry(domain="galets", title="Galets", options=options)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def test_flow(hass, config_dir):
    for c in ("http", "frontend", "lovelace"):
        assert await async_setup_component(hass, c, {})
    r = await hass.config_entries.flow.async_init("galets", context={"source": "user"})
    assert r["type"] is FlowResultType.FORM
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {"theme": "ocean", "dashboard": True})
    assert r["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert hass.data["frontend_default_theme"] == "Galets Océan"
    r = await hass.config_entries.flow.async_init("galets", context={"source": "user"})
    assert r["type"] is FlowResultType.ABORT


async def test_all_in_one(hass, config_dir, hass_client, hass_client_no_auth, hass_ws_client, hass_storage):
    entry = await start(hass, {"theme": "tourmaline", "dashboard": True})
    assert hass.data["frontend_default_theme"] == "Galets Tourmaline"
    assert (config_dir / "themes/galets_integration.yaml").is_file()
    assert hass.states.get("number.galets_low_battery_threshold").state == "15"
    assert hass.states.get("switch.galets_seasonal_effects").state == "on"
    assert async_panel_exists(hass, URL)
    ws = await hass_ws_client(hass)
    await ws.send_json_auto_id({"type": "lovelace/config", "url_path": URL})
    assert (await ws.receive_json())["result"] == {"strategy": {"type": "custom:galets", "modifiable": True}}
    mine = {"views": [{"title": "Chez nous", "cards": []}]}
    await ws.send_json_auto_id({"type": "lovelace/config/save", "url_path": URL, "config": mine})
    assert (await ws.receive_json())["success"]  # editable from the start
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    await ws.send_json_auto_id({"type": "lovelace/config", "url_path": URL})
    assert (await ws.receive_json())["result"] == mine  # kept across a restart
    await ws.send_json_auto_id({"type": "lovelace/config/delete", "url_path": URL})
    assert (await ws.receive_json())["success"]
    assert "lovelace.galets_maison" not in hass_storage  # back to automatic
    # the storage mock keeps what it read: start again from a fresh object
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    await ws.send_json_auto_id({"type": "lovelace/config", "url_path": URL})
    assert (await ws.receive_json())["result"] == {"strategy": {"type": "custom:galets", "modifiable": True}}

    client = await hass_client_no_auth()
    url = next(u for u in hass.data[DATA_EXTRA_MODULE_URL].urls if "galets" in u)
    await ws.send_json_auto_id({"type": "galets/version"})
    assert (await ws.receive_json())["result"] == {"url": url}
    www = Path(__file__).parents[1] / "custom_components/galets/www"
    for f in (f for f in www.rglob("*") if f.is_file()):
        assert (await client.get(url.replace("index.js", f.relative_to(www).as_posix()))).status == 200, f.name
    for bad in ("../const.py", "%2e%2e/const.py", "..%2fconst.py", "../../../configuration.yaml"):
        r = await client.get(url.replace("index.js", bad))
        assert r.status in (400, 403, 404), bad

    await hass.services.async_call("number", "set_value", {"entity_id": "number.galets_low_battery_threshold", "value": 25}, blocking=True)
    assert float(hass.states.get("number.galets_low_battery_threshold").state) == 25
    await hass.services.async_call("switch", "turn_off", {"entity_id": "switch.galets_seasonal_effects"}, blocking=True)
    assert hass.states.get("switch.galets_seasonal_effects").state == "off"

    hass.config_entries.async_update_entry(entry, options={"theme": "tourmaline", "dashboard": False})
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert not async_panel_exists(hass, URL)
    other = config_dir / "themes/autre.yaml"
    other.write_text("Autre:\n  primary-color: red\n")
    await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert other.is_file() and not (config_dir / "themes/galets_integration.yaml").exists()
    assert not [u for u in hass.data[DATA_EXTRA_MODULE_URL].urls if "galets" in u]


async def test_user_theme_is_respected(hass, config_dir):
    entry = await start(hass, {"theme": "galets", "dashboard": False})
    await hass.services.async_call("frontend", "set_theme", {"name": "Galets Prune"}, blocking=True)
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert hass.data["frontend_default_theme"] == "Galets Prune"


async def test_themes_folder_not_loaded(hass, config_dir):
    (config_dir / "configuration.yaml").write_text("frontend:\n")
    await start(hass, {"theme": "galets", "dashboard": False})
    assert ir.async_get(hass).async_get_issue("galets", "themes_not_loaded")


async def test_restore(hass, config_dir):
    mock_restore_cache_with_extra_data(hass, [
        (State("number.galets_low_battery_threshold", "30"), {"native_value": 30.0, "native_min_value": 1, "native_max_value": 100, "native_step": 1, "native_unit_of_measurement": "%"}),
        (State("switch.galets_seasonal_effects", "off"), {}),
    ])
    await start(hass, {"theme": "keep", "dashboard": False})
    assert float(hass.states.get("number.galets_low_battery_threshold").state) == 30
    assert hass.states.get("switch.galets_seasonal_effects").state == "off"


async def test_backgrounds_are_media(hass, config_dir, hass_client_no_auth):
    from homeassistant.components import media_source
    assert await async_setup_component(hass, "media_source", {})
    await start(hass, {"theme": "keep"})
    folder = await media_source.async_browse_media(hass, "media-source://galets")
    assert [c.title for c in folder.children] == ["Linked stones", "Colour halos"]
    client = await hass_client_no_auth()
    for child in folder.children:
        media = await media_source.async_resolve_media(hass, child.media_content_id, None)
        assert media.mime_type == "image/svg+xml" and (await client.get(media.url)).status == 200
    for bad in ("../const.py", "autre"):
        with pytest.raises(media_source.Unresolvable):
            await media_source.async_resolve_media(hass, f"media-source://galets/{bad}", None)


@pytest.mark.parametrize("raw", [b"\xff\xfe\x00bad", b""])
async def test_damaged_theme_file_is_replaced(hass, config_dir, raw):
    (config_dir / "themes/galets_integration.yaml").write_bytes(raw)
    await start(hass, {"theme": "keep"})
    assert b"Galets" in (config_dir / "themes/galets_integration.yaml").read_bytes()
