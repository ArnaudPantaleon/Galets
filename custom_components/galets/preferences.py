"""Each person's notification choices, stored on the server."""

import re
from typing import Any, TypedDict

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.util import slugify

from .const import DOMAIN

SIGNAL_CHANGED = f"{DOMAIN}_preferences_changed"

KEY_PATTERN = r"^[a-z0-9_]+(\.[A-Za-z0-9_]+){0,4}\Z"
PAGE_PATTERN = r"^(/[A-Za-z0-9_\-]+){0,5}\Z"
MAX_KEYS = 1000
MAX_WORDS = 50
MAX_WORD_LENGTH = 60
MAX_CUSTOM = 50
MAX_SLUG = 100  # the commands accept keys of 120 characters

# Every alert starts on, for everyone; only the restrictions start off.
_OFF_BY_DEFAULT = re.compile(r"\.(absent|humain)$")


class UserPreferences(TypedDict):
    """Choices of one user. Only the differences from the defaults are kept."""

    choices: dict[str, bool]
    ignore: list[str]
    page: str


class PreferenceError(ValueError):
    """The change is not acceptable."""


def default(key: str) -> bool:
    """Return the value of a choice nobody has changed."""
    return not _OFF_BY_DEFAULT.search(key)


class Preferences:
    """Read and change the choices."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Prepare the storage."""
        self._hass = hass
        self._store: Store[dict[str, Any]] = Store(
            hass, 1, f"{DOMAIN}.notifications", private=True
        )
        self._users: dict[str, UserPreferences] = {}
        self.custom: dict[str, str] = {}

    async def async_load(self) -> None:
        """Load the choices, without those of deleted users."""
        data = await self._store.async_load() or {}
        users = {user.id for user in await self._hass.auth.async_get_users()}
        self._users = {k: v for k, v in data.get("users", {}).items() if k in users}
        self.custom = data.get("custom", {})

    async def async_flush(self) -> None:
        """Write pending changes now."""
        await self._store.async_save(self._data())

    async def async_erase(self) -> None:
        """Delete everything."""
        await self._store.async_remove()

    @callback
    def _data(self) -> dict[str, Any]:
        return {"users": self._users, "custom": self.custom}

    @callback
    def _changed(self, user_id: str | None) -> None:
        self._store.async_delay_save(self._data, 2)
        async_dispatcher_send(self._hass, SIGNAL_CHANGED, user_id)

    @callback
    def get(self, user_id: str) -> UserPreferences:
        """Return the choices of a user."""
        return self._users.get(user_id) or {"choices": {}, "ignore": [], "page": ""}

    @callback
    def enabled(self, user_id: str, key: str) -> bool:
        """Return whether a choice is on."""
        return self.get(user_id)["choices"].get(key, default(key))

    @callback
    def set_choice(self, user_id: str, key: str, value: bool) -> None:
        """Change one choice."""
        current = self.get(user_id)
        choices = {k: v for k, v in current["choices"].items() if k != key}
        if value != default(key):
            if len(choices) >= MAX_KEYS:
                raise PreferenceError("Too many choices")
            choices[key] = value
        self._users[user_id] = {**current, "choices": choices}
        self._changed(user_id)

    @callback
    def set_ignored(self, user_id: str, words: list[str]) -> None:
        """Replace the words that silence an appointment."""
        clean = list(dict.fromkeys(w for word in words if (w := word.strip())))
        self._users[user_id] = {**self.get(user_id), "ignore": clean}
        self._changed(user_id)

    @callback
    def set_page(self, user_id: str, page: str) -> None:
        """Change the page opened by a notification."""
        self._users[user_id] = {**self.get(user_id), "page": page}
        self._changed(user_id)

    @callback
    def remove_user(self, user_id: str) -> None:
        """Forget a deleted user."""
        if self._users.pop(user_id, None):
            self._changed(None)

    @callback
    def register_custom(self, name: str) -> str:
        """Return the key of an alert sent by an automation, and list it."""
        key = f"perso.{slugify(name)[:MAX_SLUG]}"
        if key not in self.custom:
            if len(self.custom) >= MAX_CUSTOM:
                raise PreferenceError(f"More than {MAX_CUSTOM} different alerts")
            self.custom[key] = name
            self._changed(None)
        return key
