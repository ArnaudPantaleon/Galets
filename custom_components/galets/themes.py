"""Install the Galets themes in the standard themes folder."""

import logging
from pathlib import Path

import probatio
from homeassistant.components.frontend import DOMAIN as FRONTEND_DOMAIN
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import issue_registry as ir

from .const import DOMAIN, THEME_FILE

_LOGGER = logging.getLogger(__name__)

ISSUE_THEMES = "themes_not_loaded"


def _write(target: Path) -> bool:
    """Copy the bundled themes; return True when the file changed."""
    content = Path(__file__).with_name("themes.yaml").read_text(encoding="utf-8")
    if target.is_file() and target.read_text(encoding="utf-8") == content:
        return False
    target.parent.mkdir(exist_ok=True)
    target.write_text(content, encoding="utf-8")
    return True


async def _async_reload(hass: HomeAssistant) -> None:
    await hass.services.async_call(FRONTEND_DOMAIN, "reload_themes", blocking=True)


async def async_install_themes(hass: HomeAssistant) -> None:
    """Write the theme file when it is new or outdated, then reload the themes."""
    target = Path(hass.config.path(THEME_FILE))
    try:
        if await hass.async_add_executor_job(_write, target):
            await _async_reload(hass)
    except (OSError, HomeAssistantError) as err:
        _LOGGER.warning("Could not install the Galets themes: %s", err)


async def async_set_default_theme(hass: HomeAssistant, name: str) -> bool:
    """Make a theme the default; raise a repair issue if themes are not loaded."""
    try:
        await hass.services.async_call(
            FRONTEND_DOMAIN, "set_theme", {"name": name}, blocking=True
        )
    except (HomeAssistantError, probatio.Invalid) as err:
        _LOGGER.debug("Theme %s is not available: %s", name, err)
        ir.async_create_issue(
            hass,
            DOMAIN,
            ISSUE_THEMES,
            is_fixable=False,
            severity=ir.IssueSeverity.WARNING,
            translation_key=ISSUE_THEMES,
        )
        return False
    ir.async_delete_issue(hass, DOMAIN, ISSUE_THEMES)
    return True


async def async_remove_themes(hass: HomeAssistant) -> None:
    """Delete our own theme file only."""
    target = Path(hass.config.path(THEME_FILE))
    try:
        await hass.async_add_executor_job(lambda: target.unlink(missing_ok=True))
        await _async_reload(hass)
    except (OSError, HomeAssistantError) as err:
        _LOGGER.warning("Could not remove the Galets themes: %s", err)
    ir.async_delete_issue(hass, DOMAIN, ISSUE_THEMES)
