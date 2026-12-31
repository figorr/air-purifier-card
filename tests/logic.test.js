import test from "node:test";
import assert from "node:assert/strict";

import {
  clamp,
  energyDigits,
  estadoInfo,
  fanGaugeFraction,
  fanSpeedClass,
  fanTone,
  formatMinutes,
  inferOn,
  isAvailable,
  isOn,
  parseOnOff,
  parseTimeMinutes,
  powerDigits,
  precisionFromStep,
  scheduleInfo,
  splitDuration,
  stateTimeMinutes,
  stateTimeSeconds,
  thresholdMeta,
  timeInputValue,
  toNumber,
} from "../src/logic.js";

const state = (value, attributes = {}) => ({ state: value, attributes });
/** Local date at the given time (month is 0-based). */
const at = (hours, minutes = 0, seconds = 0) => new Date(2026, 0, 15, hours, minutes, seconds);

// ---------------------------------------------------------------------------
// Basic helpers
// ---------------------------------------------------------------------------

test("isAvailable rejects missing, unknown and unavailable states", () => {
  assert.equal(isAvailable(state("on")), true);
  assert.equal(isAvailable(state("0")), true);
  assert.equal(isAvailable(state("unknown")), false);
  assert.equal(isAvailable(state("unavailable")), false);
  assert.equal(isAvailable(state("none")), false);
  assert.equal(isAvailable(state("")), false);
  assert.equal(isAvailable(state("  Unknown ")), false);
  assert.equal(isAvailable({ state: 1 }), false);
  assert.equal(isAvailable(null), false);
  assert.equal(isAvailable(undefined), false);
});

test("isOn only accepts the on state", () => {
  assert.equal(isOn(state("on")), true);
  assert.equal(isOn(state("off")), false);
  assert.equal(isOn(state("unavailable")), false);
  assert.equal(isOn(null), false);
});

test("toNumber parses numbers and numeric strings", () => {
  assert.equal(toNumber(3.2), 3.2);
  assert.equal(toNumber("3.2"), 3.2);
  assert.equal(toNumber(" 2,9 "), 2.9);
  assert.equal(toNumber("0"), 0);
  assert.equal(toNumber("-12.5"), -12.5);
  assert.equal(toNumber(""), null);
  assert.equal(toNumber("   "), null);
  assert.equal(toNumber("abc"), null);
  assert.equal(toNumber(null), null);
  assert.equal(toNumber(undefined), null);
  assert.equal(toNumber(Number.NaN), null);
  assert.equal(toNumber(Number.POSITIVE_INFINITY), null);
  assert.equal(toNumber({}), null);
});

test("clamp limits a value to the range", () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-1, 0, 10), 0);
  assert.equal(clamp(11, 0, 10), 10);
});

test("precisionFromStep derives the decimals of a step", () => {
  assert.equal(precisionFromStep(1), 0);
  assert.equal(precisionFromStep(2), 0);
  assert.equal(precisionFromStep(0.1), 1);
  assert.equal(precisionFromStep(0.05), 2);
  assert.equal(precisionFromStep(0.25), 2);
  assert.equal(precisionFromStep(0.001), 3);
  assert.equal(precisionFromStep(1e-7), 7);
  assert.equal(precisionFromStep("0.1"), 1);
  assert.equal(precisionFromStep(0), 0);
  assert.equal(precisionFromStep(-1), 0);
  assert.equal(precisionFromStep(null), 0);
});

// ---------------------------------------------------------------------------
// Purifier status
// ---------------------------------------------------------------------------

test("parseOnOff recognises the usual on/off spellings", () => {
  for (const value of ["on", "ON", " Encendido ", "encendida", "true", "1", "yes", "si", "sí", "activo"]) {
    assert.equal(parseOnOff(value), "on", value);
  }
  for (const value of ["off", "OFF", " apagado ", "apagada", "false", "0", "no", "desactivado"]) {
    assert.equal(parseOnOff(value), "off", value);
  }
  assert.equal(parseOnOff("turbo"), null);
  assert.equal(parseOnOff(""), null);
  assert.equal(parseOnOff(null), null);
  assert.equal(parseOnOff(1), null);
});

