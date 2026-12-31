/**
 * Default entities for the reference Home Assistant installation.
 * Every ID can be overridden from the card config under `entities:`.
 * An empty override falls back to the default.
 */
export const DEFAULT_ENTITIES = {
  // Purifier (status sensors + SwitchBot Bot that presses the physical button)
  estado: "sensor.purificador_estado",
  ventilador: "sensor.purificador_ventilador",
  boton: "switch.purificador",

  // Smart plug (Shelly Plug S): switch, threshold, power and energy
  enchufe: "switch.rowenta",
  consumo_apagado: "input_number.purificador_consumo_apagado",
  potencia: "sensor.rowenta_power",
  energia: "sensor.rowenta_energy",

  // Node-RED schedule helpers
  auto: "input_boolean.purificador",
  hora_on: "input_datetime.purificador_on",
  hora_off: "input_datetime.purificador_off",
};

/** Entity pickers shown in the visual editor, grouped in collapsible sections. */
export const ENTITY_GROUPS = [
  {
    key: "purifier",
    labelKey: "editor_group_purifier",
    icon: "mdi:air-purifier",
    entities: ["estado", "ventilador", "boton"],
  },
  {
    key: "plug",
    labelKey: "editor_group_plug",
    icon: "mdi:power-plug",
    entities: ["enchufe", "consumo_apagado", "potencia", "energia"],
  },
  {
    key: "schedule",
    labelKey: "editor_group_schedule",
    icon: "mdi:calendar-clock",
    entities: ["auto", "hora_on", "hora_off"],
  },
];

/** Default entity ID for `key`, or "" when the key is unknown. */
export function defaultEntity(key) {
  return Object.prototype.hasOwnProperty.call(DEFAULT_ENTITIES, key) ? DEFAULT_ENTITIES[key] : "";
}

/** Domain of the default entity for `key` (sensor, switch, input_number, ...). */
export function defaultDomain(key) {
  return defaultEntity(key).split(".")[0] || "";
}

/**
 * Effective entity map: defaults plus any non-empty `entities:` overrides.
 * Unknown keys are ignored.
 */
export function resolveEntities(config) {
  const overrides =
    config && typeof config.entities === "object" && config.entities !== null
      ? config.entities
      : {};
  const resolved = {};
  for (const key of Object.keys(DEFAULT_ENTITIES)) {
    const value = overrides[key];
    resolved[key] = typeof value === "string" && value.trim() ? value.trim() : DEFAULT_ENTITIES[key];
  }
  return resolved;
}

/** How many of the effective entities currently exist in `hass.states`. */
export function countDetectedEntities(hass, config) {
  const states = hass?.states || {};
  const ids = resolveEntities(config);
  let found = 0;
  for (const id of Object.values(ids)) {
    if (states[id]) found += 1;
  }
  return { found, total: Object.keys(ids).length };
}
