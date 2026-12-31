/* ==========================================================================
   一隅・咖啡角 — 12-Theme Custom Select Dropdown Module (coffee-select-ui.js)
   Zero-dependency, accessible, theme-native replacement for native <select>.
   Keeps underlying <select> elements intact in DOM (sr-only) for 100%
   compatibility with IDs, forms, onchange handlers, and automated tests.
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_VERSION = '1.0.0';
  const SEARCH_THRESHOLD = 10;
  const CLOSE_ANIM_MS = 165;
  const VIEWPORT_EDGE = 8;
  const MENU_GAP = 5;

  // Node / SSR / CommonJS safe guard
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    const noop = () => {};
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = { enhanceAll: noop, syncSelect: noop, closeAll: noop, version: MODULE_VERSION };
    }
    return;
  }

  // Prevent duplicate initialization
  if (window.CoffeeSelectUI && window.CoffeeSelectUI.__initialized) {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = window.CoffeeSelectUI;
    }
    return;
  }

  const instances = new WeakMap();
  const activeSelects = new Set();
  const hookedLabels = new WeakSet();
  let activeInstance = null;
  let idCounter = 0;
  let docObserver = null;
  let langObserver = null;
  let enhanceScheduled = false;
  let repositionRaf = 0;

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------
  function isEn() {
    try {
      if (window.CoffeeI18n && window.CoffeeI18n.language === 'en') return true;
    } catch (_) {}
    return document.documentElement.lang === 'en';
  }

  function L(zh, en) {
    return isEn() ? en : zh;
  }

  function prefersReducedMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  }

  function isFinePointer() {
    try {
      return !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
    } catch (_) {
      return false;
    }
  }

  function nextId(prefix) {
    idCounter += 1;
    return `cv-sel-${prefix}-${idCounter}`;
  }

  function createSvgIcon(kind) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    const path = document.createElementNS(NS, 'path');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');

    if (kind === 'chevron') {
      svg.setAttribute('class', 'cv-sel-chevron');
      path.setAttribute('d', 'M4.25 6.25L8 10l3.75-3.75');
      path.setAttribute('stroke-width', '1.7');
      svg.appendChild(path);
    } else if (kind === 'check') {
      svg.setAttribute('class', 'cv-sel-check');
      path.setAttribute('d', 'M3.5 8.4L6.6 11.4L12.6 4.8');
      path.setAttribute('stroke-width', '1.85');
      svg.appendChild(path);
    } else if (kind === 'search') {
      svg.setAttribute('class', 'cv-sel-search-icon');
      const circle = document.createElementNS(NS, 'circle');
      circle.setAttribute('cx', '7');
      circle.setAttribute('cy', '7');
      circle.setAttribute('r', '4.25');
      circle.setAttribute('stroke', 'currentColor');
      circle.setAttribute('stroke-width', '1.5');
      path.setAttribute('d', 'M10.4 10.4L13.5 13.5');
      path.setAttribute('stroke-width', '1.6');
      svg.appendChild(circle);
      svg.appendChild(path);
    }
    return svg;
  }

  function shouldSkipSelect(sel) {
    if (!sel || sel.nodeType !== 1 || sel.tagName !== 'SELECT') return true;
    if (sel.multiple) return true;
    if (Number(sel.size) > 1) return true;
    if (sel.hasAttribute('data-native-select') || sel.closest('[data-native-select]')) return true;
    if (sel.closest('.cv-sel-menu')) return true;
    return false;
  }

  function isSelectSelfHidden(sel) {
    if (!sel) return true;
    if (sel.hidden) return true;
    if (sel.style && sel.style.display === 'none') return true;
    return false;
  }

  function getAccessibleLabel(sel) {
    const ariaLabel = sel.getAttribute('aria-label');
    if (ariaLabel && ariaLabel.trim()) return ariaLabel.trim();

    const labelledBy = sel.getAttribute('aria-labelledby');
    if (labelledBy) {
      const texts = labelledBy
        .split(/\s+/)
        .map((id) => document.getElementById(id))
        .filter(Boolean)
        .map((el) => (el.textContent || '').trim())
        .filter(Boolean);
      if (texts.length) return texts.join(' ');
    }

    const labelEl = sel.closest('label') || (sel.id ? document.querySelector(`label[for="${CSS.escape ? CSS.escape(sel.id) : sel.id}"]`) : null);
    if (labelEl) {
      const clone = labelEl.cloneNode(true);
      clone.querySelectorAll('select, button, input, textarea, .cv-sel-trigger, .cv-sel-menu').forEach((n) => n.remove());
      const txt = (clone.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt) return txt;
    }
    return '';
  }

  // --------------------------------------------------------------------------
  // Inject Theme-Aware CSS (100% CSS variables, ZERO hardcoded colors)
  // --------------------------------------------------------------------------
  function injectStyles() {
    if (document.getElementById('cv-select-ui-style')) return;
    const style = document.createElement('style');
    style.id = 'cv-select-ui-style';
    style.textContent = `
      /* Visually hide native <select> while keeping DOM, ID, form validity & API intact */
      select.cv-native-select-hidden {
        position: absolute !important;
        width: 1px !important;
        height: 1px !important;
        min-width: 0 !important;
        min-height: 0 !important;
        max-width: 1px !important;
        max-height: 1px !important;
        padding: 0 !important;
        margin: 0 !important;
        border: 0 !important;
        overflow: hidden !important;
        clip: rect(0, 0, 0, 0) !important;
        clip-path: inset(50%) !important;
        white-space: nowrap !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }

      /* Custom trigger button */
      html body button.cv-sel-trigger {
        box-sizing: border-box !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 8px !important;
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
        min-height: 40px !important;
        margin: 0 !important;
        padding: 8px 10px 8px 12px !important;
        background: var(--surface) !important;
        color: var(--ink) !important;
        border: 1px solid var(--rule-strong) !important;
        border-radius: 6px !important;
        font-family: inherit !important;
        font-size: 14px !important;
        font-weight: 500 !important;
        line-height: 1.35 !important;
        text-align: left !important;
        cursor: pointer !important;
        box-shadow: none !important;
        vertical-align: middle;
        -webkit-tap-highlight-color: transparent;
        transition: border-color 140ms ease, background-color 140ms ease, box-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1), color 140ms ease !important;
      }

      html body button.cv-sel-trigger[hidden] {
        display: none !important;
      }

      @media (hover: hover) and (pointer: fine) {
        html body button.cv-sel-trigger:hover:not(:disabled) {
          background: var(--surface-2) !important;
          border-color: var(--accent-border) !important;
          color: var(--ink) !important;
        }
      }

      html body button.cv-sel-trigger:active:not(:disabled) {
        transform: scale(0.985) !important;
      }

      html body button.cv-sel-trigger:focus-visible {
        outline: 2px solid var(--accent) !important;
        outline-offset: 2px !important;
        border-color: var(--accent) !important;
      }

      html body button.cv-sel-trigger[aria-expanded="true"] {
        border-color: var(--accent) !important;
        background: var(--surface-2) !important;
        box-shadow: 0 0 0 2px var(--accent-soft) !important;
      }

      html body button.cv-sel-trigger:disabled {
        opacity: 0.48 !important;
        cursor: not-allowed !important;
        background: var(--surface) !important;
        border-color: var(--rule) !important;
        color: var(--ink-3) !important;
      }

      .cv-sel-trigger-text {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        text-align: left;
      }

      .cv-sel-trigger-text.is-placeholder {
        color: var(--ink-3);
        font-weight: 400;
      }

      .cv-sel-chevron {
        flex: 0 0 auto;
        width: 15px !important;
        height: 15px !important;
        color: var(--ink-3);
        display: block;
        transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), color 140ms ease;
      }

      html body button.cv-sel-trigger:hover:not(:disabled) .cv-sel-chevron,
      html body button.cv-sel-trigger[aria-expanded="true"] .cv-sel-chevron {
        color: var(--accent);
      }

      html body button.cv-sel-trigger[aria-expanded="true"] .cv-sel-chevron {
        transform: rotate(180deg);
      }

      /* Compact variant: Studio Recipe Select (#cvStudioRecipeSelect) */
      html body button.cv-sel-trigger.cv-sel-studio-recipe {
        width: auto !important;
        min-width: 0 !important;
        max-width: min(clamp(160px, 28vw, 310px), 100%) !important;
        min-height: 34px !important;
        padding: 4px 8px 4px 10px !important;
        gap: 6px !important;
        font-size: 12px !important;
        border-radius: 4px !important;
        background: transparent !important;
      }
      @media (max-width: 480px) {
        html body button.cv-sel-trigger.cv-sel-studio-recipe {
          max-width: min(230px, 100%) !important;
          flex: 1 1 140px;
        }
      }

      /* Compact variant: Studio Grinder Select (#cvStudioGrinderSelect / .cv-grinder-select) */
      html body button.cv-sel-trigger.cv-sel-grinder {
        width: auto !important;
        min-width: 0 !important;
        max-width: min(190px, 100%) !important;
        min-height: 28px !important;
        padding: 2px 7px 2px 8px !important;
        gap: 5px !important;
        font-family: var(--font-mono), var(--font-ui) !important;
        font-size: 11px !important;
        border-radius: 4px !important;
        background: var(--surface) !important;
      }
      html body button.cv-sel-trigger.cv-sel-grinder .cv-sel-chevron {
        width: 13px !important;
        height: 13px !important;
      }

      /* Variant: Champions modal filter selects */
      html body button.cv-sel-trigger.cv-sel-champ {
        min-height: 38px !important;
        padding: 6px 9px 6px 11px !important;
        font-size: 13px !important;
        border-radius: 6px !important;
        background: var(--surface) !important;
      }
      html body .champ-select-row button.cv-sel-trigger.cv-sel-champ {
        width: 100% !important;
        max-width: 100% !important;
      }
      html body :not(.champ-select-row) > button.cv-sel-trigger.cv-sel-champ {
        width: auto !important;
        flex: 0 1 260px;
        max-width: 100% !important;
      }

      /* Variant: Inline auto-width selects (Insights / Wrapped modals) */
      html body button.cv-sel-trigger.cv-sel-auto {
        width: auto !important;
        max-width: 100% !important;
        min-height: 36px !important;
        padding: 4px 9px 4px 10px !important;
        font-size: 13px !important;
      }

      /* Variant: Monthly Report select */
      html body button.cv-sel-trigger.cv-sel-report {
        margin: 6px 0 12px !important;
      }

      /* Floating Popover Menu */
      .cv-sel-menu {
        box-sizing: border-box !important;
        position: fixed !important;
        inset: auto;
        margin: 0 !important;
        padding: 0 !important;
        z-index: 2147483000 !important;
        display: flex !important;
        flex-direction: column !important;
        background: var(--surface) !important;
        color: var(--ink) !important;
        border: 1px solid var(--rule-strong) !important;
        border-radius: 8px !important;
        overflow: hidden !important;
        max-width: calc(100vw - 16px) !important;
        font-family: var(--font-ui), inherit;
        box-shadow:
          0 12px 32px -4px color-mix(in srgb, var(--backdrop, var(--rule-strong)) 55%, transparent),
          0 2px 8px -2px color-mix(in srgb, var(--backdrop, var(--rule-strong)) 35%, transparent) !important;
        opacity: 0;
        transform: translateY(-4px) scale(0.97);
        transform-origin: center top;
        pointer-events: none;
        transition:
          opacity 160ms cubic-bezier(0.22, 1, 0.36, 1),
          transform 160ms cubic-bezier(0.22, 1, 0.36, 1);
      }

      .cv-sel-menu[popover] {
        inset: auto;
        margin: 0 !important;
      }

      .cv-sel-menu[data-placement="top"] {
        transform: translateY(4px) scale(0.97);
        transform-origin: center bottom;
      }

      .cv-sel-menu.is-open {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
      }

      /* Theme-specific structural harmony using ONLY CSS variables */
      html[data-theme="current"] .cv-sel-menu {
        border: 2px solid var(--rule-strong) !important;
        box-shadow: 4px 4px 0 var(--rule-strong) !important;
      }
      html[data-theme="encore"] .cv-sel-menu {
        border-color: var(--accent-border) !important;
      }

      /* Quick search bar (shown when >= 10 options) */
      .cv-sel-search-wrap {
        box-sizing: border-box;
        position: relative;
        display: flex;
        align-items: center;
        padding: 8px 8px 7px;
        border-bottom: 1px solid var(--rule);
        background: var(--surface);
        flex: 0 0 auto;
      }

      .cv-sel-search-icon {
        position: absolute;
        left: 17px;
        width: 14px;
        height: 14px;
        color: var(--ink-3);
        pointer-events: none;
      }

      html body .cv-sel-menu input.cv-sel-search {
        box-sizing: border-box !important;
        width: 100% !important;
        min-height: 32px !important;
        height: 32px !important;
        margin: 0 !important;
        padding: 4px 28px 4px 28px !important;
        background: var(--bg) !important;
        color: var(--ink) !important;
        border: 1px solid var(--rule) !important;
        border-radius: 5px !important;
        font-size: 13px !important;
        line-height: 1.3 !important;
        box-shadow: none !important;
        outline: none !important;
        -webkit-appearance: none;
        appearance: none;
      }

      html body .cv-sel-menu input.cv-sel-search:focus {
        border-color: var(--accent) !important;
        box-shadow: 0 0 0 2px var(--accent-soft) !important;
      }

      html body .cv-sel-menu input.cv-sel-search::-webkit-search-cancel-button {
        -webkit-appearance: none;
        appearance: none;
      }

      html body .cv-sel-menu button.cv-sel-search-clear {
        box-sizing: border-box !important;
        position: absolute !important;
        right: 12px !important;
        width: 22px !important;
        height: 22px !important;
        min-width: 22px !important;
        min-height: 22px !important;
        margin: 0 !important;
        padding: 0 !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        background: transparent !important;
        border: 0 !important;
        border-radius: 999px !important;
        color: var(--ink-3) !important;
        font-size: 14px !important;
        line-height: 1 !important;
        cursor: pointer !important;
        box-shadow: none !important;
      }

      html body .cv-sel-menu button.cv-sel-search-clear:hover {
        background: var(--surface-2) !important;
        color: var(--ink) !important;
      }

      html body .cv-sel-menu button.cv-sel-search-clear[hidden] {
        display: none !important;
      }

      /* Scrollable option list */
      .cv-sel-list {
        box-sizing: border-box;
        flex: 1 1 auto;
        overflow-y: auto;
        overflow-x: hidden;
        overscroll-behavior: contain;
        padding: 5px;
        scrollbar-width: thin;
        scrollbar-color: var(--rule-strong) transparent;
      }

      .cv-sel-group-label {
        box-sizing: border-box;
        padding: 7px 10px 4px;
        margin-top: 3px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.04em;
        color: var(--ink-3);
        border-top: 1px solid var(--rule);
        user-select: none;
        -webkit-user-select: none;
      }

      .cv-sel-list > .cv-sel-group-label:first-child {
        margin-top: 0;
        border-top: 0;
        padding-top: 5px;
      }

      .cv-sel-group-label[hidden] {
        display: none !important;
      }

      /* Individual option item */
      html body .cv-sel-menu button.cv-sel-option {
        box-sizing: border-box !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 10px !important;
        width: 100% !important;
        min-height: 36px !important;
        margin: 0 !important;
        padding: 7px 10px !important;
        background: transparent !important;
        color: var(--ink) !important;
        border: 1px solid transparent !important;
        border-radius: 5px !important;
        font-family: inherit !important;
        font-size: 13.5px !important;
        font-weight: 400 !important;
        line-height: 1.38 !important;
        text-align: left !important;
        cursor: pointer !important;
        box-shadow: none !important;
        transform: none !important;
        transition: background-color 100ms ease, color 100ms ease, border-color 100ms ease !important;
      }

      html body .cv-sel-menu button.cv-sel-option[hidden] {
        display: none !important;
      }

      html body .cv-sel-menu button.cv-sel-option.is-in-group {
        padding-left: 16px !important;
      }

      html body .cv-sel-menu button.cv-sel-option.is-active:not(:disabled),
      html body .cv-sel-menu button.cv-sel-option:hover:not(:disabled) {
        background: var(--surface-2) !important;
        color: var(--ink) !important;
        border-color: var(--rule) !important;
      }

      html body .cv-sel-menu button.cv-sel-option[aria-selected="true"] {
        background: var(--accent-soft) !important;
        color: var(--ink) !important;
        font-weight: 600 !important;
        border-color: var(--accent-border) !important;
        box-shadow: inset 2.5px 0 0 var(--accent) !important;
      }

      html body .cv-sel-menu button.cv-sel-option[aria-selected="true"].is-active:not(:disabled),
      html body .cv-sel-menu button.cv-sel-option[aria-selected="true"]:hover:not(:disabled) {
        background: var(--surface-2) !important;
        border-color: var(--accent) !important;
        box-shadow: inset 2.5px 0 0 var(--accent) !important;
      }

      html[data-theme="current"] .cv-sel-menu button.cv-sel-option[aria-selected="true"] {
        background: var(--surface-2) !important;
      }

      html body .cv-sel-menu button.cv-sel-option:disabled {
        opacity: 0.42 !important;
        cursor: not-allowed !important;
        color: var(--ink-3) !important;
        background: transparent !important;
        border-color: transparent !important;
      }

      html body .cv-sel-menu button.cv-sel-option:focus-visible {
        outline: 2px solid var(--accent) !important;
        outline-offset: -2px !important;
      }

      .cv-sel-option-label {
        flex: 1 1 auto;
        min-width: 0;
        overflow-wrap: anywhere;
        word-break: break-word;
      }

      .cv-sel-check {
        flex: 0 0 auto;
        width: 15px !important;
        height: 15px !important;
        color: var(--accent);
        opacity: 0;
        transform: scale(0.85);
        transition: opacity 120ms ease, transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
      }

      .cv-sel-option[aria-selected="true"] .cv-sel-check {
        opacity: 1;
        transform: scale(1);
      }

      .cv-sel-empty {
        padding: 18px 12px;
        text-align: center;
        font-size: 13px;
        color: var(--ink-3);
      }

      .cv-sel-empty[hidden] {
        display: none !important;
      }

      @media (prefers-reduced-motion: reduce) {
        html body button.cv-sel-trigger,
        html body button.cv-sel-trigger:active:not(:disabled),
        .cv-sel-chevron,
        .cv-sel-menu,
        .cv-sel-menu[data-placement="top"],
        .cv-sel-menu.is-open,
        .cv-sel-check {
          transition: opacity 80ms ease !important;
          transform: none !important;
        }
        html body button.cv-sel-trigger[aria-expanded="true"] .cv-sel-chevron {
          transform: rotate(180deg) !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // --------------------------------------------------------------------------
  // Hook HTMLSelectElement & HTMLOptionElement property setters for instant sync
  // --------------------------------------------------------------------------
  function installPropertyHooks() {
    if (installPropertyHooks.__done) return;
    installPropertyHooks.__done = true;

    try {
      const valDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
      if (valDesc && valDesc.configurable && valDesc.get && valDesc.set) {
        Object.defineProperty(HTMLSelectElement.prototype, 'value', {
          configurable: true,
          enumerable: valDesc.enumerable,
          get() {
            return valDesc.get.call(this);
          },
          set(v) {
            valDesc.set.call(this, v);
            const inst = instances.get(this);
            if (inst) scheduleInstanceSync(inst);
          }
        });
      }

      const idxDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
      if (idxDesc && idxDesc.configurable && idxDesc.get && idxDesc.set) {
        Object.defineProperty(HTMLSelectElement.prototype, 'selectedIndex', {
          configurable: true,
          enumerable: idxDesc.enumerable,
          get() {
            return idxDesc.get.call(this);
          },
          set(v) {
            idxDesc.set.call(this, v);
            const inst = instances.get(this);
            if (inst) scheduleInstanceSync(inst);
          }
        });
      }

      const optSelDesc = Object.getOwnPropertyDescriptor(HTMLOptionElement.prototype, 'selected');
      if (optSelDesc && optSelDesc.configurable && optSelDesc.get && optSelDesc.set) {
        Object.defineProperty(HTMLOptionElement.prototype, 'selected', {
          configurable: true,
          enumerable: optSelDesc.enumerable,
          get() {
            return optSelDesc.get.call(this);
          },
          set(v) {
            optSelDesc.set.call(this, v);
            const parentSel = this.closest ? this.closest('select') : null;
            if (parentSel) {
              const inst = instances.get(parentSel);
              if (inst) scheduleInstanceSync(inst);
            }
          }
        });
      }
    } catch (_) {
      // Non-configurable environment fallback: MutationObserver + change listeners still work
    }
  }

  function scheduleInstanceSync(inst) {
    if (!inst || inst.syncPending) return;
    inst.syncPending = true;
    queueMicrotask(() => {
      inst.syncPending = false;
      if (inst.destroyed) return;
      if (!inst.select.isConnected) {
        destroyInstance(inst);
        return;
      }
      syncInstance(inst);
    });
  }

  // --------------------------------------------------------------------------
  // Variant / sizing sync so trigger respects compact & modal layouts
  // --------------------------------------------------------------------------
  function syncTriggerClassesAndLayout(inst) {
    const { select, trigger } = inst;
    const id = select.id || '';
    const cls = select.classList;

    trigger.classList.toggle('cv-sel-studio-recipe', id === 'cvStudioRecipeSelect');
    trigger.classList.toggle('cv-sel-grinder', id === 'cvStudioGrinderSelect' || cls.contains('cv-grinder-select'));
    trigger.classList.toggle('cv-sel-champ', cls.contains('champ-grinder-select') || !!select.closest('.champ-select-row'));
    trigger.classList.toggle('cv-sel-report', cls.contains('cv-report-select'));

    const inlineW = select.style ? select.style.width : '';
    const isAutoInline =
      inlineW === 'auto' &&
      id !== 'cvStudioRecipeSelect' &&
      id !== 'cvStudioGrinderSelect' &&
      !cls.contains('cv-grinder-select') &&
      !cls.contains('champ-grinder-select');
    trigger.classList.toggle('cv-sel-auto', isAutoInline);

    // Mirror inline margin-left:auto (e.g. Insights Y-axis selector)
    if (select.style && select.style.marginLeft === 'auto') {
      trigger.style.setProperty('margin-left', 'auto', 'important');
    } else {
      trigger.style.removeProperty('margin-left');
    }
  }

  // --------------------------------------------------------------------------
  // Sync trigger text, ARIA, disabled, hidden state, and open menu if open
  // --------------------------------------------------------------------------
  function syncInstance(inst) {
    if (!inst || inst.destroyed) return;
    const { select, trigger, textEl } = inst;

    if (!select.isConnected) {
      destroyInstance(inst);
      return;
    }

    // If data-native-select was dynamically added, restore native select
    if (shouldSkipSelect(select)) {
      destroyInstance(inst, true);
      return;
    }

    // Ensure trigger remains immediately after select
    if (trigger.parentNode !== select.parentNode || select.nextSibling !== trigger) {
      try {
        select.after(trigger);
      } catch (_) {}
    }

    syncTriggerClassesAndLayout(inst);

    if (select.tabIndex !== -1) {
      select.tabIndex = -1;
      select.setAttribute('tabindex', '-1');
    }
    if (document.activeElement === select) {
      try {
        if (!select.disabled && !isSelectSelfHidden(select) && trigger.isConnected) {
          trigger.focus({ preventScroll: true });
        } else if (typeof select.blur === 'function') {
          select.blur();
        }
      } catch (_) {}
    }

    const selfHidden = isSelectSelfHidden(select);
    trigger.hidden = selfHidden;
    if (selfHidden && inst.isOpen) {
      closeInstance(inst, { immediate: true, restoreFocus: false });
    }

    const disabled = !!select.disabled;
    trigger.disabled = disabled;
    if (disabled) {
      trigger.setAttribute('aria-disabled', 'true');
      if (inst.isOpen) closeInstance(inst, { immediate: true, restoreFocus: false });
    } else {
      trigger.removeAttribute('aria-disabled');
    }

    const selectedOpt =
      select.selectedIndex >= 0 && select.options[select.selectedIndex]
        ? select.options[select.selectedIndex]
        : select.options[0] || null;
    const displayText = selectedOpt ? (selectedOpt.textContent || '').trim() : '';
    const isPlaceholder = !selectedOpt || (selectedOpt.value === '' && selectedOpt.index === 0 && !displayText);

    textEl.textContent = displayText || L('請選擇…', 'Select…');
    textEl.classList.toggle('is-placeholder', isPlaceholder);

    const accLabel = getAccessibleLabel(select);
    if (accLabel) {
      trigger.setAttribute('aria-label', `${accLabel}${displayText ? `: ${displayText}` : ''}`);
    } else if (displayText) {
      trigger.setAttribute('aria-label', displayText);
    }

    if (select.title) {
      trigger.title = select.title;
    } else {
      trigger.removeAttribute('title');
    }

    if (inst.isOpen) {
      rebuildMenuOptions(inst, inst.searchInput ? inst.searchInput.value : '');
      positionMenu(inst);
    }
  }

  // --------------------------------------------------------------------------
  // Build / Filter Menu Options
  // --------------------------------------------------------------------------
  function getVisibleEnabledOptions(inst) {
    return inst.optionButtons.filter((btn) => !btn.hidden && !btn.disabled);
  }

  function setActiveOption(inst, btn, shouldScroll) {
    if (inst.activeOptionBtn && inst.activeOptionBtn !== btn) {
      inst.activeOptionBtn.classList.remove('is-active');
    }
    inst.activeOptionBtn = btn || null;
    if (btn) {
      btn.classList.add('is-active');
      const targetId = btn.id;
      inst.trigger.setAttribute('aria-activedescendant', targetId);
      if (inst.searchInput) inst.searchInput.setAttribute('aria-activedescendant', targetId);
      if (shouldScroll && typeof btn.scrollIntoView === 'function') {
        try {
          btn.scrollIntoView({ block: 'nearest' });
        } catch (_) {}
      }
    } else {
      inst.trigger.removeAttribute('aria-activedescendant');
      if (inst.searchInput) inst.searchInput.removeAttribute('aria-activedescendant');
    }
  }

  function applyFilter(inst, rawQuery) {
    const query = String(rawQuery || '').trim().toLowerCase();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    let visibleCount = 0;

    if (inst.clearBtn) {
      inst.clearBtn.hidden = !query;
    }

    for (const btn of inst.optionButtons) {
      if (!tokens.length) {
        btn.hidden = false;
        visibleCount += 1;
      } else {
        const hay = btn._cvSearchHay || '';
        const match = tokens.every((t) => hay.includes(t));
        btn.hidden = !match;
        if (match) visibleCount += 1;
      }
    }

    for (const grp of inst.groupHeaders) {
      const anyVisible = grp.buttons.some((b) => !b.hidden);
      grp.el.hidden = !anyVisible;
    }

    if (inst.emptyEl) {
      inst.emptyEl.textContent = L('找不到符合的項目', 'No matching options');
      inst.emptyEl.hidden = visibleCount > 0;
    }

    // Keep an enabled visible option highlighted
    const enabledVisible = getVisibleEnabledOptions(inst);
    if (!inst.activeOptionBtn || inst.activeOptionBtn.hidden || inst.activeOptionBtn.disabled) {
      const selected = enabledVisible.find((b) => b.getAttribute('aria-selected') === 'true');
      setActiveOption(inst, selected || enabledVisible[0] || null, false);
    }
  }

  function rebuildMenuOptions(inst, preserveQuery) {
    const { select, listEl } = inst;
    listEl.replaceChildren();
    inst.optionButtons = [];
    inst.groupHeaders = [];
    inst.activeOptionBtn = null;

    const totalOpts = select.options.length;
    const showSearch = totalOpts >= SEARCH_THRESHOLD;
    if (inst.searchWrap) {
      inst.searchWrap.hidden = !showSearch;
      if (inst.searchInput) {
        inst.searchInput.placeholder = L('搜尋選項…', 'Filter options…');
        inst.searchInput.setAttribute('aria-label', L('搜尋選項', 'Filter options'));
      }
      if (inst.clearBtn) {
        inst.clearBtn.setAttribute('aria-label', L('清除搜尋', 'Clear search'));
      }
    }

    const accLabel = getAccessibleLabel(select);
    if (accLabel) listEl.setAttribute('aria-label', accLabel);

    const appendOptionBtn = (opt, groupLabel, groupBucket) => {
      const idx = typeof opt.index === 'number' && opt.index >= 0 ? opt.index : inst.optionButtons.length;
      const text = (opt.textContent || '').trim();
      const isDisabled = !!(opt.disabled || (opt.parentElement && opt.parentElement.tagName === 'OPTGROUP' && opt.parentElement.disabled));
      const isSelected = idx === select.selectedIndex;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cv-sel-option' + (groupLabel ? ' is-in-group' : '');
      btn.id = `${inst.listId}-opt-${idx}`;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      btn.setAttribute('tabindex', '-1');
      btn.dataset.cvOptIndex = String(idx);
      if (isDisabled) {
        btn.disabled = true;
        btn.setAttribute('aria-disabled', 'true');
      }

      const labelSpan = document.createElement('span');
      labelSpan.className = 'cv-sel-option-label';
      labelSpan.textContent = text;

      const checkIcon = createSvgIcon('check');
      btn.append(labelSpan, checkIcon);

      btn._cvSearchHay = `${text} ${groupLabel || ''}`.toLowerCase();
      btn.addEventListener('pointerenter', () => {
        if (!btn.disabled) setActiveOption(inst, btn, false);
      });
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (btn.disabled) return;
        commitSelection(inst, idx);
      });

      listEl.appendChild(btn);
      inst.optionButtons.push(btn);
      if (groupBucket) groupBucket.push(btn);
    };

    for (const child of Array.from(select.children)) {
      if (child.tagName === 'OPTGROUP') {
        const grpLabel = (child.label || '').trim();
        const grpEl = document.createElement('div');
        grpEl.className = 'cv-sel-group-label';
        grpEl.setAttribute('role', 'presentation');
        grpEl.textContent = grpLabel;
        listEl.appendChild(grpEl);

        const bucket = [];
        for (const opt of Array.from(child.children)) {
          if (opt.tagName === 'OPTION') appendOptionBtn(opt, grpLabel, bucket);
        }
        inst.groupHeaders.push({ el: grpEl, buttons: bucket });
      } else if (child.tagName === 'OPTION') {
        appendOptionBtn(child, '', null);
      }
    }

    const emptyEl = document.createElement('div');
    emptyEl.className = 'cv-sel-empty';
    emptyEl.textContent = L('找不到符合的項目', 'No matching options');
    emptyEl.hidden = true;
    listEl.appendChild(emptyEl);
    inst.emptyEl = emptyEl;

    if (showSearch && inst.searchInput) {
      inst.searchInput.value = preserveQuery || '';
      applyFilter(inst, preserveQuery || '');
    } else {
      const enabledVisible = getVisibleEnabledOptions(inst);
      const selected = enabledVisible.find((b) => b.getAttribute('aria-selected') === 'true');
      setActiveOption(inst, selected || enabledVisible[0] || null, false);
    }
  }

  function commitSelection(inst, optIndex) {
    const { select } = inst;
    const prevIdx = select.selectedIndex;
    const changed = prevIdx !== optIndex;

    // Close menu cleanly before dispatching change (in case onchange re-renders DOM)
    closeInstance(inst, { immediate: false, restoreFocus: true });

    if (changed && optIndex >= 0 && optIndex < select.options.length) {
      select.selectedIndex = optIndex;
      syncInstance(inst);
      try {
        select.dispatchEvent(new Event('input', { bubbles: true }));
      } catch (_) {}
      try {
        select.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (_) {}
    } else {
      syncInstance(inst);
    }
  }

  // --------------------------------------------------------------------------
  // Popover Positioning (with <dialog> top-layer + viewport collision flip)
  // --------------------------------------------------------------------------
  function positionMenu(inst) {
    if (!inst || !inst.isOpen || !inst.menu || !inst.menu.isConnected) return;
    const { trigger, menu, select } = inst;
    const rect = trigger.getBoundingClientRect();

    // If trigger disappeared or collapsed to zero size, close
    if (rect.width === 0 && rect.height === 0) {
      closeInstance(inst, { immediate: true, restoreFocus: false });
      return;
    }

    const vv = window.visualViewport;
    const vw = (vv ? vv.width : window.innerWidth) || 390;
    const vh = (vv ? vv.height : window.innerHeight) || 800;
    const vpLeft = vv ? vv.offsetLeft : 0;
    const vpTop = vv ? vv.offsetTop : 0;

    // Smart width: expand compact triggers slightly for readability while never overflowing viewport
    const isCompact =
      select.id === 'cvStudioRecipeSelect' ||
      select.id === 'cvStudioGrinderSelect' ||
      select.classList.contains('cv-grinder-select');
    const minMenuW = isCompact ? Math.max(rect.width, 230) : Math.max(rect.width, 180);
    const maxAllowedW = Math.max(140, vw - VIEWPORT_EDGE * 2);
    const menuWidth = Math.min(Math.max(rect.width, Math.min(minMenuW, 340)), Math.min(420, maxAllowedW));

    menu.style.width = `${Math.round(menuWidth)}px`;

    // Measure natural height after width is applied
    menu.style.maxHeight = `${Math.min(360, Math.max(160, vh - VIEWPORT_EDGE * 2))}px`;
    const naturalH = Math.min(menu.scrollHeight || 240, 360);

    const spaceBelow = vpTop + vh - rect.bottom - MENU_GAP - VIEWPORT_EDGE;
    const spaceAbove = rect.top - vpTop - MENU_GAP - VIEWPORT_EDGE;

    const openUp = spaceBelow < Math.min(naturalH, 220) && spaceAbove > spaceBelow;
    const availH = Math.max(120, Math.min(360, openUp ? spaceAbove : spaceBelow));
    menu.style.maxHeight = `${Math.floor(availH)}px`;
    menu.dataset.placement = openUp ? 'top' : 'bottom';

    const renderedH = Math.min(menu.offsetHeight || naturalH, availH);

    // Compute viewport target coordinates
    let targetLeft = rect.left;
    if (targetLeft + menuWidth > vpLeft + vw - VIEWPORT_EDGE) {
      targetLeft = vpLeft + vw - VIEWPORT_EDGE - menuWidth;
    }
    if (targetLeft < vpLeft + VIEWPORT_EDGE) {
      targetLeft = vpLeft + VIEWPORT_EDGE;
    }

    let targetTop = openUp ? rect.top - MENU_GAP - renderedH : rect.bottom + MENU_GAP;
    if (targetTop < vpTop + VIEWPORT_EDGE) {
      targetTop = vpTop + VIEWPORT_EDGE;
    }
    if (targetTop + renderedH > vpTop + vh - VIEWPORT_EDGE) {
      targetTop = Math.max(vpTop + VIEWPORT_EDGE, vpTop + vh - VIEWPORT_EDGE - renderedH);
    }

    // Compensate if fallback (no Popover API) sits inside a transformed <dialog>
    let offsetX = 0;
    let offsetY = 0;
    if (!inst.usingTopLayer && inst.mountDialog) {
      const prevTransform = menu.style.transform;
      menu.style.transform = 'none';
      menu.style.left = '0px';
      menu.style.top = '0px';
      const probe = menu.getBoundingClientRect();
      offsetX = probe.left;
      offsetY = probe.top;
      menu.style.transform = prevTransform;
    }

    menu.style.right = 'auto';
    menu.style.bottom = 'auto';
    menu.style.left = `${Math.round(targetLeft - offsetX)}px`;
    menu.style.top = `${Math.round(targetTop - offsetY)}px`;
  }

  function scheduleReposition() {
    if (!activeInstance || repositionRaf) return;
    repositionRaf = requestAnimationFrame(() => {
      repositionRaf = 0;
      if (activeInstance && activeInstance.isOpen) {
        positionMenu(activeInstance);
      }
    });
  }

  // --------------------------------------------------------------------------
  // Open / Close Lifecycle
  // --------------------------------------------------------------------------
  function ensureMenuDom(inst) {
    if (inst.menu) return inst.menu;

    const menu = document.createElement('div');
    menu.className = 'cv-sel-menu';
    menu.setAttribute('data-coffee-user-text', 'true');
    if (typeof menu.showPopover === 'function') {
      menu.setAttribute('popover', 'manual');
    }

    const searchWrap = document.createElement('div');
    searchWrap.className = 'cv-sel-search-wrap';
    searchWrap.hidden = true;

    const searchIcon = createSvgIcon('search');
    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'cv-sel-search';
    searchInput.autocomplete = 'off';
    searchInput.spellcheck = false;
    searchInput.setAttribute('role', 'searchbox');
    searchInput.setAttribute('aria-controls', inst.listId);

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'cv-sel-search-clear';
    clearBtn.textContent = '×';
    clearBtn.hidden = true;
    clearBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      searchInput.value = '';
      applyFilter(inst, '');
      searchInput.focus({ preventScroll: true });
    });

    searchInput.addEventListener('input', () => {
      applyFilter(inst, searchInput.value);
      positionMenu(inst);
    });

    searchWrap.append(searchIcon, searchInput, clearBtn);

    const listEl = document.createElement('div');
    listEl.className = 'cv-sel-list';
    listEl.id = inst.listId;
    listEl.setAttribute('role', 'listbox');
    listEl.tabIndex = -1;

    menu.append(searchWrap, listEl);

    // Prevent clicks inside menu from closing backdrop dialogs or bubbling weirdly
    menu.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    menu.addEventListener('click', (e) => {
      e.stopPropagation();
    });
    menu.addEventListener('keydown', (e) => handleOpenKeydown(inst, e));

    inst.menu = menu;
    inst.searchWrap = searchWrap;
    inst.searchInput = searchInput;
    inst.clearBtn = clearBtn;
    inst.listEl = listEl;
    return menu;
  }

  function openInstance(inst, opts) {
    if (!inst || inst.destroyed || inst.select.disabled || isSelectSelfHidden(inst.select)) return;

    if (activeInstance && activeInstance !== inst) {
      closeInstance(activeInstance, { immediate: true, restoreFocus: false });
    }

    if (inst.closeTimer) {
      clearTimeout(inst.closeTimer);
      inst.closeTimer = 0;
    }

    const menu = ensureMenuDom(inst);
    rebuildMenuOptions(inst, '');

    // CRITICAL: Mount inside nearest open <dialog> so showModal() inertness
    // allows interaction AND Popover API promotes menu to top layer ABOVE dialog!
    const openDialog = inst.select.closest('dialog[open]');
    const mountHost = openDialog || document.body;
    inst.mountDialog = openDialog || null;

    if (menu.parentNode !== mountHost) {
      mountHost.appendChild(menu);
    }

    inst.usingTopLayer = false;
    if (typeof menu.showPopover === 'function') {
      try {
        if (!menu.matches(':popover-open')) {
          menu.showPopover();
        }
        inst.usingTopLayer = true;
      } catch (_) {
        inst.usingTopLayer = false;
      }
    }

    inst.isOpen = true;
    activeInstance = inst;
    inst.trigger.setAttribute('aria-expanded', 'true');

    // Close cleanly if parent dialog closes; intercept Escape cancel while dropdown is open
    if (openDialog) {
      const onDialogClose = () => {
        if (inst.isOpen) closeInstance(inst, { immediate: true, restoreFocus: false });
      };
      const onDialogCancel = (e) => {
        if (inst.isOpen) {
          e.preventDefault();
          closeInstance(inst, { immediate: false, restoreFocus: true });
        }
      };
      inst.dialogCloseCleanup = () => {
        openDialog.removeEventListener('close', onDialogClose);
        openDialog.removeEventListener('cancel', onDialogCancel);
      };
      openDialog.addEventListener('close', onDialogClose, { once: true });
      openDialog.addEventListener('cancel', onDialogCancel);
    }

    positionMenu(inst);

    // Force style flush so enter animation (scale 0.97 + opacity) always runs smoothly
    void menu.offsetWidth;
    menu.classList.add('is-open');

    // Scroll active/selected option into view inside list
    if (inst.activeOptionBtn) {
      try {
        inst.activeOptionBtn.scrollIntoView({ block: 'nearest' });
      } catch (_) {}
    }

    // Focus handling: auto-focus search on fine-pointer devices when search is shown
    const showSearch = inst.searchWrap && !inst.searchWrap.hidden;
    if (showSearch && inst.searchInput && (isFinePointer() || (opts && opts.viaKeyboard))) {
      try {
        inst.searchInput.focus({ preventScroll: true });
      } catch (_) {}
    } else if (inst.listEl) {
      try {
        inst.listEl.focus({ preventScroll: true });
      } catch (_) {}
    }
  }

  function finishCloseDom(inst) {
    if (!inst || !inst.menu) return;
    if (inst.usingTopLayer && typeof inst.menu.hidePopover === 'function') {
      try {
        if (inst.menu.matches(':popover-open')) {
          inst.menu.hidePopover();
        }
      } catch (_) {}
    }
    inst.usingTopLayer = false;
    if (inst.menu.parentNode) {
      inst.menu.parentNode.removeChild(inst.menu);
    }
  }

  function closeInstance(inst, opts) {
    if (!inst) return;
    const immediate = !!(opts && opts.immediate) || prefersReducedMotion();
    const restoreFocus = !!(opts && opts.restoreFocus);

    if (inst.closeTimer) {
      clearTimeout(inst.closeTimer);
      inst.closeTimer = 0;
    }

    if (inst.dialogCloseCleanup) {
      inst.dialogCloseCleanup();
      inst.dialogCloseCleanup = null;
    }

    const wasOpen = inst.isOpen;
    inst.isOpen = false;
    if (activeInstance === inst) activeInstance = null;

    if (inst.trigger) {
      inst.trigger.setAttribute('aria-expanded', 'false');
      inst.trigger.removeAttribute('aria-activedescendant');
    }

    if (inst.menu) {
      inst.menu.classList.remove('is-open');
      if (immediate || !wasOpen) {
        finishCloseDom(inst);
      } else {
        inst.closeTimer = setTimeout(() => {
          inst.closeTimer = 0;
          if (!inst.isOpen) finishCloseDom(inst);
        }, CLOSE_ANIM_MS);
      }
    }

    if (restoreFocus && inst.trigger && inst.trigger.isConnected && !inst.trigger.disabled) {
      try {
        inst.trigger.focus({ preventScroll: true });
      } catch (_) {}
    }
  }

  function closeAll(opts) {
    if (activeInstance) {
      closeInstance(activeInstance, opts || { immediate: false, restoreFocus: false });
    }
  }

  // --------------------------------------------------------------------------
  // Keyboard Navigation (Trigger + Open Menu + Typeahead)
  // --------------------------------------------------------------------------
  function moveActiveBy(inst, delta) {
    const list = getVisibleEnabledOptions(inst);
    if (!list.length) return;
    const curIdx = inst.activeOptionBtn ? list.indexOf(inst.activeOptionBtn) : -1;
    let nextIdx;
    if (curIdx < 0) {
      nextIdx = delta > 0 ? 0 : list.length - 1;
    } else {
      nextIdx = (curIdx + delta + list.length) % list.length;
    }
    setActiveOption(inst, list[nextIdx], true);
  }

  function handleTypeahead(inst, key) {
    const ch = key.toLowerCase();
    const now = Date.now();
    if (now - (inst.typeaheadAt || 0) > 650) {
      inst.typeaheadBuf = '';
    }
    inst.typeaheadAt = now;
    inst.typeaheadBuf = (inst.typeaheadBuf || '') + ch;

    const list = getVisibleEnabledOptions(inst);
    const match = list.find((btn) => (btn._cvSearchHay || '').trim().startsWith(inst.typeaheadBuf)) ||
      list.find((btn) => (btn._cvSearchHay || '').includes(inst.typeaheadBuf));
    if (match) {
      setActiveOption(inst, match, true);
    }
  }

  function handleOpenKeydown(inst, e) {
    if (!inst.isOpen) return;
    const inSearch = e.target === inst.searchInput;

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeInstance(inst, { immediate: false, restoreFocus: true });
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      moveActiveBy(inst, 1);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      moveActiveBy(inst, -1);
      return;
    }

    if (e.key === 'Home' && !inSearch) {
      e.preventDefault();
      e.stopPropagation();
      const list = getVisibleEnabledOptions(inst);
      if (list.length) setActiveOption(inst, list[0], true);
      return;
    }

    if (e.key === 'End' && !inSearch) {
      e.preventDefault();
      e.stopPropagation();
      const list = getVisibleEnabledOptions(inst);
      if (list.length) setActiveOption(inst, list[list.length - 1], true);
      return;
    }

    if (e.key === 'Enter' || (e.key === ' ' && !inSearch)) {
      e.preventDefault();
      e.stopPropagation();
      const target = inst.activeOptionBtn && !inst.activeOptionBtn.hidden && !inst.activeOptionBtn.disabled
        ? inst.activeOptionBtn
        : getVisibleEnabledOptions(inst)[0];
      if (target) {
        commitSelection(inst, Number(target.dataset.cvOptIndex));
      }
      return;
    }

    if (e.key === 'Tab') {
      closeInstance(inst, { immediate: true, restoreFocus: false });
      return;
    }

    if (!inSearch && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      handleTypeahead(inst, e.key);
    }
  }

  function handleTriggerKeydown(inst, e) {
    if (inst.select.disabled) return;

    if (inst.isOpen) {
      handleOpenKeydown(inst, e);
      return;
    }

    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      openInstance(inst, { viaKeyboard: true });
      return;
    }
  }

  // --------------------------------------------------------------------------
  // Enhance & Teardown a single <select>
  // --------------------------------------------------------------------------
  function enhanceSelect(select) {
    if (!select) return null;
    const existing = instances.get(select);
    if (existing) {
      syncInstance(existing);
      return existing;
    }
    if (shouldSkipSelect(select)) return null;
    if (!select.parentNode) return null;

    injectStyles();
    installPropertyHooks();

    const listId = nextId('list');
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'cv-sel-trigger';
    trigger.setAttribute('role', 'combobox');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', listId);
    trigger.setAttribute('data-coffee-user-text', 'true');
    if (select.id) trigger.dataset.cvFor = select.id;

    const textEl = document.createElement('span');
    textEl.className = 'cv-sel-trigger-text';
    const chevronEl = createSvgIcon('chevron');
    trigger.append(textEl, chevronEl);

    const origTabIndex = select.getAttribute('tabindex');
    const origAriaHidden = select.getAttribute('aria-hidden');
    const hadFocus = document.activeElement === select;

    select.classList.add('cv-native-select-hidden');
    select.tabIndex = -1;
    select.setAttribute('tabindex', '-1');
    select.after(trigger);
    if (hadFocus) {
      try {
        if (!select.disabled && !isSelectSelfHidden(select)) {
          trigger.focus({ preventScroll: true });
        }
        if (document.activeElement === select && typeof select.blur === 'function') {
          select.blur();
        }
      } catch (_) {}
    }
    select.setAttribute('aria-hidden', 'true');

    const inst = {
      select,
      trigger,
      textEl,
      chevronEl,
      listId,
      menu: null,
      searchWrap: null,
      searchInput: null,
      clearBtn: null,
      listEl: null,
      emptyEl: null,
      optionButtons: [],
      groupHeaders: [],
      activeOptionBtn: null,
      isOpen: false,
      usingTopLayer: false,
      mountDialog: null,
      dialogCloseCleanup: null,
      closeTimer: 0,
      syncPending: false,
      destroyed: false,
      origTabIndex,
      origAriaHidden,
      observer: null,
      cleanups: []
    };

    const onTriggerClick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (inst.isOpen) {
        closeInstance(inst, { immediate: false, restoreFocus: true });
      } else {
        openInstance(inst, { viaKeyboard: false });
      }
    };
    const onTriggerKeydown = (e) => handleTriggerKeydown(inst, e);

    const onSelectChange = () => scheduleInstanceSync(inst);
    const onSelectFocus = () => {
      if (!inst.destroyed && trigger.isConnected && !trigger.disabled && !trigger.hidden) {
        try {
          trigger.focus({ preventScroll: true });
        } catch (_) {}
      } else if (typeof select.blur === 'function') {
        try {
          select.blur();
        } catch (_) {}
      }
    };

    trigger.addEventListener('click', onTriggerClick);
    trigger.addEventListener('keydown', onTriggerKeydown);
    select.addEventListener('change', onSelectChange);
    select.addEventListener('input', onSelectChange);
    select.addEventListener('focus', onSelectFocus);

    inst.cleanups.push(() => {
      trigger.removeEventListener('click', onTriggerClick);
      trigger.removeEventListener('keydown', onTriggerKeydown);
      select.removeEventListener('change', onSelectChange);
      select.removeEventListener('input', onSelectChange);
      select.removeEventListener('focus', onSelectFocus);
    });

    // Clicking the enclosing <label> text toggles our custom trigger cleanly
    const parentLabel = select.closest('label');
    inst.parentLabel = parentLabel || null;
    if (parentLabel && !hookedLabels.has(parentLabel)) {
      hookedLabels.add(parentLabel);
      const onLabelClick = (e) => {
        if (inst.destroyed || !select.isConnected) return;
        const clickEl = e.target && e.target.nodeType === 1 ? e.target : (e.target && e.target.parentElement);
        if (clickEl && clickEl.closest && clickEl.closest('button, input, textarea, a, .cv-sel-trigger, .cv-sel-menu')) return;
        if (parentLabel.contains(select) && trigger.isConnected && !trigger.disabled && !trigger.hidden) {
          e.preventDefault();
          trigger.focus({ preventScroll: true });
          if (inst.isOpen) {
            closeInstance(inst, { immediate: false, restoreFocus: true });
          } else {
            openInstance(inst, { viaKeyboard: false });
          }
        }
      };
      parentLabel.addEventListener('click', onLabelClick);
      inst.cleanups.push(() => {
        parentLabel.removeEventListener('click', onLabelClick);
        hookedLabels.delete(parentLabel);
        inst.parentLabel = null;
      });
    }

    // Watch option additions/removals, text changes (i18n!), disabled/hidden/class changes
    if (typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(() => scheduleInstanceSync(inst));
      obs.observe(select, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['disabled', 'hidden', 'style', 'class', 'aria-label', 'title', 'label', 'data-native-select']
      });
      inst.observer = obs;
    }

    instances.set(select, inst);
    activeSelects.add(select);
    syncInstance(inst);
    return inst;
  }

  function destroyInstance(inst, restoreNative) {
    if (!inst || inst.destroyed) return;
    inst.destroyed = true;

    closeInstance(inst, { immediate: true, restoreFocus: false });

    if (inst.observer) {
      inst.observer.disconnect();
      inst.observer = null;
    }

    for (const fn of inst.cleanups) {
      try {
        fn();
      } catch (_) {}
    }
    inst.cleanups = [];

    if (inst.trigger && inst.trigger.parentNode) {
      inst.trigger.parentNode.removeChild(inst.trigger);
    }

    if (restoreNative && inst.select) {
      inst.select.classList.remove('cv-native-select-hidden');
      if (inst.origTabIndex === null) {
        inst.select.removeAttribute('tabindex');
        inst.select.tabIndex = 0;
      } else {
        inst.select.setAttribute('tabindex', inst.origTabIndex);
      }
      if (inst.origAriaHidden === null) inst.select.removeAttribute('aria-hidden');
      else inst.select.setAttribute('aria-hidden', inst.origAriaHidden);
    }

    instances.delete(inst.select);
    activeSelects.delete(inst.select);
  }

  // --------------------------------------------------------------------------
  // Global Listeners (Outside click, Escape capture, Scroll/Resize, Form reset)
  // --------------------------------------------------------------------------
  function installGlobalListeners() {
    if (installGlobalListeners.__done) return;
    installGlobalListeners.__done = true;

    // Outside click dismisses open dropdown
    document.addEventListener(
      'pointerdown',
      (e) => {
        if (!activeInstance || !activeInstance.isOpen) return;
        const target = e.target;
        const targetEl = target && target.nodeType === 1 ? target : (target && target.parentElement);
        if (activeInstance.trigger && activeInstance.trigger.contains(target)) return;
        if (activeInstance.menu && activeInstance.menu.contains(target)) return;
        if (
          activeInstance.parentLabel &&
          activeInstance.parentLabel.contains(target) &&
          (!targetEl || !targetEl.closest || !targetEl.closest('button, input, textarea, a'))
        ) {
          return;
        }
        closeInstance(activeInstance, { immediate: false, restoreFocus: false });
      },
      true
    );

    // Escape closes ONLY the open dropdown (prevents closing underlying <dialog>)
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' && activeInstance && activeInstance.isOpen) {
          e.preventDefault();
          e.stopPropagation();
          closeInstance(activeInstance, { immediate: false, restoreFocus: true });
        }
      },
      true
    );

    // Reposition open menu on scroll / resize
    window.addEventListener('resize', scheduleReposition, { passive: true });
    window.addEventListener(
      'scroll',
      (e) => {
        if (!activeInstance || !activeInstance.isOpen) return;
        if (activeInstance.menu && e.target && activeInstance.menu.contains(e.target)) return;
        scheduleReposition();
      },
      { capture: true, passive: true }
    );

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', scheduleReposition, { passive: true });
      window.visualViewport.addEventListener('scroll', scheduleReposition, { passive: true });
    }

    // Re-sync after native form.reset()
    document.addEventListener('reset', (e) => {
      const form = e.target;
      if (!form || !form.querySelectorAll) return;
      queueMicrotask(() => {
        form.querySelectorAll('select').forEach((sel) => syncSelect(sel));
      });
    });
  }

  // --------------------------------------------------------------------------
  // Public API: enhanceAll, syncSelect, closeAll
  // --------------------------------------------------------------------------
  function cleanupDisconnected() {
    for (const sel of Array.from(activeSelects)) {
      if (!sel.isConnected) {
        const inst = instances.get(sel);
        if (inst) destroyInstance(inst, false);
        else activeSelects.delete(sel);
      }
    }
  }

  function enhanceAll(root) {
    cleanupDisconnected();
    const scope = root && root.querySelectorAll ? root : document;
    const selects = scope.querySelectorAll('select');
    for (const sel of selects) {
      enhanceSelect(sel);
    }
    if (root && root.tagName === 'SELECT') {
      enhanceSelect(root);
    }
  }

  function syncSelect(target) {
    const sel = typeof target === 'string' ? document.getElementById(target) : target;
    if (!sel) return;
    const inst = instances.get(sel);
    if (inst) {
      syncInstance(inst);
    } else {
      enhanceSelect(sel);
    }
  }

  function scheduleEnhanceAll() {
    if (enhanceScheduled) return;
    enhanceScheduled = true;
    queueMicrotask(() => {
      enhanceScheduled = false;
      enhanceAll(document);
    });
  }

  // --------------------------------------------------------------------------
  // Auto-discovery MutationObserver + Language Switch Observer
  // --------------------------------------------------------------------------
  function startObservers() {
    if (typeof MutationObserver === 'undefined') return;

    if (!docObserver && document.body) {
      docObserver = new MutationObserver((records) => {
        let needsScan = false;
        for (const rec of records) {
          if (rec.type !== 'childList') continue;
          if (rec.target && rec.target.closest && rec.target.closest('.cv-sel-menu')) continue;

          for (const node of rec.addedNodes) {
            if (node.nodeType !== 1) continue;
            if (node.classList && (node.classList.contains('cv-sel-trigger') || node.classList.contains('cv-sel-menu'))) continue;
            if (node.tagName === 'SELECT' || (node.querySelector && node.querySelector('select'))) {
              needsScan = true;
              break;
            }
          }

          if (!needsScan && rec.removedNodes.length) {
            for (const node of rec.removedNodes) {
              if (node.nodeType !== 1) continue;
              if (node.classList && (node.classList.contains('cv-sel-trigger') || node.classList.contains('cv-sel-menu'))) continue;
              if (node.tagName === 'SELECT' || (node.querySelector && node.querySelector('select'))) {
                needsScan = true;
                break;
              }
            }
          }
          if (needsScan) break;
        }
        if (needsScan) scheduleEnhanceAll();
      });

      docObserver.observe(document.body, { childList: true, subtree: true });
    }

    if (!langObserver && document.documentElement) {
      langObserver = new MutationObserver(() => {
        for (const sel of activeSelects) {
          const inst = instances.get(sel);
          if (inst) scheduleInstanceSync(inst);
        }
      });
      langObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['lang']
      });
    }
  }

  function boot() {
    injectStyles();
    installPropertyHooks();
    installGlobalListeners();
    enhanceAll(document);
    startObservers();
  }

  const api = {
    enhanceAll,
    syncSelect,
    closeAll,
    version: MODULE_VERSION,
    __initialized: true
  };

  window.CoffeeSelectUI = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