test("estadoInfo reads sensor.purificador_estado", () => {
  assert.deepEqual(estadoInfo(state("on")), { status: "on", raw: "on", inferred: false });
  assert.deepEqual(estadoInfo(state("off")), { status: "off", raw: "off", inferred: false });
  assert.deepEqual(estadoInfo(state("Encendido")), { status: "on", raw: "Encendido", inferred: false });
  assert.deepEqual(estadoInfo(state("turbo")), { status: "other", raw: "turbo", inferred: false });
});

test("estadoInfo falls back to the inferred status when the sensor is missing or unknown", () => {
  assert.deepEqual(estadoInfo(null, true), { status: "on", raw: "", inferred: true });
  assert.deepEqual(estadoInfo(state("unknown"), false), { status: "off", raw: "", inferred: true });
  assert.deepEqual(estadoInfo(state("unavailable"), true), { status: "on", raw: "", inferred: true });
  assert.deepEqual(estadoInfo(state("unavailable"), null), {
    status: "unavailable",
    raw: "",
    inferred: false,
  });
  assert.deepEqual(estadoInfo(state("unknown"), null), { status: "unknown", raw: "", inferred: false });
  assert.deepEqual(estadoInfo(null, null), { status: "missing", raw: "", inferred: false });
  // A real state always wins over the inference.
  assert.deepEqual(estadoInfo(state("off"), true), { status: "off", raw: "off", inferred: false });
  assert.deepEqual(estadoInfo(state("on"), false), { status: "on", raw: "on", inferred: false });
});

test("inferOn compares the power draw with the off threshold", () => {
  assert.equal(inferOn({ power: 12.5, threshold: 2.9 }), true);
  assert.equal(inferOn({ power: 2.9, threshold: 2.9 }), false);
  assert.equal(inferOn({ power: 0.4, threshold: 2.9 }), false);
  assert.equal(inferOn({ power: 0, threshold: 0 }), false);
  assert.equal(inferOn({ power: 40, threshold: 2.9, plugOff: true }), false);
  assert.equal(inferOn({ power: 40, threshold: 2.9, plugOff: false }), true);
  assert.equal(inferOn({ power: null, threshold: 2.9 }), null);
  assert.equal(inferOn({ power: 40, threshold: null }), null);
  assert.equal(inferOn({ power: Number.NaN, threshold: 2.9 }), null);
  assert.equal(inferOn(), null);
});

test("fanSpeedClass maps the fan sensor values to an animation speed", () => {
  assert.equal(fanSpeedClass("turbo"), "high");
  assert.equal(fanSpeedClass("Turbo"), "high");
  assert.equal(fanSpeedClass("alto"), "high");
  assert.equal(fanSpeedClass("max"), "high");
  assert.equal(fanSpeedClass("normal"), "medium");
  assert.equal(fanSpeedClass("Medio"), "medium");
  assert.equal(fanSpeedClass("mid"), "medium");
  assert.equal(fanSpeedClass("silencio"), "low");
  assert.equal(fanSpeedClass("Bajo"), "low");
  assert.equal(fanSpeedClass("sleep"), "low");
  assert.equal(fanSpeedClass("off"), "");
  assert.equal(fanSpeedClass("desconocido"), "");
  assert.equal(fanSpeedClass(""), "");
  assert.equal(fanSpeedClass(null), "");
});

test("fanTone colours the gauge ring by fan speed", () => {
  assert.equal(fanTone("turbo"), "red");
  assert.equal(fanTone("Alto"), "red");
  assert.equal(fanTone("normal"), "blue");
  assert.equal(fanTone("Medio"), "blue");
  assert.equal(fanTone("silencio"), "violet");
  assert.equal(fanTone("Bajo"), "violet");
  assert.equal(fanTone("off"), "");
  assert.equal(fanTone("desconocido"), "");
  assert.equal(fanTone(""), "");
  assert.equal(fanTone(null), "");
});

