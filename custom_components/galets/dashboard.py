"""Provide the ready-made dashboard, generated in the browser by a strategy."""

import logging
from typing import Any, override

from homeassistant.components.frontend import (
    async_panel_exists,
    async_register_built_in_panel,
    async_remove_panel,
)
from homeassistant.components.lovelace.const import LOVELACE_DATA, MODE_YAML
from homeassistant.components.lovelace.dashboard import LovelaceConfig
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.json import json_bytes, json_fragment

from .const import DASHBOARD_URL

_LOGGER = logging.getLogger(__name__)

CONFIG: dict[str, Any] = {"strategy": {"type": "custom:galets"}}


class GaletsDashboard(LovelaceConfig):
    """Read-only dashboard: its content follows the devices of the home."""

    @property
    @override
    def mode(self) -> str:
        """Read-only, like a YAML dashboard."""
        return MODE_YAML

    @override
    async def async_get_info(self) -> dict[str, Any]:
        """Return the dashboard info."""
        return {"mode": self.mode, "views": 0}

    @override
    async def async_load(self, force: bool) -> dict[str, Any]:
        """Return the configuration."""
        return CONFIG

    @override
    async def async_json(self, force: bool) -> json_fragment:
        """Return the configuration as JSON."""
        return json_fragment(json_bytes(CONFIG))


@callback
def async_add_dashboard(hass: HomeAssistant) -> None:
    """Add the dashboard to the sidebar."""
    if async_panel_exists(hass, DASHBOARD_URL):
        _LOGGER.warning("A dashboard already uses /%s, keeping it", DASHBOARD_URL)
        return
    hass.data[LOVELACE_DATA].dashboards[DASHBOARD_URL] = GaletsDashboard(
        hass, DASHBOARD_URL, None
    )
    async_register_built_in_panel(
        hass,
        "lovelace",
        sidebar_title="Galets",
        sidebar_icon="mdi:home-heart",
        frontend_url_path=DASHBOARD_URL,
        config={"mode": MODE_YAML},
    )


@callback
def async_remove_dashboard(hass: HomeAssistant) -> None:
    """Remove the dashboard, only if it is ours."""
    dashboards = hass.data[LOVELACE_DATA].dashboards
    if isinstance(dashboards.get(DASHBOARD_URL), GaletsDashboard):
        del dashboards[DASHBOARD_URL]
        async_remove_panel(hass, DASHBOARD_URL)
