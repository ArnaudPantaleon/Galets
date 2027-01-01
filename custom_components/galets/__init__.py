"""Galets: organic dashboard cards, themes and a ready-made dashboard."""

from dataclasses import dataclass
from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url, remove_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.storage import Store
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from .api import async_register
from .const import (
    CONF_APPLIED_THEME,
    CONF_DASHBOARD,
    CONF_THEME,
    DOMAIN,
    KEEP_THEME,
    THEMES,
)
from .dashboard import (
    async_add_dashboard,
    async_erase_dashboard,
    async_remove_dashboard,
)
from .lecteur import async_erase_pins
from .lecteur import async_register as async_register_player
from .notifications import Notifier, battery_threshold
from .preferences import Preferences
from .sendspin import SendspinView
from .themes import async_install_themes, async_remove_themes, async_set_default_theme

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PLATFORMS = [Platform.BINARY_SENSOR, Platform.NUMBER, Platform.SWITCH]


@dataclass
class GaletsData:
    """Objects living as long as the entry."""

    url: str
    notifier: Notifier


type GaletsConfigEntry = ConfigEntry[GaletsData]


def background_url(hass: HomeAssistant, name: str) -> str:
    """Return the address of a background shipped with the cards."""
    return f"{hass.data[DOMAIN].rpartition('/')[0]}/fonds/{name}.svg"


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Serve the bundled cards. The version in the path makes every update a new URL."""
    integration = await async_get_integration(hass, DOMAIN)
    base = f"/galets_files/{integration.version}"
    await hass.http.async_register_static_paths(
        [StaticPathConfig(base, str(Path(__file__).parent / "www"), cache_headers=True)]
    )
    hass.data[DOMAIN] = f"{base}/index.js"
    async_register(hass)
    async_register_player(hass)
    hass.http.register_view(SendspinView())
    return True


async def async_setup_entry(hass: HomeAssistant, entry: GaletsConfigEntry) -> bool:
    """Load the cards, the themes, the settings and the dashboard."""
    preferences = Preferences(hass)
    await preferences.async_load()
    notifier = Notifier(
        hass, entry, preferences, lambda: battery_threshold(hass, entry)
    )
    await notifier.async_load()
    entry.runtime_data = GaletsData(hass.data[DOMAIN], notifier)
    settings = {**entry.data, **entry.options}

    await async_install_themes(hass)
    theme = settings.get(CONF_THEME, KEEP_THEME)
    # Applied once per choice, so a theme picked later in Home Assistant is respected.
    if theme != entry.data.get(CONF_APPLIED_THEME) and (
        theme == KEEP_THEME or await async_set_default_theme(hass, THEMES[theme])
    ):
        hass.config_entries.async_update_entry(
            entry, data={**entry.data, CONF_APPLIED_THEME: theme}
        )

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    notifier.async_start()
    add_extra_js_url(hass, entry.runtime_data.url)
    if settings.get(CONF_DASHBOARD, True):
        async_add_dashboard(hass)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: GaletsConfigEntry) -> bool:
    """Unload the cards, the settings and the dashboard."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    await entry.runtime_data.notifier.preferences.async_flush()
    await entry.runtime_data.notifier.async_flush()
    remove_extra_js_url(hass, entry.runtime_data.url)
    async_remove_dashboard(hass)
    return True


async def async_remove_entry(hass: HomeAssistant, entry: GaletsConfigEntry) -> None:
    """Remove the theme file and the notification choices."""
    await Preferences(hass).async_erase()
    await Store(hass, 1, f"{DOMAIN}.state").async_remove()
    await async_erase_pins(hass)
    await async_erase_dashboard(hass)
    await async_remove_themes(hass)
