export const CARD_TAG = "air-purifier-card";
export const EDITOR_TAG = "air-purifier-card-editor";
export const CARD_NAME = "Air Purifier Card";
export const CARD_VERSION = "1.0.0";
export const CARD_DESCRIPTION =
  "Control your Rowenta air purifier through a Shelly Plug S and SwitchBot Bot, with schedules and energy usage";
export const DOCUMENTATION_URL = "https://github.com/figorr/air-purifier-card";

export const GAUGE_RADIUS = 54;
export const GAUGE_CIRCUMFERENCE = 2 * Math.PI * GAUGE_RADIUS;

export const PENDING_TIMEOUT_MS = 8000;
export const ERROR_TIMEOUT_MS = 9000;
export const TICK_MS = 30000;
/** How long the SwitchBot button shows the "pressed" confirmation. */
export const BOTON_FLASH_MS = 1300;

/** Collapsible sections, in display order. */
export const SECTION_KEYS = ["purifier", "plug", "schedule"];
/** Prefix of the user-data / localStorage key that stores the open/closed state. */
export const SECTIONS_STORAGE_PREFIX = "air-purifier-card-sections";

/** Fallback range for the "consumo apagado" threshold when HA does not expose min/max/step. */
export const THRESHOLD_FALLBACK = { min: 0, max: 3, step: 0.1, unit: "W" };
