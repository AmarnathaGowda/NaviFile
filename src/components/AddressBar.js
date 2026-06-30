import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ADDRESS_MODES } from '../utils/addressResolver';
import { colors } from '../theme/colors';

function ControlButton({ glyph, onPress, disabled, accent, label }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.controlButton,
        pressed && styles.controlButtonPressed,
      ]}>
      <Text
        style={[
          styles.controlGlyph,
          accent && { color: accent },
          disabled && styles.controlGlyphDisabled,
        ]}>
        {glyph}
      </Text>
    </Pressable>
  );
}

export default function AddressBar({
  target,
  canGoBack,
  canGoForward,
  isBookmarked,
  onSubmit,
  onBack,
  onForward,
  onRefresh,
  onHome,
  onToggleBookmark,
  onOpenBookmarks,
}) {
  const isHomeMode = target?.mode === ADDRESS_MODES.HOME;
  // The home page shows an empty input, inviting the user to type.
  const displayValue = isHomeMode ? '' : target?.display ?? '';

  const [draft, setDraft] = useState(displayValue);
  const [isEditing, setIsEditing] = useState(false);

  // Keep the input in sync with navigation unless the user is mid-edit.
  useEffect(() => {
    if (!isEditing) {
      setDraft(displayValue);
    }
  }, [displayValue, isEditing]);

  const isFileMode = target?.mode === ADDRESS_MODES.FILE;
  const modeAccent = isFileMode
    ? colors.accentFile
    : isHomeMode
      ? colors.accentHome
      : colors.accentWeb;
  const modeLabel = isFileMode ? 'FILES' : isHomeMode ? 'HOME' : 'WEB';

  return (
    <View style={styles.container}>
      <View style={styles.addressRow}>
        <View style={[styles.modeBadge, { borderColor: modeAccent }]}>
          <Text style={[styles.modeBadgeText, { color: modeAccent }]}>
            {modeLabel}
          </Text>
        </View>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          onFocus={() => setIsEditing(true)}
          onBlur={() => setIsEditing(false)}
          onSubmitEditing={() => {
            setIsEditing(false);
            onSubmit(draft);
          }}
          placeholder="Search, enter URL, or file path"
          placeholderTextColor={colors.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="go"
          selectTextOnFocus
        />
      </View>

      <View style={styles.controlsRow}>
        <ControlButton glyph="‹" label="Go back" onPress={onBack} disabled={!canGoBack} />
        <ControlButton glyph="›" label="Go forward" onPress={onForward} disabled={!canGoForward} />
        <ControlButton glyph="↻" label="Refresh" onPress={onRefresh} />
        <ControlButton glyph="⌂" label="Home" onPress={onHome} />
        <ControlButton
          glyph={isBookmarked ? '★' : '☆'}
          label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
          onPress={onToggleBookmark}
          disabled={isHomeMode}
          accent={isBookmarked ? modeAccent : undefined}
        />
        <ControlButton glyph="▤" label="Open bookmarks" onPress={onOpenBookmarks} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 4,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modeBadge: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 8,
  },
  modeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  input: {
    flex: 1,
    backgroundColor: colors.surfaceLight,
    borderRadius: 10,
    color: colors.textPrimary,
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 4,
  },
  controlButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
  },
  controlButtonPressed: {
    backgroundColor: colors.surfaceLight,
  },
  controlGlyph: {
    color: colors.textPrimary,
    fontSize: 20,
    lineHeight: 22,
  },
  controlGlyphDisabled: {
    color: colors.border,
  },
});
