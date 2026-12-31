"""Notifications: who receives what, and who may change what."""

from datetime import timedelta
from pathlib import Path
from unittest.mock import AsyncMock, patch

import pytest
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry, MockUser, async_capture_events, async_fire_time_changed, async_mock_service)

from homeassistant.config_entries import ConfigEntryDisabler
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util

from .test_galets import config_dir, start  # noqa: F401


class Home:
    def __init__(self, hass):
        self.hass = hass
        self.sent = []

    async def person(self, name, user, state="home"):
        """A person with a phone running the app."""
        app = MockConfigEntry(domain="mobile_app", data={"webhook_id": f"hook-{name}", "user_id": user.id}, disabled_by=ConfigEntryDisabler.USER)
        app.add_to_hass(self.hass)
        tracker = er.async_get(self.hass).async_get_or_create("device_tracker", "mobile_app", name, config_entry=app)
        self.hass.states.async_set(f"person.{name}", state, {"user_id": user.id, "device_trackers": [tracker.entity_id]})

    def sensor(self, entity_id, device_class, state="off", device=None, **attrs):
        domain, object_id = entity_id.split(".")
        reg = er.async_get(self.hass)
        if device and not reg.async_get(entity_id):
            e = MockConfigEntry(domain="test"); e.add_to_hass(self.hass)
            d = dr.async_get(self.hass).async_get_or_create(config_entry_id=e.entry_id, identifiers={("test", device)}, name=device)
            reg.async_get_or_create(domain, "test", object_id, suggested_object_id=object_id, device_id=d.id, config_entry=e)
        self.hass.states.async_set(entity_id, state, {"device_class": device_class, **attrs})

    async def settle(self):
        await self.hass.async_block_till_done(wait_background_tasks=True)
        out = [(c.service, c.data["title"], c.data["message"]) for c in self.sent]
        self.last = list(self.sent)
        self.sent.clear()
        return out


@pytest.fixture
async def home(hass, config_dir):  # noqa: F811
    hass.config.language = "fr"
    h = Home(hass)
    users = await hass.auth.async_get_group("system-users")
    h.alice = MockUser(id="a" * 32, groups=[users]).add_to_hass(hass)
    h.bob = MockUser(id="b" * 32, groups=[users]).add_to_hass(hass)
    h.nobody = MockUser(id="c" * 32, groups=[]).add_to_hass(hass)  # may not read any entity
    await h.person("alice", h.alice)
    await h.person("bob", h.bob)
    from homeassistant.core import ServiceCall
    async def record(call: ServiceCall):
        h.sent.append(call)
    for n in ("alice", "bob", "nobody"):
        hass.services.async_register("notify", n, record)
    with (patch("custom_components.galets.notifications.get_notify_service", lambda _h, w: w.removeprefix("hook-")),
          patch("custom_components.galets.notifications.Notifier._sleep", AsyncMock())):
        yield h


async def launch(h, everyone=False, **options):
    h.entry = await start(h.hass, {"theme": "keep", "dashboard": False, **options})
    h.prefs = h.entry.runtime_data.notifier.preferences
    if not everyone:
        h.prefs.set_choice(h.bob.id, "tout", False)
    return h


async def test_on_by_default_and_openings(hass, home, freezer):
    home.sensor("binary_sensor.porte", "door", device="Porte 2")
    await launch(home, everyone=True)
    home.sensor("binary_sensor.porte", "door", "on")
    assert sorted(x[0] for x in await home.settle()) == ["alice", "bob"]  # nobody had to do anything
    home.prefs.set_choice(home.bob.id, "tout", False)
    home.sensor("binary_sensor.porte", "door", "off")
    assert [x[:2] for x in await home.settle()] == [("alice", "Porte : fermeture")]
    # disconnection is not an opening
    hass.states.async_set("binary_sensor.porte", "unavailable")
    home.sensor("binary_sensor.porte", "door", "off")
    assert await home.settle() == []
    home.sensor("binary_sensor.porte", "door", "on")
    assert [x[1] for x in await home.settle()] == ["Porte : ouverture"]
    freezer.tick(601); async_fire_time_changed(hass)
    assert [x[1] for x in await home.settle()] == ["Porte : resté ouvert"]
    # only when away
    key = er.async_get(hass).async_get("binary_sensor.porte").device_id
    home.prefs.set_choice(home.alice.id, f"ouv.{key}.absent", True)
    home.sensor("binary_sensor.porte", "door", "off")
    assert await home.settle() == []


