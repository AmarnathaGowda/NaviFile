import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useBookmarks } from '../context/BookmarksContext';
import { ADDRESS_MODES, resolveAddress } from '../utils/addressResolver';
import { colors } from '../theme/colors';

function BookmarkRow({ bookmark, onOpen, onRemove }) {
  const mode = resolveAddress(bookmark.address)?.mode;
  const isFile = mode === ADDRESS_MODES.FILE;
  const accent = isFile ? colors.accentFile : colors.accentWeb;

  return (
    <Pressable
      onPress={onOpen}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={[styles.modeChip, { borderColor: accent }]}>
        <Text style={[styles.modeChipText, { color: accent }]}>
          {isFile ? 'FILES' : 'WEB'}
        </Text>
      </View>
      <View style={styles.rowBody}>
        <Text style={styles.label} numberOfLines={1}>
          {bookmark.label}
        </Text>
        <Text style={styles.address} numberOfLines={1}>
          {bookmark.address}
        </Text>
      </View>
      <Pressable
        onPress={onRemove}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Remove bookmark ${bookmark.label}`}>
        <Text style={styles.removeGlyph}>✕</Text>
      </Pressable>
    </Pressable>
  );
}

export default function BookmarksScreen({ navigation }) {
  const { bookmarks, removeBookmark } = useBookmarks();

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={bookmarks.length === 0 && styles.emptyContainer}
      data={bookmarks}
      keyExtractor={item => item.id}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      ListEmptyComponent={
        <Text style={styles.emptyText}>
          No bookmarks yet. Tap ☆ in the browser to save a page or folder.
        </Text>
      }
      renderItem={({ item }) => (
        <BookmarkRow
          bookmark={item}
          onOpen={() => navigation.navigate('Browser', { address: item.address })}
          onRemove={() => removeBookmark(item.address)}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: colors.background,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowPressed: {
    backgroundColor: colors.surface,
  },
  rowBody: {
    flex: 1,
    marginHorizontal: 12,
  },
  modeChip: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    width: 52,
    alignItems: 'center',
  },
  modeChipText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  address: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  removeGlyph: {
    color: colors.danger,
    fontSize: 16,
    padding: 4,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 32,
    fontSize: 14,
    lineHeight: 21,
  },
});
