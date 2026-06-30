import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { getFilesHomePath } from '../utils/fileSystem';

// In-memory store. Persistence (AsyncStorage) is a later phase;
// the consumer API below will not change when storage is added.
const BookmarksContext = createContext(null);

const seedBookmarks = [
  {
    id: 'seed-web',
    label: 'Google',
    address: 'https://www.google.com',
  },
  {
    id: 'seed-files',
    label: 'Local storage',
    address: `file://${getFilesHomePath()}`,
  },
];

export function BookmarksProvider({ children }) {
  const [bookmarks, setBookmarks] = useState(seedBookmarks);

  const isBookmarked = useCallback(
    address => bookmarks.some(b => b.address === address),
    [bookmarks],
  );

  const removeBookmark = useCallback(address => {
    setBookmarks(prev => prev.filter(b => b.address !== address));
  }, []);

  const toggleBookmark = useCallback(target => {
    setBookmarks(prev => {
      if (prev.some(b => b.address === target.display)) {
        return prev.filter(b => b.address !== target.display);
      }
      return [
        ...prev,
        {
          id: `bm-${target.display}`,
          label: target.display.replace(/^(https?|file):\/\//, ''),
          address: target.display,
        },
      ];
    });
  }, []);

  const value = useMemo(
    () => ({ bookmarks, isBookmarked, toggleBookmark, removeBookmark }),
    [bookmarks, isBookmarked, toggleBookmark, removeBookmark],
  );

  return (
    <BookmarksContext.Provider value={value}>
      {children}
    </BookmarksContext.Provider>
  );
}

export function useBookmarks() {
  const context = useContext(BookmarksContext);
  if (!context) {
    throw new Error('useBookmarks must be used inside a BookmarksProvider');
  }
  return context;
}