async def test_motion_and_people(hass, home):
    home.sensor("binary_sensor.entree_motion", "motion", device="Entrée", personDetected=False)
    home.sensor("camera.entree_live", None, "idle", device="Entrée")
    home.sensor("binary_sensor.couloir", "motion")  # no camera: no alert
    await launch(home)
    home.prefs.set_choice(home.alice.id, "tout", True)
    home.prefs.set_choice(home.bob.id, "tout", True)
    key = er.async_get(hass).async_get("binary_sensor.entree_motion").device_id
    home.prefs.set_choice(home.bob.id, f"cam.{key}.humain", True)
    home.sensor("binary_sensor.couloir", "motion", "on")
    assert await home.settle() == []
    home.sensor("binary_sensor.entree_motion", "motion", "on", personDetected=False)
    assert [x[:2] for x in await home.settle()] == [("alice", "Mouvement : Entrée")] * 2
    assert home.last[0].data["data"]["image"] == "/api/camera_proxy/camera.entree_live"
    home.sensor("binary_sensor.entree_motion", "motion", "off", personDetected=False)
    home.sensor("binary_sensor.entree_motion", "motion", "on", personDetected=True)
    got = await home.settle()
    assert {x[0] for x in got} == {"alice", "bob"} and {x[1] for x in got} == {"Personne détectée : Entrée"}


async def test_doorbell(hass, home):
    await launch(home)
    home.prefs.set_choice(home.alice.id, "tout", True)
    await home.person("nobody", home.nobody)
    home.prefs.set_choice(home.nobody.id, "tout", True)
    old = (dt_util.utcnow() - timedelta(hours=1)).isoformat()
    home.sensor("event.porte", "doorbell", old, event_type="ring")
    assert await home.settle() == []
    home.sensor("event.porte", "doorbell", dt_util.utcnow().isoformat(), event_type="ring")
    assert [x[1] for x in await home.settle()] == ["🔔 On sonne"]
    assert hass.states.get("binary_sensor.galets_quelqu_un_sonne").state == "on"


async def test_empty_home_and_arming(hass, home, freezer):
    hass.states.async_set("alarm_control_panel.maison", "disarmed")
    await launch(home)
    hass.states.async_set("zone.home", "2")
    home.prefs.set_choice(home.alice.id, "tout", True)
    armed = async_mock_service(hass, "alarm_control_panel", "alarm_arm_away")
    hass.states.async_set("zone.home", "0"); await home.settle()
    freezer.tick(301); async_fire_time_changed(hass)
    assert [x[1] for x in await home.settle()] == ["Maison vide, alarme non armée"]
    action = home.last[0].data["data"]["actions"][0]["action"]
    hass.bus.async_fire("mobile_app_notification_action", {"action": "GALETS_ARMER_x"}); await home.settle()
    assert not armed
    for _ in range(2):  # a second press does nothing
        hass.bus.async_fire("mobile_app_notification_action", {"action": action}); await home.settle()
    assert len(armed) == 1


async def test_arming_refused_when_someone_is_back(hass, home, freezer):
    hass.states.async_set("alarm_control_panel.maison", "disarmed")
    await launch(home)
    hass.states.async_set("zone.home", "1")
    home.prefs.set_choice(home.alice.id, "tout", True)
    armed = async_mock_service(hass, "alarm_control_panel", "alarm_arm_away")
    hass.states.async_set("zone.home", "0"); await home.settle()
    freezer.tick(301); async_fire_time_changed(hass); await home.settle()
    action = home.last[0].data["data"]["actions"][0]["action"]
    hass.states.async_set("zone.home", "1")
    assert [x[2] for x in await home.settle()] == ["clear_notification"]
    hass.bus.async_fire("mobile_app_notification_action", {"action": action}); await home.settle()
    assert not armed


