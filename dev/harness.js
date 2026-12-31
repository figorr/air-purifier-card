/* Dev preview harness: mocks the pieces of Home Assistant the card touches. */

import { DEFAULT_ENTITIES as IDS } from "../src/entities.js";

const params = new URLSearchParams(location.search);
const scenarioName = params.get("scenario") || "normal";
const lang = params.get("lang") || "es";
const theme = params.get("theme") || "light";
const view = params.get("view") || "card";
const failCalls = params.get("fail") === "1";
const previewWidth = params.get("w");
const viewPath = params.get("view_path");
const storageKey = params.get("storage_key") || "";
const SECTION_KEYS = ["purifier", "plug", "schedule"];
const collapsed = (params.get("collapsed") || "")
  .split(",")
  .filter((key) => SECTION_KEYS.includes(key));
const hidden = (params.get("hide") || "")
  .split(",")
  .filter((key) => SECTION_KEYS.includes(key));
if (previewWidth) document.documentElement.style.setProperty("--preview-width", `${previewWidth}px`);
document.body.className = `theme-${theme}`;

// --- ha-icon stub (MDI SVG paths from dev/icons.json) ----------------------

const MDI = await (await fetch("./icons.json")).json();

class MockHaIcon extends HTMLElement {
  static get observedAttributes() {
    return ["icon"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this._render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this._render();
  }

  _render() {
    const icon = this.getAttribute("icon") || "";
    const name = icon.startsWith("mdi:") ? icon.slice(4) : icon;
    const path = MDI[name];
    const style = `<style>:host{display:inline-flex;flex:none;align-items:center;justify-content:center;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px)}svg{display:block;width:100%;height:100%;fill:currentColor}</style>`;
    this.shadowRoot.innerHTML = path
      ? `${style}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"></path></svg>`
      : style;
  }
}
customElements.define("ha-icon", MockHaIcon);

// --- ha-form stub (just enough to sanity check the visual editor) ----------

class MockHaForm extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._schema = [];
    this._data = {};
    this._hass = null;
  }

  get hass() {
    return this._hass;
  }

  set hass(v) {
    this._hass = v;
  }

  get schema() {
    return this._schema;
  }

  set schema(v) {
    this._schema = v || [];
    this._render();
  }

  get data() {
    return this._data;
  }

  set data(v) {
    const next = { ...(v || {}) };
    if (JSON.stringify(next) === JSON.stringify(this._data)) return;
    this._data = next;
    this._render();
  }

  _safe(text) {
    return String(text ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  _field(item) {
    const name = item.name;
    const value = this._data[name];
    const sel = item.selector || {};
    const label = this.computeLabel ? this.computeLabel(item) : name;
    const helper = this.computeHelper ? this.computeHelper(item) : "";
    const helperHtml = helper ? `<small>${this._safe(helper)}</small>` : "";

    if (sel.boolean !== undefined) {
      return `<label class="row check"><input type="checkbox" data-name="${this._safe(name)}" ${value ? "checked" : ""}><span>${this._safe(label)}</span></label>`;
    }
    if (sel.select) {
      const options = (sel.select.options || [])
        .map(
          (o) =>
            `<option value="${this._safe(o.value)}" ${String(o.value) === String(value) ? "selected" : ""}>${this._safe(o.label)}</option>`,
        )
        .join("");
      return `<label class="row"><span class="lbl">${this._safe(label)}</span><select data-name="${this._safe(name)}">${options}</select></label>`;
    }
    const placeholder = sel.entity ? "—" : "";
    return `<label class="row"><span class="lbl">${this._safe(label)}</span><input type="text" data-name="${this._safe(name)}" value="${this._safe(value)}" placeholder="${placeholder}">${helperHtml}</label>`;
  }

  _render() {
    const style = `<style>
      :host{display:block;color:var(--primary-text-color, #212121)}
      .group{margin-top:10px;border:1px solid var(--divider-color, rgba(0,0,0,.08));border-radius:10px;padding:0 12px}
      summary{cursor:pointer;padding:11px 0;font-size:13px;font-weight:600;color:var(--primary-text-color, #212121)}
      .row{display:flex;flex-direction:column;gap:4px;margin:8px 0;font-size:12px;color:var(--secondary-text-color, #727272)}
      .row.check{flex-direction:row;align-items:center;gap:8px;color:var(--primary-text-color, #212121);font-size:13px}
      input[type=text],select{height:36px;border:1px solid var(--divider-color, rgba(0,0,0,.12));border-radius:8px;background:var(--card-background-color, #fff);color:var(--primary-text-color, #212121);padding:0 10px;font:inherit;font-size:13px}
      small{font-size:11px;line-height:1.4}
      .check input{width:16px;height:16px}
    </style>`;
    const body = this._schema
      .map((item) => {
        if (item.type === "expandable") {
          return `<details class="group" ${item.expanded ? "open" : ""}><summary>${this._safe(item.title || "")}</summary>${(item.schema || []).map((ch) => this._field(ch)).join("")}</details>`;
        }
        return this._field(item);
      })
      .join("");
    this.shadowRoot.innerHTML = style + body;
    for (const el of this.shadowRoot.querySelectorAll("[data-name]")) {
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, () => {
        const name = el.dataset.name;
        const v = el.type === "checkbox" ? el.checked : el.value;
        this._data = { ...this._data, [name]: v };
        this.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...this._data } } }));
      });
    }
  }
}
customElements.define("ha-form", MockHaForm);

