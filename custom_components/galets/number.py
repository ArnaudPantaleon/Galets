"""Low battery threshold: one value for the cards and the automations."""

from typing import override

from homeassistant.components.number import NumberMode, RestoreNumber
from homeassistant.const import PERCENTAGE
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import GaletsConfigEntry
from .const import DEFAULT_BATTERY_THRESHOLD
from .entity import GaletsEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: GaletsConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the threshold."""
    async_add_entities([BatteryThreshold(entry.entry_id, "battery_threshold")])


class BatteryThreshold(GaletsEntity, RestoreNumber):
    """Threshold at or under which a battery is reported."""

    _attr_native_min_value = 1
    _attr_native_max_value = 100
    _attr_native_step = 1
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_mode = NumberMode.BOX
    _attr_native_value: float = DEFAULT_BATTERY_THRESHOLD

    @override
    async def async_added_to_hass(self) -> None:
        """Restore the last value."""
        await super().async_added_to_hass()
        last = await self.async_get_last_number_data()
        if last and last.native_value is not None:
            self._attr_native_value = last.native_value

    @override
    async def async_set_native_value(self, value: float) -> None:
        """Change the value."""
        self._attr_native_value = value
        self.async_write_ha_state()
