// The editor's own styles. Every class starts with bte-, so the app's styles and these stay apart.
export const STYLES: string = `
.bte {
  --bte-ink: oklch(22% 0.01 260);
  --bte-muted: oklch(52% 0.01 260);
  --bte-surface: oklch(100% 0 0);
  --bte-sunken: oklch(96.5% 0.003 260);
  --bte-field: oklch(98.5% 0.002 260);
  --bte-line: oklch(88% 0.005 260);
  --bte-accent: oklch(58% 0.19 258);
  --bte-bar: oklch(17% 0.005 260);
  --bte-bad: oklch(56% 0.19 30);
  --bte-wait: oklch(55% 0.13 70);
  --bte-chip-0: oklch(88% 0.08 258 / 0.8);
  --bte-chip-1: oklch(88% 0.09 150 / 0.8);
  --bte-chip-2: oklch(88% 0.1 60 / 0.85);
  --bte-chip-3: oklch(88% 0.08 330 / 0.8);
  --bte-chip-4: oklch(88% 0.08 200 / 0.8);
  --bte-chip-5: oklch(88% 0.09 100 / 0.85);
  --bte-variable: oklch(92% 0.02 260);
  color-scheme: light dark;
  font: 14px/1.45 ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  color: var(--bte-ink);
  -webkit-font-smoothing: antialiased;
}
@media (prefers-color-scheme: dark) {
  .bte {
    --bte-ink: oklch(95% 0.004 260);
    --bte-muted: oklch(72% 0.008 260);
    --bte-surface: oklch(22% 0.006 260);
    --bte-sunken: oklch(27% 0.007 260);
    --bte-field: oklch(18% 0.005 260);
    --bte-line: oklch(36% 0.008 260);
    --bte-accent: oklch(68% 0.16 258);
    --bte-bar: oklch(27% 0.006 260);
    --bte-bad: oklch(72% 0.15 30);
    --bte-wait: oklch(80% 0.12 80);
    --bte-chip-0: oklch(46% 0.1 258 / 0.85);
    --bte-chip-1: oklch(46% 0.1 150 / 0.85);
    --bte-chip-2: oklch(50% 0.1 60 / 0.85);
    --bte-chip-3: oklch(46% 0.1 330 / 0.85);
    --bte-chip-4: oklch(46% 0.08 200 / 0.85);
    --bte-chip-5: oklch(50% 0.09 100 / 0.85);
    --bte-variable: oklch(34% 0.02 260);
  }
}
.bte *, .bte *::before, .bte *::after { box-sizing: border-box; }
.bte :focus-visible { outline: 2px solid var(--bte-accent); outline-offset: 2px; }
.bte-hidden { position: fixed; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

.bte-notes { position: fixed; inset: 0; pointer-events: none; z-index: 2147482990; overflow: hidden; }
.bte-notes .ann { position: absolute; top: 0; left: 0; --ann-label-max-width: 170px; }

.bte-hover {
  position: fixed; top: 0; left: 0; z-index: 2147482995; pointer-events: none;
  border-radius: 6px; background: color-mix(in oklch, var(--bte-accent) 14%, transparent);
  box-shadow: 0 0 0 2px color-mix(in oklch, var(--bte-accent) 45%, transparent);
}
html.bte-editing, html.bte-editing * { cursor: text !important; }
html.bte-editing .bte, html.bte-editing .bte * { cursor: auto !important; }
html.bte-editing .bte button { cursor: pointer !important; }

.bte-bar {
  position: fixed; right: 20px; bottom: 20px; z-index: 2147483000;
  display: flex; align-items: center; gap: 2px; padding: 5px;
  border-radius: 999px; background: var(--bte-bar); color: oklch(98% 0 0);
  box-shadow: 0 1px 2px oklch(0% 0 0 / 0.2), 0 10px 30px oklch(0% 0 0 / 0.22);
}
.bte-icon {
  display: grid; place-items: center; width: 34px; height: 34px; padding: 0;
  border: 0; border-radius: 999px; background: transparent; color: oklch(100% 0 0 / 0.78);
}
.bte-icon:hover:not(:disabled) { background: oklch(100% 0 0 / 0.1); color: oklch(100% 0 0); }
.bte-icon[aria-pressed='true'] { background: var(--bte-accent); color: oklch(100% 0 0); }
.bte-icon:disabled { opacity: 0.35; }
.bte-gap { width: 1px; height: 18px; margin: 0 4px; background: oklch(100% 0 0 / 0.14); }
.bte-count {
  min-width: 22px; height: 22px; padding: 0 6px; border-radius: 999px;
  display: grid; place-items: center; font-size: 12px; font-weight: 600;
  font-variant-numeric: tabular-nums; background: var(--bte-accent); color: oklch(100% 0 0);
}
.bte-count:empty { display: none; }
.bte-language {
  height: 34px; padding: 0 10px; border: 0; border-radius: 999px; background: transparent;
  color: oklch(100% 0 0 / 0.78); font: inherit; font-size: 13px;
}
.bte-language:hover { background: oklch(100% 0 0 / 0.1); color: oklch(100% 0 0); }
.bte-collapsed > :not(.bte-language) { display: none; }

.bte-panel {
  position: fixed; top: 0; left: 0; z-index: 2147483001;
  padding: 16px; border-radius: 16px; background: var(--bte-surface);
  box-shadow: 0 0 0 1px oklch(0% 0 0 / 0.04), 0 2px 4px oklch(0% 0 0 / 0.06), 0 16px 40px oklch(0% 0 0 / 0.16);
  max-height: calc(100dvh - 24px); overflow: auto;
}
.bte-source { margin: 0; font-size: 15px; font-weight: 500; white-space: pre-wrap; overflow-wrap: anywhere; }
.bte-context { margin: 4px 0 0; color: var(--bte-muted); font-size: 13px; }
.bte-tools { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.bte-tool {
  display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 3px;
  border: 0; border-radius: 999px; background: var(--bte-sunken); color: inherit; font: inherit; font-size: 13px;
}
.bte-tool:hover { background: color-mix(in oklch, var(--bte-accent) 14%, var(--bte-sunken)); }
.bte-tool .bte-chip { padding: 1px 7px; border-radius: 999px; font: 12px ui-monospace, SFMono-Regular, Menlo, monospace; }
.bte-fields { display: flex; flex-direction: column; gap: 14px; margin-top: 14px; }
.bte-field > label { display: block; margin-bottom: 4px; color: var(--bte-muted); font-size: 12.5px; font-variant-numeric: tabular-nums; }
.bte-case-source { margin: 0 0 6px; font-weight: 500; white-space: pre-wrap; overflow-wrap: anywhere; }
.bte-editor { position: relative; border: 1px solid var(--bte-line); border-radius: 10px; background: var(--bte-field); }
.bte-editor textarea:focus-visible { outline: none; }
.bte-editor:focus-within { border-color: var(--bte-accent); box-shadow: 0 0 0 3px color-mix(in oklch, var(--bte-accent) 22%, transparent); }
.bte-editor textarea, .bte-backdrop {
  margin: 0; padding: 9px 11px; font: 15px/1.5 ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  letter-spacing: normal; white-space: pre-wrap; overflow-wrap: anywhere; word-break: normal;
}
.bte-backdrop { position: absolute; inset: 0; color: transparent; pointer-events: none; overflow: hidden; }
.bte-backdrop .bte-chip { color: transparent; }
.bte-editor textarea {
  position: relative; display: block; width: 100%; min-height: 40px; resize: none; overflow: hidden;
  border: 0; outline: none; background: transparent; color: var(--bte-ink);
}
.bte-chip { color: inherit; border-radius: 4px; background: var(--bte-variable); }
.bte-chip[data-tag='0'] { background: var(--bte-chip-0); }
.bte-chip[data-tag='1'] { background: var(--bte-chip-1); }
.bte-chip[data-tag='2'] { background: var(--bte-chip-2); }
.bte-chip[data-tag='3'] { background: var(--bte-chip-3); }
.bte-chip[data-tag='4'] { background: var(--bte-chip-4); }
.bte-chip[data-tag='5'] { background: var(--bte-chip-5); }
.bte-issues { display: flex; flex-direction: column; gap: 4px; margin-top: 12px; }
.bte-issues:empty { display: none; }
.bte-issue { margin: 0; font-size: 13px; }
.bte-issue strong { font-weight: 600; margin-right: 2px; }
.bte-issue[data-severity='reject'] strong { color: var(--bte-bad); }
.bte-issue[data-severity='review'] strong { color: var(--bte-wait); }
.bte-issue code { font: 12px ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--bte-muted); }
.bte-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; margin-top: 14px; }
.bte-status { margin-right: auto; color: var(--bte-muted); font-size: 13px; }
.bte-primary, .bte-secondary {
  height: 34px; padding: 0 14px; border: 0; border-radius: 999px; font: inherit; font-weight: 500;
}
.bte-primary { background: var(--bte-accent); color: oklch(100% 0 0); }
.bte-primary kbd { margin-left: 8px; font: inherit; font-size: 12px; opacity: 0.75; }
.bte-secondary { background: var(--bte-sunken); color: inherit; }
.bte-primary:disabled, .bte-secondary:disabled { opacity: 0.5; }
@media (prefers-reduced-motion: no-preference) {
  .bte-panel { animation: bte-in 140ms cubic-bezier(0.2, 0.8, 0.2, 1); }
  .bte-icon, .bte-tool, .bte-language { transition: background-color 120ms ease-out, color 120ms ease-out; }
}
@keyframes bte-in { from { opacity: 0; scale: 0.97; } }
`;