async def test_cold_battery_timer(hass, home, freezer):
    await launch(home, temperature_sensors=["sensor.salon", "sensor.entree"], cool_sensors=["sensor.entree"], timers=["timer.oeuf"])
    home.prefs.set_choice(home.alice.id, "tout", True)
    for e in ("salon", "entree"):
        hass.states.async_set(f"sensor.{e}", "14", {"device_class": "temperature", "unit_of_measurement": "°C"})
    await home.settle(); freezer.tick(1801); async_fire_time_changed(hass)
    assert [x[1:] for x in await home.settle()] == [("Pièce froide", "salon : 14 °C")]
    hass.bus.async_fire("timer.finished", {"entity_id": "timer.autre"}); assert await home.settle() == []
    hass.bus.async_fire("timer.finished", {"entity_id": "timer.oeuf"}); assert len(await home.settle()) == 1
    home.sensor("sensor.pile_a", "battery", "15"); home.sensor("sensor.pile_b", "battery", "16"); home.sensor("sensor.pile_c", "battery", "unknown")
    now = dt_util.now().replace(hour=18, minute=7, second=0, microsecond=0)
    if now <= dt_util.now(): now += timedelta(days=1)
    freezer.move_to(now); async_fire_time_changed(hass, now)
    assert [x[1:] for x in await home.settle()] == [("Piles faibles", "pile a 15 %")]


async def test_calendars(hass, home, freezer):
    from homeassistant.core import SupportsResponse
    await launch(home, calendars=["calendar.moi"], trash_calendar="calendar.poubelles")
    home.prefs.set_choice(home.alice.id, "tout", True)
    home.prefs.set_ignored(home.alice.id, ["Réunion"])
    base = dt_util.now().replace(hour=9, minute=0, second=0, microsecond=0) + timedelta(days=1)
    tomorrow = (base + timedelta(days=1)).date().isoformat()
    async def events(call):
        day = [{"start": tomorrow, "end": tomorrow, "summary": "Anniversaire"}]
        timed = [{"start": (base + timedelta(minutes=70)).isoformat(), "end": "x", "summary": s} for s in ("Dentiste", "reunion d'equipe")]
        return {c: {"events": [{"start": tomorrow, "end": tomorrow, "summary": "Verre"}] if c == "calendar.poubelles" else day + timed} for c in call.data["entity_id"]}
    hass.services.async_register("calendar", "get_events", events, supports_response=SupportsResponse.ONLY)
    freezer.move_to(base); async_fire_time_changed(hass, base); await home.settle()  # the jump also crosses 19:00
    t = base + timedelta(minutes=10, seconds=1); freezer.move_to(t); async_fire_time_changed(hass, t)
    got = await home.settle(); assert len(got) == 1 and got[0][2].startswith("Dentiste à ")
    t = base.replace(hour=19); freezer.move_to(t); async_fire_time_changed(hass, t)
    assert sorted(x[1:] for x in await home.settle()) == [("Demain", "Anniversaire"), ("Poubelle à sortir", "Collecte demain : Verre")]


async def test_rights(hass, home, hass_ws_client, hass_admin_user, hass_read_only_access_token):
    await launch(home)
    admin = await hass_ws_client(hass)
    other = await hass_ws_client(hass, hass_read_only_access_token)

    async def call(ws, **m):
        await ws.send_json_auto_id(m)
        while (r := await ws.receive_json())["type"] == "event":
            pass
        return r["success"]

    S, G = "galets/notifications/set", "galets/notifications/subscribe"
    on = {"key": "tout", "value": True}
    assert not home.prefs.enabled(home.bob.id, "tout")
    assert await call(admin, type=S, user_id=home.bob.id, choice=on)
    assert await call(admin, type=G, user_id=home.bob.id)
    assert not await call(admin, type=S, user_id="inconnu", choice=on)
    assert not await call(other, type=S, user_id=home.bob.id, choice={"key": "tout", "value": False})
    assert not await call(other, type=G, user_id=home.bob.id)
    assert await call(other, type=S, choice=on) and await call(other, type=G)
    assert home.prefs.enabled(home.bob.id, "tout")
    for bad in ("", "../x", "a b", "A|b", "x" * 200, "tout\n", "__proto__.<img>"):
        assert not await call(other, type=S, choice={"key": bad, "value": True}), bad
    for bad in ("https://pirate.example", "//pirate.example", "javascript:x", "/a b", "/x\n", "entityId:x"):
        assert not await call(other, type=S, page=bad), bad
    assert await call(other, type=S, page="/dashboard-cuisine/accueil") and await call(other, type=S, page="")
    assert not await call(other, type=S, ignore=["x" * 61]) and not await call(other, type=S, ignore=["x"] * 51)
    assert not await call(other, type="call_service", domain="galets", service="notify", service_data={"alert": "a", "title": "b"})


