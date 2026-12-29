"""Faults found by the independent review: each one must stay fixed."""

from datetime import datetime, timedelta

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, MockUser, async_fire_time_changed

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util

from .test_galets import config_dir  # noqa: F401
from .test_notifications import home, launch  # noqa: F401


async def test_absent_named_alert_is_sent(hass, home):
    await launch(home, everyone=True)
    for n in ("Absent", "Humain"):
        await hass.services.async_call("galets", "notify", {"alert": n, "title": "x"}, blocking=True)
        assert len(await home.settle()) == 2
    await hass.services.async_call("galets", "notify", {"alert": "Fuite", "title": "x"}, blocking=True)
    assert len(await home.settle()) == 2


async def test_custom_click_action_is_kept(hass, home):
    await launch(home)
    home.prefs.set_choice(home.alice.id, "tout", True)
    await hass.services.async_call("galets", "notify", {"alert": "a", "title": "x", "data": {"clickAction": "/ma-page", "url": "/ma-page"}}, blocking=True)
    await home.settle()
    d = home.last[0].data["data"]
    assert d["clickAction"] == d["url"] == "/ma-page"


async def test_fifty_custom_replace_the_oldest(hass, home):
    await launch(home)
    for i in range(50):
        await hass.services.async_call("galets", "notify", {"alert": f"colis {i}", "title": "x"}, blocking=True)
    assert await hass.config_entries.async_reload(home.entry.entry_id)
    await hass.services.async_call("galets", "notify", {"alert": "Fuite d'eau", "title": "x"}, blocking=True)
    names = list(home.entry.runtime_data.notifier.preferences.custom.values())
    assert len(names) == 50 and "colis 0" not in names and names[-1] == "Fuite d'eau"


async def test_non_latin_names_stay_apart(hass, home):
    await launch(home)
    p = home.prefs
    assert p.register_custom("🔥") != p.register_custom("💧")


async def test_multi_zone_hub(hass, home):
    ce = MockConfigEntry(domain="test"); ce.add_to_hass(hass)
    d = dr.async_get(hass).async_get_or_create(config_entry_id=ce.entry_id, identifiers={("test", "c")}, name="Centrale")
    for z in ("cuisine", "garage"):
        er.async_get(hass).async_get_or_create("binary_sensor", "test", z, suggested_object_id=f"zone_{z}", device_id=d.id, config_entry=ce)
        home.sensor(f"binary_sensor.zone_{z}", "door", friendly_name=f"Zone {z}")
    await launch(home)
    home.prefs.set_choice(home.alice.id, "tout", True)
    home.sensor("binary_sensor.zone_garage", "door", "on", friendly_name="Zone garage")
    got = await home.settle()
    assert got[0][1] == "Zone garage : ouverture"
    key = "binary_sensor_zone_cuisine"
    home.prefs.set_choice(home.alice.id, f"ouv.{key}.ferme", False)
    home.sensor("binary_sensor.zone_garage", "door", "off")
    assert len(await home.settle()) == 1


async def test_numbered_devices_keep_number(hass, home):
    for n in (1, 2):
        home.sensor(f"binary_sensor.f{n}", "window", device=f"Fenêtre {n}")
    await launch(home)
    home.prefs.set_choice(home.alice.id, "tout", True)
    titres = set()
    for n in (1, 2):
        home.sensor(f"binary_sensor.f{n}", "window", "on", device=f"Fenêtre {n}")
        titres |= {x[1] for x in await home.settle()}
    assert titres == {"Fenêtre 1 : ouverture", "Fenêtre 2 : ouverture"}


async def test_the_card_lists_exactly_what_alerts(hass, home):
    home.sensor("binary_sensor.cachee", "door", device="Cachee")
    er.async_get(hass).async_update_entity("binary_sensor.cachee", hidden_by=er.RegistryEntryHider.USER)
    home.sensor("binary_sensor.yaml", "door", friendly_name="Portail")
    home.sensor("binary_sensor.jardin_motion", "motion"); home.sensor("camera.jardin", None, "idle")
    home.sensor("binary_sensor.couloir", "motion")  # no camera
    await launch(home)
    home.prefs.set_choice(home.alice.id, "tout", True)
    got = home.entry.runtime_data.notifier.sources(home.alice)
    assert got["openings"] == [{"key": "binary_sensor_yaml", "name": "Portail", "kind": "door"}]
    assert [c["key"] for c in got["cameras"]] == ["binary_sensor_jardin_motion"]
    assert home.entry.runtime_data.notifier.sources(home.nobody) == {"openings": [], "cameras": []}
    for name, count in (("cachee", 0), ("yaml", 1)):
        home.sensor(f"binary_sensor.{name}", "door", "on", friendly_name="Portail")
        assert len(await home.settle()) == count, name


