"""Constants for Galets."""

from typing import Final

DOMAIN: Final = "galets"

CONF_THEME: Final = "theme"
CONF_DASHBOARD: Final = "dashboard"
CONF_ALARM: Final = "alarm"
CONF_CALENDARS: Final = "calendars"
CONF_TRASH_CALENDAR: Final = "trash_calendar"
CONF_TEMPERATURE_SENSORS: Final = "temperature_sensors"
CONF_COOL_SENSORS: Final = "cool_sensors"
CONF_TIMERS: Final = "timers"
CONF_APPLIED_THEME: Final = "applied_theme"

KEEP_THEME: Final = "keep"
THEMES: Final = {
    "galets": "Galets",
    "ocean": "Galets Océan",
    "ambre": "Galets Ambre",
    "prune": "Galets Prune",
    "tourmaline": "Galets Tourmaline",
}

DASHBOARD_URL: Final = "galets-maison"
DEFAULT_BATTERY_THRESHOLD: Final = 15
COLD_LIMIT: Final = 16
COOL_LIMIT: Final = 10
THEME_FILE: Final = "themes/galets_integration.yaml"

# Animated backgrounds shipped with the cards (www/fonds). Each person picks one.
BACKGROUNDS: Final = {
    "pierres": {"fr": "Pierres reliées", "en": "Linked stones"},
    "halos": {"fr": "Halos de couleur", "en": "Colour halos"},
}