test("fanGaugeFraction fills one third, two thirds or the full ring", () => {
  assert.equal(fanGaugeFraction("silencio"), 1 / 3);
  assert.equal(fanGaugeFraction("normal"), 2 / 3);
  assert.equal(fanGaugeFraction("turbo"), 1);
  // Unknown values while running keep the ring full (cyan fallback in the card).
  assert.equal(fanGaugeFraction("off"), 1);
  assert.equal(fanGaugeFraction("desconocido"), 1);
  assert.equal(fanGaugeFraction(null), 1);
});

// ---------------------------------------------------------------------------
// Time helpers
// ---------------------------------------------------------------------------

test("parseTimeMinutes parses time strings", () => {
  assert.equal(parseTimeMinutes("00:30:00"), 30);
  assert.equal(parseTimeMinutes("01:30"), 90);
  assert.equal(parseTimeMinutes("23:59"), 1439);
  assert.equal(parseTimeMinutes("2024-09-06 23:45:10"), 1425);
  assert.equal(parseTimeMinutes("2024-09-06T07:05:00"), 425);
  assert.equal(parseTimeMinutes("7:05"), 425);
  assert.equal(parseTimeMinutes("24:00"), null);
  assert.equal(parseTimeMinutes("12:60"), null);
  assert.equal(parseTimeMinutes("abc"), null);
  assert.equal(parseTimeMinutes(""), null);
  assert.equal(parseTimeMinutes(null), null);
  assert.equal(parseTimeMinutes(90), null);
});

test("stateTimeMinutes reads the state or the hour/minute attributes", () => {
  assert.equal(stateTimeMinutes(state("00:30:00")), 30);
  assert.equal(stateTimeMinutes(state("01:30:00", { hour: 1, minute: 30 })), 90);
  assert.equal(stateTimeMinutes(state("2026-01-15 22:15:00", { has_date: true, has_time: true })), 1335);
  assert.equal(stateTimeMinutes(state("unavailable", { hour: 1, minute: 30 })), null);
  assert.equal(stateTimeMinutes(state("raro", { hour: 7, minute: 5 })), 425);
  assert.equal(stateTimeMinutes(state("raro", { hour: 24, minute: 0 })), null);
  assert.equal(stateTimeMinutes(state("raro")), null);
  assert.equal(stateTimeMinutes(null), null);
});

test("stateTimeSeconds returns a HH:MM:SS string", () => {
  assert.equal(stateTimeSeconds(state("00:30:00")), "00:30:00");
  assert.equal(stateTimeSeconds(state("1:05:00")), "01:05:00");
  assert.equal(stateTimeSeconds(state("00:30")), "00:30:00");
  assert.equal(stateTimeSeconds(state("raro", { hour: 1, minute: 30 })), "01:30:00");
  assert.equal(stateTimeSeconds(state("unavailable")), null);
  assert.equal(stateTimeSeconds(null), null);
});

test("timeInputValue and formatMinutes produce a 24h HH:MM value", () => {
  assert.equal(timeInputValue(0), "00:00");
  assert.equal(timeInputValue(30), "00:30");
  assert.equal(timeInputValue(90), "01:30");
  assert.equal(timeInputValue(1439), "23:59");
  assert.equal(timeInputValue(1440), "00:00");
  assert.equal(timeInputValue(-30), "23:30");
  assert.equal(timeInputValue(90.4), "01:30");
  assert.equal(timeInputValue(null), "");
  assert.equal(timeInputValue(undefined), "");
  assert.equal(timeInputValue(Number.NaN), "");
  assert.equal(formatMinutes(615), "10:15");
});

