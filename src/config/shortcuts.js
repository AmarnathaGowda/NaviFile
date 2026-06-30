import { Platform } from 'react-native';

import { getFilesHomePath, RNFS } from '../utils/fileSystem';

/**
 * Home page shortcut tiles. `icon` is rendered inside a colored square;
 * single letters read as brand marks, emoji as generic glyphs.
 */
export function getShortcutSections() {
  const filesHome = getFilesHomePath();

  // Plain font glyphs, not emoji — emoji in heavy-weight Text render as
  // missing-glyph boxes on iOS.
  const fileItems = [
    {
      id: 'files',
      label: 'My Files',
      icon: '▤',
      color: '#2a8a5f',
      address: `file://${filesHome}`,
    },
    Platform.OS === 'android'
      ? {
          id: 'downloads',
          label: 'Downloads',
          icon: '↓',
          color: '#3b7dbd',
          address: `file://${filesHome}/Download`,
        }
      : {
          id: 'caches',
          label: 'Caches',
          icon: '▦',
          color: '#3b7dbd',
          address: `file://${RNFS.CachesDirectoryPath}`,
        },
    Platform.OS === 'android'
      ? {
          id: 'music',
          label: 'Music',
          icon: '♪',
          color: '#8a5fb0',
          address: `file://${filesHome}/Music`,
        }
      : null,
  ].filter(Boolean);

  return [
    {
      title: 'Apps & sites',
      items: [
        {
          id: 'youtube',
          label: 'YouTube',
          icon: '▶',
          color: '#FF0000',
          address: 'https://www.youtube.com',
        },
        {
          id: 'netflix',
          label: 'Netflix',
          icon: 'N',
          color: '#E50914',
          address: 'https://www.netflix.com',
        },
        {
          id: 'prime',
          label: 'Prime Video',
          icon: 'P',
          color: '#00A8E1',
          address: 'https://www.primevideo.com',
        },
        {
          id: 'google',
          label: 'Google',
          icon: 'G',
          color: '#4285F4',
          address: 'https://www.google.com',
        },
      ],
    },
    {
      title: 'Files',
      items: fileItems,
    },
  ];
}