// --- Mock Home Assistant data ----------------------------------------------

const FRIENDLY = {
  estado: "Purificador estado",
  ventilador: "Purificador ventilador",
  boton: "Purificador",
  enchufe: "Rowenta",
  consumo_apagado: "Purificador consumo apagado",
  potencia: "Rowenta Power",
  energia: "Rowenta Energy",
  auto: "Purificador",
  hora_on: "Purificador ON",
  hora_off: "Purificador OFF",
};

const UNITS = {
  potencia: "W",
  energia: "kWh",
  consumo_apagado: "W",
};

// Mirrors the helpers of the reference Home Assistant installation:
// input_number.purificador_consumo_apagado 0–3 W step 0.1.
const NUMBER_ATTRS = {
  consumo_apagado: { min: 0, max: 3, step: 0.1, mode: "box" },
};

function pad(n) {
  return String(n).padStart(2, "0");
}
function timeAttrs(time) {
  const [hour, minute, second = 0] = String(time).split(":").map(Number);
  return {
    has_date: false,
    has_time: true,
    hour,
    minute,
    second,
    timestamp: hour * 3600 + minute * 60 + second,
  };
}

function baseValues() {
  return {
    estado: "on",
    ventilador: "normal",
    boton: "off",
    enchufe: "on",
    consumo_apagado: "2.9",
    potencia: "8.4",
    energia: "12.34",
    auto: "on",
    hora_on: "00:30:00",
    hora_off: "01:30:00",
  };
}

function scenarioValues(name) {
  const values = baseValues();
  switch (name) {
    case "turbo":
      Object.assign(values, { ventilador: "turbo", potencia: "14.6" });
      break;
    case "silencio":
      Object.assign(values, { ventilador: "silencio", potencia: "4.1" });
      break;
    case "off":
      Object.assign(values, { estado: "off", ventilador: "off", potencia: "0.4" });
      break;
    case "plug_off":
      Object.assign(values, {
        enchufe: "off",
        estado: "off",
        ventilador: "off",
        potencia: "0",
      });
      break;
    case "auto_off":
      Object.assign(values, { auto: "off" });
      break;
    case "overnight":
      Object.assign(values, { hora_on: "22:00:00", hora_off: "06:00:00" });
      break;
    case "bad_times":
      Object.assign(values, { hora_on: "08:00:00", hora_off: "08:00:00" });
      break;
    case "missing_estado":
      delete values.estado;
      break;
    case "no_fan":
      Object.assign(values, { ventilador: "unknown" });
      break;
    case "unavailable":
      for (const key of Object.keys(values)) values[key] = "unavailable";
      break;
    case "empty":
      return {};
    default:
      break;
  }
  return values;
}

function buildStates(values) {
  const states = {};
  for (const [key, state] of Object.entries(values)) {
    const entityId = IDS[key];
    if (!entityId) continue;
    const attributes = { friendly_name: FRIENDLY[key] || key };
    if (UNITS[key]) attributes.unit_of_measurement = UNITS[key];
    if (NUMBER_ATTRS[key]) Object.assign(attributes, NUMBER_ATTRS[key]);
    if (key === "hora_on" || key === "hora_off") Object.assign(attributes, timeAttrs(state));
    states[entityId] = {
      entity_id: entityId,
      state,
      attributes,
      last_changed: new Date().toISOString(),
      last_updated: new Date().toISOString(),
    };
  }
  return states;
}

let values = scenarioValues(scenarioName);
let states = buildStates(values);

const calls = [];
window.__calls = calls;
const wsCalls = [];
window.__wsCalls = wsCalls;
const userDataCalls = [];
window.__userDataCalls = userDataCalls;
const DEV_USER_DATA_KEY = "__ap_dev_user_data";

