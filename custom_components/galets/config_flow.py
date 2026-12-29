"""Setup assistant for Galets."""

from typing import Any, override

import probatio
from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlowWithReload,
)
from homeassistant.core import callback
from homeassistant.helpers.selector import (
    BooleanSelector,
    EntitySelector,
    EntitySelectorConfig,
    SelectSelector,
    SelectSelectorConfig,
)

from .const import (
    CONF_ALARM,
    CONF_CALENDARS,
    CONF_COOL_SENSORS,
    CONF_DASHBOARD,
    CONF_TEMPERATURE_SENSORS,
    CONF_THEME,
    CONF_TIMERS,
    CONF_TRASH_CALENDAR,
    DOMAIN,
    KEEP_THEME,
    THEMES,
)

_THERMOMETER = EntitySelectorConfig(
    domain="sensor", device_class="temperature", multiple=True
)
# What the notifications need to know; everything else is found automatically.
NOTIFICATIONS = {
    CONF_ALARM: EntitySelectorConfig(domain="alarm_control_panel"),
    CONF_CALENDARS: EntitySelectorConfig(domain="calendar", multiple=True),
    CONF_TRASH_CALENDAR: EntitySelectorConfig(domain="calendar"),
    CONF_TEMPERATURE_SENSORS: _THERMOMETER,
    CONF_COOL_SENSORS: _THERMOMETER,
    CONF_TIMERS: EntitySelectorConfig(domain="timer", multiple=True),
}


def _schema(theme: str, dashboard: bool) -> probatio.Schema:
    return probatio.Schema(
        {
            probatio.Required(CONF_THEME, default=theme): SelectSelector(
                SelectSelectorConfig(
                    options=[KEEP_THEME, *THEMES], translation_key="theme"
                )
            ),
            probatio.Required(CONF_DASHBOARD, default=dashboard): BooleanSelector(),
        }
    )


class GaletsConfigFlow(ConfigFlow, domain=DOMAIN):
    """One step: theme and dashboard."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Ask for the theme and the dashboard."""
        if user_input is not None:
            return self.async_create_entry(title="Galets", data={}, options=user_input)
        return self.async_show_form(step_id="user", data_schema=_schema("galets", True))

    @staticmethod
    @callback
    @override
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlowWithReload:
        """Return the options flow."""
        return GaletsOptionsFlow()


class GaletsOptionsFlow(OptionsFlowWithReload):
    """Change the same choices later."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Show the options."""
        if user_input is not None:
            return self.async_create_entry(data=user_input)
        options = self.config_entry.options
        return self.async_show_form(
            step_id="init",
            data_schema=self.add_suggested_values_to_schema(
                _schema(
                    options.get(CONF_THEME, KEEP_THEME),
                    options.get(CONF_DASHBOARD, True),
                ).extend(
                    {
                        probatio.Optional(key): EntitySelector(config)
                        for key, config in NOTIFICATIONS.items()
                    }
                ),
                options,
            ),
        )