test("splitDuration splits minutes into hours and minutes", () => {
  assert.deepEqual(splitDuration(0), { hours: 0, minutes: 0 });
  assert.deepEqual(splitDuration(45), { hours: 0, minutes: 45 });
  assert.deepEqual(splitDuration(60), { hours: 1, minutes: 0 });
  assert.deepEqual(splitDuration(125), { hours: 2, minutes: 5 });
  assert.deepEqual(splitDuration(1440), { hours: 24, minutes: 0 });
  assert.deepEqual(splitDuration(-10), { hours: 0, minutes: 0 });
  assert.deepEqual(splitDuration(59.6), { hours: 1, minutes: 0 });
});

// ---------------------------------------------------------------------------
// Schedule
// ---------------------------------------------------------------------------

test("scheduleInfo: same-day window before, inside and after", () => {
  const window = { auto: true, on: 8 * 60, off: 17 * 60 };

  const before = scheduleInfo({ ...window, now: at(7, 0) });
  assert.equal(before.valid, true);
  assert.equal(before.overnight, false);
  assert.equal(before.active, false);
  assert.equal(before.durationMinutes, 540);
  assert.deepEqual(before.segments, [{ start: 480, end: 1020 }]);
  assert.deepEqual(before.next, { type: "on", at: 480, minutesUntil: 60 });
  assert.equal(before.nowMinutes, 420);
  assert.equal(before.nowSeconds, 420 * 60);

  const inside = scheduleInfo({ ...window, now: at(10, 0) });
  assert.equal(inside.active, true);
  assert.deepEqual(inside.next, { type: "off", at: 1020, minutesUntil: 420 });

  const after = scheduleInfo({ ...window, now: at(23, 0) });
  assert.equal(after.active, false);
  assert.deepEqual(after.next, { type: "on", at: 480, minutesUntil: 540 });
});

test("scheduleInfo: same-day window boundaries", () => {
  const window = { auto: true, on: 8 * 60, off: 17 * 60 };
  const start = scheduleInfo({ ...window, now: at(8, 0) });
  assert.equal(start.active, true);
  assert.deepEqual(start.next, { type: "off", at: 1020, minutesUntil: 540 });

  const end = scheduleInfo({ ...window, now: at(17, 0) });
  assert.equal(end.active, false);
  assert.deepEqual(end.next, { type: "on", at: 480, minutesUntil: 900 });
});

test("scheduleInfo: overnight window (on > off) wraps midnight", () => {
  const window = { auto: true, on: 22 * 60, off: 6 * 60 };

  const late = scheduleInfo({ ...window, now: at(23, 0) });
  assert.equal(late.valid, true);
  assert.equal(late.overnight, true);
  assert.equal(late.active, true);
  assert.equal(late.durationMinutes, 480);
  assert.deepEqual(late.segments, [
    { start: 1320, end: 1440 },
    { start: 0, end: 360 },
  ]);
  assert.deepEqual(late.next, { type: "off", at: 360, minutesUntil: 420 });

  const early = scheduleInfo({ ...window, now: at(2, 0) });
  assert.equal(early.active, true);
  assert.deepEqual(early.next, { type: "off", at: 360, minutesUntil: 240 });

  const end = scheduleInfo({ ...window, now: at(6, 0) });
  assert.equal(end.active, false);
  assert.deepEqual(end.next, { type: "on", at: 1320, minutesUntil: 960 });

  const noon = scheduleInfo({ ...window, now: at(12, 0) });
  assert.equal(noon.active, false);
  assert.deepEqual(noon.next, { type: "on", at: 1320, minutesUntil: 600 });

  const start = scheduleInfo({ ...window, now: at(22, 0) });
  assert.equal(start.active, true);
  assert.deepEqual(start.next, { type: "off", at: 360, minutesUntil: 480 });
});