/** Mock of Home Assistant per-user frontend data (persisted in sessionStorage across reloads). */
function readDevUserData() {
  try {
    return JSON.parse(sessionStorage.getItem(DEV_USER_DATA_KEY) || "{}");
  } catch {
    return {};
  }
}
function writeDevUserData(data) {
  try {
    sessionStorage.setItem(DEV_USER_DATA_KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

const hass = {
  language: lang,
  locale: { language: { es: "es-ES", en: "en-GB", ca: "ca-ES" }[lang] || "en-GB" },
  states,
  user: { is_admin: true, name: "Dev" },
  callService: async (domain, service, data = {}) => {
    calls.push({ domain, service, data: { ...data } });
    await new Promise((resolve) => setTimeout(resolve, 280));
    if (failCalls) throw new Error("Servicio no disponible (simulado)");
    applyService(domain, service, data);
    pushHass();
  },
  callWS: async (message = {}) => {
    if (message.type === "frontend/get_user_data") {
      userDataCalls.push({ type: message.type, key: message.key });
      const data = readDevUserData();
      return { value: data[message.key] ?? null };
    }
    if (message.type === "frontend/set_user_data") {
      userDataCalls.push({ type: message.type, key: message.key, value: message.value });
      const data = readDevUserData();
      if (message.value === null || message.value === undefined) delete data[message.key];
      else data[message.key] = message.value;
      writeDevUserData(data);
      return null;
    }
    return {};
  },
  connection: { subscribeEvents: async () => () => {}, subscribeMessage: async () => () => {} },
};

window.__hass = hass;

function setState(key, state, attrs) {
  const id = IDS[key];
  const prev = states[id];
  const attributes = { ...(prev?.attributes || { friendly_name: FRIENDLY[key] || key }) };
  if (UNITS[key]) attributes.unit_of_measurement = UNITS[key];
  if (NUMBER_ATTRS[key]) Object.assign(attributes, NUMBER_ATTRS[key]);
  if (attrs) Object.assign(attributes, attrs);
  states = {
    ...states,
    [id]: {
      ...(prev || { entity_id: id }),
      entity_id: id,
      state: String(state),
      attributes,
      last_changed: prev?.last_changed || new Date().toISOString(),
      last_updated: new Date().toISOString(),
    },
  };
  values = { ...values, [key]: String(state) };
}

/** Mirrors the template sensors: estado and ventilador derive from power and the threshold. */
function recomputeDerived() {
  if (!(IDS.estado in states)) return;
  const power = Number.parseFloat(values.potencia);
  const threshold = Number.parseFloat(values.consumo_apagado);
  const running = Number.isFinite(power) && Number.isFinite(threshold) && power > threshold;
  setState("estado", running ? "on" : "off");
  let fan = "off";
  if (Number.isFinite(power)) {
    if (power > 10) fan = "turbo";
    else if (power > 6) fan = "normal";
    else if (running) fan = "silencio";
  }
  setState("ventilador", fan);
}

function applyService(domain, service, data) {
  const id = data.entity_id;
  const key = Object.keys(IDS).find((k) => IDS[k] === id);
  if (!key) return;

  if (domain === "switch" && key === "boton" && service === "turn_on") {
    // SwitchBot Bot in press mode: the switch turns on briefly and returns to off.
    setState("boton", "on");
    setTimeout(() => {
      setState("boton", "off");
      pushHass();
    }, 450);
    return;
  }
  if (domain === "switch" && key === "enchufe" && (service === "turn_on" || service === "turn_off")) {
    const on = service === "turn_on";
    setState("enchufe", on ? "on" : "off");
    setState("potencia", on ? "8.4" : "0");
    recomputeDerived();
    return;
  }
  if (domain === "input_number" && service === "set_value" && key === "consumo_apagado") {
    setState("consumo_apagado", Number(data.value));
    recomputeDerived();
    return;
  }
  if (domain === "input_boolean" && (service === "turn_on" || service === "turn_off") && key === "auto") {
    setState("auto", service === "turn_on" ? "on" : "off");
    return;
  }
  if (domain === "input_datetime" && service === "set_datetime" && (key === "hora_on" || key === "hora_off")) {
    setState(key, data.time, timeAttrs(data.time));
  }
}

function pushHass() {
  hass.states = states;
  window.__hass = hass;
  if (card) card.hass = hass;
  if (editor) editor.hass = hass;
}

// --- Bootstrap -------------------------------------------------------------

// Applied after the icons fetch and before the card is created, like landing on
// a dashboard view in Home Assistant (e.g. /lovelace/purificador).
if (viewPath) {
  try {
    history.replaceState(null, "", viewPath);
  } catch {
    /* ignore invalid paths */
  }
}

await import("../dist/air-purifier-card.js");

let card = null;
let editor = null;

const cardConfig = {};
for (const key of collapsed) cardConfig[`${key}_collapsed`] = true;
for (const key of hidden) cardConfig[`show_${key}`] = false;
if (storageKey) cardConfig.storage_key = storageKey;

if (view === "editor") {
  const host = document.getElementById("editor-host");
  host.hidden = false;
  editor = document.createElement("air-purifier-card-editor");
  editor.hass = hass;
  editor.setConfig(cardConfig);
  editor.addEventListener("config-changed", (e) => {
    window.__editorConfig = e.detail.config;
    // Mimic Home Assistant echoing the new config back to the editor.
    editor.setConfig(e.detail.config);
  });
  host.append(editor);
  window.__editor = editor;
} else {
  card = document.createElement("air-purifier-card");
  card.setConfig(cardConfig);
  card.hass = hass;
  document.getElementById("root").append(card);
  window.__card = card;
}

window.__ready = true;