async def test_fahrenheit_alerts(hass, home, freezer):
    from homeassistant.util.unit_system import US_CUSTOMARY_SYSTEM
    hass.config.units = US_CUSTOMARY_SYSTEM
    await launch(home, temperature_sensors=["sensor.s"])
    home.prefs.set_choice(home.alice.id, "tout", True)
    hass.states.async_set("sensor.s", "35", {"device_class": "temperature", "unit_of_measurement": "°F"})  # 1.7 °C
    await home.settle()
    freezer.tick(1801); async_fire_time_changed(hass)
    assert len(await home.settle()) == 1


async def test_cold_sensor_out_of_reach_is_quiet(hass, home, freezer):
    await launch(home, temperature_sensors=["sensor.s"])
    home.prefs.set_choice(home.alice.id, "tout", True)
    hass.states.async_set("sensor.s", "14", {"unit_of_measurement": "°C"})
    await home.settle()
    hass.states.async_set("sensor.s", "unavailable", {"unit_of_measurement": "°C"})
    freezer.tick(1801); async_fire_time_changed(hass)
    assert await home.settle() == []


class Cal(CalendarEntity):
    def __init__(self, name, events, err=None):
        self._attr_name = name; self._attr_unique_id = name; self.e = events; self.err = err
    @property
    def event(self): return None
    async def async_get_events(self, hass, s, e):
        if self.err: raise self.err
        return self.e


async def cals(hass, *entities):
    assert await async_setup_component(hass, "calendar", {})
    await hass.data["calendar"].async_add_entities(list(entities))
    await hass.async_block_till_done()


@pytest.mark.parametrize("err", [HomeAssistantError("panne"), ValueError("bug")])
async def test_one_broken_calendar_is_alone_to_fail(hass, home, err):
    t = dt_util.now().date() + timedelta(days=1)
    await cals(hass, Cal("panne", [], err), Cal("poubelles", [CalendarEvent(t, t + timedelta(days=1), "Verre")]))
    await launch(home, calendars=["calendar.panne"], trash_calendar="calendar.poubelles")
    home.prefs.set_choice(home.alice.id, "tout", True)
    await home.entry.runtime_data.notifier._day_before(dt_util.now())
    assert len(await home.settle()) == 1


async def test_reminder_in_local_time(hass, home, freezer):
    await hass.config.async_set_time_zone("Europe/Paris")
    base = datetime(2026, 12, 30, 9, 0, tzinfo=dt_util.DEFAULT_TIME_ZONE)
    freezer.move_to(base)
    st = datetime(2026, 12, 30, 9, 5, tzinfo=dt_util.UTC)  # 10:05 in Paris
    await cals(hass, Cal("moi", [CalendarEvent(st, st + timedelta(hours=1), "Dentiste")]))
    await launch(home, calendars=["calendar.moi"])
    home.prefs.set_choice(home.alice.id, "tout", True)
    n = home.entry.runtime_data.notifier
    await home.settle(); await n._appointments(base)
    got = []
    for m in range(1, 8):
        freezer.move_to(base + timedelta(minutes=m)); async_fire_time_changed(hass); got += await home.settle()
    assert got[0][2] == "Dentiste à 10:05"


async def test_reload_keeps_reminders(hass, home, freezer):
    await hass.config.async_set_time_zone("Europe/Paris")
    base = datetime(2026, 12, 30, 9, 0, tzinfo=dt_util.DEFAULT_TIME_ZONE)
    freezer.move_to(base)
    st = base + timedelta(minutes=70)
    await cals(hass, Cal("moi", [CalendarEvent(st, st + timedelta(hours=1), "Dentiste")]))
    await launch(home, calendars=["calendar.moi"])
    home.prefs.set_choice(home.alice.id, "tout", True)
    await home.entry.runtime_data.notifier._appointments(base)
    freezer.move_to(base + timedelta(minutes=1)); async_fire_time_changed(hass)
    assert any("Dentiste" in k for k in home.entry.runtime_data.notifier._timers)
    assert await hass.config_entries.async_reload(home.entry.entry_id)
    got = await home.settle()
    for m in range(2, 70):
        freezer.move_to(base + timedelta(minutes=m)); async_fire_time_changed(hass)
        got += await home.settle()
    assert [x[2] for x in got] == ["Dentiste à 10:10"]


