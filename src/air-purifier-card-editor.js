import { resolveLanguage, t } from "./i18n.js";
import {
  DEFAULT_ENTITIES,
  ENTITY_GROUPS,
  countDetectedEntities,
  defaultDomain,
  defaultEntity,
} from "./entities.js";

const LANGUAGES = [
  { value: "auto", labelKey: "editor_language_auto" },
  { value: "es", label: "Español" },
  { value: "en", label: "English" },
  { value: "ca", label: "Català" },
];

/** Boolean options that default to `true` (saved only when set to false). */
const SHOW_KEYS = ["show_purifier", "show_plug", "show_schedule"];
const BOOLEAN_KEYS = ["show_subtitle", ...SHOW_KEYS];

/** Section collapse options that default to `false` (saved only when set to true). */
const COLLAPSE_KEYS = ["purifier_collapsed", "plug_collapsed", "schedule_collapsed"];

/** Helper keys for the boolean options with a custom helper text. */
const BOOLEAN_HELPER_KEYS = {
  show_subtitle: "editor_show_subtitle_helper",
  show_purifier: "editor_show_purifier_helper",
  purifier_collapsed: "editor_purifier_collapsed_helper",
  show_plug: "editor_show_plug_helper",
  plug_collapsed: "editor_plug_collapsed_helper",
  show_schedule: "editor_show_schedule_helper",
  schedule_collapsed: "editor_schedule_collapsed_helper",
};

class AirPurifierCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
    this._form = null;
    this._note = null;
    this._data = {};
  }

  setConfig(config) {
    const next = JSON.parse(JSON.stringify(config || {}));
    // Home Assistant echoes back our own changes; rebuilding would reset the field being typed.
    const echo = JSON.stringify(next) === JSON.stringify(this._config);
    this._config = next;
    if (this._hass && !(echo && this._form)) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) {
      this._form.hass = hass;
      this._renderNote();
    } else {
      this._render();
    }
  }

  _lang() {
    return resolveLanguage(this._hass, this._config.language);
  }

  _dispatch() {
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: JSON.parse(JSON.stringify(this._config)) },
        bubbles: true,
        composed: true,
      }),
    );
  }

  _formData() {
    const c = this._config;
    const entities = c.entities && typeof c.entities === "object" ? c.entities : {};
    const data = {
      language: c.language || "auto",
      title: c.title || "",
      subtitle: c.subtitle || "",
      storage_key: c.storage_key || "",
    };
    for (const key of BOOLEAN_KEYS) {
      data[key] = c[key] !== false;
    }
    for (const key of COLLAPSE_KEYS) {
      data[key] = c[key] === true;
    }
    for (const key of Object.keys(DEFAULT_ENTITIES)) {
      data[`ent_${key}`] = typeof entities[key] === "string" ? entities[key] : "";
    }
    return data;
  }

  _label(item) {
    const name = item?.name || "";
    if (!name) return "";
    const key = name.startsWith("ent_") ? name : `editor_${name}`;
    return t(this._lang(), key);
  }

  _helper(item) {
    const name = item?.name || "";
    if (name === "title") return t(this._lang(), "editor_title_helper");
    if (name === "subtitle") return t(this._lang(), "editor_subtitle_helper");
    if (name === "storage_key") return t(this._lang(), "editor_storage_key_helper");
    if (BOOLEAN_HELPER_KEYS[name]) return t(this._lang(), BOOLEAN_HELPER_KEYS[name]);
    if (name.startsWith("ent_")) {
      const key = name.slice(4);
      const entity = defaultEntity(key);
      return entity ? t(this._lang(), "editor_entity_helper", { entity }) : undefined;
    }
    return undefined;
  }

  _schema() {
    const L = (key) => t(this._lang(), key);
    const general = [
      {
        name: "language",
        selector: {
          select: {
            mode: "dropdown",
            options: LANGUAGES.map(({ value, label, labelKey }) => ({
              value,
              label: label || L(labelKey),
            })),
          },
        },
      },
      { name: "title", selector: { text: {} } },
      { name: "subtitle", selector: { text: {} } },
      { name: "show_subtitle", selector: { boolean: {} } },
      { name: "storage_key", selector: { text: {} } },
    ];
    // Visibility toggles, each followed by the option to start that section collapsed.
    const appearance = [
      { name: "show_purifier", selector: { boolean: {} } },
      { name: "purifier_collapsed", selector: { boolean: {} } },
      { name: "show_plug", selector: { boolean: {} } },
      { name: "plug_collapsed", selector: { boolean: {} } },
      { name: "show_schedule", selector: { boolean: {} } },
      { name: "schedule_collapsed", selector: { boolean: {} } },
    ];
    const groups = ENTITY_GROUPS.map((group, index) => ({
      type: "expandable",
      name: "",
      flatten: true,
      title: L(group.labelKey),
      icon: group.icon,
      expanded: index === 0,
      schema: group.entities.map((key) => ({
        name: `ent_${key}`,
        selector: { entity: { domain: defaultDomain(key) } },
      })),
    }));

    return [
      {
        type: "expandable",
        name: "",
        flatten: true,
        title: L("editor_general"),
        icon: "mdi:cog-outline",
        expanded: true,
        schema: general,
      },
      {
        type: "expandable",
        name: "",
        flatten: true,
        title: L("editor_appearance"),
        icon: "mdi:palette",
        expanded: true,
        schema: appearance,
      },
      ...groups,
    ];
  }

  _render() {
    if (!this._hass) return;
    if (!this._form) {
      const style = document.createElement("style");
      style.textContent = `
        .note {
          display: flex;
          flex-direction: column;
          gap: 4px;
          margin-top: 12px;
          font-size: 12px;
          line-height: 1.5;
          color: var(--secondary-text-color, #727272);
        }
      `;
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (item) => this._label(item);
      this._form.computeHelper = (item) => this._helper(item);
      this._form.addEventListener("value-changed", (e) => this._valueChanged(e));
      this._note = document.createElement("div");
      this._note.className = "note";
      this.shadowRoot.append(style, this._form, this._note);
    }
    this._data = this._formData();
    this._form.hass = this._hass;
    this._form.schema = this._schema();
    this._form.data = this._data;
    this._renderNote();
  }

  _renderNote() {
    if (!this._note || !this._hass) return;
    const L = (key, vars) => t(this._lang(), key, vars);
    const { found, total } = countDetectedEntities(this._hass, this._config);
    const lines = [L("editor_note_detected", { found, total }), L("editor_note_hint")];
    this._note.replaceChildren(
      ...lines.map((line) => {
        const div = document.createElement("div");
        div.textContent = line;
        return div;
      }),
    );
  }

  _valueChanged(e) {
    e.stopPropagation();
    const value = { ...(e.detail?.value || {}) };
    const changed = Object.keys(value).filter(
      (key) => JSON.stringify(value[key]) !== JSON.stringify(this._data[key]),
    );
    if (!changed.length) return;
    this._data = value;

    let typing = false;
    for (const key of changed) {
      const raw = value[key];
      const text = typeof raw === "string" ? raw.trim() : raw;

      if (key === "language") {
        if (raw && raw !== "auto") this._config.language = raw;
        else delete this._config.language;
      } else if (key === "title" || key === "subtitle" || key === "storage_key") {
        typing = true;
        if (text) this._config[key] = text;
        else delete this._config[key];
      } else if (COLLAPSE_KEYS.includes(key)) {
        if (raw === true) this._config[key] = true;
        else delete this._config[key];
      } else if (BOOLEAN_KEYS.includes(key)) {
        // Booleans default to true, so leave the default out of the saved config.
        if (raw === true) delete this._config[key];
        else this._config[key] = raw;
      } else if (key.startsWith("ent_")) {
        // Text/picker fields: keep the form mounted so typing does not lose focus.
        typing = true;
        const entityKey = key.slice(4);
        const entities = { ...(this._config.entities || {}) };
        if (!text || text === DEFAULT_ENTITIES[entityKey]) delete entities[entityKey];
        else entities[entityKey] = text;
        if (Object.keys(entities).length) this._config.entities = entities;
        else delete this._config.entities;
      }
    }

    this._dispatch();
    if (typing) {
      this._form.data = this._data;
      this._renderNote();
    } else {
      // Home Assistant echoes the config back, but rebuild right away so the UI
      // never depends on that round trip.
      this._render();
    }
  }
}

customElements.define("air-purifier-card-editor", AirPurifierCardEditor);
