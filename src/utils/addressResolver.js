/**
 * Unified address resolution for the NaviFile address bar.
 *
 * Accepted input forms:
 *   Web  — https://example.com, example.com, "react native docs" (falls back to search)
 *   File — file:///storage/emulated/0/Download
 *          navifile:///Download            (NaviFile's own scheme)
 *          /storage/emulated/0/Music      (raw absolute path)
 *
 * Every resolved target is { mode, url|path, display } so the rest of the
 * app never re-parses raw input. `display` is what the address bar shows
 * and is also the canonical key for history and bookmarks.
 */

export const ADDRESS_MODES = {
  WEB: 'web',
  FILE: 'file',
  HOME: 'home',
};

export const HOME_ADDRESS = 'navifile://home';

const HOME_RE = /^navifile:\/\/home\/?$/i;

const WEB_PROTOCOL_RE = /^https?:\/\//i;
const FILE_PROTOCOL_RE = /^file:\/\//i;
const NAVIFILE_PROTOCOL_RE = /^navifile:\/\//i;
// Bare domain such as example.com, sub.example.co.uk:8080/path
const DOMAIN_LIKE_RE = /^[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/;

const SEARCH_URL = 'https://duckduckgo.com/?q=';

function normalizePath(path) {
  // Collapse duplicate slashes and trailing slash (but keep root "/").
  const collapsed = `/${path}`.replace(/\/{2,}/g, '/');
  return collapsed.length > 1 ? collapsed.replace(/\/+$/, '') : collapsed;
}

function fileTarget(path) {
  const normalized = normalizePath(path);
  return {
    mode: ADDRESS_MODES.FILE,
    path: normalized,
    display: `file://${normalized}`,
  };
}

function webTarget(url) {
  return {
    mode: ADDRESS_MODES.WEB,
    url,
    display: url,
  };
}

/** True when the input addresses the local file system (file:// or navifile://). */
export function isLocalAddress(input) {
  return FILE_PROTOCOL_RE.test(input || '') || NAVIFILE_PROTOCOL_RE.test(input || '');
}

/**
 * @param {string} rawInput text submitted from the address bar
 * @returns {{mode: string, url?: string, path?: string, display: string} | null}
 */
export function resolveAddress(rawInput) {
  const input = (rawInput || '').trim();
  if (!input) {
    return null;
  }

  if (HOME_RE.test(input)) {
    return { mode: ADDRESS_MODES.HOME, display: HOME_ADDRESS };
  }

  if (FILE_PROTOCOL_RE.test(input)) {
    return fileTarget(decodeURIComponent(input.replace(FILE_PROTOCOL_RE, '')));
  }

  if (NAVIFILE_PROTOCOL_RE.test(input)) {
    return fileTarget(decodeURIComponent(input.replace(NAVIFILE_PROTOCOL_RE, '')));
  }

  if (input.startsWith('/')) {
    return fileTarget(input);
  }

  if (WEB_PROTOCOL_RE.test(input)) {
    return webTarget(input);
  }

  if (DOMAIN_LIKE_RE.test(input)) {
    return webTarget(`https://${input}`);
  }

  return webTarget(SEARCH_URL + encodeURIComponent(input));
}