async def test_custom_alert_restore_and_cleanup(hass, home, hass_storage):
    await launch(home)
    home.prefs.set_choice(home.alice.id, "tout", True)
    data = {"alert": "Sauvegarde en retard", "title": "Attention"}
    await hass.services.async_call("galets", "notify", data, blocking=True)
    assert len(await home.settle()) == 1
    await hass.services.async_call("galets", "notify", {**data, "data": {"channel": "alarm_stream"}}, blocking=True)
    await home.settle()
    sent = home.last[0].data["data"]
    assert sent["channel"] == "alarm_stream" and sent["tag"] == "galets-perso.sauvegarde_en_retard"
    home.prefs.set_choice(home.alice.id, "perso.sauvegarde_en_retard", False)
    assert await hass.config_entries.async_reload(home.entry.entry_id)
    await hass.services.async_call("galets", "notify", data, blocking=True)
    assert await home.settle() == []
    prefs = home.entry.runtime_data.notifier.preferences
    await hass.auth.async_remove_user(home.alice); await home.settle()
    assert not prefs.get(home.alice.id)["choices"]
    await hass.config_entries.async_remove(home.entry.entry_id)
    assert "galets.notifications" not in hass_storage


async def test_languages(hass, home):
    import re
    from custom_components.galets.messages import ENGLISH, FRENCH
    assert ENGLISH.keys() == FRENCH.keys()
    for key, french in FRENCH.items():
        assert set(re.findall(r"{\w+}", french)) == set(re.findall(r"{\w+}", ENGLISH[key])), key
    source = (Path(__file__).parents[1] / "custom_components/galets/notifications.py").read_text()
    used = set(re.findall(r'_t\(\s*"(\w+)"', source)) | {"motion", "opened_title", "closed_title", "left_open_title"}
    assert used == FRENCH.keys()
    hass.config.language = "de"
    await launch(home)
    home.prefs.set_choice(home.alice.id, "tout", True)
    home.sensor("binary_sensor.door", "door"); await home.settle()
    home.sensor("binary_sensor.door", "door", "on")
    assert [x[1] for x in await home.settle()] == ["door: opened"]


async def test_names_with_braces_are_plain_text(hass, home):
    await launch(home)
    home.prefs.set_choice(home.alice.id, "tout", True)
    home.sensor("binary_sensor.x", "door", device="{time.__class__} {0}")
    await home.settle()
    home.sensor("binary_sensor.x", "door", "on", device="{time.__class__} {0}")
    assert [x[1] for x in await home.settle()] == ["{time.__class__} {0} : ouverture"]


async def test_low_batteries_respect_rights(hass, home):
    """The daily summary only names what each person may see."""
    home.sensor("sensor.pile_salon", "battery", "5", friendly_name="Salon")
    home.sensor("sensor.pile_coffre", "battery", "3", friendly_name="Coffre")
    await launch(home, everyone=True)
    await home.person("nobody", home.nobody)
    group = await hass.auth.async_get_group("system-users")
    limited = MockUser(id="d" * 32, groups=[]).add_to_hass(hass)
    limited.mock_policy({"entities": {"entity_ids": {"sensor.pile_salon": True}}})
    await home.person("bob", limited)
    assert group
    await home.entry.runtime_data.notifier._batteries(dt_util.utcnow())
    got = {x[0]: x[2] for x in await home.settle()}
    assert set(got) == {"alice", "bob"}
    assert "Coffre" in got["alice"] and "Salon" in got["alice"]
    assert "Coffre" not in got["bob"] and "Salon" in got["bob"]


