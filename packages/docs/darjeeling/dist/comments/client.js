// Dev-only browser overlay for inline prose comments.
// Auto-injected by `virtual:darjeeling/client` only when `config.command === 'serve'` and
// `comments !== false`. Never included in production builds (`vite build`).
import { stripBase, trimBase, withBase } from "../router/match.js";
import { anchorPageComments, captureSelection, ensureHighlightStyles, formatSource, hitTestComments, syncHighlights, } from "./anchor.js";
import { commentState, currentResolution, formatForAgent, normalizePathname } from "./state.js";
const ROOT_ID = 'darjeeling-comments-root';
const FOCUS_STORAGE_KEY = 'darjeeling-comments-focus';
const HISTORY_PATCHED = '__darjeelingCommentsHistoryPatched';
const CLEANUP_KEY = '__darjeelingCommentsCleanup';
/**
 * The key that turns the current selection into a comment, drawn on the selection pill. A bare letter,
 * since a browser claims only chords for itself (Chrome on macOS takes ⌘⇧M for its profile menu, and
 * ⌘⇧C and ⌘⌥C for Inspect), and one Darjeeling's own keys (`/` and ⌘K for search, `d` for the theme)
 * don't use. It acts only while text outside a field is selected.
 */
const COMMENT_KEY = { key: 'c', code: 'KeyC', label: 'C' };
const ICON_COMMENT = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 7.5a5 5 0 0 1-5 5 5.3 5.3 0 0 1-2.2-.48L2.5 13.25l1.15-3.25A4.9 4.9 0 0 1 3 7.5a5 5 0 0 1 5.5-5 5 5 0 0 1 5 5Z"/></svg>`;
const ICON_CLOSE = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.25 4.25 11.75 11.75M11.75 4.25l-7.5 7.5"/></svg>`;
const ICON_COPY = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="6" width="8" height="8" rx="1.5"/><path d="M3.5 11H3a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 3 2h6a1.5 1.5 0 0 1 1.5 1.5V4"/></svg>`;
const ICON_CHECK = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>`;
const ICON_EDIT = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.3 2.7a1.5 1.5 0 0 1 2.1 2.1L6 12.2 3 13l.8-3 7.5-7.3Z"/></svg>`;
const ICON_TRASH = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.75 4.25h10.5M6 4.25V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.25M4.25 4.25l.6 8.3a1.25 1.25 0 0 0 1.25 1.2h3.8a1.25 1.25 0 0 0 1.25-1.2l.6-8.3"/></svg>`;
const SHADOW_CSS = `
:host {
  all: initial;
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483640;
}

*, *::before, *::after {
  box-sizing: border-box;
}

.dk-root {
  --dk-c-accent: var(--dk-accent, #d97706);
  --dk-c-font: var(--font-text, ui-sans-serif), ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --dk-c-mono: var(--font-code, ui-monospace), ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  --dk-c-bg: #ffffff;
  --dk-c-bg-subtle: #f6f6f7;
  --dk-c-bg-hover: #efefef;
  --dk-c-border: rgba(0, 0, 0, 0.11);
  --dk-c-border-strong: rgba(0, 0, 0, 0.19);
  --dk-c-text: #141416;
  --dk-c-muted: #5e6068;
  --dk-c-primary-bg: #141416;
  --dk-c-primary-fg: #ffffff;
  --dk-c-primary-hover: #2b2b30;
  --dk-c-green: #15803d;
  --dk-c-green-bg: rgba(22, 163, 74, 0.10);
  --dk-c-green-border: rgba(22, 163, 74, 0.25);
  --dk-c-amber: #b45309;
  --dk-c-amber-bg: rgba(217, 119, 6, 0.10);
  --dk-c-amber-border: rgba(217, 119, 6, 0.28);
  --dk-c-red: #b91c1c;
  --dk-c-red-bg: rgba(220, 38, 38, 0.09);
  --dk-c-shadow: 0 12px 32px rgba(0, 0, 0, 0.12), 0 1px 3px rgba(0, 0, 0, 0.06);
  --dk-c-shadow-sm: 0 4px 14px rgba(0, 0, 0, 0.10), 0 1px 2px rgba(0, 0, 0, 0.06);
  --dk-c-backdrop: rgba(0, 0, 0, 0.22);

  font-family: var(--dk-c-font);
  font-size: 13px;
  line-height: 18px;
  color: var(--dk-c-text);
  -webkit-font-smoothing: antialiased;
}

.dk-root.dark {
  --dk-c-accent: var(--dk-accent, #fbc40e);
  --dk-c-bg: #151517;
  --dk-c-bg-subtle: #1c1c1f;
  --dk-c-bg-hover: #242428;
  --dk-c-border: rgba(255, 255, 255, 0.11);
  --dk-c-border-strong: rgba(255, 255, 255, 0.20);
  --dk-c-text: #ededef;
  --dk-c-muted: #9899a2;
  --dk-c-primary-bg: #f3f3f5;
  --dk-c-primary-fg: #111113;
  --dk-c-primary-hover: #ffffff;
  --dk-c-green: #4ade80;
  --dk-c-green-bg: rgba(34, 197, 94, 0.12);
  --dk-c-green-border: rgba(34, 197, 94, 0.28);
  --dk-c-amber: #fbbf24;
  --dk-c-amber-bg: rgba(251, 191, 36, 0.12);
  --dk-c-amber-border: rgba(251, 191, 36, 0.28);
  --dk-c-red: #f87171;
  --dk-c-red-bg: rgba(248, 113, 113, 0.12);
  --dk-c-shadow: 0 18px 44px rgba(0, 0, 0, 0.62), 0 1px 3px rgba(0, 0, 0, 0.45);
  --dk-c-shadow-sm: 0 6px 18px rgba(0, 0, 0, 0.48), 0 1px 2px rgba(0, 0, 0, 0.38);
  --dk-c-backdrop: rgba(0, 0, 0, 0.44);
}

button, textarea {
  font-family: inherit;
  color: inherit;
}

button {
  appearance: none;
  border: 0;
  background: none;
  padding: 0;
  margin: 0;
  cursor: pointer;
}

button:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--dk-c-accent) 70%, transparent);
  outline-offset: 1px;
}

.dk-textarea:focus-visible {
  outline: none;
  border-color: color-mix(in srgb, var(--dk-c-accent) 65%, transparent);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--dk-c-accent) 28%, transparent);
}

/* Floating "Comment" selection pill */
.dk-sel-pill {
  position: fixed;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  /* 5px on the right sets the key's ring 6px inside the pill's edge, as above and below it. */
  padding: 0 5px 0 9px;
  border-radius: 9999px;
  background: var(--dk-c-bg);
  color: var(--dk-c-text);
  border: 1px solid var(--dk-c-border-strong);
  box-shadow: var(--dk-c-shadow-sm);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 16px;
  letter-spacing: -0.01em;
  user-select: none;
  transition: background-color 100ms ease, border-color 100ms ease;
}

.dk-sel-pill:hover {
  background: var(--dk-c-bg-hover);
}

.dk-sel-pill svg {
  flex-shrink: 0;
  color: var(--dk-c-accent);
  /* Level with the label's cap band, which sits 0.3px above the line box's centre. */
  transform: translateY(-0.3px);
}

/* The comment key, drawn at the pill's end */
.dk-kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9999px;
  border: 1px solid var(--dk-c-border);
  background: var(--dk-c-bg-subtle);
  color: var(--dk-c-muted);
  font-family: var(--dk-c-font);
  font-size: 11px;
  font-weight: 500;
  line-height: 16px;
}

/* With the pill's 6px gap, 8.2px of ink from the label, as the icon sits from it. */
.dk-sel-pill .dk-kbd {
  margin-left: 2px;
}

/* Bottom-right corner launcher */
.dk-launcher {
  position: fixed;
  right: 18px;
  bottom: 18px;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 32px;
  padding: 0 12px 0 10px;
  border-radius: 9999px;
  background: var(--dk-c-bg);
  color: var(--dk-c-text);
  border: 1px solid var(--dk-c-border-strong);
  box-shadow: var(--dk-c-shadow-sm);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 16px;
  letter-spacing: -0.01em;
  user-select: none;
  transition: background-color 100ms ease, border-color 100ms ease;
}

.dk-launcher:hover {
  background: var(--dk-c-bg-hover);
}

.dk-launcher svg {
  flex-shrink: 0;
  color: var(--dk-c-muted);
}

.dk-launcher.has-open svg {
  color: var(--dk-c-accent);
}

.dk-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: var(--dk-c-accent);
  flex-shrink: 0;
}

/* Anchored popover (draft + view/edit) */
.dk-popover {
  position: fixed;
  pointer-events: auto;
  width: 344px;
  max-width: calc(100vw - 24px);
  border-radius: 10px;
  background: var(--dk-c-bg);
  border: 1px solid var(--dk-c-border-strong);
  box-shadow: var(--dk-c-shadow);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.dk-pop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 10px 8px 12px;
  border-bottom: 1px solid var(--dk-c-border);
  background: var(--dk-c-bg-subtle);
}

.dk-pop-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
}

.dk-source-chip {
  font-family: var(--dk-c-mono);
  font-size: 11px;
  line-height: 16px;
  color: var(--dk-c-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.dk-badge {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
  line-height: 14px;
  white-space: nowrap;
  flex-shrink: 0;
}

.dk-badge-addressed {
  color: var(--dk-c-green);
  background: var(--dk-c-green-bg);
  border: 1px solid var(--dk-c-green-border);
}

.dk-badge-wontfix,
.dk-badge-unanchored {
  color: var(--dk-c-amber);
  background: var(--dk-c-amber-bg);
  border: 1px solid var(--dk-c-amber-border);
}

.dk-badge-resolved {
  color: var(--dk-c-muted);
  background: var(--dk-c-bg-hover);
  border: 1px solid var(--dk-c-border);
}

.dk-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  color: var(--dk-c-muted);
  flex-shrink: 0;
  transition: background-color 100ms ease, color 100ms ease;
}

.dk-icon-btn:hover {
  background: var(--dk-c-bg-hover);
  color: var(--dk-c-text);
}

.dk-pop-body {
  padding: 10px 12px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dk-quote {
  margin: 0;
  padding: 2px 0 2px 9px;
  border-left: 2px solid color-mix(in srgb, var(--dk-c-accent) 75%, transparent);
  color: var(--dk-c-muted);
  font-size: 12px;
  line-height: 17px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

.dk-comment-text {
  margin: 0;
  font-size: 13px;
  line-height: 19px;
  color: var(--dk-c-text);
  white-space: pre-wrap;
  word-break: break-word;
}

.dk-agent-note {
  padding: 8px 10px;
  border-radius: 7px;
  font-size: 12px;
  line-height: 17px;
  border: 1px solid var(--dk-c-green-border);
  background: var(--dk-c-green-bg);
}

.dk-agent-note.is-wontfix {
  border-color: var(--dk-c-amber-border);
  background: var(--dk-c-amber-bg);
}

.dk-agent-note-head {
  font-weight: 600;
  font-size: 11px;
  letter-spacing: 0.01em;
  color: var(--dk-c-green);
  margin-bottom: 2px;
}

.dk-agent-note.is-wontfix .dk-agent-note-head {
  color: var(--dk-c-amber);
}

.dk-agent-note-body {
  color: var(--dk-c-text);
  white-space: pre-wrap;
  word-break: break-word;
}

.dk-textarea {
  width: 100%;
  min-height: 76px;
  max-height: 220px;
  resize: vertical;
  padding: 8px 10px;
  border-radius: 7px;
  border: 1px solid var(--dk-c-border-strong);
  background: var(--dk-c-bg-subtle);
  color: var(--dk-c-text);
  font-size: 13px;
  line-height: 18px;
}

.dk-textarea::placeholder {
  color: var(--dk-c-muted);
}

.dk-pop-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.dk-hint {
  font-size: 11px;
  line-height: 16px;
  color: var(--dk-c-muted);
}

.dk-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.dk-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  border: 1px solid var(--dk-c-border-strong);
  background: var(--dk-c-bg-subtle);
  color: var(--dk-c-text);
  white-space: nowrap;
  transition: background-color 100ms ease, border-color 100ms ease, color 100ms ease;
}

.dk-btn:hover {
  background: var(--dk-c-bg-hover);
}

.dk-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.dk-btn-primary {
  background: var(--dk-c-primary-bg);
  color: var(--dk-c-primary-fg);
  border-color: transparent;
}

.dk-btn-primary:hover:not(:disabled) {
  background: var(--dk-c-primary-hover);
}

.dk-btn-ghost {
  border-color: transparent;
  background: transparent;
  color: var(--dk-c-muted);
  padding: 0 8px;
}

.dk-btn-ghost:hover {
  background: var(--dk-c-bg-hover);
  color: var(--dk-c-text);
}

.dk-btn-danger:hover {
  background: var(--dk-c-red-bg);
  color: var(--dk-c-red);
}

/* Slide-over drawer */
.dk-backdrop {
  position: fixed;
  inset: 0;
  pointer-events: auto;
  background: var(--dk-c-backdrop);
}

.dk-drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: 392px;
  max-width: calc(100vw - 16px);
  pointer-events: auto;
  background: var(--dk-c-bg);
  border-left: 1px solid var(--dk-c-border-strong);
  box-shadow: var(--dk-c-shadow);
  display: flex;
  flex-direction: column;
}

.dk-drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 12px 12px 16px;
  border-bottom: 1px solid var(--dk-c-border);
}

.dk-drawer-title {
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
  letter-spacing: -0.01em;
}

.dk-drawer-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--dk-c-border);
  background: var(--dk-c-bg-subtle);
}

.dk-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 7px;
  background: var(--dk-c-bg);
  border: 1px solid var(--dk-c-border);
}

.dk-seg-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 24px;
  padding: 0 8px;
  border-radius: 5px;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 16px;
  color: var(--dk-c-muted);
  transition: background-color 100ms ease, color 100ms ease;
}

.dk-seg-btn:hover {
  color: var(--dk-c-text);
}

.dk-seg-btn.active {
  background: var(--dk-c-bg-hover);
  color: var(--dk-c-text);
}

.dk-drawer-list {
  flex: 1;
  overflow-y: auto;
  padding: 10px 12px 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dk-empty {
  padding: 36px 20px;
  text-align: center;
  color: var(--dk-c-muted);
  font-size: 12.5px;
  line-height: 19px;
}

.dk-card {
  border: 1px solid var(--dk-c-border);
  border-radius: 8px;
  background: var(--dk-c-bg-subtle);
  padding: 10px 11px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  cursor: pointer;
  transition: border-color 100ms ease, background-color 100ms ease;
}

.dk-card:hover {
  border-color: var(--dk-c-border-strong);
  background: var(--dk-c-bg-hover);
}

.dk-card.active {
  border-color: color-mix(in srgb, var(--dk-c-accent) 60%, var(--dk-c-border-strong));
}

.dk-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.dk-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 2px;
}

.dk-card-route {
  font-family: var(--dk-c-mono);
  font-size: 11px;
  line-height: 16px;
  color: var(--dk-c-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dk-error {
  font-size: 11.5px;
  line-height: 16px;
  color: var(--dk-c-red);
}
`;
function escapeHtml(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function isMac() {
    return typeof navigator !== 'undefined' && /mac/i.test(navigator.platform || navigator.userAgent);
}
/** Whether a key press is typing into a field, where the comment key is just a letter. */
function typing(e) {
    const target = e.composedPath()[0];
    if (!(target instanceof HTMLElement))
        return false;
    return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}
/** The badge a comment's state wears in the popover and the drawer. */
function stateBadge(state) {
    if (state === 'resolved')
        return '<span class="dk-badge dk-badge-resolved">Resolved</span>';
    if (state === 'addressed')
        return '<span class="dk-badge dk-badge-addressed">Addressed</span>';
    if (state === 'wontfix')
        return '<span class="dk-badge dk-badge-wontfix">Won\'t fix</span>';
    return '';
}
/** The agent's reply to a comment, shown while it answers the comment as it stands or the comment is resolved. */
function agentReply(comment, resolution) {
    return currentResolution(comment, resolution) ?? (comment.resolved ? resolution : undefined);
}
function patchHistoryOnce() {
    const win = window;
    if (win[HISTORY_PATCHED])
        return;
    win[HISTORY_PATCHED] = true;
    const wrap = (method) => {
        const orig = history[method].bind(history);
        history[method] = (data, unused, url) => {
            const out = orig(data, unused, url);
            window.dispatchEvent(new Event('darjeeling:location-change'));
            return out;
        };
    };
    wrap('pushState');
    wrap('replaceState');
}
function rangeRect(range) {
    const rects = range.getClientRects();
    for (let i = 0; i < rects.length; i++) {
        const r = rects[i];
        if (r.width > 0 || r.height > 0)
            return r;
    }
    const rect = range.getBoundingClientRect();
    return rect.width > 0 || rect.height > 0 ? rect : null;
}
function positionPopup(el, anchorRect, preferAbove = false) {
    const pad = 12;
    const width = el.offsetWidth || 344;
    const height = el.offsetHeight || 180;
    if (!anchorRect) {
        const left = Math.max(pad, Math.round((window.innerWidth - width) / 2));
        const top = Math.max(pad, Math.min(84, window.innerHeight - height - pad));
        el.style.left = `${left}px`;
        el.style.top = `${top}px`;
        return;
    }
    const centerX = anchorRect.left + anchorRect.width / 2;
    const left = Math.max(pad, Math.min(window.innerWidth - width - pad, Math.round(centerX - width / 2)));
    const gap = 8;
    let top;
    if (preferAbove) {
        top = anchorRect.top - height - gap;
        if (top < pad)
            top = Math.min(window.innerHeight - height - pad, anchorRect.bottom + gap);
    }
    else {
        top = anchorRect.bottom + gap;
        if (top + height > window.innerHeight - pad) {
            const above = anchorRect.top - height - gap;
            top = above >= pad ? above : Math.max(pad, window.innerHeight - height - pad);
        }
    }
    el.style.left = `${left}px`;
    el.style.top = `${Math.round(top)}px`;
}
/** Starts Darjeeling's dev-mode inline comments overlay after hydration. */
export function startComments({ base = '/' } = {}) {
    if (typeof window === 'undefined' || typeof document === 'undefined')
        return;
    const win = window;
    win[CLEANUP_KEY]?.();
    const mount = () => {
        ensureHighlightStyles();
        patchHistoryOnce();
        document.getElementById(ROOT_ID)?.remove();
        const host = document.createElement('div');
        host.id = ROOT_ID;
        host.setAttribute('data-darjeeling-comments', '');
        const shadow = host.attachShadow({ mode: 'open' });
        const styleEl = document.createElement('style');
        styleEl.textContent = SHADOW_CSS;
        shadow.appendChild(styleEl);
        const root = document.createElement('div');
        root.className = 'dk-root';
        shadow.appendChild(root);
        document.body.appendChild(host);
        const syncTheme = () => {
            root.classList.toggle('dark', document.documentElement.classList.contains('dark'));
        };
        syncTheme();
        const themeObserver = new MutationObserver(syncTheme);
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        const apiBase = `${trimBase(base)}/__darjeeling/comments`;
        const currentPathname = () => normalizePathname(stripBase(window.location.pathname, base) ?? window.location.pathname);
        let comments = [];
        let agent = {};
        let pathname = currentPathname();
        let anchored = new Map();
        let hoveredId = null;
        // UI states
        let selectionCandidate = null;
        let draft = null;
        let activeCommentId = null;
        let editing = null;
        let drawerOpen = false;
        let drawerScope = 'page';
        let drawerFilter = 'open';
        let copiedNotice = false;
        let copiedTimer = null;
        // DOM containers inside shadow root
        const pillSlot = document.createElement('div');
        const popoverSlot = document.createElement('div');
        const drawerSlot = document.createElement('div');
        const launcherBtn = document.createElement('button');
        launcherBtn.type = 'button';
        launcherBtn.className = 'dk-launcher';
        launcherBtn.setAttribute('data-dk-ui', 'launcher');
        root.append(pillSlot, popoverSlot, drawerSlot, launcherBtn);
        const pageComments = () => comments.filter((c) => c.pathname === pathname);
        const commentsById = () => new Map(comments.map((c) => [c.id, c]));
        const refreshHighlights = () => {
            const open = [];
            const addressed = [];
            const active = [];
            const draftRanges = [];
            if (draft)
                draftRanges.push(draft.captured.range);
            for (const c of pageComments()) {
                const state = commentState(c, agent[c.id]);
                if ((state === 'resolved' || state === 'cleared') && c.id !== activeCommentId)
                    continue;
                const range = anchored.get(c.id);
                if (!range)
                    continue;
                if (c.id === activeCommentId || c.id === hoveredId) {
                    active.push(range);
                }
                else if (state === 'addressed') {
                    addressed.push(range);
                }
                else {
                    open.push(range);
                }
            }
            syncHighlights({ open, addressed, active, draft: draftRanges });
        };
        const reanchor = () => {
            pathname = currentPathname();
            anchored = anchorPageComments(pageComments());
            refreshHighlights();
            renderLauncher();
            if (drawerOpen)
                renderDrawer();
            repositionOverlays();
            consumePendingFocus();
        };
        let reanchorTimer = null;
        const scheduleReanchor = (delay = 80) => {
            if (reanchorTimer)
                clearTimeout(reanchorTimer);
            reanchorTimer = setTimeout(() => {
                reanchorTimer = null;
                reanchor();
            }, delay);
        };
        const consumePendingFocus = () => {
            let targetId = null;
            try {
                targetId = sessionStorage.getItem(FOCUS_STORAGE_KEY);
            }
            catch {
                return;
            }
            if (!targetId)
                return;
            const target = comments.find((c) => c.id === targetId);
            if (!target || target.pathname !== pathname)
                return;
            try {
                sessionStorage.removeItem(FOCUS_STORAGE_KEY);
            }
            catch { }
            focusComment(target.id);
        };
        const renderLauncher = () => {
            launcherBtn.style.display = drawerOpen ? 'none' : '';
            const openHere = pageComments().filter((c) => !c.resolved).length;
            const openTotal = comments.filter((c) => !c.resolved).length;
            const count = openHere > 0 ? openHere : openTotal;
            launcherBtn.classList.toggle('has-open', openHere > 0);
            const label = count === 0 ? 'Comments' : count === 1 ? '1 comment' : `${count} comments`;
            launcherBtn.title = openHere > 0 ? `${openHere} open on this page (${openTotal} total)` : 'Open inline comments';
            launcherBtn.innerHTML = `${ICON_COMMENT}${openHere > 0 ? '<span class="dk-dot" aria-hidden="true"></span>' : ''}<span>${label}</span>`;
        };
        const renderPill = () => {
            pillSlot.innerHTML = '';
            if (!selectionCandidate || draft || activeCommentId)
                return;
            const rect = rangeRect(selectionCandidate.range);
            if (!rect)
                return;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'dk-sel-pill';
            btn.setAttribute('data-dk-ui', 'selection-pill');
            btn.title = `Add a comment (${COMMENT_KEY.label})`;
            btn.innerHTML = `${ICON_COMMENT}<span>Comment</span><kbd class="dk-kbd" aria-hidden="true">${COMMENT_KEY.label}</kbd>`;
            btn.setAttribute('aria-keyshortcuts', COMMENT_KEY.label);
            btn.addEventListener('mousedown', (e) => {
                e.preventDefault();
                e.stopPropagation();
            });
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (selectionCandidate)
                    openDraft(selectionCandidate);
            });
            pillSlot.appendChild(btn);
            positionPopup(btn, rect, true);
        };
        const repositionOverlays = () => {
            const pill = pillSlot.firstElementChild;
            if (pill && selectionCandidate) {
                const rect = rangeRect(selectionCandidate.range);
                if (rect)
                    positionPopup(pill, rect, true);
            }
            const pop = popoverSlot.firstElementChild;
            if (!pop)
                return;
            if (draft) {
                positionPopup(pop, rangeRect(draft.captured.range), false);
            }
            else if (activeCommentId) {
                const range = anchored.get(activeCommentId);
                positionPopup(pop, range ? rangeRect(range) : null, false);
            }
        };
        const renderPopover = () => {
            popoverSlot.innerHTML = '';
            if (draft) {
                const d = draft;
                const pop = document.createElement('div');
                pop.className = 'dk-popover';
                pop.setAttribute('role', 'dialog');
                pop.setAttribute('aria-label', 'New comment');
                pop.setAttribute('data-dk-ui', 'draft-popover');
                const sourceText = formatSource(d.captured.source) || pathname;
                const shortcutHint = isMac() ? '⌘↵ to save' : 'Ctrl+↵ to save';
                pop.innerHTML = `
          <div class="dk-pop-head">
            <div class="dk-pop-meta">
              <span class="dk-source-chip" title="${escapeHtml(sourceText)}">${escapeHtml(sourceText)}</span>
            </div>
            <button type="button" class="dk-icon-btn" data-action="cancel" aria-label="Close">${ICON_CLOSE}</button>
          </div>
          <div class="dk-pop-body">
            <blockquote class="dk-quote">${escapeHtml(d.captured.quote.exact)}</blockquote>
            <textarea class="dk-textarea" placeholder="Add feedback…" rows="3" aria-label="Comment">${escapeHtml(d.text)}</textarea>
            ${d.error ? `<div class="dk-error">${escapeHtml(d.error)}</div>` : ''}
            <div class="dk-pop-foot">
              <span class="dk-hint">${shortcutHint}</span>
              <div class="dk-actions">
                <button type="button" class="dk-btn dk-btn-ghost" data-action="cancel" data-dk-ui="popover-cancel">Cancel</button>
                <button type="button" class="dk-btn dk-btn-primary" data-action="save" data-dk-ui="popover-save" ${d.saving || !d.text.trim() ? 'disabled' : ''}>${d.saving ? 'Saving…' : 'Save'}</button>
              </div>
            </div>
          </div>
        `;
                const textarea = pop.querySelector('textarea');
                const saveBtn = pop.querySelector('[data-action="save"]');
                textarea.addEventListener('input', () => {
                    if (!draft)
                        return;
                    draft.text = textarea.value;
                    draft.error = '';
                    saveBtn.disabled = draft.saving || !draft.text.trim();
                });
                textarea.addEventListener('keydown', (e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                        e.preventDefault();
                        void submitDraft();
                    }
                    else if (e.key === 'Escape') {
                        e.preventDefault();
                        closeDraft();
                    }
                });
                for (const el of pop.querySelectorAll('[data-action="cancel"]')) {
                    el.addEventListener('click', () => closeDraft());
                }
                saveBtn.addEventListener('click', () => void submitDraft());
                popoverSlot.appendChild(pop);
                positionPopup(pop, rangeRect(d.captured.range), false);
                requestAnimationFrame(() => textarea.focus());
                return;
            }
            if (!activeCommentId)
                return;
            const comment = comments.find((c) => c.id === activeCommentId);
            if (!comment) {
                activeCommentId = null;
                refreshHighlights();
                return;
            }
            const res = agentReply(comment, agent[comment.id]);
            const isEditing = editing?.id === comment.id;
            const isUnanchored = comment.pathname === pathname && !anchored.has(comment.id);
            const sourceText = formatSource(comment.source) || comment.pathname;
            const badges = [stateBadge(commentState(comment, agent[comment.id]))];
            if (isUnanchored)
                badges.push('<span class="dk-badge dk-badge-unanchored">Unanchored</span>');
            const pop = document.createElement('div');
            pop.className = 'dk-popover';
            pop.setAttribute('role', 'dialog');
            pop.setAttribute('aria-label', 'Comment details');
            pop.setAttribute('data-dk-ui', 'comment-popover');
            if (isEditing && editing) {
                const shortcutHint = isMac() ? '⌘↵ to save' : 'Ctrl+↵ to save';
                pop.innerHTML = `
          <div class="dk-pop-head">
            <div class="dk-pop-meta">
              <span class="dk-source-chip" title="${escapeHtml(sourceText)}">${escapeHtml(sourceText)}</span>
              ${badges.join('')}
            </div>
            <button type="button" class="dk-icon-btn" data-action="close" aria-label="Close">${ICON_CLOSE}</button>
          </div>
          <div class="dk-pop-body">
            <blockquote class="dk-quote">${escapeHtml(comment.quote.exact)}</blockquote>
            <textarea class="dk-textarea" rows="3" aria-label="Edit comment">${escapeHtml(editing.text)}</textarea>
            ${editing.error ? `<div class="dk-error">${escapeHtml(editing.error)}</div>` : ''}
            <div class="dk-pop-foot">
              <span class="dk-hint">${shortcutHint}</span>
              <div class="dk-actions">
                <button type="button" class="dk-btn dk-btn-ghost" data-action="cancel-edit" data-dk-ui="popover-cancel">Cancel</button>
                <button type="button" class="dk-btn dk-btn-primary" data-action="save-edit" data-dk-ui="popover-save" ${editing.saving || !editing.text.trim() ? 'disabled' : ''}>${editing.saving ? 'Saving…' : 'Save'}</button>
              </div>
            </div>
          </div>
        `;
                const textarea = pop.querySelector('textarea');
                const saveBtn = pop.querySelector('[data-action="save-edit"]');
                textarea.addEventListener('input', () => {
                    if (!editing)
                        return;
                    editing.text = textarea.value;
                    editing.error = '';
                    saveBtn.disabled = editing.saving || !editing.text.trim();
                });
                textarea.addEventListener('keydown', (e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                        e.preventDefault();
                        void submitEdit();
                    }
                    else if (e.key === 'Escape') {
                        e.preventDefault();
                        editing = null;
                        renderPopover();
                    }
                });
                pop.querySelector('[data-action="cancel-edit"]')?.addEventListener('click', () => {
                    editing = null;
                    renderPopover();
                });
                pop.querySelector('[data-action="close"]')?.addEventListener('click', () => closeActive());
                saveBtn.addEventListener('click', () => void submitEdit());
                popoverSlot.appendChild(pop);
                const range = anchored.get(comment.id);
                positionPopup(pop, range ? rangeRect(range) : null, false);
                requestAnimationFrame(() => {
                    textarea.focus();
                    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
                });
                return;
            }
            const agentHtml = res
                ? `<div class="dk-agent-note ${res.status === 'wontfix' ? 'is-wontfix' : ''}">
            <div class="dk-agent-note-head">${res.status === 'wontfix' ? "Agent · Won't fix" : 'Agent · Addressed'}</div>
            ${res.note ? `<div class="dk-agent-note-body">${escapeHtml(res.note)}</div>` : ''}
          </div>`
                : '';
            pop.innerHTML = `
        <div class="dk-pop-head">
          <div class="dk-pop-meta">
            <span class="dk-source-chip" title="${escapeHtml(sourceText)}">${escapeHtml(sourceText)}</span>
            ${badges.join('')}
          </div>
          <button type="button" class="dk-icon-btn" data-action="close" aria-label="Close">${ICON_CLOSE}</button>
        </div>
        <div class="dk-pop-body">
          <blockquote class="dk-quote">${escapeHtml(comment.quote.exact)}</blockquote>
          <p class="dk-comment-text">${escapeHtml(comment.body)}</p>
          ${agentHtml}
          <div class="dk-pop-foot">
            <div class="dk-actions">
              <button type="button" class="dk-btn dk-btn-ghost" data-action="edit" data-dk-ui="popover-edit">${ICON_EDIT}<span>Edit</span></button>
              <button type="button" class="dk-btn dk-btn-ghost dk-btn-danger" data-action="delete" data-dk-ui="popover-delete">${ICON_TRASH}<span>Delete</span></button>
            </div>
            <button type="button" class="dk-btn" data-action="toggle-resolve" data-dk-ui="popover-resolve">${ICON_CHECK}<span>${comment.resolved ? 'Reopen' : 'Resolve'}</span></button>
          </div>
        </div>
      `;
            pop.querySelector('[data-action="close"]')?.addEventListener('click', () => closeActive());
            pop.querySelector('[data-action="edit"]')?.addEventListener('click', () => {
                editing = { id: comment.id, text: comment.body, saving: false, error: '' };
                renderPopover();
            });
            pop.querySelector('[data-action="toggle-resolve"]')?.addEventListener('click', () => void toggleResolve(comment));
            pop.querySelector('[data-action="delete"]')?.addEventListener('click', () => void deleteComment(comment.id));
            popoverSlot.appendChild(pop);
            const range = anchored.get(comment.id);
            positionPopup(pop, range ? rangeRect(range) : null, false);
        };
        const renderDrawer = () => {
            drawerSlot.innerHTML = '';
            launcherBtn.style.display = drawerOpen ? 'none' : '';
            if (!drawerOpen)
                return;
            const scoped = drawerScope === 'page' ? pageComments() : comments;
            const filtered = scoped.filter((c) => {
                if (drawerFilter === 'open')
                    return !c.resolved;
                if (drawerFilter === 'resolved')
                    return c.resolved;
                return true;
            });
            const pageCount = pageComments().length;
            const allCount = comments.length;
            const backdrop = document.createElement('div');
            backdrop.className = 'dk-backdrop';
            backdrop.addEventListener('click', () => {
                drawerOpen = false;
                renderDrawer();
            });
            const drawer = document.createElement('aside');
            drawer.className = 'dk-drawer';
            drawer.setAttribute('role', 'dialog');
            drawer.setAttribute('aria-label', 'Inline comments');
            drawer.setAttribute('data-dk-ui', 'drawer');
            const copyable = scoped.filter((c) => !c.resolved);
            drawer.innerHTML = `
        <div class="dk-drawer-head">
          <span class="dk-drawer-title">Comments</span>
          <div class="dk-actions">
            <button type="button" class="dk-btn" data-action="copy-agent" data-dk-ui="drawer-copy" ${copyable.length === 0 ? 'disabled' : ''}>
              ${copiedNotice ? ICON_CHECK : ICON_COPY}
              <span>${copiedNotice ? 'Copied' : 'Copy for agent'}</span>
            </button>
            <button type="button" class="dk-icon-btn" data-action="close-drawer" aria-label="Close">${ICON_CLOSE}</button>
          </div>
        </div>
        <div class="dk-drawer-controls">
          <div class="dk-seg" role="tablist">
            <button type="button" role="tab" class="dk-seg-btn ${drawerScope === 'page' ? 'active' : ''}" data-scope="page" aria-selected="${drawerScope === 'page'}">This page (${pageCount})</button>
            <button type="button" role="tab" class="dk-seg-btn ${drawerScope === 'all' ? 'active' : ''}" data-scope="all" aria-selected="${drawerScope === 'all'}">All pages (${allCount})</button>
          </div>
          <div class="dk-seg">
            <button type="button" class="dk-seg-btn ${drawerFilter === 'open' ? 'active' : ''}" data-filter="open">Open</button>
            <button type="button" class="dk-seg-btn ${drawerFilter === 'resolved' ? 'active' : ''}" data-filter="resolved">Resolved</button>
            <button type="button" class="dk-seg-btn ${drawerFilter === 'all' ? 'active' : ''}" data-filter="all">All</button>
          </div>
        </div>
        <div class="dk-drawer-list"></div>
      `;
            drawer.querySelector('[data-action="close-drawer"]')?.addEventListener('click', () => {
                drawerOpen = false;
                renderDrawer();
            });
            drawer.querySelector('[data-action="copy-agent"]')?.addEventListener('click', () => {
                const md = formatForAgent(copyable, agent);
                void navigator.clipboard?.writeText(md).catch(() => { });
                copiedNotice = true;
                if (copiedTimer)
                    clearTimeout(copiedTimer);
                copiedTimer = setTimeout(() => {
                    copiedNotice = false;
                    if (drawerOpen)
                        renderDrawer();
                }, 1500);
                renderDrawer();
            });
            for (const btn of drawer.querySelectorAll('[data-scope]')) {
                btn.addEventListener('click', () => {
                    drawerScope = btn.dataset.scope;
                    renderDrawer();
                });
            }
            for (const btn of drawer.querySelectorAll('[data-filter]')) {
                btn.addEventListener('click', () => {
                    drawerFilter = btn.dataset.filter;
                    renderDrawer();
                });
            }
            const listEl = drawer.querySelector('.dk-drawer-list');
            if (filtered.length === 0) {
                listEl.innerHTML = `<div class="dk-empty">Select any text on the page and press <kbd class="dk-kbd">${COMMENT_KEY.label}</kbd> to leave a comment.</div>`;
            }
            else {
                for (const comment of filtered) {
                    const res = agentReply(comment, agent[comment.id]);
                    const onThisPage = comment.pathname === pathname;
                    const isUnanchored = onThisPage && !anchored.has(comment.id);
                    const sourceText = formatSource(comment.source) || comment.pathname;
                    const badges = [stateBadge(commentState(comment, agent[comment.id]))];
                    if (isUnanchored)
                        badges.push('<span class="dk-badge dk-badge-unanchored">Unanchored</span>');
                    const card = document.createElement('div');
                    card.className = `dk-card ${comment.id === activeCommentId ? 'active' : ''}`;
                    card.innerHTML = `
            <div class="dk-card-head">
              <span class="dk-source-chip" title="${escapeHtml(sourceText)}">${escapeHtml(sourceText)}</span>
              <div class="dk-actions">${badges.join('')}</div>
            </div>
            <blockquote class="dk-quote">${escapeHtml(comment.quote.exact)}</blockquote>
            <p class="dk-comment-text">${escapeHtml(comment.body)}</p>
            ${res?.note
                        ? `<div class="dk-agent-note ${res.status === 'wontfix' ? 'is-wontfix' : ''}">
                    <div class="dk-agent-note-head">${res.status === 'wontfix' ? "Agent · Won't fix" : 'Agent · Addressed'}</div>
                    <div class="dk-agent-note-body">${escapeHtml(res.note)}</div>
                  </div>`
                        : ''}
            <div class="dk-card-foot">
              <span class="dk-card-route">${escapeHtml(comment.pathname)}</span>
              <div class="dk-actions">
                <button type="button" class="dk-btn dk-btn-ghost" data-card-action="resolve">${comment.resolved ? 'Reopen' : 'Resolve'}</button>
                <button type="button" class="dk-btn dk-btn-ghost dk-btn-danger" data-card-action="delete">Delete</button>
              </div>
            </div>
          `;
                    card.addEventListener('mouseenter', () => {
                        if (onThisPage) {
                            hoveredId = comment.id;
                            refreshHighlights();
                        }
                    });
                    card.addEventListener('mouseleave', () => {
                        if (hoveredId === comment.id) {
                            hoveredId = null;
                            refreshHighlights();
                        }
                    });
                    card.addEventListener('click', (e) => {
                        const target = e.target;
                        if (target?.closest('[data-card-action]'))
                            return;
                        drawerOpen = false;
                        renderDrawer();
                        if (comment.pathname === pathname) {
                            focusComment(comment.id);
                        }
                        else {
                            try {
                                sessionStorage.setItem(FOCUS_STORAGE_KEY, comment.id);
                            }
                            catch { }
                            window.location.assign(withBase(comment.pathname, base));
                        }
                    });
                    card.querySelector('[data-card-action="resolve"]')?.addEventListener('click', (e) => {
                        e.stopPropagation();
                        void toggleResolve(comment);
                    });
                    card.querySelector('[data-card-action="delete"]')?.addEventListener('click', (e) => {
                        e.stopPropagation();
                        void deleteComment(comment.id);
                    });
                    listEl.appendChild(card);
                }
            }
            drawerSlot.append(backdrop, drawer);
        };
        const focusComment = (id) => {
            activeCommentId = id;
            editing = null;
            draft = null;
            selectionCandidate = null;
            renderPill();
            const range = anchored.get(id);
            if (range) {
                const el = range.startContainer.nodeType === Node.TEXT_NODE ? range.startContainer.parentElement : range.startContainer;
                el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            refreshHighlights();
            renderPopover();
            setTimeout(repositionOverlays, 320);
        };
        const openDraft = (captured) => {
            activeCommentId = null;
            editing = null;
            selectionCandidate = null;
            draft = { captured, text: '', saving: false, error: '' };
            renderPill();
            refreshHighlights();
            renderPopover();
        };
        const closeDraft = () => {
            draft = null;
            refreshHighlights();
            renderPopover();
        };
        const closeActive = () => {
            activeCommentId = null;
            editing = null;
            refreshHighlights();
            renderPopover();
        };
        // Network mutations
        const loadAll = async () => {
            try {
                const res = await fetch(apiBase, { cache: 'no-store' });
                if (!res.ok)
                    return;
                const payload = (await res.json());
                comments = Array.isArray(payload.comments) ? payload.comments : [];
                agent = payload.agent && typeof payload.agent === 'object' ? payload.agent : {};
                reanchor();
            }
            catch {
                // Ignore transient dev server restarts.
            }
        };
        const submitDraft = async () => {
            if (!draft || draft.saving || !draft.text.trim())
                return;
            draft.saving = true;
            draft.error = '';
            renderPopover();
            try {
                const res = await fetch(apiBase, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        pathname,
                        body: draft.text.trim(),
                        quote: draft.captured.quote,
                        headingId: draft.captured.headingId,
                        source: draft.captured.source,
                    }),
                });
                if (!res.ok) {
                    const err = (await res.json().catch(() => ({ error: `HTTP ${res.status}` })));
                    if (draft) {
                        draft.saving = false;
                        draft.error = err.error ?? `HTTP ${res.status}`;
                        renderPopover();
                    }
                    return;
                }
                const { comment } = (await res.json());
                if (!comments.some((c) => c.id === comment.id))
                    comments = [...comments, comment];
                draft = null;
                reanchor();
                renderPopover();
            }
            catch (error) {
                if (draft) {
                    draft.saving = false;
                    draft.error = error instanceof Error ? error.message : 'Failed to save comment';
                    renderPopover();
                }
            }
        };
        const submitEdit = async () => {
            if (!editing || editing.saving || !editing.text.trim())
                return;
            const targetId = editing.id;
            const nextBody = editing.text.trim();
            editing.saving = true;
            editing.error = '';
            renderPopover();
            try {
                const res = await fetch(`${apiBase}/${encodeURIComponent(targetId)}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ body: nextBody }),
                });
                if (!res.ok) {
                    const err = (await res.json().catch(() => ({ error: `HTTP ${res.status}` })));
                    if (editing) {
                        editing.saving = false;
                        editing.error = err.error ?? `HTTP ${res.status}`;
                        renderPopover();
                    }
                    return;
                }
                const { comment } = (await res.json());
                comments = comments.map((c) => (c.id === comment.id ? comment : c));
                editing = null;
                renderPopover();
                if (drawerOpen)
                    renderDrawer();
            }
            catch (error) {
                if (editing) {
                    editing.saving = false;
                    editing.error = error instanceof Error ? error.message : 'Failed to update comment';
                    renderPopover();
                }
            }
        };
        const toggleResolve = async (comment) => {
            try {
                const res = await fetch(`${apiBase}/${encodeURIComponent(comment.id)}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ resolved: !comment.resolved }),
                });
                if (!res.ok)
                    return;
                const { comment: updated } = (await res.json());
                comments = comments.map((c) => (c.id === updated.id ? updated : c));
                if (updated.resolved && activeCommentId === updated.id)
                    activeCommentId = null;
                refreshHighlights();
                renderLauncher();
                renderPopover();
                if (drawerOpen)
                    renderDrawer();
            }
            catch { }
        };
        const deleteComment = async (id) => {
            try {
                const res = await fetch(`${apiBase}/${encodeURIComponent(id)}`, {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                });
                if (!res.ok)
                    return;
                comments = comments.filter((c) => c.id !== id);
                if (activeCommentId === id) {
                    activeCommentId = null;
                    editing = null;
                }
                reanchor();
                renderPopover();
            }
            catch { }
        };
        // Selection detection
        let selTimer = null;
        const inspectSelection = () => {
            if (draft || activeCommentId || drawerOpen) {
                if (selectionCandidate) {
                    selectionCandidate = null;
                    renderPill();
                }
                return;
            }
            const sel = window.getSelection();
            if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
                if (selectionCandidate) {
                    selectionCandidate = null;
                    renderPill();
                }
                return;
            }
            const range = sel.getRangeAt(0);
            if (host.contains(range.startContainer) || host.contains(range.endContainer)) {
                selectionCandidate = null;
                renderPill();
                return;
            }
            const captured = captureSelection(range);
            selectionCandidate = captured;
            renderPill();
        };
        const onSelectionChange = () => {
            if (selTimer)
                clearTimeout(selTimer);
            selTimer = setTimeout(() => {
                selTimer = null;
                inspectSelection();
            }, 25);
        };
        const onMouseUp = (e) => {
            if (e.composedPath().includes(host))
                return;
            setTimeout(inspectSelection, 0);
        };
        const onMouseDown = (e) => {
            if (e.composedPath().includes(host))
                return;
            if (draft && !draft.text.trim()) {
                closeDraft();
            }
            else if (activeCommentId && !editing) {
                closeActive();
            }
        };
        const onClick = (e) => {
            if (e.composedPath().includes(host))
                return;
            const sel = window.getSelection();
            if (sel && !sel.isCollapsed && sel.toString().trim().length > 0)
                return;
            const target = e.target;
            if (target?.closest('a, button, input, textarea, select, summary, [role="button"]'))
                return;
            const hitId = hitTestComments(e.clientX, e.clientY, anchored, commentsById());
            if (hitId) {
                e.preventDefault();
                activeCommentId = hitId;
                editing = null;
                selectionCandidate = null;
                renderPill();
                refreshHighlights();
                renderPopover();
            }
        };
        const onKeyDown = (e) => {
            // The layout's own C, or on a layout without Latin letters (Cyrillic, Greek, Hebrew), the key where C sits.
            const letter = e.key.toLowerCase();
            const isComment = letter === COMMENT_KEY.key || (!/^[a-z]$/.test(letter) && e.code === COMMENT_KEY.code);
            const commentKey = isComment && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
            if (commentKey && !e.defaultPrevented && !e.isComposing && !e.repeat && !typing(e) && !draft && !drawerOpen) {
                const sel = window.getSelection();
                if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
                    const range = sel.getRangeAt(0);
                    const captured = host.contains(range.startContainer) || host.contains(range.endContainer) ? null : captureSelection(range);
                    if (captured) {
                        e.preventDefault();
                        openDraft(captured);
                    }
                }
                return;
            }
            if (e.key === 'Escape') {
                if (draft) {
                    e.preventDefault();
                    closeDraft();
                }
                else if (editing) {
                    e.preventDefault();
                    editing = null;
                    renderPopover();
                }
                else if (activeCommentId) {
                    e.preventDefault();
                    closeActive();
                }
                else if (drawerOpen) {
                    e.preventDefault();
                    drawerOpen = false;
                    renderDrawer();
                }
            }
        };
        const onLocationChange = () => {
            const nextPath = currentPathname();
            if (nextPath !== pathname) {
                pathname = nextPath;
                draft = null;
                activeCommentId = null;
                editing = null;
                selectionCandidate = null;
                renderPill();
                renderPopover();
                scheduleReanchor(60);
            }
        };
        launcherBtn.addEventListener('click', () => {
            drawerOpen = !drawerOpen;
            if (drawerOpen) {
                selectionCandidate = null;
                renderPill();
            }
            renderDrawer();
        });
        // Prevent keystrokes inside the shadow overlay (e.g. `d` theme hotkey, `/` search hotkey)
        // from leaking to page-level window/document shortcuts.
        const onShadowKey = (e) => {
            if (e.key === 'Escape')
                return;
            e.stopPropagation();
        };
        root.addEventListener('keydown', onShadowKey);
        root.addEventListener('keypress', onShadowKey);
        root.addEventListener('keyup', onShadowKey);
        document.addEventListener('selectionchange', onSelectionChange);
        document.addEventListener('mouseup', onMouseUp);
        document.addEventListener('mousedown', onMouseDown);
        document.addEventListener('click', onClick);
        document.addEventListener('keydown', onKeyDown);
        window.addEventListener('popstate', onLocationChange);
        window.addEventListener('darjeeling:location-change', onLocationChange);
        window.addEventListener('scroll', repositionOverlays, { passive: true });
        window.addEventListener('resize', repositionOverlays, { passive: true });
        // Observe light-DOM commits (SPA route swaps, Fast Refresh, dynamic MDX mounts) to re-anchor.
        const domObserver = new MutationObserver((records) => {
            for (const rec of records) {
                if (host.contains(rec.target))
                    continue;
                scheduleReanchor(120);
                return;
            }
        });
        domObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
        // Live updates from Vite HMR & `.darjeeling/comments-agent.json` poller.
        const onHmrUpdate = () => scheduleReanchor(120);
        const onServerCommentsUpdate = (payload) => {
            if (!payload || typeof payload !== 'object')
                return;
            if (Array.isArray(payload.comments))
                comments = payload.comments;
            if (payload.agent && typeof payload.agent === 'object')
                agent = payload.agent;
            reanchor();
            // Refresh active comment popover without clobbering active draft or edit textarea.
            if (!draft && !editing && activeCommentId)
                renderPopover();
        };
        if (import.meta.hot) {
            import.meta.hot.on('vite:afterUpdate', onHmrUpdate);
            import.meta.hot.on('darjeeling:comments-update', onServerCommentsUpdate);
        }
        renderLauncher();
        void loadAll();
        win[CLEANUP_KEY] = () => {
            if (selTimer)
                clearTimeout(selTimer);
            if (reanchorTimer)
                clearTimeout(reanchorTimer);
            if (copiedTimer)
                clearTimeout(copiedTimer);
            themeObserver.disconnect();
            domObserver.disconnect();
            document.removeEventListener('selectionchange', onSelectionChange);
            document.removeEventListener('mouseup', onMouseUp);
            document.removeEventListener('mousedown', onMouseDown);
            document.removeEventListener('click', onClick);
            document.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('popstate', onLocationChange);
            window.removeEventListener('darjeeling:location-change', onLocationChange);
            window.removeEventListener('scroll', repositionOverlays);
            window.removeEventListener('resize', repositionOverlays);
            if (import.meta.hot) {
                import.meta.hot.off('vite:afterUpdate', onHmrUpdate);
                import.meta.hot.off('darjeeling:comments-update', onServerCommentsUpdate);
            }
            syncHighlights({ open: [], addressed: [], active: [], draft: [] });
            host.remove();
        };
    };
    // Mount after React's initial hydration commit completes.
    const deferMount = () => requestAnimationFrame(() => mount());
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', deferMount, { once: true });
    }
    else {
        deferMount();
    }
}
