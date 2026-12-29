"""On for one minute when someone rings: opens the doorbell window of the cards."""

from datetime import datetime
from typing import override

from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import async_call_later

from . import GaletsConfigEntry
from .entity import GaletsEntity
from .notifications import SIGNAL_RING

RING_DURATION = 60


async def async_setup_entry(
    hass: HomeAssistant,
    entry: GaletsConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Add the sensor."""
    async_add_entities([Ringing(entry.entry_id, "ringing")])


class Ringing(GaletsEntity, BinarySensorEntity):
    """Someone is at the door."""

    _attr_entity_category = None
    _attr_is_on = False
    _cancel: CALLBACK_TYPE | None = None

    @override
    async def async_added_to_hass(self) -> None:
        """Listen to the doorbells."""
        self.async_on_remove(
            async_dispatcher_connect(self.hass, SIGNAL_RING, self._ring)
        )
        self.async_on_remove(self._stop)

    @callback
    def _stop(self) -> None:
        if self._cancel:
            self._cancel()
            self._cancel = None

    @callback
    def _ring(self, camera: str | None) -> None:
        self._stop()
        self._attr_extra_state_attributes = {"camera": camera}
        self._cancel = async_call_later(self.hass, RING_DURATION, self._end)
        self._attr_is_on = True
        self.async_write_ha_state()

    @callback
    def _end(self, _now: datetime) -> None:
        self._cancel = None
        self._attr_is_on = False
        self.async_write_ha_state()
