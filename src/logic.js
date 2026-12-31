/**
 * Pure helpers for the Air Purifier Card (no DOM, no Home Assistant imports so
 * they can be unit tested directly with node:test).
 */

export const UNAVAILABLE_STATES = new Set(["unknown", "unavailable", "none", ""]);

/** Whether a Home Assistant state object exists and has a usable value. */
export function isAvailable(state) {
  if (!state || typeof state.state !== "string") return false;
  return !UNAVAILABLE_STATES.has(state.state.trim().toLowerCase());
}

/** Whether a switch / input_boolean state is on. */
export function isOn(state) {
  return state?.state === "on";
}

/** Parse a number from a HA state; null when it is not numeric. */
export function toNumber(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const text = String(value).trim().replace(",", ".");
  if (!text) return null;
  const num = Number(text);
  return Number.isFinite(num) ? num : null;
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/** Number of decimals needed to represent `step` (0.1 -> 1, 0.05 -> 2, 1 -> 0). */
export function precisionFromStep(step) {
  const num = toNumber(step);
  if (num === null || num <= 0) return 0;
  if (Number.isInteger(num)) return 0;
  const text = num.toString().toLowerCase();
  if (text.includes("e-")) {
    const [base, exp] = text.split("e-");
    const baseDigits = (base.split(".")[1] || "").length;
    return baseDigits + Number(exp);
  }
  return (text.split(".")[1] || "").length;
}

/**
 * Interpret a purifier status text. Returns "on", "off" or null when the text
 * is not a recognised power state.
 */
export function parseOnOff(value) {
  if (typeof value !== "string") return null;
  const raw = value.trim().toLowerCase();
  if (!raw) return null;
  if (["on", "encendido", "encendida", "true", "1", "yes", "si", "sí", "activo"].includes(raw)) {
    return "on";
  }
  if (["off", "apagado", "apagada", "false", "0", "no", "desactivado"].includes(raw)) {
    return "off";
  }
  return null;
}

/**
 * Purifier status from `sensor.purificador_estado`.
 * When that sensor is missing/unknown/unavailable, falls back to the value
 * inferred from the plug power and the "consumo apagado" threshold.
 */
export function estadoInfo(state, inferredOn = null) {
  if (isAvailable(state)) {
    const raw = String(state.state).trim();
    const parsed = parseOnOff(raw);
    if (parsed) return { status: parsed, raw, inferred: false };
    return { status: "other", raw, inferred: false };
  }
  if (typeof inferredOn === "boolean") {
    return { status: inferredOn ? "on" : "off", raw: "", inferred: true };
  }
  if (!state) return { status: "missing", raw: "", inferred: false };
  return {
    status: state.state === "unknown" ? "unknown" : "unavailable",
    raw: "",
    inferred: false,
  };
}

/**
 * Infer whether the purifier is running from the plug measurements: it is on
 * when it draws more than the configured "consumo apagado" threshold.
 * An off plug always means the purifier is off.
 */
export function inferOn({ power = null, threshold = null, plugOff = false } = {}) {
  if (plugOff === true) return false;
  if (power === null || power === undefined || !Number.isFinite(power)) return null;
  if (threshold === null || threshold === undefined || !Number.isFinite(threshold)) return null;
  return power > threshold;
}

/** Rough fan speed bucket used to animate the fan icon and style the gauge ring. */
export function fanSpeedClass(value) {
  if (typeof value !== "string") return "";
  const raw = value.trim().toLowerCase();
  if (!raw) return "";
  if (/(baj|low|silent|silen|night|noche|min|sleep|\b1\b)/.test(raw)) return "low";
  if (/(med|mid|normal|standard|est[aá]ndar|\b2\b)/.test(raw)) return "medium";
  if (/(alt|high|max|turbo|fuerte|boost|\b3\b|\b4\b)/.test(raw)) return "high";
  return "";
}

/**
 * Colour tone for the gauge ring from the fan speed:
 * turbo → red, normal → blue, silencio → violet ("" when unknown/off).
 */
export function fanTone(value) {
  const speed = fanSpeedClass(value);
  if (speed === "high") return "red";
  if (speed === "medium") return "blue";
  if (speed === "low") return "violet";
  return "";
}

/**
 * Fraction of the gauge ring filled for a fan speed: silencio 1/3, normal 2/3,
 * turbo (or unknown while running) the full ring.
 */
export function fanGaugeFraction(value) {
  const speed = fanSpeedClass(value);
  if (speed === "low") return 1 / 3;
  if (speed === "medium") return 2 / 3;
  return 1;
}

// ---------------------------------------------------------------------------
// Time helpers (minutes since midnight)
// ---------------------------------------------------------------------------

/** Parse "HH:MM", "HH:MM:SS" or "YYYY-MM-DD HH:MM:SS" into minutes since midnight. */
export function parseTimeMinutes(value) {
  if (typeof value !== "string") return null;
  const match = value.trim().match(/(?:^|[ T])(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/** Minutes since midnight for an input_datetime entity (null when unavailable). */
export function stateTimeMinutes(state) {
  if (!isAvailable(state)) return null;
  const fromState = parseTimeMinutes(state.state);
  if (fromState !== null) return fromState;
  const attrs = state.attributes || {};
  const hour = toNumber(attrs.hour);
  const minute = toNumber(attrs.minute);
  if (hour !== null && minute !== null && hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
    return Math.floor(hour) * 60 + Math.floor(minute);
  }
  return null;
}

/** "HH:MM:SS" for an input_datetime entity (null when unavailable). */
export function stateTimeSeconds(state) {
  if (!isAvailable(state)) return null;
  const match = String(state.state).trim().match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (match) {
    return `${match[1].padStart(2, "0")}:${match[2]}:${(match[3] || "00").padStart(2, "0")}`;
  }
  const minutes = stateTimeMinutes(state);
  if (minutes === null) return null;
  return `${timeInputValue(minutes)}:00`;
}

/** Value for an <input type="time"> ("HH:MM", 24h). */
export function timeInputValue(minutes) {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) return "";
  const normalized = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** "HH:MM" label from minutes since midnight. */
export function formatMinutes(minutes) {
  return timeInputValue(minutes);
}

/** Split a duration in minutes into hours and remaining minutes. */
export function splitDuration(totalMinutes) {
  const safe = Math.max(0, Math.round(totalMinutes));
  return { hours: Math.floor(safe / 60), minutes: safe % 60 };
}

// ---------------------------------------------------------------------------
// Schedule
// ---------------------------------------------------------------------------

/**
 * Describe the on/off schedule relative to `now`.
 *
 * - `on` / `off`: minutes since midnight (or null when not configured).
 * - A window with `on < off` happens the same day; `on > off` crosses midnight.
 * - `on === off` is treated as an invalid window.
 */
export function scheduleInfo({ auto = false, on = null, off = null, now = Date.now() } = {}) {
  const date = now instanceof Date ? now : new Date(now);
  const nowSeconds = date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
  const nowMinutes = Math.floor(nowSeconds / 60);

  const hasTimes = on !== null && off !== null;
  const valid = hasTimes && on !== off;
  const overnight = valid && off < on;
  const durationMinutes = valid ? (off - on + 1440) % 1440 : 0;

  let segments = [];
  if (valid) {
    segments = overnight
      ? [
          { start: on, end: 1440 },
          { start: 0, end: off },
        ]
      : [{ start: on, end: off }];
  }

  const active = valid
    ? overnight
      ? nowMinutes >= on || nowMinutes < off
      : nowMinutes >= on && nowMinutes < off
    : false;

  let next = null;
  if (valid) {
    let type;
    let at;
    if (on < off) {
      if (nowMinutes < on) {
        type = "on";
        at = on;
      } else if (nowMinutes < off) {
        type = "off";
        at = off;
      } else {
        type = "on";
        at = on;
      }
    } else if (nowMinutes < off) {
      type = "off";
      at = off;
    } else if (nowMinutes < on) {
      type = "on";
      at = on;
    } else {
      type = "off";
      at = off;
    }
    let minutesUntil = at - nowMinutes;
    if (minutesUntil <= 0) minutesUntil += 1440;
    next = { type, at, minutesUntil };
  }

  return {
    auto: Boolean(auto),
    on,
    off,
    hasTimes,
    valid,
    overnight,
    active,
    durationMinutes,
    segments,
    next,
    nowMinutes,
    nowSeconds,
  };
}

// ---------------------------------------------------------------------------
// "Consumo apagado" threshold slider
// ---------------------------------------------------------------------------

/**
 * Range metadata for an input_number entity, reading min/max/step/unit from
 * Home Assistant and falling back to the reference installation values.
 */
export function thresholdMeta(
  state,
  fallback = { min: 0, max: 3, step: 0.1, unit: "W" },
  override = null,
) {
  const attrs = state?.attributes || {};
  const min = toNumber(attrs.min) ?? fallback.min;
  const maxAttr = toNumber(attrs.max) ?? fallback.max;
  const max = maxAttr > min ? maxAttr : min + (fallback.max - fallback.min);
  const stepAttr = toNumber(attrs.step);
  const step = stepAttr !== null && stepAttr > 0 ? stepAttr : fallback.step;
  const stateValue = isAvailable(state) ? toNumber(state.state) : null;
  const overrideValue = typeof override === "number" && Number.isFinite(override) ? override : null;
  const available = stateValue !== null || overrideValue !== null;
  const rawValue = overrideValue !== null ? overrideValue : stateValue ?? min;
  const value = clamp(rawValue, min, max);
  const pct = max > min ? clamp(((value - min) / (max - min)) * 100, 0, 100) : 0;
  const digits = precisionFromStep(step);
  const unit =
    typeof attrs.unit_of_measurement === "string" && attrs.unit_of_measurement.trim()
      ? attrs.unit_of_measurement.trim()
      : fallback.unit;
  return { min, max, step, value, pct, digits, available, unit };
}

/** Decimals used to show instantaneous power: one decimal below 100 W. */
export function powerDigits(value) {
  return Math.abs(value) < 100 ? 1 : 0;
}

/** Decimals used to show accumulated energy (kWh). */
export function energyDigits() {
  return 2;
}
