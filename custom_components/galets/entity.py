"""Shared base for the Galets settings."""

from homeassistant.const import EntityCategory
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity import Entity

from .const import DOMAIN


class GaletsEntity(Entity):
    """A setting read by the cards and usable in automations."""

    _attr_has_entity_name = True
    _attr_should_poll = False
    _attr_entity_category: EntityCategory | None = EntityCategory.CONFIG

    def __init__(self, entry_id: str, key: str) -> None:
        """Set the identity."""
        self._attr_translation_key = key
        self._attr_unique_id = f"{entry_id}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry_id)},
            name="Galets",
            entry_type=DeviceEntryType.SERVICE,
        )