test("scheduleInfo: equal or missing times are invalid", () => {
  for (const times of [
    { on: 600, off: 600 },
    { on: 0, off: 0 },
    { on: null, off: 600 },
    { on: 600, off: null },
    { on: null, off: null },
  ]) {
    const info = scheduleInfo({ auto: true, ...times, now: at(12, 0) });
    assert.equal(info.valid, false, JSON.stringify(times));
    assert.equal(info.active, false);
    assert.equal(info.overnight, false);
    assert.equal(info.durationMinutes, 0);
    assert.deepEqual(info.segments, []);
    assert.equal(info.next, null);
    assert.equal(info.hasTimes, times.on !== null && times.off !== null);
  }
});

test("scheduleInfo: auto flag and seconds are reported", () => {
  const off = scheduleInfo({ auto: false, on: 60, off: 120, now: at(1, 30, 45) });
  assert.equal(off.auto, false);
  assert.equal(off.active, true);
  assert.equal(off.nowMinutes, 90);
  assert.equal(off.nowSeconds, 90 * 60 + 45);
  assert.deepEqual(off.next, { type: "off", at: 120, minutesUntil: 30 });

  const date = scheduleInfo({ on: 60, off: 120, now: at(0, 0) });
  assert.equal(date.auto, false);
  assert.equal(date.nowMinutes, 0);
});

// ---------------------------------------------------------------------------
// Threshold slider
// ---------------------------------------------------------------------------

test("thresholdMeta reads range metadata from Home Assistant", () => {
  const st = state("2.9", { min: 0, max: 3, step: 0.1, unit_of_measurement: "W" });
  const meta = thresholdMeta(st);
  assert.deepEqual(meta, {
    min: 0,
    max: 3,
    step: 0.1,
    value: 2.9,
    pct: (2.9 / 3) * 100,
    digits: 1,
    available: true,
    unit: "W",
  });
});

test("thresholdMeta supports a pending override and clamps it", () => {
  const st = state("1", { min: 0, max: 10, step: 0.5, unit_of_measurement: "W" });
  assert.equal(thresholdMeta(st, undefined, 4).value, 4);
  assert.equal(thresholdMeta(st, undefined, 4).pct, 40);
  assert.equal(thresholdMeta(st, undefined, 99).value, 10);
  assert.equal(thresholdMeta(st, undefined, 99).pct, 100);
  assert.equal(thresholdMeta(st, undefined, -5).value, 0);
  assert.equal(thresholdMeta(st, undefined, -5).pct, 0);
  // A numeric override makes the slider usable even without a state.
  const pendingOnly = thresholdMeta(state("unavailable", { min: 0, max: 3, step: 0.1 }), undefined, 1.5);
  assert.equal(pendingOnly.available, true);
  assert.equal(pendingOnly.value, 1.5);
});

test("thresholdMeta falls back to the default range when attributes are missing", () => {
  const meta = thresholdMeta(state("unknown"));
  assert.equal(meta.available, false);
  assert.equal(meta.min, 0);
  assert.equal(meta.max, 3);
  assert.equal(meta.step, 0.1);
  assert.equal(meta.value, 0);
  assert.equal(meta.pct, 0);
  assert.equal(meta.digits, 1);
  assert.equal(meta.unit, "W");
});

test("thresholdMeta repairs inconsistent attributes", () => {
  const meta = thresholdMeta(state("5", { min: 2, max: 2, step: 0, unit_of_measurement: "  " }));
  assert.equal(meta.min, 2);
  assert.equal(meta.max, 5);
  assert.equal(meta.step, 0.1);
  assert.equal(meta.value, 5);
  assert.equal(meta.pct, 100);
  assert.equal(meta.unit, "W");
});

test("powerDigits and energyDigits pick sensible decimals", () => {
  assert.equal(powerDigits(0), 1);
  assert.equal(powerDigits(3.2), 1);
  assert.equal(powerDigits(99.9), 1);
  assert.equal(powerDigits(100), 0);
  assert.equal(powerDigits(1234), 0);
  assert.equal(powerDigits(-5), 1);
  assert.equal(energyDigits(), 2);
});
