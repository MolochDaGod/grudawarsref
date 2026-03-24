/**
 * Grudge Warlords Debug Utility
 *
 * Usage:
 *   import debug from '@utils/debug';
 *   debug.log('battle', 'Hero attacked for', damage, 'dmg');
 *   debug.warn('store', 'Missing hero data');
 *   debug.group('init', 'Loading assets...', () => { ... });
 *   debug.time('battle-turn');
 *   debug.timeEnd('battle-turn');
 *
 * Enable categories via browser console:
 *   localStorage.setItem('gw_debug', 'battle,store,map,audio');
 *   localStorage.setItem('gw_debug', '*'); // enable all
 */

const IS_DEV = import.meta.env.DEV;

const COLORS = {
  battle:   '#e74c3c',
  store:    '#3498db',
  map:      '#2ecc71',
  audio:    '#9b59b6',
  scene:    '#f39c12',
  pvp:      '#1abc9c',
  admin:    '#e67e22',
  sprite:   '#16a085',
  ui:       '#8e44ad',
  asset:    '#c0392b',
  default:  '#7f8c8d',
};

function getEnabledCategories() {
  try {
    const raw = localStorage.getItem('gw_debug') || '';
    if (raw === '*') return '*';
    return raw.split(',').map(s => s.trim()).filter(Boolean);
  } catch {
    return [];
  }
}

function isEnabled(category) {
  if (!IS_DEV) return false;
  const cats = getEnabledCategories();
  if (cats === '*') return true;
  return cats.includes(category);
}

function color(category) {
  return COLORS[category] || COLORS.default;
}

function prefix(category, level = 'log') {
  return [`%c[GW:${category.toUpperCase()}]`, `color:${color(category)};font-weight:bold`];
}

const debug = {
  /**
   * General log for a category.
   * debug.log('battle', 'Turn started', turnData)
   */
  log(category, ...args) {
    if (!isEnabled(category)) return;
    console.log(...prefix(category), ...args);
  },

  /**
   * Warning log.
   */
  warn(category, ...args) {
    if (!isEnabled(category)) return;
    console.warn(...prefix(category, 'warn'), ...args);
  },

  /**
   * Error log (always shown in dev).
   */
  error(category, ...args) {
    if (!IS_DEV) return;
    console.error(...prefix(category, 'error'), ...args);
  },

  /**
   * Collapsed group for related logs.
   */
  group(category, label, fn) {
    if (!isEnabled(category)) { fn && fn(); return; }
    console.groupCollapsed(...prefix(category), label);
    try { fn && fn(); } finally { console.groupEnd(); }
  },

  /**
   * Start a named timer.
   */
  time(label) {
    if (!IS_DEV) return;
    console.time(`[GW] ${label}`);
  },

  /**
   * End a named timer.
   */
  timeEnd(label) {
    if (!IS_DEV) return;
    console.timeEnd(`[GW] ${label}`);
  },

  /**
   * Log a table (useful for arrays of stats/objects).
   */
  table(category, data) {
    if (!isEnabled(category)) return;
    console.log(...prefix(category));
    console.table(data);
  },

  /**
   * Print a visual separator.
   */
  separator(category, label = '') {
    if (!isEnabled(category)) return;
    const c = color(category);
    console.log(`%c${'─'.repeat(40)} ${label}`, `color:${c}`);
  },

  /**
   * Enable all debug categories (call from console).
   */
  enableAll() {
    localStorage.setItem('gw_debug', '*');
    console.log('%c[GW Debug] All categories enabled. Refresh to take effect.', 'color:#2ecc71;font-weight:bold');
  },

  /**
   * Enable specific categories (call from console).
   * debug.enable('battle', 'store', 'map')
   */
  enable(...categories) {
    localStorage.setItem('gw_debug', categories.join(','));
    console.log(`%c[GW Debug] Enabled: ${categories.join(', ')}. Refresh to take effect.`, 'color:#2ecc71;font-weight:bold');
  },

  /**
   * Disable all debug output.
   */
  disable() {
    localStorage.removeItem('gw_debug');
    console.log('%c[GW Debug] All categories disabled.', 'color:#e74c3c;font-weight:bold');
  },

  /**
   * List available categories and current status.
   */
  status() {
    const cats = getEnabledCategories();
    const active = cats === '*' ? 'ALL' : (cats.length ? cats.join(', ') : 'NONE');
    console.log('%c[GW Debug] Active categories:', 'color:#f39c12;font-weight:bold', active);
    console.log('Available:', Object.keys(COLORS).filter(k => k !== 'default').join(', '));
    console.log('Enable: debug.enable("battle","store") or debug.enableAll()');
  },
};

if (IS_DEV) {
  window.gwDebug = debug;
}

export default debug;
