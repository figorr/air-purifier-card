import test from "node:test";
import assert from "node:assert/strict";

import { formatNumber, localeTagFor } from "../src/format.js";

test("localeTagFor follows Home Assistant unless a language is forced", () => {
  assert.equal(localeTagFor("es", "ca-ES", undefined), "ca-ES");
  assert.equal(localeTagFor("es", "ca-ES", "auto"), "ca-ES");
  assert.equal(localeTagFor("es", "en-GB", "es"), "es-ES");
  assert.equal(localeTagFor("en", "es-ES", "en"), "en-GB");
  assert.equal(localeTagFor("ca", "es-ES", "ca"), "ca-ES");
  assert.equal(localeTagFor("fr", "fr-FR", "fr"), "en-GB");
  assert.equal(localeTagFor("es", null, undefined), "es-ES");
  assert.equal(localeTagFor("es", "", "auto"), "es-ES");
});

test("formatNumber formats with fixed decimals and the given locale", () => {
  assert.equal(formatNumber(3.2, "es-ES", 1), "3,2");
  assert.equal(formatNumber(3.2, "en-GB", 1), "3.2");
  assert.equal(formatNumber(12.345, "en-GB", 2), "12.35");
  assert.equal(formatNumber(1234.5, "en-GB", 0), "1,235");
  assert.equal(formatNumber("2.9", "es-ES", 1), "2,9");
  assert.equal(formatNumber("2,9", "en-GB", 1), "2.9");
  assert.equal(formatNumber(0, "en-GB", 1), "0.0");
  assert.equal(formatNumber(-5.25, "en-GB", 2), "-5.25");
});

test("formatNumber returns an em dash for missing or non numeric values", () => {
  assert.equal(formatNumber(null, "es-ES", 1), "—");
  assert.equal(formatNumber(undefined, "es-ES", 1), "—");
  assert.equal(formatNumber("", "es-ES", 1), "—");
  assert.equal(formatNumber("abc", "es-ES", 1), "—");
  assert.equal(formatNumber(Number.NaN, "es-ES", 1), "—");
  assert.equal(formatNumber(Number.POSITIVE_INFINITY, "es-ES", 1), "—");
});

test("formatNumber tolerates negative digits and unknown locales", () => {
  assert.equal(formatNumber(4.6, "en-GB", -2), "5");
  assert.equal(formatNumber(4.6, "xx-invalid", 0), "5");
});
