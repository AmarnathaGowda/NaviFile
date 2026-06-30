import { Platform } from 'react-native';
import * as RNFS from '@dr.pogodin/react-native-fs';

/**
 * Thin wrapper around react-native-fs. Everything above this module works
 * with plain { name, path, isDirectory, size, mtime } entries — the same
 * shape the CarPlay/Android Auto bridges will consume in Phases 4 and 5.
 */

export const FILE_KINDS = {
  folder: { glyph: '📁', label: 'Folder' },
  audio: { glyph: '🎵', label: 'Audio' },
  video: { glyph: '🎬', label: 'Video' },
  image: { glyph: '🖼️', label: 'Image' },
  pdf: { glyph: '📕', label: 'PDF' },
  document: { glyph: '📄', label: 'Document' },
  archive: { glyph: '📦', label: 'Archive' },
  other: { glyph: '📃', label: 'File' },
};

const EXTENSION_KINDS = {
  mp3: 'audio', m4a: 'audio', aac: 'audio', wav: 'audio', flac: 'audio', ogg: 'audio',
  mp4: 'video', mkv: 'video', mov: 'video', avi: 'video', webm: 'video', m4v: 'video',
  jpg: 'image', jpeg: 'image', png: 'image', gif: 'image', webp: 'image', heic: 'image', bmp: 'image',
  pdf: 'pdf',
  doc: 'document', docx: 'document', txt: 'document', md: 'document', rtf: 'document',
  xls: 'document', xlsx: 'document', ppt: 'document', pptx: 'document', csv: 'document',
  zip: 'archive', rar: 'archive', '7z': 'archive', tar: 'archive', gz: 'archive', apk: 'archive',
};

export function fileKind(name, isDirectory = false) {
  if (isDirectory) {
    return 'folder';
  }
  const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  return EXTENSION_KINDS[ext] || 'other';
}

export function formatBytes(bytes) {
  if (bytes == null || Number.isNaN(bytes)) {
    return '';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unit = 'B';
  for (const next of units) {
    if (value < 1024) {
      break;
    }
    value /= 1024;
    unit = next;
  }
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${unit}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(date) {
  if (!date) {
    return '';
  }
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) {
    return '';
  }
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function parentOf(path) {
  if (!path || path === '/') {
    return null;
  }
  const parent = path.replace(/\/[^/]+\/?$/, '');
  return parent === '' ? '/' : parent;
}

export function sortEntries(entries) {
  return [...entries].sort((a, b) => {
    if (a.isDirectory !== b.isDirectory) {
      return a.isDirectory ? -1 : 1;
    }
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });
  });
}

/**
 * @returns {Promise<Array<{name, path, isDirectory, size, mtime, kind}>>}
 * @throws the RNFS error (EACCES/ENOENT/...) so the UI can react to it
 */
export async function listDirectory(path) {
  const raw = await RNFS.readDir(path);
  return sortEntries(
    raw.map(entry => {
      const isDirectory = entry.isDirectory();
      return {
        name: entry.name,
        path: entry.path,
        isDirectory,
        size: isDirectory ? null : Number(entry.size),
        mtime: entry.mtime ?? null,
        kind: fileKind(entry.name, isDirectory),
      };
    }),
  );
}

/** Well-known starting points, shown as quick-jump chips in the explorer. */
export function getRoots() {
  if (Platform.OS === 'android') {
    const external = RNFS.ExternalStorageDirectoryPath || '/storage/emulated/0';
    return [
      { label: 'Storage', path: external },
      { label: 'Download', path: `${external}/Download` },
      { label: 'Music', path: `${external}/Music` },
      { label: 'Movies', path: `${external}/Movies` },
      { label: 'DCIM', path: `${external}/DCIM` },
      { label: 'App data', path: RNFS.DocumentDirectoryPath },
    ];
  }
  return [
    { label: 'Documents', path: RNFS.DocumentDirectoryPath },
    { label: 'Caches', path: RNFS.CachesDirectoryPath },
    { label: 'App bundle', path: RNFS.MainBundlePath },
  ];
}

/** Default file-mode landing directory for each platform. */
export function getFilesHomePath() {
  return Platform.OS === 'android'
    ? RNFS.ExternalStorageDirectoryPath || '/storage/emulated/0'
    : RNFS.DocumentDirectoryPath;
}

export { RNFS };