@pytest.mark.parametrize("name", ["clear_notification", "command_screen_on", "request_location_update", "clear_badge", "TTS"])
async def test_an_invitation_cannot_command_the_phone(hass, home, name):
    """The phone app obeys some exact messages: a name from outside must never be one."""
    await launch(home, calendars=["calendar.famille"])
    notifier = home.entry.runtime_data.notifier
    day = (dt_util.now() + timedelta(days=1)).date().isoformat()
    with patch.object(notifier, "_events", AsyncMock(return_value=[("calendar.famille", {"start": day, "summary": name})])):
        await notifier._day_before(dt_util.utcnow())
    home.sensor("event.porte", "doorbell", dt_util.utcnow().isoformat(), event_type="ring", friendly_name=name)
    got = await home.settle()
    assert len(got) == 2 and all(name in x[2] and x[2] != name for x in got)


async def test_every_custom_alert_can_be_turned_off(hass, home, hass_ws_client):
    """A long name must still give a key that the card may change."""
    await launch(home)
    key = home.prefs.register_custom("警報" * 30)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "galets/notifications/set", "choice": {"key": key, "value": False}})
    assert (await client.receive_json())["success"]


async def restart(h):
    assert await h.hass.config_entries.async_reload(h.entry.entry_id)
    await h.hass.async_block_till_done()
    h.prefs = h.entry.runtime_data.notifier.preferences


async def test_restart_keeps_the_open_reminder(hass, home, freezer):
    home.sensor("binary_sensor.porte", "door", device="Porte")
    await launch(home)
    home.prefs.set_choice(home.alice.id, "tout", True)
    home.sensor("binary_sensor.porte", "door", "on"); await home.settle()
    freezer.tick(400)
    hass.states.async_remove("binary_sensor.porte"); await hass.async_block_till_done()
    home.sensor("binary_sensor.porte", "door", "on")
    hass.states.async_set("binary_sensor.porte", "unavailable")
    await restart(home)
    await home.settle()
    # reported again after the start: the wait goes on where it was
    home.sensor("binary_sensor.porte", "door", "on"); await home.settle()
    freezer.tick(601); async_fire_time_changed(hass)
    assert len(await home.settle()) == 1
    await restart(home)
    freezer.tick(601); async_fire_time_changed(hass)
    assert await home.settle() == []  # said once only


async def test_restart_keeps_empty_home_and_arm_button(hass, home, freezer):
    hass.states.async_set("alarm_control_panel.maison", "disarmed")
    await launch(home)
    hass.states.async_set("zone.home", "2")
    home.prefs.set_choice(home.alice.id, "tout", True)
    armed = async_mock_service(hass, "alarm_control_panel", "alarm_arm_away")
    hass.states.async_set("zone.home", "0"); await home.settle()
    freezer.tick(301); async_fire_time_changed(hass); await home.settle()
    action = home.last[0].data["data"]["actions"][0]["action"]
    await restart(home)
    freezer.tick(301); async_fire_time_changed(hass)
    assert await home.settle() == []  # not repeated
    hass.bus.async_fire("mobile_app_notification_action", {"action": action}); await home.settle()
    assert len(armed) == 1


async def test_restart_keeps_cold_alert_quiet(hass, home, freezer):
    hass.states.async_set("sensor.salon", "14", {"device_class": "temperature", "unit_of_measurement": "°C"})
    await launch(home, temperature_sensors=["sensor.salon"])
    home.prefs.set_choice(home.alice.id, "tout", True)
    freezer.tick(1801); async_fire_time_changed(hass)
    assert len(await home.settle()) == 1
    await restart(home)
    freezer.tick(1801); async_fire_time_changed(hass)
    assert await home.settle() == []


async def test_missed_battery_summary_is_sent_after_a_start(hass, home, freezer):
    base = dt_util.now().replace(hour=12, minute=0, second=0, microsecond=0) + timedelta(days=1)
    freezer.move_to(base)
    home.sensor("sensor.pile", "battery", "10")
    await launch(home)
    home.prefs.set_choice(home.alice.id, "tout", True)
    await home.settle()
    assert await hass.config_entries.async_unload(home.entry.entry_id)
    freezer.move_to(base.replace(hour=20))  # off at 18:07
    assert await hass.config_entries.async_setup(home.entry.entry_id)
    await hass.async_block_till_done()
    home.prefs = home.entry.runtime_data.notifier.preferences
    assert await home.settle() == []
    freezer.tick(121); async_fire_time_changed(hass)
    assert [x[1] for x in await home.settle()] == ["Piles faibles"]
    await restart(home)
    freezer.tick(121); async_fire_time_changed(hass)
    assert await home.settle() == []
