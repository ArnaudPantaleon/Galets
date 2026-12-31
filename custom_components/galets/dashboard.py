"""Provide the ready-made dashboard: automatic until someone changes it."""

import logging
from typing import Any, override

from homeassistant.components.frontend import (
    async_panel_exists,
    async_register_built_in_panel,
    async_remove_panel,
)
from homeassistant.components.lovelace.const import (
    LOVELACE_DATA,
    MODE_STORAGE,
    ConfigNotFound,
)
from homeassistant.components.lovelace.dashboard import LovelaceStorage
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.json import json_bytes, json_fragment
from homeassistant.helpers.storage import Store

from .const import DASHBOARD_URL

_LOGGER = logging.getLogger(__name__)

# Built in the browser from the devices of the home.
CONFIG: dict[str, Any] = {"strategy": {"type": "custom:galets", "modifiable": True}}
STORAGE_ID = "galets_maison"


class GaletsDashboard(LovelaceStorage):
    """An ordinary editable dashboard that starts with the automatic content.

    The first time an administrator opens it, the browser saves what it built,
    so the pencil edits it straight away. Deleting the saved content starts over.
    """

    def __init__(self, hass: HomeAssistant) -> None:
        """Keep the content in .storage, like any dashboard of the interface."""
        super().__init__(hass, {"id": STORAGE_ID, "url_path": DASHBOARD_URL})

    @override
    async def async_get_info(self) -> dict[str, Any]:
        """Return the dashboard info."""
        return {"mode": self.mode, "views": 0}

    @override
    async def async_load(self, force: bool) -> dict[str, Any]:
        """Return the saved configuration, else the automatic one."""
        try:
            return await super().async_load(force)
        except ConfigNotFound:
            return CONFIG

    @override
    async def async_json(self, force: bool) -> json_fragment:
        """Return the configuration as JSON."""
        try:
            return await super().async_json(force)
        except ConfigNotFound:
            return json_fragment(json_bytes(CONFIG))


async def async_erase_dashboard(hass: HomeAssistant) -> None:
    """Delete what was saved."""
    await Store(hass, 1, f"lovelace.{STORAGE_ID}").async_remove()


@callback
def async_add_dashboard(hass: HomeAssistant) -> None:
    """Add the dashboard to the sidebar."""
    if async_panel_exists(hass, DASHBOARD_URL):
        _LOGGER.warning("A dashboard already uses /%s, keeping it", DASHBOARD_URL)
        return
    hass.data[LOVELACE_DATA].dashboards[DASHBOARD_URL] = GaletsDashboard(hass)
    async_register_built_in_panel(
        hass,
        "lovelace",
        sidebar_title="Galets",
        sidebar_icon="mdi:home-heart",
        frontend_url_path=DASHBOARD_URL,
        config={"mode": MODE_STORAGE},
    )


@callback
def async_remove_dashboard(hass: HomeAssistant) -> None:
    """Remove the dashboard, only if it is ours."""
    dashboards = hass.data[LOVELACE_DATA].dashboards
    if isinstance(dashboards.get(DASHBOARD_URL), GaletsDashboard):
        del dashboards[DASHBOARD_URL]
        async_remove_panel(hass, DASHBOARD_URL)