@pytest.mark.parametrize("data", [{"users": []}, {"users": {"a" * 32: {}}}, {"custom": None, "users": {}}])
async def test_damaged_choices_do_not_block(hass, home, hass_storage, data):
    hass_storage["galets.notifications"] = {"version": 1, "minor_version": 1, "key": "galets.notifications", "data": data}
    await launch(home, everyone=True)
    home.sensor("binary_sensor.p", "door"); await home.settle()
    home.sensor("binary_sensor.p", "door", "on")
    assert len(await home.settle()) == 2


async def test_arming_needs_control_right(hass, home, freezer, hass_client_no_auth):
    from homeassistant.components.alarm_control_panel import AlarmControlPanelEntity, AlarmControlPanelState as A, AlarmControlPanelEntityFeature as F
    from homeassistant.core import Context
    class P(AlarmControlPanelEntity):
        _attr_name = "maison"; _attr_supported_features = F.ARM_AWAY; _attr_code_arm_required = False; _attr_alarm_state = A.DISARMED
        async def async_alarm_arm_away(self, code=None): self._attr_alarm_state = A.ARMED_AWAY; self.async_write_ha_state()
    assert await async_setup_component(hass, "alarm_control_panel", {})
    await hass.data["alarm_control_panel"].async_add_entities([P()]); await hass.async_block_till_done()
    ro = MockUser(id="e" * 32, groups=[await hass.auth.async_get_group("system-read-only")]).add_to_hass(hass)
    await launch(home); hass.states.async_set("zone.home", "1")
    home.prefs.set_choice(home.alice.id, "tout", True)
    await home.person("nobody", ro)
    hass.states.async_set("zone.home", "0"); await home.settle()
    freezer.tick(301); async_fire_time_changed(hass); got = await home.settle()
    calls = {c.service: c.data["data"].get("actions") for c in home.last}
    assert calls["alice"] and not calls["nobody"]
    hass.bus.async_fire("mobile_app_notification_action", {"action": calls["alice"][0]["action"]}, context=Context(user_id=home.alice.id))
    await home.settle()
    assert hass.states.get("alarm_control_panel.maison").state == "armed_away"


async def test_doorbell_reconnection_is_quiet(hass, home):
    await launch(home); home.prefs.set_choice(home.alice.id, "tout", True)
    t = dt_util.utcnow().isoformat()
    home.sensor("event.p", "doorbell", t, event_type="ring"); a = await home.settle()
    hass.states.async_set("event.p", "unavailable")
    home.sensor("event.p", "doorbell", t, event_type="ring"); b = await home.settle()
    assert a and not b


async def test_empty_home_kept_on_reload(hass, home, freezer):
    hass.states.async_set("alarm_control_panel.maison", "disarmed")
    await launch(home); hass.states.async_set("zone.home", "1"); home.prefs.set_choice(home.alice.id, "tout", True)
    hass.states.async_set("zone.home", "0"); await home.settle()
    assert await hass.config_entries.async_reload(home.entry.entry_id)
    freezer.tick(3601); async_fire_time_changed(hass)
    assert len(await home.settle()) == 1


async def test_low_battery_hub_names_each(hass, home):
    ce = MockConfigEntry(domain="test"); ce.add_to_hass(hass)
    d = dr.async_get(hass).async_get_or_create(config_entry_id=ce.entry_id, identifiers={("test", "c")}, name="Centrale")
    for z in ("cuisine", "garage"):
        er.async_get(hass).async_get_or_create("sensor", "test", z, suggested_object_id=f"pile_{z}", device_id=d.id, config_entry=ce)
        home.sensor(f"sensor.pile_{z}", "battery", "5", friendly_name=f"Pile {z}")
    await launch(home); home.prefs.set_choice(home.alice.id, "tout", True)
    await home.entry.runtime_data.notifier._batteries(dt_util.now())
    got = await home.settle(); assert "Pile cuisine" in got[0][2] and "Pile garage" in got[0][2]
