"""Each person's notification choices, stored on the server."""

import hashlib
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
_OFF_BY_DEFAULT = re.compile(r"^(cam|ouv)\..+\.(absent|humain)\Z")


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


def _checked(stored: dict[str, Any]) -> UserPreferences:
    """Keep only what is usable, should the file have been changed by hand."""
    choices, ignore, page = (stored.get(k) for k in ("choices", "ignore", "page"))
    return {
        "choices": {
            k: v
            for k, v in (choices if isinstance(choices, dict) else {}).items()
            if isinstance(v, bool)
        },
        "ignore": [
            w
            for w in (ignore if isinstance(ignore, list) else [])
            if isinstance(w, str)
        ],
        "page": page if isinstance(page, str) and re.match(PAGE_PATTERN, page) else "",
    }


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
        stored, custom = data.get("users"), data.get("custom")
        self._users = {
            k: _checked(v)
            for k, v in (stored if isinstance(stored, dict) else {}).items()
            if k in users and isinstance(v, dict)
        }
        self.custom = {
            str(k): str(v)
            for k, v in (custom if isinstance(custom, dict) else {}).items()
        }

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
        slug = slugify(name)[:MAX_SLUG]
        if slug == "unknown":  # only signs or emojis: each one keeps its own alert
            slug = hashlib.sha256(name.encode()).hexdigest()[:12]
        key = f"perso.{slug}"
        known = self.custom.pop(key, None)
        while len(self.custom) >= MAX_CUSTOM:  # the one unused for the longest time
            del self.custom[next(iter(self.custom))]
        self.custom[key] = known or name
        if not known:
            self._changed(None)
        return key
