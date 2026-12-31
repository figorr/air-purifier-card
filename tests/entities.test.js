import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_ENTITIES,
  ENTITY_GROUPS,
  countDetectedEntities,
  defaultDomain,
  defaultEntity,
  resolveEntities,
} from "../src/entities.js";

test("default entities match the reference Home Assistant installation", () => {
  assert.deepEqual(DEFAULT_ENTITIES, {
    estado: "sensor.purificador_estado",
    ventilador: "sensor.purificador_ventilador",
    boton: "switch.purificador",
    enchufe: "switch.rowenta",
    consumo_apagado: "input_number.purificador_consumo_apagado",
    potencia: "sensor.rowenta_power",
    energia: "sensor.rowenta_energy",
    auto: "input_boolean.purificador",
    hora_on: "input_datetime.purificador_on",
    hora_off: "input_datetime.purificador_off",
  });
});

test("defaultEntity and defaultDomain expose the default mapping", () => {
  assert.equal(defaultEntity("estado"), "sensor.purificador_estado");
  assert.equal(defaultEntity("enchufe"), "switch.rowenta");
  assert.equal(defaultEntity("nope"), "");
  assert.equal(defaultEntity("toString"), "");
  assert.equal(defaultDomain("consumo_apagado"), "input_number");
  assert.equal(defaultDomain("auto"), "input_boolean");
  assert.equal(defaultDomain("nope"), "");
});

test("resolveEntities returns the defaults when there is no config", () => {
  assert.deepEqual(resolveEntities(undefined), DEFAULT_ENTITIES);
  assert.deepEqual(resolveEntities(null), DEFAULT_ENTITIES);
  assert.deepEqual(resolveEntities({}), DEFAULT_ENTITIES);
  assert.deepEqual(resolveEntities({ entities: null }), DEFAULT_ENTITIES);
  assert.deepEqual(resolveEntities({ entities: [] }), DEFAULT_ENTITIES);
});

test("resolveEntities applies non-empty overrides and ignores the rest", () => {
  const resolved = resolveEntities({
    entities: {
      estado: "  sensor.otro_estado  ",
      enchufe: "switch.otro_enchufe",
      potencia: "",
      energia: "   ",
      desconocida: "sensor.x",
      auto: 42,
    },
  });
  assert.equal(resolved.estado, "sensor.otro_estado");
  assert.equal(resolved.enchufe, "switch.otro_enchufe");
  assert.equal(resolved.potencia, DEFAULT_ENTITIES.potencia);
  assert.equal(resolved.energia, DEFAULT_ENTITIES.energia);
  assert.equal(resolved.auto, DEFAULT_ENTITIES.auto);
  assert.equal("desconocida" in resolved, false);
  assert.deepEqual(Object.keys(resolved).sort(), Object.keys(DEFAULT_ENTITIES).sort());
});

test("resolveEntities does not mutate the defaults", () => {
  resolveEntities({ entities: { estado: "sensor.cambiado" } });
  assert.equal(DEFAULT_ENTITIES.estado, "sensor.purificador_estado");
});

test("entity groups cover every default entity exactly once", () => {
  const grouped = ENTITY_GROUPS.flatMap((group) => group.entities);
  assert.deepEqual(grouped.slice().sort(), Object.keys(DEFAULT_ENTITIES).sort());
  for (const group of ENTITY_GROUPS) {
    assert.ok(group.key && group.labelKey && group.icon);
    assert.ok(group.entities.length > 0);
  }
});

test("countDetectedEntities counts the effective entities present in hass", () => {
  const states = {
    [DEFAULT_ENTITIES.estado]: { state: "on" },
    [DEFAULT_ENTITIES.enchufe]: { state: "on" },
    [DEFAULT_ENTITIES.auto]: { state: "off" },
    "sensor.otro_estado": { state: "off" },
  };
  assert.deepEqual(countDetectedEntities({ states }, {}), { found: 3, total: 10 });
  assert.deepEqual(
    countDetectedEntities({ states }, { entities: { estado: "sensor.otro_estado" } }),
    { found: 3, total: 10 },
  );
  assert.deepEqual(
    countDetectedEntities({ states }, { entities: { estado: "sensor.otro_estado", enchufe: "switch.nuevo" } }),
    { found: 2, total: 10 },
  );
  assert.deepEqual(countDetectedEntities(null, {}), { found: 0, total: 10 });
  assert.deepEqual(countDetectedEntities({}, {}), { found: 0, total: 10 });
});
