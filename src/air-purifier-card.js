import "./air-purifier-card-editor.js";
import { resolveLanguage, t } from "./i18n.js";
import { resolveEntities } from "./entities.js";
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
  parseTimeMinutes,
  powerDigits,
  scheduleInfo,
  splitDuration,
  stateTimeMinutes,
  stateTimeSeconds,
  thresholdMeta,
  timeInputValue,
  toNumber,
} from "./logic.js";
import { formatNumber, localeTagFor } from "./format.js";
import { CARD_CSS } from "./styles.js";
import {
  BOTON_FLASH_MS,
  CARD_DESCRIPTION,
  CARD_NAME,
  CARD_TAG,
  CARD_VERSION,
  DOCUMENTATION_URL,
  EDITOR_TAG,
  ERROR_TIMEOUT_MS,
  GAUGE_CIRCUMFERENCE,
  GAUGE_RADIUS,
  PENDING_TIMEOUT_MS,
  SECTION_KEYS,
  SECTIONS_STORAGE_PREFIX,
  THRESHOLD_FALLBACK,
  TICK_MS,
} from "./constants.js";

/** Runtime overrides for the collapsible sections (null = use stored/config value). */
function emptySectionState() {
  return Object.fromEntries(SECTION_KEYS.map((key) => [key, null]));
}

/**
 * Default collapsed state from the config. The merged "controls" section also
 * honours the legacy `purifier_collapsed` / `plug_collapsed` flags.
 */
function sectionCollapsedDefault(config, key) {
  const c = config || {};
  if (key === "controls") {
    if (c.controls_collapsed !== undefined) return c.controls_collapsed === true;
    return c.purifier_collapsed === true || c.plug_collapsed === true;
  }
  return c[`${key}_collapsed`] === true;
}

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Patch `next` into `current` keeping existing DOM nodes (and focus/drag state) when possible. */
function patchChildren(current, next) {
  const nextNodes = Array.from(next.childNodes);
  nextNodes.forEach((node, i) => {
    const old = current.childNodes[i];
    if (!old) {
      current.appendChild(node);
    } else if (old.nodeType !== node.nodeType || old.nodeName !== node.nodeName) {
      current.replaceChild(node, old);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      for (const { name } of Array.from(old.attributes)) {
        if (!node.hasAttribute(name)) old.removeAttribute(name);
      }
      for (const { name, value } of Array.from(node.attributes)) {
        if (old.getAttribute(name) !== value) old.setAttribute(name, value);
      }
      patchChildren(old, node);
    } else if (old.nodeValue !== node.nodeValue) {
      old.nodeValue = node.nodeValue;
    }
  });
  while (current.childNodes.length > nextNodes.length) {
    current.removeChild(current.lastChild);
  }
}

class AirPurifierCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
    this._renderedSignature = null;
    this._renderedSliders = {};
    this._renderedTimes = {};
    this._dragging = null;
    this._busy = null;
    this._error = null;
    this._errorTimer = null;
    this._pending = {};
    this._botonFlash = false;
    this._botonFlashTimer = null;
    this._configured = false;
    this._sectionOpen = emptySectionState();
    this._sectionPrefs = null;
    this._prefsKey = null;
    this._prefsLoaded = false;
    this._prefsLoading = false;
    this._prefsToken = 0;
    this._prefsCleared = {};
    this._onLocationChanged = () => this._handleLocationChange();
    this._ticker = null;
    this._nowBucket = 0;
    this.shadowRoot.addEventListener("click", (e) => this._handleClick(e));
    this.shadowRoot.addEventListener("input", (e) => this._handleInput(e));
    this.shadowRoot.addEventListener("change", (e) => this._handleChange(e));
  }

  connectedCallback() {
    if (!this._ticker) {
      this._ticker = setInterval(() => {
        this._nowBucket = Math.floor(Date.now() / TICK_MS);
        this._renderIfChanged();
      }, TICK_MS);
    }
    window.addEventListener("location-changed", this._onLocationChanged);
    // If the same element is reused in another view, its remembered key changes.
    if (this._hass && this._prefsKey !== this._storageKey()) {
      this._sectionOpen = emptySectionState();
      this._initSectionPrefs();
      this._renderedSignature = null;
    }
    this._renderIfChanged();
  }

  disconnectedCallback() {
    window.removeEventListener("location-changed", this._onLocationChanged);
    if (this._ticker) {
      clearInterval(this._ticker);
      this._ticker = null;
    }
    if (this._errorTimer) {
      clearTimeout(this._errorTimer);
      this._errorTimer = null;
    }
    if (this._botonFlashTimer) {
      clearTimeout(this._botonFlashTimer);
      this._botonFlashTimer = null;
    }
    this._clearAllPending();
    this._dragging = null;
    this._busy = null;
    this._botonFlash = false;
  }

  static async getConfigElement() {
    await customElements.whenDefined(EDITOR_TAG);
    return document.createElement(EDITOR_TAG);
  }

  static getStubConfig() {
    return {};
  }

  setConfig(config) {
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new Error("Invalid configuration");
    }
    const previous = this._config || {};
    const next = JSON.parse(JSON.stringify(config));
    const cleared = [];
    if (this._configured) {
      for (const key of SECTION_KEYS) {
        if (sectionCollapsedDefault(previous, key) !== sectionCollapsedDefault(next, key)) {
          cleared.push(key);
        }
      }
    }
    this._config = next;
    this._configured = true;
    this._sectionOpen = emptySectionState();
    this._renderedSignature = null;
    this._initSectionPrefs(cleared);
    this._render();
  }

  getConfig() {
    return this._config;
  }

  set hass(hass) {
    this._hass = hass;
    this._reconcilePending();
    if (this._dragging) return;
    this._renderIfChanged();
    this._ensureSectionPrefs();
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    let size = 7;
    if (this._controlsVisible()) {
      size += this._isSectionOpen("controls") ? 8 : 1;
    }
    if (this._config.show_schedule !== false) {
      size += this._isSectionOpen("schedule") ? 7 : 1;
    }
    return size;
  }

  /**
   * Whether the merged controls section is visible. Falls back to the legacy
   * `show_purifier` / `show_plug` flags when `show_controls` is not set.
   */
  _controlsVisible() {
    const c = this._config;
    if (c.show_controls !== undefined) return c.show_controls !== false;
    return c.show_purifier !== false || c.show_plug !== false;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  // ---------------------------------------------------------------------------
  // Data helpers
  // ---------------------------------------------------------------------------

  _lang() {
    return resolveLanguage(this._hass, this._config.language);
  }

  _l(key, vars) {
    return t(this._lang(), key, vars);
  }

  _localeTag() {
    return localeTagFor(this._lang(), this._hass?.locale?.language, this._config.language);
  }

  _entities() {
    return resolveEntities(this._config);
  }

  _state(entityId) {
    return entityId ? this._hass?.states?.[entityId] || null : null;
  }

  _num(entityId) {
    const st = this._state(entityId);
    return isAvailable(st) ? toNumber(st.state) : null;
  }

  _fmt(value, digits = 0) {
    return formatNumber(value, this._localeTag(), digits);
  }

  _unit(entityId, fallback) {
    const unit = this._state(entityId)?.attributes?.unit_of_measurement;
    return typeof unit === "string" && unit.trim() ? unit.trim() : fallback;
  }

  /** "2 h 05 min" / "45 min" / "1 h" from a duration in minutes. */
  _durationText(minutes) {
    const { hours, minutes: mins } = splitDuration(minutes);
    if (hours > 0 && mins > 0) return this._l("duration_hm", { hours, minutes: mins });
    if (hours > 0) return this._l("duration_h", { hours });
    return this._l("duration_m", { minutes: mins });
  }

  /** Purifier status: `sensor.purificador_estado`, or inferred from power when missing. */
  _estado(ids) {
    const estadoSt = this._state(ids.estado);
    const plugSt = this._state(ids.enchufe);
    const plugAvailable = isAvailable(plugSt);
    const inferredOn = inferOn({
      power: this._num(ids.potencia),
      threshold: this._num(ids.consumo_apagado),
      plugOff: plugAvailable ? !isOn(plugSt) : false,
    });
    const info = estadoInfo(estadoSt, inferredOn);
    const label = {
      on: this._l("state_on"),
      off: this._l("state_off"),
      other: info.raw || this._l("state_unknown"),
      unknown: this._l("state_unknown"),
      missing: this._l("state_unknown"),
      unavailable: this._l("state_unavailable"),
    }[info.status];
    const tone = { on: "blue", off: "grey", other: "blue", unknown: "grey", missing: "grey", unavailable: "amber" }[
      info.status
    ];
    return { info, label, tone, active: info.status === "on" || info.status === "other" };
  }

  /** Fan speed text from `sensor.purificador_ventilador` (null when unavailable). */
  _fan(ids) {
    const st = this._state(ids.ventilador);
    if (!isAvailable(st)) return { text: null, raw: "" };
    const raw = String(st.state).trim();
    const lower = raw.toLowerCase();
    const key = {
      on: "state_on",
      off: "fan_off",
      turbo: "fan_turbo",
      normal: "fan_normal",
      silencio: "fan_silencio",
    }[lower];
    return { text: key ? this._l(key) : raw, raw };
  }

  /** Pending-aware state of the automatic schedule switch. */
  _auto(ids) {
    const st = this._state(ids.auto);
    const pending = this._pending.auto;
    const hasPending = pending && typeof pending.value === "boolean";
    const available = isAvailable(st) || Boolean(hasPending);
    const on = hasPending ? pending.value : isOn(st);
    return { st, available, on, hasPending: Boolean(hasPending), pendingValue: hasPending ? pending.value : null };
  }

  /** Pending-aware time of an input_datetime entity. */
  _time(ids, key) {
    const st = this._state(ids[key]);
    const pending = this._pending[key];
    const pendingValue = pending && typeof pending.value === "string" ? pending.value : null;
    const pendingMinutes = pendingValue !== null ? parseTimeMinutes(pendingValue) : null;
    const stateMinutes = stateTimeMinutes(st);
    const minutes = pendingMinutes !== null ? pendingMinutes : stateMinutes;
    return { st, minutes, available: minutes !== null, pending: pendingMinutes !== null };
  }

  /**
   * Whether a collapsible section is open: runtime toggle first, then the
   * remembered user preference, then `<section>_collapsed` from the config.
   */
  _isSectionOpen(key) {
    const override = this._sectionOpen[key];
    if (override !== null && override !== undefined) return override;
    const stored = this._sectionPrefs?.[key];
    if (typeof stored === "boolean") return stored;
    return !sectionCollapsedDefault(this._config, key);
  }

  // ---------------------------------------------------------------------------
  // Remembered section state (HA per-user frontend data + localStorage cache)
  // ---------------------------------------------------------------------------

  /** Current view path (dashboard/view), without trailing slashes. */
  _viewKey() {
    try {
      const path = window.location?.pathname || "";
      return path.replace(/\/+$/, "") || "/";
    } catch {
      return "";
    }
  }

  /**
   * HA user-data / localStorage key for this card.
   * - Explicit `storage_key`: `${prefix}:${storage_key}`; cards/views using the
   *   same key share their collapsed state.
   * - Empty (default): derived from the card's status entity and the current
   *   view path, so the same card on two views remembers independent states.
   */
  _storageKey() {
    const raw = typeof this._config.storage_key === "string" ? this._config.storage_key.trim() : "";
    if (raw) return `${SECTIONS_STORAGE_PREFIX}:${raw}`;
    const ids = this._entities();
    const title = typeof this._config.title === "string" ? this._config.title.trim() : "";
    const anchor = (ids.estado || title || "default").replace(/[^a-zA-Z0-9_.-]+/g, "_");
    const view = this._viewKey();
    return `${SECTIONS_STORAGE_PREFIX}:${anchor}${view ? `:${view}` : ""}`;
  }

  /** Home Assistant navigated to another view without reloading the page. */
  _handleLocationChange() {
    if (!this._hass) return;
    if (this._prefsKey === this._storageKey()) return;
    this._sectionOpen = emptySectionState();
    this._initSectionPrefs();
    this._renderedSignature = null;
    this._renderIfChanged();
  }

  /** Keep only known sections with boolean values; unwraps `{ value }` responses. */
  _normalizeSectionPrefs(raw) {
    let source = raw;
    if (source && typeof source === "object" && !Array.isArray(source) && "value" in source) {
      source = source.value;
    }
    if (!source || typeof source !== "object" || Array.isArray(source)) return null;
    const out = {};
    let count = 0;
    for (const key of SECTION_KEYS) {
      if (key === "controls" && typeof source.controls !== "boolean") {
        // Migrate prefs saved when Purifier and Plug were separate sections.
        if (typeof source.purifier === "boolean" || typeof source.plug === "boolean") {
          out.controls = source.purifier !== false && source.plug !== false;
          count += 1;
        }
        continue;
      }
      if (typeof source[key] === "boolean") {
        out[key] = source[key];
        count += 1;
      }
    }
    return count ? out : null;
  }

  _readLocalPrefs(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? this._normalizeSectionPrefs(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  }

  _writeLocalPrefs(key, prefs) {
    try {
      if (prefs) window.localStorage.setItem(key, JSON.stringify(prefs));
      else window.localStorage.removeItem(key);
    } catch {
      /* storage unavailable (private mode, embedded webviews, ...) */
    }
  }

  /** Store prefs locally right away and mirror them to the HA user profile. */
  _pushUserData(key, prefs) {
    this._writeLocalPrefs(key, prefs);
    const hass = this._hass;
    if (!hass || typeof hass.callWS !== "function") return;
    Promise.resolve()
      .then(() => hass.callWS({ type: "frontend/set_user_data", key, value: prefs }))
      .catch((err) => {
        console.warn("Air Purifier Card: could not save section state", err);
      });
  }

  /**
   * Sync the remembered state key with the current config. When a section's
   * `<section>_collapsed` flag is edited, its remembered value is dropped so the
   * new config default applies immediately.
   */
  _initSectionPrefs(cleared = []) {
    const key = this._storageKey();
    if (this._prefsKey !== key) {
      this._prefsKey = key;
      this._prefsLoaded = false;
      this._prefsLoading = false;
      this._prefsToken += 1;
      this._prefsCleared = {};
      this._sectionPrefs = this._readLocalPrefs(key);
    }
    let changed = false;
    for (const section of cleared) {
      this._prefsCleared[section] = true;
      if (this._sectionPrefs && section in this._sectionPrefs) {
        delete this._sectionPrefs[section];
        changed = true;
      }
    }
    if (changed) {
      if (!Object.keys(this._sectionPrefs).length) this._sectionPrefs = null;
      this._pushUserData(key, this._sectionPrefs);
    }
  }

  /**
   * Load the remembered state once per storage key: synchronously from the
   * localStorage cache (already applied in setConfig) and then from Home
   * Assistant's per-user frontend data so it follows the user across devices.
   */
  _ensureSectionPrefs() {
    const hass = this._hass;
    if (!hass) return;
    const key = this._storageKey();
    if (this._prefsKey !== key) this._initSectionPrefs();
    if (this._prefsLoaded || this._prefsLoading) return;
    if (typeof hass.callWS !== "function") {
      this._prefsLoaded = true;
      return;
    }
    this._prefsLoading = true;
    const token = ++this._prefsToken;
    Promise.resolve()
      .then(() => hass.callWS({ type: "frontend/get_user_data", key }))
      .then((response) => {
        if (this._prefsKey !== key || this._prefsToken !== token) return;
        this._prefsLoading = false;
        this._prefsLoaded = true;
        const serverPrefs = this._normalizeSectionPrefs(response);
        if (serverPrefs) {
          const rawJson = JSON.stringify(serverPrefs);
          for (const section of Object.keys(this._prefsCleared)) delete serverPrefs[section];
          const normalized = Object.keys(serverPrefs).length ? serverPrefs : null;
          if (JSON.stringify(normalized) !== JSON.stringify(this._sectionPrefs)) {
            this._sectionPrefs = normalized;
            this._writeLocalPrefs(key, normalized);
          }
          // Config edits dropped some remembered section: keep the profile in sync.
          if (normalized === null || JSON.stringify(normalized) !== rawJson) {
            this._pushUserData(key, normalized);
          }
        } else if (this._sectionPrefs) {
          // First run on this profile: seed the user profile with the local cache.
          this._pushUserData(key, this._sectionPrefs);
        }
        this._renderIfChanged();
      })
      .catch((err) => {
        if (this._prefsKey !== key || this._prefsToken !== token) return;
        this._prefsLoading = false;
        this._prefsLoaded = true;
        console.warn("Air Purifier Card: could not load section state", err);
        this._renderIfChanged();
      });
  }

  /** Effective open/closed map for every section, ready to persist. */
  _effectiveSectionPrefs() {
    const out = {};
    for (const key of SECTION_KEYS) out[key] = this._isSectionOpen(key);
    return out;
  }

  // ---------------------------------------------------------------------------
  // Optimistic pending values and error banner
  // ---------------------------------------------------------------------------

  _reconcilePending() {
    for (const key of Object.keys(this._pending)) {
      const pending = this._pending[key];
      const st = this._state(pending.entityId);
      if (!st) continue;
      let matches;
      if (typeof pending.value === "boolean") {
        matches = (st.state === "on") === pending.value;
      } else if (typeof pending.value === "number") {
        const current = toNumber(st.state);
        matches = current !== null && Math.abs(current - pending.value) < 1e-6;
      } else if (typeof pending.value === "string") {
        matches = st.state === pending.value || stateTimeSeconds(st) === pending.value;
      } else {
        matches = st.state === pending.value;
      }
      if (matches) {
        clearTimeout(pending.timer);
        delete this._pending[key];
      }
    }
  }

  _setPending(key, entityId, value) {
    if (this._pending[key]) clearTimeout(this._pending[key].timer);
    const timer = setTimeout(() => {
      if (!this._pending[key]) return;
      delete this._pending[key];
      this._renderIfChanged();
    }, PENDING_TIMEOUT_MS);
    this._pending[key] = { entityId, value, timer };
  }

  _clearPending(key) {
    if (!this._pending[key]) return;
    clearTimeout(this._pending[key].timer);
    delete this._pending[key];
  }

  _clearAllPending() {
    for (const key of Object.keys(this._pending)) {
      clearTimeout(this._pending[key].timer);
      delete this._pending[key];
    }
  }

  _showError(err) {
    this._error = err?.message || String(err || "Error");
    if (this._errorTimer) clearTimeout(this._errorTimer);
    this._errorTimer = setTimeout(() => {
      this._errorTimer = null;
      this._error = null;
      this._renderIfChanged();
    }, ERROR_TIMEOUT_MS);
  }

  _clearError() {
    if (this._errorTimer) {
      clearTimeout(this._errorTimer);
      this._errorTimer = null;
    }
    this._error = null;
  }

  async _run(key, fn) {
    this._busy = key;
    this._clearError();
    this._render();
    try {
      await fn();
    } catch (err) {
      console.error("Air Purifier Card: action failed", key, err);
      this._clearPending(key);
      this._showError(err);
    } finally {
      this._busy = null;
      this._render();
    }
  }

  // ---------------------------------------------------------------------------
  // Render scheduling
  // ---------------------------------------------------------------------------

  _entitySignature(ids) {
    const out = [];
    for (const key of Object.keys(ids)) {
      const st = this._state(ids[key]);
      if (!st) {
        out.push([key, 0]);
        continue;
      }
      const attrs = st.attributes || {};
      out.push([
        key,
        st.state,
        attrs.min,
        attrs.max,
        attrs.step,
        attrs.unit_of_measurement,
        attrs.has_time,
        attrs.hour,
        attrs.minute,
      ]);
    }
    return out;
  }

  _signature() {
    const hass = this._hass;
    if (!hass) return "";
    const ids = this._entities();
    const pending = Object.keys(this._pending)
      .sort()
      .map((key) => [key, this._pending[key].value]);
    return JSON.stringify([
      hass.language,
      hass.locale?.language,
      this._config,
      this._busy,
      this._error,
      this._botonFlash,
      this._sectionOpen,
      this._sectionPrefs,
      this._prefsKey,
      this._prefsLoaded,
      this._nowBucket,
      pending,
      this._entitySignature(ids),
    ]);
  }

  _renderIfChanged() {
    if (!this._hass || this._dragging) return;
    if (this._signature() !== this._renderedSignature) this._render();
  }

  _render() {
    const hass = this._hass;
    this._renderedSignature = hass ? this._signature() : null;
    this._renderedSliders = {};
    this._renderedTimes = {};
    const body = hass ? this._cardHTML() : "";
    const template = document.createElement("template");
    template.innerHTML = `<style>${CARD_CSS}</style>${body}`;
    patchChildren(this.shadowRoot, template.content);
    this._syncInputs();
    this._ensureSectionPrefs();
  }

  /** Attribute-patched inputs keep their dirty value; sync properties from our rendered state. */
  _syncInputs() {
    for (const input of this.shadowRoot.querySelectorAll('input[type="range"][data-key]')) {
      const key = input.dataset.key;
      const meta = this._renderedSliders[key];
      if (!meta || this._dragging === key) continue;
      input.value = meta.value.toFixed(meta.digits);
      input.style.setProperty("--pct", `${meta.pct.toFixed(2)}%`);
    }
    for (const input of this.shadowRoot.querySelectorAll('input[type="time"][data-key]')) {
      const key = input.dataset.key;
      const value = this._renderedTimes[key];
      if (value === undefined || this.shadowRoot.activeElement === input) continue;
      if (input.value !== value) input.value = value;
    }
  }

  // ---------------------------------------------------------------------------
  // HTML builders
  // ---------------------------------------------------------------------------

  _cardHTML() {
    const hass = this._hass;
    const ids = this._entities();
    const anyEntity = Object.values(ids).some((id) => Boolean(hass.states?.[id]));
    if (!anyEntity) {
      return `<div class="card">
        <div class="empty">
          <div class="logo"><ha-icon icon="mdi:air-purifier"></ha-icon></div>
          <div class="empty-text">${esc(this._l("no_entities"))}</div>
        </div>
      </div>`;
    }

    const showControls = this._controlsVisible();
    const showSchedule = this._config.show_schedule !== false;

    return `<div class="card">
      ${this._headerHTML(ids)}
      ${this._errorHTML()}
      ${this._heroHTML(ids)}
      ${showControls ? this._controlsSectionHTML(ids) : ""}
      ${showSchedule ? this._scheduleSectionHTML(ids) : ""}
    </div>`;
  }

  _headerHTML(ids) {
    const { info, label, tone, active } = this._estado(ids);
    const title =
      typeof this._config.title === "string" && this._config.title.trim()
        ? this._config.title.trim()
        : this._l("default_title");
    let subtitle = "";
    if (this._config.show_subtitle !== false) {
      subtitle =
        typeof this._config.subtitle === "string" && this._config.subtitle.trim()
          ? this._config.subtitle.trim()
          : this._l("subtitle");
    }
    return `<header class="head">
      <div class="brand">
        <div class="logo ${active ? "live" : ""}"><ha-icon icon="mdi:air-purifier"></ha-icon></div>
        <div class="titles">
          <div class="title">${esc(title)}</div>
          ${subtitle ? `<div class="subtitle">${esc(subtitle)}</div>` : ""}
        </div>
      </div>
      ${this._statusPillHTML(ids, { info, label, tone })}
    </header>`;
  }

  /**
   * Top-right status pill. While the automatic schedule is enabled it shows
   * "Programado" (blue, amber when the times are missing) in the style of the
   * Oven Card; otherwise it shows the purifier state (Encendido / Apagado…).
   */
  _statusPillHTML(ids, { info, label, tone }) {
    const auto = this._auto(ids);
    if (auto.available && auto.on) {
      const onTime = this._time(ids, "hora_on");
      const offTime = this._time(ids, "hora_off");
      const sched = scheduleInfo({
        auto: true,
        on: onTime.minutes,
        off: offTime.minutes,
        now: Date.now(),
      });
      const scheduled = this._l("status_scheduled");
      // Same short summary as the collapsed Schedule chip: "Auto · 00:30 → 01:30".
      const hint = `${this._l("auto_value_on")} · ${this._scheduleRange(sched)}`;
      // Tooltip and accessible name describe the schedule; clicking opens the automation helper.
      const moreInfo = this._state(ids.auto)
        ? `data-action="more-info" data-entity="${esc(ids.auto)}"`
        : "disabled";
      return `<button type="button" class="status scheduled tone-${sched.valid ? "blue" : "amber"} entity-link" ${moreInfo} title="${esc(hint)}" aria-label="${esc(`${scheduled} · ${hint}`)}">
        <ha-icon icon="mdi:calendar-clock"></ha-icon><span>${esc(scheduled)}</span>
      </button>`;
    }
    const linkId = this._state(ids.estado) ? ids.estado : ids.potencia;
    const hint = info.inferred ? ` title="${esc(this._l("inferred_hint"))}"` : "";
    return `<button type="button" class="status tone-${tone} ${info.status} entity-link" ${this._moreInfoAttrs(linkId)}${hint} aria-label="${esc(this._l("gauge_aria", { state: label }))}">
      <span class="status-dot"></span><span>${esc(label)}</span>
    </button>`;
  }

  _errorHTML() {
    if (!this._error) return "";
    return `<div class="alert tone-red" role="alert">
      <div class="alert-head">
        <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
        <span class="grow">${esc(this._l("action_failed", { error: this._error }))}</span>
        <button type="button" class="icon-btn" data-action="dismiss-error" aria-label="${esc(this._l("dismiss"))}">
          <ha-icon icon="mdi:close"></ha-icon>
        </button>
      </div>
    </div>`;
  }

  _heroHTML(ids) {
    const { info, label, active } = this._estado(ids);
    const fan = this._fan(ids);
    const on = active;
    // While running with a known fan speed the ring becomes a speed dial:
    // silencio (violet, 1/3), normal (blue, 2/3) or turbo (red, full ring + fast pulse).
    const speed = on ? fanSpeedClass(fan.raw) : "";
    const fanKnown = Boolean(speed);
    const tone = on ? fanTone(fan.raw) || "cyan" : "grey";
    const fraction = on ? fanGaugeFraction(fan.raw) : 0;
    const offset = GAUGE_CIRCUMFERENCE * (1 - fraction);
    const linkId = this._state(ids.estado) ? ids.estado : ids.potencia;
    const hint = info.inferred ? ` title="${esc(this._l("inferred_hint"))}"` : "";
    const main = fanKnown ? fan.text : label;
    const caption = fanKnown ? this._l("gauge_speed") : this._l("gauge_state");
    const len = main.length > 10 ? "lg" : main.length > 7 ? "md" : "sm";
    const aria = fanKnown
      ? this._l("gauge_aria_speed", { state: label, speed: fan.text })
      : this._l("gauge_aria", { state: label });
    const speedClass = fanKnown ? `speed-${speed}` : "";
    return `<section class="hero">
      <button type="button" class="gauge-wrap ${on ? "on" : "off"} tone-${tone} ${speedClass} entity-link" ${this._moreInfoAttrs(linkId)}${hint} aria-label="${esc(aria)}">
        <svg class="gauge" viewBox="0 0 132 132" aria-hidden="true">
          <circle class="gauge-track" cx="66" cy="66" r="${GAUGE_RADIUS}"></circle>
          <circle class="gauge-arc" cx="66" cy="66" r="${GAUGE_RADIUS}" stroke-dasharray="${GAUGE_CIRCUMFERENCE.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
        </svg>
        <span class="gauge-center">
          <span class="gauge-icon ${speed}"><ha-icon icon="mdi:fan"></ha-icon></span>
          <span class="gauge-value len-${len}">${esc(main)}</span>
          <span class="gauge-label">${esc(caption)}</span>
        </span>
      </button>
    </section>`;
  }

  _tileHTML({ entityId, icon, labelKey, value, unit = "", sub = "", tone = "", na = false }) {
    const label = this._l(labelKey);
    const valueHtml = `<span class="tile-value ${na ? "na" : ""}">${esc(value)}${unit ? `<span class="unit">${esc(unit)}</span>` : ""}</span>`;
    return `<button type="button" class="tile ${tone ? `tone-${tone}` : ""} entity-link" ${this._moreInfoAttrs(entityId)}>
      <span class="tile-top"><ha-icon icon="${icon}"></ha-icon><span>${esc(label)}</span></span>
      ${valueHtml}
      ${sub ? `<span class="tile-sub">${esc(sub)}</span>` : ""}
    </button>`;
  }

  /**
   * Collapsible section header. The whole row is a button so the section can be
   * folded from anywhere on the header; `actions` holds the summary chips.
   */
  _sectionHeadHTML(key, titleKey, actions = "") {
    const open = this._isSectionOpen(key);
    const title = this._l(titleKey);
    return `<button type="button" class="section-head" data-action="collapse" data-section="${key}" aria-expanded="${open}" aria-label="${esc(this._l(open ? "section_hide" : "section_show", { name: title }))}">
      <span class="section-title">${esc(title)}</span>
      <span class="section-actions">
        ${actions}
        <span class="section-btn" aria-hidden="true"><ha-icon icon="${open ? "mdi:chevron-up" : "mdi:chevron-down"}"></ha-icon></span>
      </span>
    </button>`;
  }

  // ---------------------------------------------------------------------------
  // Section: Controls (SwitchBot button + Shelly Plug S, power/energy + threshold)
  // ---------------------------------------------------------------------------

  _controlsSectionHTML(ids) {
    const open = this._isSectionOpen("controls");
    // Legacy configs without `show_controls` may still hide just one of the two controls.
    const legacy = this._config.show_controls === undefined;
    const showBoton = !legacy || this._config.show_purifier !== false;
    const showPlug = !legacy || this._config.show_plug !== false;
    if (!showBoton && !showPlug) return "";

    // Collapsed: the header keeps a live summary of the plug state and power (like Ecowater).
    let summary = "";
    if (!open) {
      const { desc, tone } = this._plugInfo(ids);
      summary = `<span class="count-chip tone-${tone}"><ha-icon icon="mdi:power-plug" style="--mdc-icon-size:12px"></ha-icon>${esc(desc)}</span>`;
    }
    return `<section class="section controls ${open ? "" : "collapsed"}">
      ${this._sectionHeadHTML("controls", "section_controls", summary)}
      <div class="section-body">
        ${showBoton ? this._purifierBodyHTML(ids) : ""}
        ${showPlug ? this._plugBodyHTML(ids) : ""}
      </div>
    </section>`;
  }

  _purifierBodyHTML(ids) {
    const id = ids.boton;
    const st = this._state(id);
    const available = isAvailable(st);
    const busy = this._busy === "boton";
    let text = this._l("boton_press");
    let icon = "mdi:gesture-tap";
    let spinning = false;
    if (!available) {
      text = this._l("state_unavailable");
      icon = "mdi:gesture-tap-button";
    } else if (busy) {
      text = this._l("boton_pressing");
      icon = "mdi:loading";
      spinning = true;
    } else if (this._botonFlash) {
      text = this._l("boton_pressed");
      icon = "mdi:check";
    }
    const disabled = !available || busy;
    return `<button type="button" class="control boton tone-blue entity-link${this._botonFlash ? " pressing" : ""}" data-action="press-boton" aria-label="${esc(this._l("boton_label"))}" ${disabled ? "disabled" : ""}>
      <span class="control-icon"><ha-icon icon="mdi:gesture-tap-button"></ha-icon></span>
      <span class="control-text">
        <span class="control-label">${esc(this._l("boton_label"))}</span>
        <span class="control-value">${esc(this._l("boton_desc"))}</span>
      </span>
      <span class="press-chip" aria-hidden="true"><ha-icon class="${spinning ? "spin" : ""}" icon="${icon}"></ha-icon><span>${esc(text)}</span></span>
    </button>`;
  }

  // ---------------------------------------------------------------------------
  // Plug helpers (Shelly Plug S + power/energy + off threshold)
  // ---------------------------------------------------------------------------

  _plugInfo(ids) {
    const plugSt = this._state(ids.enchufe);
    const plugAvailable = isAvailable(plugSt);
    const pending = this._pending.enchufe;
    const hasPending = pending && typeof pending.value === "boolean";
    const on = hasPending ? pending.value : isOn(plugSt);
    const power = this._num(ids.potencia);
    const powerUnit = this._unit(ids.potencia, "W");
    let desc;
    if (!plugAvailable && !hasPending) desc = this._l("plug_unavailable");
    else if (hasPending) {
      desc = this._l(pending.value ? "plug_turning_on" : "plug_turning_off");
    } else if (on) {
      const powerText = power === null ? "" : `${this._fmt(power, powerDigits(power))} ${powerUnit}`;
      desc = `${this._l("plug_on")}${powerText ? ` · ${powerText}` : ""}`;
    } else {
      desc = this._l("plug_off");
    }
    const tone = !plugAvailable && !hasPending ? "grey" : on ? "blue" : "grey";
    return { plugSt, plugAvailable, hasPending, on, desc, tone };
  }

  _plugBodyHTML(ids) {
    const { plugAvailable, hasPending, on, desc } = this._plugInfo(ids);
    const busy = this._busy === "enchufe";
    const disabled = (!plugAvailable && !hasPending) || busy;

    const plug = `<button type="button" class="control plug tone-blue ${on ? "on" : ""}" role="switch" aria-checked="${on}" aria-label="${esc(this._l("plug_toggle_aria"))}" data-action="toggle" data-key="enchufe" ${disabled ? "disabled" : ""}>
      <span class="control-icon"><ha-icon icon="mdi:power-plug"></ha-icon></span>
      <span class="control-text">
        <span class="control-label">${esc(this._l("plug_label"))}</span>
        <span class="control-value">${esc(desc)}</span>
      </span>
      <span class="mini-switch" aria-hidden="true"><span class="mini-knob"></span></span>
    </button>`;

    const offNote =
      plugAvailable && !on && !hasPending
        ? `<div class="note tone-amber"><ha-icon icon="mdi:power-plug-off"></ha-icon><span>${esc(this._l("plug_off_note"))}</span></div>`
        : "";

    const power = this._num(ids.potencia);
    const energy = this._num(ids.energia);
    const powerUnit = this._unit(ids.potencia, "W");
    const energyUnit = this._unit(ids.energia, "kWh");
    const tiles = [
      this._tileHTML({
        entityId: ids.potencia,
        icon: "mdi:flash",
        labelKey: "power_now",
        value: power === null ? "—" : this._fmt(power, powerDigits(power)),
        unit: power === null ? "" : powerUnit,
        sub: this._l("power_now_sub"),
        na: power === null,
      }),
      this._tileHTML({
        entityId: ids.energia,
        icon: "mdi:lightning-bolt",
        labelKey: "energy_total",
        value: energy === null ? "—" : this._fmt(energy, energyDigits()),
        unit: energy === null ? "" : energyUnit,
        sub: this._l("energy_total_sub"),
        na: energy === null,
      }),
    ].join("");

    return `${plug}${offNote}
      <div class="tiles">${tiles}</div>
      ${this._thresholdHTML(ids)}`;
  }

  _thresholdHTML(ids) {
    const key = "consumo_apagado";
    const st = this._state(ids[key]);
    const pending = this._pending[key];
    const pendingNumber = pending && typeof pending.value === "number" ? pending.value : null;
    const meta = thresholdMeta(st, THRESHOLD_FALLBACK, pendingNumber);
    this._renderedSliders[key] = meta;
    const busy = this._busy === key;
    const disabled = !meta.available || busy;
    const text = meta.available
      ? `${formatNumber(meta.value, this._localeTag(), meta.digits)}${meta.unit ? ` ${meta.unit}` : ""}`
      : "—";
    return `<div class="threshold ${disabled ? "disabled" : ""} ${busy ? "busy" : ""}">
      <div class="threshold-head">
        <span class="threshold-title"><ha-icon icon="mdi:flash-off"></ha-icon><span>${esc(this._l("threshold_label"))}</span></span>
        <output class="threshold-val ${meta.available ? "" : "na"}">${esc(text)}</output>
      </div>
      <input type="range" data-key="${key}" min="${meta.min}" max="${meta.max}" step="${meta.step}" value="${meta.value.toFixed(meta.digits)}" style="--pct:${meta.pct.toFixed(2)}%" aria-label="${esc(this._l("threshold_aria", { value: text }))}" ${disabled ? "disabled" : ""}>
      <p class="threshold-help">${esc(this._l("threshold_helper"))}</p>
    </div>`;
  }

  // ---------------------------------------------------------------------------
  // Section: Schedule (automatic switch + timeline + on/off time pickers)
  // ---------------------------------------------------------------------------

  /** "00:30 → 01:30" or "Sin horas", shared by the collapsed chip and the header pill tooltip. */
  _scheduleRange(sched) {
    return sched.valid
      ? `${formatMinutes(sched.on)} → ${formatMinutes(sched.off)}`
      : this._l("schedule_no_times");
  }

  _scheduleSectionHTML(ids) {
    const open = this._isSectionOpen("schedule");
    const auto = this._auto(ids);
    const onTime = this._time(ids, "hora_on");
    const offTime = this._time(ids, "hora_off");
    const sched = scheduleInfo({
      auto: auto.on,
      on: onTime.minutes,
      off: offTime.minutes,
      now: Date.now(),
    });

    let summary = "";
    if (!open) {
      const autoMissing = !auto.st && !auto.hasPending;
      const tone = autoMissing ? "grey" : auto.on ? "green" : "grey";
      const range = this._scheduleRange(sched);
      const prefix = autoMissing ? "" : `${this._l(auto.on ? "auto_value_on" : "auto_value_off")} · `;
      summary = `<span class="count-chip tone-${tone}"><ha-icon icon="mdi:calendar-clock" style="--mdc-icon-size:12px"></ha-icon>${esc(prefix + range)}</span>`;
    }

    return `<section class="section schedule ${open ? "" : "collapsed"}">
      ${this._sectionHeadHTML("schedule", "section_schedule", summary)}
      <div class="section-body">${this._scheduleBodyHTML(ids, auto, onTime, offTime, sched)}</div>
    </section>`;
  }

  _scheduleBodyHTML(ids, auto, onTime, offTime, sched) {
    const autoMissing = !auto.st && !auto.hasPending;
    const autoBusy = this._busy === "auto";
    const autoDisabled = !auto.available || autoBusy;
    let autoDesc;
    if (!auto.available) autoDesc = this._l("state_unavailable");
    else if (auto.hasPending) autoDesc = this._l(auto.pendingValue ? "auto_turning_on" : "auto_turning_off");
    else if (!auto.on) autoDesc = this._l("auto_desc_off");
    else if (sched.valid) {
      autoDesc = this._l("auto_desc_on", {
        on: formatMinutes(sched.on),
        off: formatMinutes(sched.off),
      });
    } else autoDesc = this._l("auto_desc_on_no_times");

    const autoControl = `<button type="button" class="control auto tone-green ${auto.on ? "on" : ""}" role="switch" aria-checked="${auto.on}" aria-label="${esc(this._l("auto_toggle_aria"))}" data-action="toggle" data-key="auto" ${autoDisabled ? "disabled" : ""}>
      <span class="control-icon"><ha-icon icon="mdi:calendar-sync"></ha-icon></span>
      <span class="control-text">
        <span class="control-label">${esc(this._l("auto_label"))}</span>
        <span class="control-value">${esc(autoDesc)}</span>
      </span>
      <span class="mini-switch" aria-hidden="true"><span class="mini-knob"></span></span>
    </button>`;

    const timeline = this._timelineHTML(sched);
    const timeGrid = `<div class="time-grid">
      ${this._timeTileHTML(ids, "hora_on", "time_on_label", "time_on_sub", "time_aria_on", "mdi:power", "on")}
      ${this._timeTileHTML(ids, "hora_off", "time_off_label", "time_off_sub", "time_aria_off", "mdi:power-standby", "off")}
    </div>`;

    let notes = "";
    if (sched.auto && !sched.valid) {
      notes += `<div class="note tone-amber"><ha-icon icon="mdi:alert-outline"></ha-icon><span>${esc(this._l("schedule_bad_times"))}</span></div>`;
    }
    if (!autoMissing && !auto.on && !auto.hasPending) {
      notes += `<div class="note info"><ha-icon icon="mdi:information-outline"></ha-icon><span>${esc(this._l("schedule_off_note"))}</span></div>`;
    }

    return `${autoControl}${timeline}${timeGrid}${notes}`;
  }

  _timelineHTML(sched) {
    const nowPct = clamp((sched.nowSeconds / 60 / 1440) * 100, 0, 100);
    const windows = sched.segments
      .map((seg) => {
        const left = (seg.start / 1440) * 100;
        const width = ((seg.end - seg.start) / 1440) * 100;
        const cls = `day-window${sched.auto ? "" : " off"}${sched.auto && sched.active ? " active" : ""}`;
        return `<span class="${cls}" style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%"></span>`;
      })
      .join("");

    let chip;
    if (!sched.auto) {
      chip = `<span class="count-chip tone-grey"><ha-icon icon="mdi:calendar-remove" style="--mdc-icon-size:12px"></ha-icon>${esc(this._l("schedule_disabled"))}</span>`;
    } else if (!sched.valid || !sched.next) {
      chip = `<span class="count-chip tone-amber"><ha-icon icon="mdi:calendar-alert" style="--mdc-icon-size:12px"></ha-icon>${esc(this._l("schedule_no_times"))}</span>`;
    } else {
      const key = sched.next.type === "on" ? "schedule_next_on" : "schedule_next_off";
      const tone = sched.next.type === "on" ? "blue" : "grey";
      chip = `<span class="count-chip tone-${tone}"><ha-icon icon="mdi:timer-outline" style="--mdc-icon-size:12px"></ha-icon>${esc(this._l(key, { duration: this._durationText(sched.next.minutesUntil) }))}</span>`;
    }

    const ticks = [0, 6, 12, 18, 24]
      .map((hour, i) => {
        const cls = i === 0 ? " first" : i === 4 ? " last" : "";
        return `<span class="day-tick${cls}" style="left:${((hour / 24) * 100).toFixed(2)}%">${String(hour).padStart(2, "0")}:00</span>`;
      })
      .join("");

    const aria = sched.valid
      ? this._l("timeline_aria", { on: formatMinutes(sched.on), off: formatMinutes(sched.off) })
      : this._l("timeline_aria_invalid");
    const windowLegend = sched.valid
      ? this._l("schedule_legend_window", { duration: this._durationText(sched.durationMinutes) })
      : this._l("schedule_no_times");

    return `<div class="timeline-card">
      <div class="timeline-head">
        <span class="timeline-title"><ha-icon icon="mdi:clock-outline"></ha-icon><span>${esc(this._l("schedule_title"))}</span></span>
        ${chip}
      </div>
      <div class="day-bar" role="img" aria-label="${esc(aria)}">
        ${windows}
        <span class="day-now" style="left:${nowPct.toFixed(2)}%"></span>
      </div>
      <div class="day-ticks" aria-hidden="true">${ticks}</div>
      <div class="timeline-legend">
        <span class="legend-item ${sched.auto ? "tone-blue" : ""}"><span class="swatch${sched.auto ? "" : " muted"}"></span>${esc(windowLegend)}</span>
        <span class="legend-item"><span class="swatch now"></span>${esc(this._l("schedule_legend_now", { time: formatMinutes(sched.nowMinutes) }))}</span>
      </div>
    </div>`;
  }

  _timeTileHTML(ids, key, labelKey, subKey, ariaKey, icon, tone) {
    const info = this._time(ids, key);
    const busy = this._busy === key;
    const value = info.available ? timeInputValue(info.minutes) : "";
    this._renderedTimes[key] = value;
    const control = info.available
      ? `<input type="time" class="time-input" data-key="${key}" value="${esc(value)}" aria-label="${esc(this._l(ariaKey))}" ${busy ? "disabled" : ""}>`
      : `<span class="time-value na" title="${esc(this._l("time_unavailable"))}">—</span>`;
    return `<div class="time-tile ${tone}${info.available ? "" : " na"}${busy ? " busy" : ""}">
      <span class="time-top"><ha-icon icon="${icon}"></ha-icon><span>${esc(this._l(labelKey))}</span></span>
      ${control}
      <span class="time-sub">${esc(this._l(subKey))}</span>
    </div>`;
  }

  // ---------------------------------------------------------------------------
  // Interactions
  // ---------------------------------------------------------------------------

  /** Attributes that turn an element into a Home Assistant "more info" trigger when its entity exists. */
  _moreInfoAttrs(entityId) {
    if (!this._state(entityId)) return "disabled";
    return `data-action="more-info" data-entity="${esc(entityId)}" title="${esc(this._l("open_history"))}"`;
  }

  _openMoreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        detail: { entityId },
        bubbles: true,
        composed: true,
      }),
    );
  }

  _handleClick(e) {
    const target = e.target instanceof Element ? e.target.closest("[data-action]") : null;
    if (!target || target.disabled) return;
    const action = target.dataset.action;
    if (action === "dismiss-error") {
      this._clearError();
      this._render();
    } else if (action === "toggle") {
      this._toggle(target.dataset.key);
    } else if (action === "press-boton") {
      this._pressBoton();
    } else if (action === "collapse") {
      const key = target.dataset.section;
      if (key && SECTION_KEYS.includes(key)) {
        if (this._prefsKey !== this._storageKey()) this._initSectionPrefs();
        this._sectionOpen[key] = !this._isSectionOpen(key);
        const prefs = this._effectiveSectionPrefs();
        this._sectionPrefs = prefs;
        // An explicit toggle wins over a still in-flight profile read.
        this._prefsToken += 1;
        this._prefsLoading = false;
        this._prefsLoaded = true;
        this._pushUserData(this._prefsKey, prefs);
        this._render();
      }
    } else if (action === "more-info") {
      this._openMoreInfo(target.dataset.entity);
    }
  }

  _toggle(key) {
    if (key !== "enchufe" && key !== "auto") return;
    const id = this._entities()[key];
    if (!id) return;
    const st = this._state(id);
    const pending = this._pending[key];
    const hasPending = pending && typeof pending.value === "boolean";
    if ((!isAvailable(st) && !hasPending) || this._busy === key) return;
    const current = hasPending ? pending.value : isOn(st);
    const next = !current;
    const domain = id.split(".")[0];
    if (domain !== "switch" && domain !== "input_boolean") return;
    this._setPending(key, id, next);
    this._run(key, () => this._hass.callService(domain, next ? "turn_on" : "turn_off", { entity_id: id }));
  }

  /** Press the physical purifier button through the SwitchBot Bot (momentary action). */
  _pressBoton() {
    const id = this._entities().boton;
    if (!id) return;
    const st = this._state(id);
    if (!isAvailable(st) || this._busy === "boton") return;
    const domain = id.split(".")[0];
    if (domain !== "switch" && domain !== "button") return;

    this._clearError();
    this._botonFlash = true;
    if (this._botonFlashTimer) clearTimeout(this._botonFlashTimer);
    this._botonFlashTimer = setTimeout(() => {
      this._botonFlashTimer = null;
      this._botonFlash = false;
      this._renderIfChanged();
    }, BOTON_FLASH_MS);

    this._run("boton", () => {
      if (domain === "button") {
        return this._hass.callService("button", "press", { entity_id: id });
      }
      // SwitchBot Bot in "press" mode: switch.turn_on triggers a single press.
      return this._hass.callService("switch", "turn_on", { entity_id: id });
    });
  }

  _handleInput(e) {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || input.type !== "range" || input.dataset.key !== "consumo_apagado") {
      return;
    }
    this._dragging = "consumo_apagado";
    const value = parseFloat(input.value);
    if (!Number.isFinite(value)) return;
    const min = parseFloat(input.min);
    const max = parseFloat(input.max);
    const pct = max > min ? clamp(((value - min) / (max - min)) * 100, 0, 100) : 0;
    input.style.setProperty("--pct", `${pct.toFixed(2)}%`);
    const output = input.closest(".threshold")?.querySelector(".threshold-val");
    if (output) {
      const meta = this._renderedSliders.consumo_apagado;
      const digits = meta?.digits ?? 0;
      const unit = meta?.unit || "";
      output.textContent = `${formatNumber(value, this._localeTag(), digits)}${unit ? ` ${unit}` : ""}`;
    }
  }

  _handleChange(e) {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || !input.dataset.key) return;
    const key = input.dataset.key;

    if (input.type === "range" && key === "consumo_apagado") {
      this._dragging = null;
      this._commitThreshold(input);
      return;
    }

    if (input.type === "time" && (key === "hora_on" || key === "hora_off")) {
      this._commitTime(key, input.value);
    }
  }

  _commitThreshold(input) {
    const key = "consumo_apagado";
    const id = this._entities()[key];
    const value = parseFloat(input.value);
    if (!id || !Number.isFinite(value) || this._busy === key) {
      this._render();
      return;
    }
    const st = this._state(id);
    const current = isAvailable(st) ? toNumber(st.state) : null;
    if (current !== null && Math.abs(current - value) < 1e-9) {
      this._render();
      return;
    }
    this._setPending(key, id, value);
    this._run(key, () => this._hass.callService("input_number", "set_value", { entity_id: id, value }));
  }

  _commitTime(key, raw) {
    const id = this._entities()[key];
    const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(raw || ""));
    if (!id || !match) {
      this._render();
      return;
    }
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) {
      this._render();
      return;
    }
    if (this._busy === key) {
      this._render();
      return;
    }
    const time = `${match[1]}:${match[2]}:${match[3] || "00"}`;
    const st = this._state(id);
    if (stateTimeSeconds(st) === time) {
      this._render();
      return;
    }
    this._setPending(key, id, time);
    this._run(key, () => this._hass.callService("input_datetime", "set_datetime", { entity_id: id, time }));
  }
}

customElements.define(CARD_TAG, AirPurifierCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: CARD_TAG,
  name: CARD_NAME,
  description: CARD_DESCRIPTION,
  preview: true,
  documentationURL: DOCUMENTATION_URL,
});

console.info(
  `%c AIR-PURIFIER-CARD %c v${CARD_VERSION} `,
  "color: white; background: #0ea5e9; font-weight: 700;",
  "color: #0ea5e9; background: white; font-weight: 700;",
);
