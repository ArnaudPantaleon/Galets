"""WebSocket commands of the cards, and the galets.notify action."""

from typing import Any

import probatio
from homeassistant.auth.models import User
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, ServiceCall, callback
from homeassistant.exceptions import ServiceValidationError, Unauthorized
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.service import async_register_admin_service

from .const import DOMAIN
from .notifications import URGENT, Notifier
from .preferences import (
    KEY_PATTERN,
    MAX_WORD_LENGTH,
    MAX_WORDS,
    PAGE_PATTERN,
    SIGNAL_CHANGED,
    PreferenceError,
)

SERVICE_NOTIFY = "notify"
SERVICE_SCHEMA = probatio.Schema(
    {
        probatio.Required("alert"): probatio.All(cv.string, probatio.Length(1, 60)),
        probatio.Required("title"): probatio.All(cv.string, probatio.Length(1, 200)),
        probatio.Optional("message", default=""): probatio.All(
            cv.string, probatio.Length(0, 1000)
        ),
        probatio.Optional("data", default=dict): dict,
    }
)

USER = {probatio.Optional("user_id"): probatio.All(str, probatio.Length(1, 64))}


def _notifier(hass: HomeAssistant) -> Notifier | None:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    return entries[0].runtime_data.notifier if entries else None


async def _target(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> User:
    """Return the user concerned. Only an administrator may name someone else."""
    user_id: str = msg.get("user_id", connection.user.id)
    if user_id == connection.user.id:
        return connection.user
    if not connection.user.is_admin or not (
        user := await hass.auth.async_get_user(user_id)
    ):
        raise Unauthorized
    return user


@websocket_api.websocket_command(
    {probatio.Required("type"): "galets/notifications/subscribe", **USER}
)
@websocket_api.async_response
async def ws_subscribe(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Send the choices of a user, then every change."""
    user = await _target(hass, connection, msg)

    @callback
    def send(changed: str | None = None) -> None:
        if changed not in (None, user.id) or not (notifier := _notifier(hass)):
            return
        connection.send_event(
            msg["id"],
            {
                **notifier.preferences.get(user.id),
                "custom": notifier.preferences.custom,
                "available": notifier.available(),
                **notifier.sources(user),
            },
        )

    if not _notifier(hass):
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Not loaded")
        return
    connection.subscriptions[msg["id"]] = async_dispatcher_connect(
        hass, SIGNAL_CHANGED, send
    )
    connection.send_result(msg["id"])
    send()


@websocket_api.websocket_command(
    {
        probatio.Required("type"): "galets/notifications/set",
        **USER,
        probatio.Exclusive("choice", "change"): {
            probatio.Required("key"): probatio.All(
                str, probatio.Length(1, 120), probatio.Match(KEY_PATTERN)
            ),
            probatio.Required("value"): bool,
        },
        probatio.Exclusive("ignore", "change"): probatio.All(
            [probatio.All(str, probatio.Length(1, MAX_WORD_LENGTH))],
            probatio.Length(0, MAX_WORDS),
        ),
        probatio.Exclusive("page", "change"): probatio.All(
            str, probatio.Length(0, 200), probatio.Match(PAGE_PATTERN)
        ),
    }
)
@websocket_api.async_response
async def ws_set(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Change one choice, the ignored words or the page."""
    user_id = (await _target(hass, connection, msg)).id
    if not (notifier := _notifier(hass)):
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Not loaded")
        return
    prefs = notifier.preferences
    try:
        if "choice" in msg:
            prefs.set_choice(user_id, msg["choice"]["key"], msg["choice"]["value"])
        if "ignore" in msg:
            prefs.set_ignored(user_id, msg["ignore"])
        if "page" in msg:
            prefs.set_page(user_id, msg["page"])
    except PreferenceError as err:
        connection.send_error(msg["id"], websocket_api.ERR_INVALID_FORMAT, str(err))
        return
    connection.send_result(msg["id"])


@websocket_api.websocket_command({probatio.Required("type"): "galets/version"})
@callback
def ws_version(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Tell which cards are served, so a page holding older ones can reload."""
    connection.send_result(msg["id"], {"url": hass.data[DOMAIN]})


@callback
def async_register(hass: HomeAssistant) -> None:
    """Register the commands and the action."""
    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_set)
    websocket_api.async_register_command(hass, ws_version)

    async def notify(call: ServiceCall) -> None:
        if not (notifier := _notifier(hass)):
            raise ServiceValidationError("Galets is not loaded")
        try:
            key = notifier.preferences.register_custom(call.data["alert"])
        except PreferenceError as err:
            raise ServiceValidationError(str(err)) from err
        await notifier.async_send(
            key,
            call.data["title"],
            call.data["message"],
            {
                **URGENT,
                "channel": "Galets",
                "tag": f"galets-{key}",
                **call.data["data"],
            },
            page="accueil",
        )

    async_register_admin_service(hass, DOMAIN, SERVICE_NOTIFY, notify, SERVICE_SCHEMA)
