"""Watch the home and send each person the alerts they chose."""

import asyncio
import logging
import re
import secrets
import unicodedata
from collections import Counter
from collections.abc import Callable, Coroutine
from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.auth import EVENT_USER_REMOVED
from homeassistant.auth.models import User
from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ
from homeassistant.components.mobile_app.const import DOMAIN as MOBILE_APP
from homeassistant.components.mobile_app.util import get_notify_service
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import (
    ATTR_DEVICE_CLASS,
    CONF_WEBHOOK_ID,
    EVENT_STATE_CHANGED,
    STATE_HOME,
    STATE_OFF,
    STATE_ON,
    STATE_UNAVAILABLE,
    STATE_UNKNOWN,
    UnitOfTemperature,
)
from homeassistant.core import (
    CALLBACK_TYPE,
    Event,
    EventStateChangedData,
    HomeAssistant,
    State,
    callback,
)
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_call_later, async_track_time_change
from homeassistant.helpers.start import async_at_started
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_conversion import TemperatureConverter

from .const import (
    COLD_LIMIT,
    CONF_ALARM,
    CONF_CALENDARS,
    CONF_COOL_SENSORS,
    CONF_TEMPERATURE_SENSORS,
    CONF_TIMERS,
    CONF_TRASH_CALENDAR,
    COOL_LIMIT,
    DASHBOARD_URL,
    DEFAULT_BATTERY_THRESHOLD,
    DOMAIN,
)
from .messages import text
from .preferences import Preferences

_LOGGER = logging.getLogger(__name__)

SIGNAL_RING = f"{DOMAIN}_ring"

OPENINGS = {"door", "window", "garage_door", "opening"}
NOT_A_STATE = {STATE_UNAVAILABLE, STATE_UNKNOWN}
OPEN_TOO_LONG = 600
COLD_TOO_LONG = 1800
EMPTY_FOR = 300
CALENDAR_PERIOD = 15
CATCH_UP_AFTER = 120  # seconds, for sensors and calendars to be there after a start
# The daily summaries: remembered name and time of day.
DAILY = {"batteries": (18, 7), "day_before": (19, 0)}
RING_IS_RECENT = timedelta(seconds=30)

URGENT = {"priority": "high", "importance": "high", "ttl": 0}
VIBRATE = {**URGENT, "vibrationPattern": "100, 400, 200, 400"}


def _plain(text: str) -> str:
    """Lower case without accents."""
    decomposed = unicodedata.normalize("NFD", text)
    return "".join(c for c in decomposed if not unicodedata.combining(c)).lower()


def _kind(state: State) -> str | None:
    """Return the kind of a sensor. Doors and windows are of the same kind."""
    kind = state.attributes.get(ATTR_DEVICE_CLASS)
    return "opening" if kind in OPENINGS else kind


def _without_number(name: str) -> str:
    return re.sub(r"\s+\d+$", "", name)


def _outside(name: str) -> str:
    """Quote a name that the phone app would obey instead of showing.

    A whole message such as "command_screen_on" is an order for the app, and an
    appointment may come from anyone's invitation.
    """
    order = re.fullmatch(r"\s*(\w+_\w+|tts)\s*", name, re.IGNORECASE)
    return f"« {name.strip()} »" if order else name


def _celsius(state: State) -> float | None:
    """Return a temperature in °C, or None when there is none."""
    unit = state.attributes.get("unit_of_measurement") or UnitOfTemperature.CELSIUS
    try:
        return TemperatureConverter.convert(
            float(state.state), unit, UnitOfTemperature.CELSIUS
        )
    except (ValueError, HomeAssistantError):
        return None


def _start(event: dict[str, Any]) -> datetime | date | None:
    """Return the start of an event: a local time, or a date for a whole day."""
    value = str(event.get("start", ""))
    if "T" not in value and " " not in value:
        return dt_util.parse_date(value)
    start = dt_util.parse_datetime(value)
    return dt_util.as_local(start) if start else None


