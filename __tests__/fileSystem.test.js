import {
  fileKind,
  formatBytes,
  formatDate,
  listDirectory,
  parentOf,
  sortEntries,
} from '../src/utils/fileSystem';
import RNFS from '@dr.pogodin/react-native-fs';

describe('fileKind', () => {
  test('classifies by extension, case-insensitively', () => {
    expect(fileKind('song.MP3')).toBe('audio');
    expect(fileKind('clip.mp4')).toBe('video');
    expect(fileKind('photo.jpeg')).toBe('image');
    expect(fileKind('manual.pdf')).toBe('pdf');
    expect(fileKind('notes.txt')).toBe('document');
    expect(fileKind('backup.zip')).toBe('archive');
  });

  test('directories are folders regardless of name', () => {
    expect(fileKind('Music.mp3', true)).toBe('folder');
  });

  test('unknown or missing extensions fall back to other', () => {
    expect(fileKind('mystery.xyz')).toBe('other');
    expect(fileKind('LICENSE')).toBe('other');
  });
});

describe('formatBytes', () => {
  test('formats across unit boundaries', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(formatBytes(3.4 * 1024 * 1024 * 1024)).toBe('3.4 GB');
  });

  test('handles missing sizes', () => {
    expect(formatBytes(null)).toBe('');
    expect(formatBytes(undefined)).toBe('');
  });
});

describe('formatDate', () => {
  test('renders a compact date', () => {
    expect(formatDate(new Date(2026, 5, 12))).toBe('Jun 12, 2026');
  });

  test('handles invalid input', () => {
    expect(formatDate(null)).toBe('');
    expect(formatDate(new Date('nope'))).toBe('');
  });
});

describe('parentOf', () => {
  test('walks up the tree and stops at root', () => {
    expect(parentOf('/storage/emulated/0/Download')).toBe('/storage/emulated/0');
    expect(parentOf('/storage')).toBe('/');
    expect(parentOf('/')).toBeNull();
  });
});

describe('sortEntries', () => {
  test('folders first, then natural name order', () => {
    const sorted = sortEntries([
      { name: 'track10.mp3', isDirectory: false },
      { name: 'Albums', isDirectory: true },
      { name: 'track2.mp3', isDirectory: false },
      { name: 'beats', isDirectory: true },
    ]);
    expect(sorted.map(e => e.name)).toEqual([
      'Albums',
      'beats',
      'track2.mp3',
      'track10.mp3',
    ]);
  });
});

describe('listDirectory', () => {
  test('maps RNFS entries to the shared shape', async () => {
    RNFS.readDir.mockResolvedValueOnce([
      {
        name: 'song.mp3',
        path: '/music/song.mp3',
        size: '4194304',
        mtime: new Date(2026, 0, 15),
        isDirectory: () => false,
      },
      {
        name: 'Albums',
        path: '/music/Albums',
        size: '4096',
        mtime: new Date(2026, 0, 10),
        isDirectory: () => true,
      },
    ]);

    const entries = await listDirectory('/music');
    expect(entries).toEqual([
      {
        name: 'Albums',
        path: '/music/Albums',
        isDirectory: true,
        size: null,
        mtime: new Date(2026, 0, 10),
        kind: 'folder',
      },
      {
        name: 'song.mp3',
        path: '/music/song.mp3',
        isDirectory: false,
        size: 4194304,
        mtime: new Date(2026, 0, 15),
        kind: 'audio',
      },
    ]);
  });

  test('propagates filesystem errors to the caller', async () => {
    const eacces = Object.assign(new Error('Permission denied'), { code: 'EACCES' });
    RNFS.readDir.mockRejectedValueOnce(eacces);
    await expect(listDirectory('/protected')).rejects.toThrow('Permission denied');
  });
});
