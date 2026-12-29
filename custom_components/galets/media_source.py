"""The backgrounds of Galets, among the media: usable on any dashboard."""

from typing import override

from homeassistant.components.media_player import BrowseError, MediaClass
from homeassistant.components.media_source import (
    BrowseMediaSource,
    MediaSource,
    MediaSourceItem,
    PlayMedia,
    Unresolvable,
)
from homeassistant.core import HomeAssistant

from . import background_url
from .const import BACKGROUNDS, DOMAIN

SVG = "image/svg+xml"


class GaletsMediaSource(MediaSource):
    """Images served with the cards."""

    name = "Galets"

    def __init__(self, hass: HomeAssistant) -> None:
        """Keep Home Assistant."""
        super().__init__(DOMAIN)
        self.hass = hass

    @override
    async def async_resolve_media(self, item: MediaSourceItem) -> PlayMedia:
        """Return the address of a background."""
        if item.identifier not in BACKGROUNDS:
            raise Unresolvable("Unknown background")
        return PlayMedia(background_url(self.hass, item.identifier), SVG)

    @override
    async def async_browse_media(self, item: MediaSourceItem) -> BrowseMediaSource:
        """List the backgrounds."""
        if item.identifier:
            raise BrowseError("Unknown item")
        language = "fr" if self.hass.config.language.startswith("fr") else "en"
        return BrowseMediaSource(
            domain=DOMAIN,
            identifier=None,
            media_class=MediaClass.APP,
            media_content_type="",
            title=self.name,
            can_play=False,
            can_expand=True,
            children_media_class=MediaClass.IMAGE,
            children=[
                BrowseMediaSource(
                    domain=DOMAIN,
                    identifier=key,
                    media_class=MediaClass.IMAGE,
                    media_content_type=SVG,
                    title=names[language],
                    can_play=True,
                    can_expand=False,
                    thumbnail=background_url(self.hass, key),
                )
                for key, names in BACKGROUNDS.items()
            ],
        )


async def async_get_media_source(hass: HomeAssistant) -> GaletsMediaSource:
    """Return the media source."""
    return GaletsMediaSource(hass)
