export const CARD_CSS = `
  :host {
    display: block;
    --ap-text: var(--primary-text-color, #1f2937);
    --ap-muted: var(--secondary-text-color, #6b7280);
    --ap-card: var(--ha-card-background, var(--card-background-color, #ffffff));
    --ap-fill: color-mix(in srgb, var(--ap-text) 5%, transparent);
    --ap-fill-strong: color-mix(in srgb, var(--ap-text) 9%, transparent);
    --ap-line: color-mix(in srgb, var(--ap-text) 10%, transparent);
    --ap-accent: #0ea5e9;
    --ap-cyan: #06b6d4;
    --ap-blue: #3b82f6;
    --ap-violet: #8b5cf6;
    --ap-green: #10b981;
    --ap-amber: #f59e0b;
    --ap-red: #ef4444;
    --ap-grey: #94a3b8;
  }
  * { box-sizing: border-box; }
  ha-icon { display: inline-flex; pointer-events: none; }
  button { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  button:disabled { cursor: default; }
  .entity-link {
    cursor: pointer;
    transition: background .2s, border-color .2s, box-shadow .2s, transform .08s;
  }
  .entity-link:hover:not(:disabled) { background: var(--ap-fill-strong); }
  .entity-link:active:not(:disabled) { transform: scale(.98); }
  .entity-link:focus-visible,
  .control:focus-visible,
  .section-head:focus-visible,
  .icon-btn:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--ap-accent) 70%, transparent);
    outline-offset: 2px;
  }
  .entity-link:disabled { cursor: default; }
  .tile:disabled, .gauge-wrap:disabled, .status:disabled { opacity: 1; }
  .tone-green { --tone: var(--ap-green); }
  .tone-cyan { --tone: var(--ap-cyan); }
  .tone-blue { --tone: var(--ap-blue); }
  .tone-violet { --tone: var(--ap-violet); }
  .tone-amber { --tone: var(--ap-amber); }
  .tone-red { --tone: var(--ap-red); }
  .tone-grey { --tone: var(--ap-grey); }

  .card {
    position: relative;
    overflow: hidden;
    padding: 18px;
    color: var(--ap-text);
    background: var(--ap-card);
    border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--ap-line));
    border-radius: var(--ha-card-border-radius, 24px);
    box-shadow: var(--ha-card-box-shadow, none);
    container-type: inline-size;
    font-size: 14px;
    line-height: 1.3;
  }

  /* Header ---------------------------------------------------------------- */
  .head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .brand { display: flex; align-items: center; gap: 11px; flex: 1 1 auto; min-width: 0; }
  .head-side { display: flex; flex-direction: column; align-items: flex-end; gap: 5px; flex: 0 0 auto; min-width: 0; max-width: 70%; }
  .head-sched {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
    font-size: 10.5px;
    font-weight: 600;
    line-height: 1.2;
    color: color-mix(in oklab, var(--tone, var(--ap-grey)) 72%, var(--ap-text));
    white-space: nowrap;
  }
  .head-sched ha-icon { flex: none; --mdc-icon-size: 13px; }
  .head-sched span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .logo {
    position: relative;
    display: grid;
    place-items: center;
    flex: none;
    width: 42px;
    height: 42px;
    border-radius: 14px;
    color: #fff;
    background: linear-gradient(135deg, #06b6d4, #0ea5e9 55%, #4f46e5);
    box-shadow: 0 6px 16px color-mix(in srgb, var(--ap-cyan) 35%, transparent);
    --mdc-icon-size: 24px;
  }
  .logo.live::after {
    content: "";
    position: absolute;
    inset: -4px;
    border-radius: 18px;
    border: 2px solid color-mix(in srgb, var(--ap-cyan) 55%, transparent);
    animation: ap-pulse 2.4s ease-out infinite;
  }
  .titles { min-width: 0; }
  .title {
    font-size: 17px;
    font-weight: 700;
    letter-spacing: -0.2px;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .subtitle {
    margin-top: 1px;
    font-size: 12px;
    color: var(--ap-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: none;
    padding: 6px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
    color: color-mix(in oklab, var(--tone) 74%, var(--ap-text));
    background: color-mix(in srgb, var(--tone) 13%, transparent);
    border: 1px solid color-mix(in srgb, var(--tone) 22%, transparent);
  }
  .status.entity-link:hover:not(:disabled) {
    background: color-mix(in srgb, var(--tone) 20%, transparent);
    border-color: color-mix(in srgb, var(--tone) 38%, transparent);
  }
  .status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--tone); flex: none; }
  .status.on .status-dot { animation: ap-blink 1.6s ease-in-out infinite; }

  /* Banners --------------------------------------------------------------- */
  .alert {
    display: flex;
    flex-direction: column;
    gap: 7px;
    margin-top: 12px;
    padding: 10px 12px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--tone) 11%, transparent);
    border: 1px solid color-mix(in srgb, var(--tone) 26%, transparent);
  }
  .alert-head {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 13px;
    font-weight: 600;
    color: color-mix(in oklab, var(--tone) 74%, var(--ap-text));
  }
  .alert-head ha-icon { --mdc-icon-size: 18px; }
  .alert-head .grow { flex: 1; min-width: 0; }
  .icon-btn {
    display: grid;
    place-items: center;
    flex: none;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    color: inherit;
    background: transparent;
    --mdc-icon-size: 17px;
  }
  .icon-btn:hover { background: color-mix(in srgb, var(--tone) 14%, transparent); }

  /* Chips ----------------------------------------------------------------- */
  .count-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
    padding: 4px 8px;
    border-radius: 999px;
    font-size: 10.5px;
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--ap-muted);
    background: var(--ap-fill);
  }
  .count-chip > ha-icon { flex: none; }
  .count-chip.tone-green,
  .count-chip.tone-cyan,
  .count-chip.tone-blue,
  .count-chip.tone-violet,
  .count-chip.tone-amber,
  .count-chip.tone-red {
    color: color-mix(in oklab, var(--tone) 74%, var(--ap-text));
    background: color-mix(in srgb, var(--tone) 13%, transparent);
  }

  /* Hero ------------------------------------------------------------------ */
  .hero { display: flex; justify-content: center; margin-top: 14px; padding: 6px 0 2px; }
  .gauge-wrap {
    position: relative;
    display: block;
    flex: none;
    width: 168px;
    height: 168px;
    margin: 0 auto;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
  }
  .gauge-wrap.entity-link:hover:not(:disabled) { background: color-mix(in srgb, var(--ap-text) 4%, transparent); }
  .gauge { display: block; width: 100%; height: 100%; transform: rotate(-90deg); }
  .gauge-track { fill: none; stroke: var(--ap-fill-strong); stroke-width: 9; transition: stroke .3s; }
  .gauge-wrap.off .gauge-track { stroke: color-mix(in srgb, var(--ap-grey) 42%, transparent); }
  .gauge-arc {
    fill: none;
    stroke: var(--tone, var(--ap-accent));
    stroke-width: 9;
    stroke-linecap: round;
    transition: stroke-dashoffset .7s cubic-bezier(.22, .61, .36, 1), stroke .3s;
    filter: drop-shadow(0 2px 7px color-mix(in srgb, var(--tone, var(--ap-accent)) 48%, transparent));
  }
  .gauge-wrap.off .gauge-arc { opacity: 0; }
  /* Pulsing halo around the ring while the purifier is running; faster with fan speed. */
  .gauge-wrap.on::before {
    content: "";
    position: absolute;
    inset: 5.3%;
    border-radius: 50%;
    border: 2px solid color-mix(in srgb, var(--tone, var(--ap-accent)) 62%, transparent);
    animation: ap-ring 2.3s ease-out infinite;
    pointer-events: none;
  }
  .gauge-wrap.speed-low::before { animation-duration: 3.4s; }
  .gauge-wrap.speed-medium::before { animation-duration: 2.3s; }
  .gauge-wrap.speed-high::before { animation-duration: 1.45s; }
  .gauge-center {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    pointer-events: none;
  }
  .gauge-icon {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    color: var(--ap-muted);
    background: var(--ap-fill);
    --mdc-icon-size: 23px;
    transition: background .25s, color .25s, box-shadow .25s;
  }
  .gauge-wrap.off .gauge-icon { background: var(--ap-fill-strong); }
  .gauge-wrap.on .gauge-icon {
    color: #fff;
    background: linear-gradient(135deg, color-mix(in srgb, var(--tone) 70%, #fff), var(--tone));
    box-shadow: 0 4px 14px color-mix(in srgb, var(--tone) 42%, transparent);
  }
  .gauge-icon.low ha-icon { animation: ap-spin 3.2s linear infinite; }
  .gauge-icon.medium ha-icon { animation: ap-spin 1.9s linear infinite; }
  .gauge-icon.high ha-icon { animation: ap-spin 1s linear infinite; }
  .gauge-value {
    max-width: 100%;
    padding: 0 14px;
    font-size: 22px;
    font-weight: 700;
    line-height: 1.08;
    letter-spacing: -0.4px;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .gauge-value.len-md { font-size: 19px; letter-spacing: -0.3px; }
  .gauge-value.len-lg { font-size: 15px; letter-spacing: -0.2px; }
  .gauge-wrap.on .gauge-value { color: color-mix(in oklab, var(--tone) 78%, var(--ap-text)); }
  .gauge-label {
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--ap-muted);
  }
  .gauge-wrap.on .gauge-label { color: color-mix(in oklab, var(--tone) 68%, var(--ap-muted)); }

  /* Sections -------------------------------------------------------------- */
  .section { margin-top: 16px; }
  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    min-height: 30px;
    margin: 0 0 9px;
    padding: 0;
    border: 0;
    background: transparent;
    text-align: left;
  }
  .section-head:focus-visible { outline: none; }
  .section-head:focus-visible .section-btn {
    outline: 2px solid color-mix(in srgb, var(--ap-accent) 70%, transparent);
    outline-offset: 2px;
  }
  .section-title {
    flex: none;
    margin: 0;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: .09em;
    text-transform: uppercase;
    color: var(--ap-muted);
  }
  .section-actions { display: inline-flex; align-items: center; justify-content: flex-end; gap: 6px; min-width: 0; }
  .section-btn {
    display: grid;
    place-items: center;
    flex: none;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 0;
    border-radius: 9px;
    color: var(--ap-muted);
    background: var(--ap-fill);
    --mdc-icon-size: 18px;
    transition: background .2s, color .2s;
  }
  .section-head:hover .section-btn { background: var(--ap-fill-strong); color: var(--ap-text); }
  .section.collapsed .section-head { margin-bottom: 0; }
  .section.collapsed .section-body { display: none; }

  /* Control rows (SwitchBot button, plug, auto) --------------------------- */
  .control {
    display: flex;
    align-items: center;
    gap: 11px;
    width: 100%;
    padding: 11px 12px;
    border: 1px solid transparent;
    border-radius: 16px;
    text-align: left;
    background: var(--ap-fill);
    transition: background .2s, border-color .2s, transform .08s;
  }
  .control:hover:not(:disabled) { background: var(--ap-fill-strong); }
  .control:active:not(:disabled) { transform: scale(.99); }
  .control.on {
    background: color-mix(in srgb, var(--tone) 12%, transparent);
    border-color: color-mix(in srgb, var(--tone) 30%, transparent);
  }
  .control:disabled { opacity: .55; }
  .control-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: 11px;
    background: var(--ap-fill-strong);
    color: var(--ap-muted);
    transition: background .2s, color .2s;
    --mdc-icon-size: 20px;
  }
  .control.on .control-icon {
    background: color-mix(in srgb, var(--tone) 18%, transparent);
    color: color-mix(in oklab, var(--tone) 76%, var(--ap-text));
  }
  .control-text { display: flex; flex-direction: column; gap: 1px; flex: 1; min-width: 0; }
  .control-label { font-size: 13.5px; font-weight: 600; line-height: 1.25; }
  .control-value { font-size: 11px; line-height: 1.35; color: var(--ap-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  /* SwitchBot press button */
  .control.boton { border-color: transparent; }
  .control.boton .control-icon {
    color: #fff;
    background: linear-gradient(135deg, #06b6d4, #0ea5e9 55%, #6366f1);
    box-shadow: 0 4px 12px color-mix(in srgb, var(--ap-cyan) 30%, transparent);
  }
  .control.boton.pressing {
    background: color-mix(in srgb, var(--ap-blue) 12%, transparent);
    border-color: color-mix(in srgb, var(--ap-blue) 32%, transparent);
  }
  .control.boton.pressing .control-icon { animation: ap-tap .45s ease; }
  .press-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex: none;
    padding: 7px 11px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    line-height: 1;
    white-space: nowrap;
    color: color-mix(in oklab, var(--ap-blue) 76%, var(--ap-text));
    background: color-mix(in srgb, var(--ap-blue) 14%, transparent);
    transition: background .2s, color .2s;
    --mdc-icon-size: 15px;
  }
  .control.boton:hover:not(:disabled) .press-chip { background: color-mix(in srgb, var(--ap-blue) 24%, transparent); }
  .control.boton.pressing .press-chip { color: #fff; background: var(--ap-blue); }
  .press-chip ha-icon.spin { animation: ap-spin .9s linear infinite; }

  /* Mini switch ------------------------------------------------------------ */
  .mini-switch {
    position: relative;
    flex: none;
    width: 34px;
    height: 20px;
    border-radius: 999px;
    background: var(--ap-fill-strong);
    transition: background .2s;
  }
  .mini-knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--ap-card);
    box-shadow: 0 1px 3px rgba(0, 0, 0, .3);
    transition: transform .22s cubic-bezier(.3, 1.4, .5, 1), background .2s;
  }
  .on > .mini-switch { background: var(--tone, var(--ap-accent)); }
  .on > .mini-switch .mini-knob { transform: translateX(14px); background: #fff; }

  /* Notes ------------------------------------------------------------------ */
  .note {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-top: 10px;
    padding: 9px 11px;
    border-radius: 13px;
    background: color-mix(in srgb, var(--tone, var(--ap-amber)) 11%, transparent);
    border: 1px solid color-mix(in srgb, var(--tone, var(--ap-amber)) 22%, transparent);
    color: color-mix(in oklab, var(--tone, var(--ap-amber)) 70%, var(--ap-text));
    font-size: 12px;
    line-height: 1.4;
  }
  .note ha-icon { flex: none; margin-top: 1px; --mdc-icon-size: 16px; }
  .note.info { --tone: var(--ap-cyan); }
  .note:first-child { margin-top: 0; }
  .note + .tiles { margin-top: 10px; }

  /* Tiles ------------------------------------------------------------------ */
  .tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 8px; }
  .tile {
    display: block;
    width: 100%;
    min-width: 0;
    padding: 10px 11px;
    border: 0;
    border-radius: 15px;
    text-align: left;
    background: var(--ap-fill);
  }
  .tile-top {
    display: flex;
    align-items: center;
    gap: 5px;
    color: var(--ap-muted);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: .04em;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .tile-top ha-icon { flex: none; --mdc-icon-size: 13px; }
  .tile-top span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .tile-value {
    display: block;
    margin-top: 4px;
    font-size: 18px;
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: -0.3px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: color-mix(in oklab, var(--tone, var(--ap-text)) 82%, var(--ap-text));
  }
  .tile-value .unit { margin-left: 2px; font-size: 11.5px; font-weight: 600; letter-spacing: 0; color: var(--ap-muted); }
  .tile-value.na { color: var(--ap-muted); font-weight: 600; }
  .tile-sub { display: block; margin-top: 1px; font-size: 10.5px; color: var(--ap-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  /* Threshold slider ------------------------------------------------------- */
  .threshold {
    margin-top: 8px;
    padding: 11px 12px 10px;
    border-radius: 16px;
    background: var(--ap-fill);
    transition: opacity .2s;
  }
  .threshold.disabled { opacity: .55; }
  .threshold.busy { opacity: .75; }
  .threshold-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .threshold-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: .06em;
    text-transform: uppercase;
    color: var(--ap-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .threshold-title ha-icon { flex: none; --mdc-icon-size: 15px; }
  .threshold-title span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .threshold-val {
    flex: none;
    min-width: 58px;
    padding: 3px 8px;
    border-radius: 8px;
    text-align: center;
    background: color-mix(in srgb, var(--ap-accent) 13%, transparent);
    color: color-mix(in oklab, var(--ap-accent) 72%, var(--ap-text));
    font-size: 12.5px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
    white-space: nowrap;
  }
  .threshold-val.na { background: var(--ap-fill-strong); color: var(--ap-muted); }
  .threshold input[type="range"] { margin-top: 6px; --sl-tone: var(--ap-accent); }
  .threshold-help { margin: 2px 0 0; font-size: 11px; line-height: 1.4; color: var(--ap-muted); }

  input[type="range"] {
    -webkit-appearance: none;
    appearance: none;
    display: block;
    width: 100%;
    height: 22px;
    margin: 0;
    padding: 0;
    background: transparent;
    cursor: pointer;
    --pct: 0%;
    --sl-tone: var(--tone, var(--ap-accent));
  }
  input[type="range"]:focus { outline: none; }
  input[type="range"]::-webkit-slider-runnable-track {
    height: 6px;
    border-radius: 999px;
    background: linear-gradient(to right, var(--sl-tone) 0%, var(--sl-tone) var(--pct), var(--ap-fill-strong) var(--pct), var(--ap-fill-strong) 100%);
  }
  input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 18px;
    height: 18px;
    margin-top: -6px;
    border-radius: 50%;
    border: 2px solid var(--sl-tone);
    background: #fff;
    box-shadow: 0 1px 5px rgba(0, 0, 0, .28);
    transition: transform .15s ease;
  }
  input[type="range"]:hover::-webkit-slider-thumb { transform: scale(1.08); }
  input[type="range"]:active::-webkit-slider-thumb { transform: scale(1.2); }
  input[type="range"]:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 4px color-mix(in srgb, var(--sl-tone) 25%, transparent); }
  input[type="range"]::-moz-range-track { height: 6px; border-radius: 999px; background: var(--ap-fill-strong); }
  input[type="range"]::-moz-range-progress { height: 6px; border-radius: 999px; background: var(--sl-tone); }
  input[type="range"]::-moz-range-thumb {
    width: 14px;
    height: 14px;
    border: 2px solid var(--sl-tone);
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 5px rgba(0, 0, 0, .28);
  }
  input[type="range"]:disabled { opacity: .4; cursor: default; }

  /* Schedule timeline ------------------------------------------------------ */
  .timeline-card {
    margin-top: 10px;
    padding: 11px 12px 10px;
    border-radius: 16px;
    background: var(--ap-fill);
  }
  .timeline-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
  .timeline-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: none;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: .06em;
    text-transform: uppercase;
    color: var(--ap-muted);
    white-space: nowrap;
  }
  .timeline-title ha-icon { --mdc-icon-size: 15px; }
  .timeline-head .count-chip { flex: 0 1 auto; }
  .day-bar {
    position: relative;
    height: 12px;
    margin: 0 1px;
    border-radius: 999px;
    background: var(--ap-fill-strong);
  }
  .day-window {
    position: absolute;
    top: 0;
    bottom: 0;
    border-radius: 999px;
    background: linear-gradient(90deg, #06b6d4, #0ea5e9 55%, #6366f1);
    opacity: .55;
    transition: opacity .3s, background .3s;
  }
  .day-window.active {
    opacity: 1;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--ap-accent) 18%, transparent);
  }
  .day-window.off { background: var(--ap-grey); opacity: .45; }
  .day-now {
    position: absolute;
    top: -4px;
    bottom: -4px;
    width: 2px;
    margin-left: -1px;
    border-radius: 2px;
    background: var(--ap-text);
    box-shadow: 0 0 0 2px var(--ap-card);
    z-index: 1;
  }
  .day-now::before {
    content: "";
    position: absolute;
    top: -3px;
    left: 50%;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--ap-text);
    transform: translateX(-50%);
    box-shadow: 0 0 0 2px var(--ap-card);
  }
  .day-ticks { position: relative; height: 14px; margin: 6px 1px 0; }
  .day-tick {
    position: absolute;
    top: 0;
    transform: translateX(-50%);
    font-size: 9.5px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    color: var(--ap-muted);
    white-space: nowrap;
  }
  .day-tick.first { transform: none; }
  .day-tick.last { transform: translateX(-100%); }
  .timeline-legend { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 4px; }
  .legend-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    font-size: 10.5px;
    color: var(--ap-muted);
    white-space: nowrap;
  }
  .legend-item.tone-blue { color: color-mix(in oklab, var(--ap-blue) 72%, var(--ap-text)); }
  .swatch {
    flex: none;
    width: 14px;
    height: 6px;
    border-radius: 999px;
    background: linear-gradient(90deg, #06b6d4, #0ea5e9 55%, #6366f1);
  }
  .swatch.muted { background: var(--ap-grey); opacity: .6; }
  .swatch.now { width: 2px; height: 12px; border-radius: 2px; background: var(--ap-text); }

  /* Time pickers ----------------------------------------------------------- */
  .time-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 8px; }
  .time-tile {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    padding: 10px 12px;
    border-radius: 15px;
    background: var(--ap-fill);
    transition: opacity .2s;
  }
  .time-tile.disabled { opacity: .55; }
  .time-tile.busy { opacity: .75; }
  .time-top {
    display: flex;
    align-items: center;
    gap: 5px;
    color: var(--ap-muted);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: .04em;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .time-top ha-icon { flex: none; --mdc-icon-size: 13px; }
  .time-tile.on .time-top ha-icon { color: var(--ap-blue); }
  .time-tile.off .time-top ha-icon { color: var(--ap-violet); }
  .time-input {
    width: 100%;
    min-width: 0;
    height: 30px;
    margin: 0;
    padding: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: var(--ap-text);
    font: inherit;
    font-size: 19px;
    font-weight: 700;
    letter-spacing: -0.3px;
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
  }
  .time-input::-webkit-calendar-picker-indicator { opacity: .5; cursor: pointer; }
  .time-input:hover::-webkit-calendar-picker-indicator { opacity: .9; }
  .time-input:focus-visible::-webkit-calendar-picker-indicator { opacity: 1; }
  .time-input:disabled { opacity: .55; }
  .time-value { display: block; height: 30px; font-size: 19px; font-weight: 700; line-height: 30px; letter-spacing: -0.3px; }
  .time-value.na { color: var(--ap-muted); font-weight: 600; }
  .time-sub { font-size: 10.5px; color: var(--ap-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  /* Empty state ------------------------------------------------------------ */
  .empty { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 26px 10px; text-align: center; }
  .empty .logo { width: 48px; height: 48px; border-radius: 16px; }
  .empty-text { max-width: 330px; font-size: 13px; line-height: 1.5; color: var(--ap-muted); }

  /* Container queries (card inner width) ----------------------------------- */
  @container (max-width: 479px) {
    /* Slightly smaller subtitle so the model name fits next to the status column. */
    .subtitle { font-size: 11px; }
  }
  @container (max-width: 419px) {
    /* Keeps the full model name visible on typical 388–400 px cards. */
    .subtitle { font-size: 10.5px; }
  }
  @container (max-width: 359px) {
    /* Very narrow cards: let the model name wrap instead of cutting it with an ellipsis. */
    .subtitle { white-space: normal; overflow: visible; text-overflow: clip; line-height: 1.25; }
    .title { font-size: 15px; }
    .head-sched { font-size: 10px; gap: 3px; }
    .head-sched ha-icon { --mdc-icon-size: 12px; }
  }
  @container (min-width: 560px) {
    .gauge-wrap { width: 184px; height: 184px; }
    .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @container (max-width: 350px) {
    /* Very narrow cards: keep section controls compact. */
    .press-chip { padding: 7px 9px; font-size: 11px; }
    .control { gap: 9px; padding: 10px; }
    .timeline-head { gap: 6px; }
    .timeline-title { font-size: 10px; letter-spacing: .03em; gap: 4px; }
  }
  @container (max-width: 310px) {
    .press-chip span { display: none; }
    .press-chip { padding: 8px; }
    .status { padding: 6px 8px; font-size: 11px; }
    .title { font-size: 14px; }
    .brand { gap: 8px; }
    .logo { width: 36px; height: 36px; }
  }

  @keyframes ap-pulse {
    0% { transform: scale(.96); opacity: .8; }
    70%, 100% { transform: scale(1.18); opacity: 0; }
  }
  @keyframes ap-ring {
    0% { transform: scale(.98); opacity: .7; }
    70%, 100% { transform: scale(1.14); opacity: 0; }
  }
  @keyframes ap-blink {
    50% { opacity: .35; }
  }
  @keyframes ap-spin {
    to { transform: rotate(360deg); }
  }
  @keyframes ap-tap {
    0% { transform: scale(1); }
    40% { transform: scale(.86); }
    100% { transform: scale(1); }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation: none !important; transition: none !important; }
  }
`;
