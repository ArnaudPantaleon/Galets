"""Seasonal effects switch."""

from typing import Any, override

from homeassistant.components.switch import SwitchEntity
from homeassistant.const import STATE_OFF
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.restore_state import RestoreEntity

from . import GaletsConfigEntry
from .entity import GaletsEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: GaletsConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the switch."""
    async_add_entities([SeasonalEffects(entry.entry_id, "seasonal_effects")])


class SeasonalEffects(GaletsEntity, SwitchEntity, RestoreEntity):
    """Snow, petals, dandelions and leaves on the cards."""

    _attr_is_on = True

    @override
    async def async_added_to_hass(self) -> None:
        """Restore the last state."""
        await super().async_added_to_hass()
        if last := await self.async_get_last_state():
            self._attr_is_on = last.state != STATE_OFF

    @override
    async def async_turn_on(self, **kwargs: Any) -> None:
        """Show the effects."""
        self._attr_is_on = True
        self.async_write_ha_state()

    @override
    async def async_turn_off(self, **kwargs: Any) -> None:
        """Hide the effects."""
        self._attr_is_on = False
        self.async_write_ha_state()