class Notifier:
    """The notification engine."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: ConfigEntry,
        preferences: Preferences,
        threshold: Callable[[], float],
    ) -> None:
        """Keep what the engine needs."""
        self.hass = hass
        self.entry = entry
        self.preferences = preferences
        self._threshold = threshold
        self._options = entry.options
        self._last: dict[str, str] = {}
        self._timers: dict[str, CALLBACK_TYPE] = {}
        self._cold: set[str] = set()
        self._arm_action: str | None = None
        self._rings: dict[str, str] = {}
        # What a restart must not forget, see _memory.
        self._store: Store[dict[str, Any]] = Store(
            hass, 1, f"{DOMAIN}.state", private=True
        )
        self._opened: dict[str, dict[str, Any]] = {}
        self._done: dict[str, str] = {}
        self._temperatures = {
            **dict.fromkeys(
                self._options.get(CONF_TEMPERATURE_SENSORS, []), COLD_LIMIT
            ),
            **dict.fromkeys(self._options.get(CONF_COOL_SENSORS, []), COOL_LIMIT),
        }

    # --- memory ---

    async def async_load(self) -> None:
        """Read what was going on before the restart."""
        data = await self._store.async_load() or {}
        opened, done = data.get("opened"), data.get("done")
        cold, arm = data.get("cold"), data.get("arm")
        self._opened = {
            k: v
            for k, v in (opened if isinstance(opened, dict) else {}).items()
            if isinstance(v, dict) and dt_util.parse_datetime(str(v.get("since")))
        }
        self._done = {
            str(k): str(v)
            for k, v in (done if isinstance(done, dict) else {}).items()
        }
        self._cold = {
            e for e in (cold if isinstance(cold, list) else []) if e in self._temperatures
        }
        self._arm_action = arm if isinstance(arm, str) else None

    async def async_flush(self) -> None:
        """Write pending changes now."""
        await self._store.async_save(self._memory())

    @callback
    def _memory(self) -> dict[str, Any]:
        return {
            "opened": self._opened,
            "done": self._done,
            "cold": sorted(self._cold),
            "arm": self._arm_action,
        }

    @callback
    def _remember(self) -> None:
        self._store.async_delay_save(self._memory, 1)

    # --- start and stop ---

    @callback
    def async_start(self) -> None:
        """Listen to the home."""
        for state in self.hass.states.async_all("binary_sensor"):
            if state.state not in NOT_A_STATE:
                self._last[state.entity_id] = state.state
        listen = self.hass.bus.async_listen
        unload = self.entry.async_on_unload
        unload(listen(EVENT_STATE_CHANGED, self._on_state, event_filter=self._filter))
        unload(listen("mobile_app_notification_action", self._on_action))
        unload(listen(EVENT_USER_REMOVED, self._on_user_removed))
        if self._options.get(CONF_TIMERS):
            unload(listen("timer.finished", self._on_timer))
        track = async_track_time_change
        unload(track(self.hass, self._batteries, hour=18, minute=7, second=0))
        if self._options.get(CONF_CALENDARS) or self._options.get(CONF_TRASH_CALENDAR):
            unload(track(self.hass, self._day_before, hour=19, minute=0, second=0))
        if self._options.get(CONF_CALENDARS):
            minutes = range(0, 60, CALENDAR_PERIOD)
            unload(track(self.hass, self._appointments, minute=list(minutes), second=0))
        unload(self._cancel_timers)
        for entity_id in self._temperatures:
            if state := self.hass.states.get(entity_id):
                self._temperature(state)
        unload(async_at_started(self.hass, self._resume))

    @callback
    def _resume(self, _hass: HomeAssistant) -> None:
        """Take up again what a restart or a change of options interrupted."""
        for state in self.hass.states.async_all("binary_sensor"):
            if state.state not in NOT_A_STATE:
                self._resume_open(state)
        self._catch_up()
        if zone := self.hass.states.get("zone.home"):
            self._presence(zone)
        if self._options.get(CONF_CALENDARS):
            local = dt_util.now()
            left_minutes = CALENDAR_PERIOD - local.minute % CALENDAR_PERIOD
            self._task(self._appointments(local, left_minutes), "appointments")

    @callback
    def _resume_open(self, state: State) -> None:
        """Go on waiting for an opening first seen after a start."""
        entity_id = state.entity_id
        if state.attributes.get(ATTR_DEVICE_CLASS) not in OPENINGS:
            return
        if state.state != STATE_ON:
            if self._opened.pop(entity_id, None):
                self._remember()
            return
        if self._hidden(entity_id):
            return
        now = dt_util.utcnow()
        known = self._opened.get(entity_id)
        if known:
            since = dt_util.parse_datetime(known["since"]) or state.last_changed
            left = OPEN_TOO_LONG - (now - since).total_seconds()
            if not known.get("warned"):
                self._watch_open(state, max(left, 0))
        elif (left := OPEN_TOO_LONG - (now - state.last_changed).total_seconds()) > 0:
            self._opened[entity_id] = {"since": state.last_changed.isoformat()}
            self._remember()
            self._watch_open(state, left)

    @callback
    def _catch_up(self) -> None:
        """Send the daily summaries missed while Home Assistant was off."""
        now = dt_util.now()
        today = now.date().isoformat()
        missed: list[str] = []
        for name, time in DAILY.items():
            past = (now.hour, now.minute) >= time
            if name not in self._done:  # first run: nothing was missed
                self._done[name] = today if past else ""
                self._remember()
            elif past and self._done[name] != today:
                missed.append(name)
        if not missed:
            return

        @callback
        def send() -> None:
            current = dt_util.now()
            for name in missed:
                if self._done.get(name) == current.date().isoformat():
                    continue
                if name == "batteries":
                    self._task(self._batteries(current), name)
                elif self._options.get(CONF_CALENDARS) or self._options.get(
                    CONF_TRASH_CALENDAR
                ):
                    self._task(self._day_before(current), name)

        self._later("catch up", CATCH_UP_AFTER, send)

    @callback
    def _cancel_timers(self) -> None:
        while self._timers:
            self._timers.popitem()[1]()

    @callback
    def _later(self, name: str, delay: float, action: Callable[[], None]) -> None:
        """Run an action later; the same name replaces the pending one."""
        self._stop_timer(name)

        @callback
        def run(_now: datetime) -> None:
            self._timers.pop(name, None)
            action()

        self._timers[name] = async_call_later(self.hass, delay, run)

    @callback
    def _stop_timer(self, name: str) -> None:
        if cancel := self._timers.pop(name, None):
            cancel()

    # --- describing the home ---

    @callback
    def _device(self, entity_id: str) -> dr.DeviceEntry | None:
        entity = er.async_get(self.hass).async_get(entity_id)
        if entity and entity.device_id:
            return dr.async_get(self.hass).async_get(entity.device_id)
        return None

    @callback
    def _hidden(self, entity_id: str) -> bool:
        entity = er.async_get(self.hass).async_get(entity_id)
        return bool(entity and entity.hidden)

    @callback
    def _neighbours(self, domain: str) -> tuple[Counter[Any], Counter[Any]]:
        """Count the sensors of each device, and the devices of each numbered name."""
        sensors: Counter[Any] = Counter()
        names: dict[Any, set[str]] = {}
        for state in self.hass.states.async_all(domain):
            kind = _kind(state)
            if not kind or self._hidden(state.entity_id):
                continue
            if device := self._device(state.entity_id):
                sensors[kind, device.id] += 1
                name = _without_number(device.name_by_user or device.name or "")
                names.setdefault((kind, name), set()).add(device.id)
        return sensors, Counter({key: len(ids) for key, ids in names.items()})

    @callback
    def _describe(
        self,
        state: State,
        neighbours: tuple[Counter[Any], Counter[Any]] | None = None,
    ) -> tuple[str, str]:
        """Return the key and the name of a sensor.

        They are those of the device, which survive a renamed entity, unless the
        device has several sensors of the same kind: a panel and its zones.
        """
        sensors, names = neighbours or self._neighbours(state.domain)
        device, kind = self._device(state.entity_id), _kind(state)
        if not device or sensors[kind, device.id] > 1:
            return state.entity_id.replace(".", "_"), state.name
        name = device.name_by_user or device.name or state.name
        short = _without_number(name)
        # "Window 1" and "Window 2" keep their number, a lonely "Door 2" does not.
        return device.id, name if names[kind, short] > 1 else short

    @callback
    def sources(self, user: User) -> dict[str, list[dict[str, str]]]:
        """Return the openings and the cameras that can alert this user."""
        openings: dict[str, dict[str, str]] = {}
        cameras: dict[str, dict[str, str]] = {}
        neighbours = self._neighbours("binary_sensor")
        for state in self.hass.states.async_all("binary_sensor"):
            kind = state.attributes.get(ATTR_DEVICE_CLASS)
            if (
                (kind not in OPENINGS and kind != "motion")
                or self._hidden(state.entity_id)
                or not user.permissions.check_entity(state.entity_id, POLICY_READ)
            ):
                continue
            if kind == "motion" and not self.cameras_of(state.entity_id):
                continue
            key, name = self._describe(state, neighbours)
            found = cameras if kind == "motion" else openings
            found.setdefault(key, {"key": key, "name": name, "kind": kind})
        return {
            "openings": list(openings.values()),
            "cameras": list(cameras.values()),
        }

    @callback
    def cameras_of(self, entity_id: str) -> list[str]:
        """Return the cameras of a motion sensor or doorbell: same device or same name."""
        found: list[str] = []
        registry = er.async_get(self.hass)
        entity = registry.async_get(entity_id)
        if entity and entity.device_id:
            found = [
                e.entity_id
                for e in er.async_entries_for_device(registry, entity.device_id)
                if e.domain == "camera"
            ]
        base = re.sub(
            r"_(motion|mouvement|ding|sonnerie|doorbell)$", "", entity_id.split(".")[1]
        )
        found += [
            camera
            for camera in self.hass.states.async_entity_ids("camera")
            if camera == f"camera.{base}" or camera.startswith(f"camera.{base}_")
        ]
        return list(dict.fromkeys(found))

    @callback
    def alarm(self) -> State | None:
        """Return the chosen alarm, or the only one."""
        if chosen := self._options.get(CONF_ALARM):
            return self.hass.states.get(chosen)
        alarms = self.hass.states.async_all("alarm_control_panel")
        return alarms[0] if len(alarms) == 1 else None

    @callback
    def available(self) -> dict[str, bool]:
        """Return which general alerts can happen in this home."""
        return {
            "sonnette": any(
                s.attributes.get(ATTR_DEVICE_CLASS) == "doorbell"
                for s in self.hass.states.async_all("event")
            ),
            "vide": self.alarm() is not None,
            "batterie": True,
            "sabotage": True,
            "froid": bool(self._temperatures),
            "poubelle": bool(self._options.get(CONF_TRASH_CALENDAR)),
            "minuteur": bool(self._options.get(CONF_TIMERS)),
            "rdv": bool(self._options.get(CONF_CALENDARS)),
        }

    @callback
    def _t(self, key: str, **values: str) -> str:
        return text(self.hass.config.language, key, **values)

    # --- sending ---

    async def async_send(
        self,
        key: str,
        title: str,
        message: str,
        data: dict[str, Any] | None = None,
        *,
        away_key: str | None = None,
        human_key: str | None = None,
        words: str = "",
        entities: tuple[str, ...] = (),
        lines: dict[str, str] | None = None,
        control: str | None = None,
        page: str | None = "securite",
    ) -> int:
        """Send to everyone who wants this alert; return the number of devices.

        With lines (entity: text), each person gets those they may read. The buttons
        only go to those who may control the "control" entity.
        """
        prefs = self.preferences
        text = _plain(words)
        sent: set[str] = set()
        pushes: list[Coroutine[Any, Any, None]] = []
        for person in self.hass.states.async_all("person"):
            user_id = person.attributes.get("user_id")
            if (
                not user_id
                or not prefs.enabled(user_id, "tout")
                or not prefs.enabled(user_id, key)
                or (human_key and prefs.enabled(user_id, human_key))
                or (
                    away_key
                    and person.state == STATE_HOME
                    and prefs.enabled(user_id, away_key)
                )
                or (
                    text
                    and any(_plain(w) in text for w in prefs.get(user_id)["ignore"])
                )
            ):
                continue
            user = await self.hass.auth.async_get_user(user_id)
            if (
                not user
                or not user.is_active
                or not all(
                    user.permissions.check_entity(e, POLICY_READ) for e in entities
                )
            ):
                continue
            if lines is not None:
                message = ", ".join(
                    line
                    for entity_id, line in lines.items()
                    if user.permissions.check_entity(entity_id, POLICY_READ)
                )
                if not message:
                    continue
            payload = dict(data or {})
            if control and not user.permissions.check_entity(control, POLICY_CONTROL):
                payload.pop("actions", None)
            if page is not None and not {"url", "clickAction"} & payload.keys():
                payload["url"] = payload["clickAction"] = (
                    prefs.get(user_id)["page"] or f"/{DASHBOARD_URL}/{page}"
                )
            for service in self._services(person):
                if service not in sent:
                    sent.add(service)
                    pushes.append(self._push(service, title, message, payload))
        await asyncio.gather(*pushes)  # a slow phone does not delay the others
        return len(pushes)

    @callback
    def _services(self, person: State) -> list[str]:
        """Return the notify actions of the person's devices."""
        services = []
        registry = er.async_get(self.hass)
        for tracker in person.attributes.get("device_trackers", []):
            entity = registry.async_get(tracker)
            if (
                not entity
                or entity.platform != MOBILE_APP
                or not entity.config_entry_id
            ):
                continue
            entry = self.hass.config_entries.async_get_entry(entity.config_entry_id)
            if entry and (
                service := get_notify_service(self.hass, entry.data[CONF_WEBHOOK_ID])
            ):
                services.append(service)
        return services

    async def _push(
        self, service: str, title: str, message: str, data: dict[str, Any]
    ) -> None:
        try:
            await self.hass.services.async_call(
                "notify",
                service,
                {"title": title, "message": message, "data": data},
                blocking=True,
            )
        except HomeAssistantError as err:
            _LOGGER.warning("Notification to %s failed: %s", service, err)

    @callback
    def _task(self, coro: Coroutine[Any, Any, Any], name: str) -> None:
        """Run in the background, cancelled when the integration is unloaded."""
        self.entry.async_create_background_task(self.hass, coro, f"galets {name}")

    # --- state changes ---

    @callback
    def _filter(self, data: EventStateChangedData) -> bool:
        """Discard at once the changes that cannot matter: most of them."""
        entity_id = data["entity_id"]
        return (
            entity_id.startswith(("binary_sensor.", "event."))
            or entity_id == "zone.home"
            or entity_id in self._temperatures
        )

    @callback
    def _on_state(self, event: Event[EventStateChangedData]) -> None:
        state = event.data["new_state"]
        entity_id = event.data["entity_id"]
        if state is None:
            self._last.pop(entity_id, None)
            self._stop_timer(f"open {entity_id}")
            if self._opened.pop(entity_id, None):
                self._remember()
            return
        if entity_id == "zone.home":
            self._presence(state)
        elif entity_id in self._temperatures:
            self._temperature(state)
        elif state.domain == "event":
            self._doorbell(state)
        elif state.state not in NOT_A_STATE:
            # Compared with the last real state: a short disconnection is not an opening.
            before = self._last.get(entity_id)
            self._last[entity_id] = state.state
            if before is None:
                if state.domain == "binary_sensor":
                    self._resume_open(state)
            elif before != state.state:
                self._sensor(state)

    @callback
    def _sensor(self, state: State) -> None:
        if self._hidden(state.entity_id):
            return
        device_class = state.attributes.get(ATTR_DEVICE_CLASS)
        if device_class in OPENINGS:
            self._opening(state)
        elif device_class == "motion" and state.state == STATE_ON:
            if cameras := self.cameras_of(state.entity_id):
                self._task(self._motion(state, cameras), "motion")
        elif device_class == "tamper" and state.state == STATE_ON:
            _, name = self._describe(state)
            self._task(
                self.async_send(
                    "sabotage",
                    self._t("tamper"),
                    _outside(name),
                    {**VIBRATE, "channel": self._t("channel_security")},
                    entities=(state.entity_id,),
                ),
                "tamper",
            )

    @callback
    def _send_opening(self, state: State, kind: str, title: str, message: str) -> None:
        key, name = self._describe(state)
        self._task(
            self.async_send(
                f"ouv.{key}.{kind}",
                self._t(title, name=name),
                message,
                {
                    **VIBRATE,
                    "channel": self._t("channel_openings"),
                    "tag": f"galets-{kind}-{key}",
                },
                away_key=f"ouv.{key}.absent" if kind != "10min" else None,
                entities=(state.entity_id,),
            ),
            "opening",
        )

    @callback
    def _watch_open(self, state: State, delay: float) -> None:
        @callback
        def warn() -> None:
            current = self.hass.states.get(state.entity_id)
            if current and current.state == STATE_OFF:
                return
            if known := self._opened.get(state.entity_id):
                known["warned"] = True
                self._remember()
            self._send_opening(
                state, "10min", "left_open_title", self._t("left_open")
            )

        self._later(f"open {state.entity_id}", delay, warn)

    @callback
    def _opening(self, state: State) -> None:
        time = dt_util.now().strftime("%H:%M")
        if state.state == STATE_ON:
            self._send_opening(
                state, "ouvre", "opened_title", self._t("opened", time=time)
            )
            self._opened[state.entity_id] = {"since": dt_util.utcnow().isoformat()}
            self._remember()
            self._watch_open(state, OPEN_TOO_LONG)
        elif state.state == STATE_OFF:
            self._stop_timer(f"open {state.entity_id}")
            if self._opened.pop(state.entity_id, None):
                self._remember()
            self._send_opening(
                state, "ferme", "closed_title", self._t("closed", time=time)
            )

    async def _motion(self, state: State, cameras: list[str]) -> None:
        """Send a picture, then a better one; say so when a person is recognized."""
        key, name = self._describe(state)
        sensor = state.entity_id
        photo = next((c for c in cameras if c.endswith("_snapshot")), cameras[0])
        live = next((c for c in cameras if not c.endswith("_snapshot")), cameras[0])
        time = dt_util.now().strftime("%H:%M")

        def person() -> bool | None:
            """None when this camera cannot tell a person from the rest."""
            current = self.hass.states.get(sensor)
            return current.attributes.get("personDetected") if current else None

        async def send(human: bool | None, update: bool) -> None:
            stamp = f"?t={int(dt_util.utcnow().timestamp())}" if update else ""
            await self.async_send(
                f"cam.{key}",
                self._t("person" if human else "motion", name=name),
                self._t("detected", time=time),
                {
                    **VIBRATE,
                    "channel": self._t("channel_cameras"),
                    "tag": f"galets-mouvement-{key}",
                    "image": f"/api/camera_proxy/{photo}{stamp}",
                    "clickAction": f"entityId:{photo}",
                    "url": f"/{DASHBOARD_URL}/securite",
                    "actions": [
                        {
                            "action": "URI",
                            "title": self._t("live"),
                            "uri": f"entityId:{live}",
                        }
                    ],
                    **({"alert_once": True} if update else {}),
                },
                away_key=f"cam.{key}.absent",
                human_key=f"cam.{key}.humain" if human is False else None,
                entities=(sensor, photo),
                page=None,
            )

        await self._sleep(2)
        human = person()
        await send(human, update=False)
        if human is False:
            for _ in range(30):
                await self._sleep(1)
                if person():
                    break
        else:
            await self._sleep(8)
        await send(person(), update=True)

    async def _sleep(self, seconds: float) -> None:
        """Wait (replaced in the tests)."""
        await asyncio.sleep(seconds)

    @callback
    def _doorbell(self, state: State) -> None:
        if (
            state.attributes.get(ATTR_DEVICE_CLASS) != "doorbell"
            or state.attributes.get("event_type") != "ring"
            or not (when := dt_util.parse_datetime(state.state))
            or dt_util.utcnow() - when > RING_IS_RECENT  # restored after a restart
            or self._rings.get(state.entity_id) == state.state  # only reconnected
        ):
            return
        self._rings[state.entity_id] = state.state
        _, name = self._describe(state)
        cameras = self.cameras_of(state.entity_id)
        live = next((c for c in cameras if not c.endswith("_snapshot")), None)
        async_dispatcher_send(self.hass, SIGNAL_RING, live)
        self._task(
            self.async_send(
                "sonnette",
                self._t("ringing"),
                _outside(name),
                {
                    **URGENT,
                    "channel": self._t("channel_doorbell"),
                    **({"image": f"/api/camera_proxy/{live}"} if live else {}),
                },
                entities=(state.entity_id, *([live] if live else [])),
                page="accueil",
            ),
            "doorbell",
        )

    @callback
    def _temperature(self, state: State) -> None:
        entity_id = state.entity_id
        value = _celsius(state)
        if value is None:
            return
        limit = self._temperatures[entity_id]
        name = f"cold {entity_id}"
        if value >= limit:
            self._stop_timer(name)
            if entity_id in self._cold:
                self._cold.discard(entity_id)
                self._remember()
        elif entity_id not in self._cold and name not in self._timers:
            self._later(name, COLD_TOO_LONG, lambda: self._send_cold(entity_id))

    @callback
    def _send_cold(self, entity_id: str) -> None:
        state = self.hass.states.get(entity_id)
        if not state or _celsius(state) is None:
            return  # out of reach for now: its next value starts a new wait
        self._cold.add(entity_id)
        self._remember()
        _, name = self._describe(state)
        unit = state.attributes.get("unit_of_measurement", "")
        self._task(
            self.async_send(
                "froid",
                self._t("cold"),
                self._t("cold_value", name=name, value=f"{state.state} {unit}"),
                {
                    **VIBRATE,
                    "channel": self._t("channel_security"),
                    "tag": f"galets-froid-{entity_id}",
                },
                entities=(entity_id,),
                page="appareils",
            ),
            "cold",
        )

    # --- empty home and alarm ---

    @callback
    def _presence(self, state: State) -> None:
        try:
            people = int(state.state)
        except ValueError:
            return
        if people:
            self._stop_timer("empty")
            if self._arm_action:
                self._arm_action = None
                self._remember()
                self._task(self._clear("galets-vide"), "clear")
        elif "empty" not in self._timers and not self._arm_action:
            self._later("empty", EMPTY_FOR, lambda: self._task(self._empty(), "empty"))

    async def _empty(self) -> None:
        alarm = self.alarm()
        if not alarm or alarm.state != "disarmed":
            return
        data: dict[str, Any] = {
            **VIBRATE,
            "channel": self._t("channel_security"),
            "tag": "galets-vide",
        }
        # An unguessable, single-use action: nothing else can arm the alarm.
        self._arm_action = f"GALETS_ARMER_{secrets.token_hex(16)}"
        self._remember()
        if not (
            alarm.attributes.get("code_format")
            and alarm.attributes.get("code_arm_required")
        ):
            data["actions"] = [{"action": self._arm_action, "title": self._t("arm")}]
        await self.async_send(
            "vide",
            self._t("empty_title"),
            self._t("empty"),
            data,
            entities=(alarm.entity_id,),
            control=alarm.entity_id,
        )

    async def _clear(self, tag: str) -> None:
        await self.async_send("vide", "", "clear_notification", {"tag": tag}, page=None)

    async def _on_action(self, event: Event) -> None:
        action = event.data.get("action")
        if not self._arm_action or action != self._arm_action:
            return
        self._arm_action = None
        self._remember()
        alarm = self.alarm()
        zone = self.hass.states.get("zone.home")
        if not alarm or alarm.state != "disarmed" or not zone or zone.state != "0":
            return
        message = self._t("arming")
        try:
            await self.hass.services.async_call(
                "alarm_control_panel",
                "alarm_arm_away",
                {"entity_id": alarm.entity_id},
                blocking=True,
                context=event.context,
            )
            for _ in range(20):
                current = self.hass.states.get(alarm.entity_id)
                if current and current.state in ("arming", "armed_away"):
                    break
                await self._sleep(1)
            else:
                message = self._t("not_armed")
        except HomeAssistantError as err:
            _LOGGER.warning("The alarm could not be armed: %s", err)
            message = self._t("not_armed")
        await self.async_send(
            "vide",
            self._t("alarm"),
            message,
            {**URGENT, "tag": "galets-vide"},
            entities=(alarm.entity_id,),
        )

    # --- at fixed times ---

    async def _batteries(self, _now: datetime) -> None:
        """Daily summary of the low batteries."""
        self._done["batteries"] = dt_util.as_local(_now).date().isoformat()
        self._remember()
        registry = er.async_get(self.hass)
        threshold = self._threshold()
        low: dict[str, tuple[str, str]] = {}
        for state in self.hass.states.async_all("sensor"):
            if state.attributes.get(ATTR_DEVICE_CLASS) != "battery":
                continue
            entity = registry.async_get(state.entity_id)
            if entity and (entity.platform == MOBILE_APP or entity.hidden):
                continue
            try:
                level = float(state.state)
            except ValueError:
                continue
            if level <= threshold:
                key, name = self._describe(state)
                low.setdefault(key, (state.entity_id, f"{name} {level:.0f} %"))
        if low:
            await self.async_send(
                "batterie",
                self._t("batteries"),
                "",
                {
                    **URGENT,
                    "channel": self._t("channel_security"),
                    "tag": "galets-piles",
                },
                lines=dict(low.values()),
                page="accueil",
            )

    async def _events(
        self, calendars: list[str], start: datetime, end: datetime
    ) -> list[tuple[str, dict[str, Any]]]:
        found: list[tuple[str, dict[str, Any]]] = []
        for calendar in calendars:  # one by one: a faulty calendar is alone to fail
            try:
                response = await self.hass.services.async_call(
                    "calendar",
                    "get_events",
                    {
                        "entity_id": [calendar],
                        "start_date_time": start.isoformat(),
                        "end_date_time": end.isoformat(),
                    },
                    blocking=True,
                    return_response=True,
                )
            except Exception as err:  # noqa: BLE001 (any calendar integration)
                _LOGGER.warning("%s could not be read: %s", calendar, err)
                continue
            result: Any = (response or {}).get(calendar) or {}
            found += [(calendar, event) for event in result.get("events", [])]
        return found

    async def _appointments(
        self, now: datetime, minutes: int = CALENDAR_PERIOD
    ) -> None:
        """Plan the reminders due before the next check."""
        local = dt_util.as_local(now).replace(second=0, microsecond=0)
        first = local + timedelta(hours=1)
        last = first + timedelta(minutes=minutes)
        for calendar, event in await self._events(
            self._options.get(CONF_CALENDARS, []), first, last
        ):
            start = _start(event)
            if not isinstance(start, datetime) or not first <= start < last:
                continue
            summary = event.get("summary") or self._t("appointment")
            delay = (start - first).total_seconds()
            self._later(
                f"event {calendar} {event['start']} {summary}",
                max(delay, 0),
                lambda c=calendar, s=summary, t=start: self._task(
                    self._remind(
                        "rdv",
                        self._t("in_one_hour"),
                        self._t("at", name=s, time=f"{t:%H:%M}"),
                        s,
                        c,
                    ),
                    "appointment",
                ),
            )

    async def _remind(
        self, key: str, title: str, message: str, words: str, calendar: str
    ) -> None:
        await self.async_send(
            key,
            title,
            message,
            {**URGENT, "channel": self._t("channel_calendar")},
            words=words,
            entities=(calendar,),
            page="accueil",
        )

    async def _day_before(self, now: datetime) -> None:
        """At 19:00, announce the all-day events of tomorrow."""
        self._done["day_before"] = dt_util.as_local(now).date().isoformat()
        self._remember()
        tomorrow: date = dt_util.as_local(now).date() + timedelta(days=1)
        start = dt_util.start_of_local_day(tomorrow)
        end = dt_util.start_of_local_day(tomorrow + timedelta(days=1))
        trash = self._options.get(CONF_TRASH_CALENDAR)
        calendars = [c for c in self._options.get(CONF_CALENDARS, []) if c != trash]
        for calendar, event in await self._events(
            [*calendars, *([trash] if trash else [])], start, end
        ):
            # Only what begins tomorrow, not a holiday already under way.
            begin = _start(event)
            timed = isinstance(begin, datetime)
            if (begin.date() if isinstance(begin, datetime) else begin) != tomorrow:
                continue
            summary = event.get("summary") or self._t("appointment")
            if calendar == trash:
                await self.async_send(
                    "poubelle",
                    self._t("trash_title"),
                    self._t("trash", name=summary),
                    {
                        **URGENT,
                        "channel": self._t("channel_home"),
                        "tag": "galets-poubelle",
                    },
                    entities=(calendar,),
                    page="accueil",
                )
            elif not timed:
                await self._remind(
                    "rdv.veille",
                    self._t("tomorrow"),
                    _outside(summary),
                    summary,
                    calendar,
                )

    # --- other events ---

    async def _on_timer(self, event: Event) -> None:
        entity_id = event.data.get("entity_id")
        if entity_id not in self._options[CONF_TIMERS]:
            return
        state = self.hass.states.get(entity_id)
        await self.async_send(
            "minuteur",
            self._t("timer"),
            _outside(state.name) if state else self._t("ready"),
            {**URGENT, "channel": "alarm_stream", "tag": "galets-minuteur"},
            entities=(entity_id,),
            page="accueil",
        )

    @callback
    def _on_user_removed(self, event: Event) -> None:
        self.preferences.remove_user(event.data["user_id"])


def battery_threshold(hass: HomeAssistant, entry: ConfigEntry) -> float:
    """Read the threshold setting."""
    entity_id = er.async_get(hass).async_get_entity_id(
        "number", DOMAIN, f"{entry.entry_id}_battery_threshold"
    )
    state = hass.states.get(entity_id) if entity_id else None
    try:
        return float(state.state) if state else DEFAULT_BATTERY_THRESHOLD
    except ValueError:
        return DEFAULT_BATTERY_THRESHOLD
