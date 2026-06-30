import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  errorCodes,
  isErrorWithCode,
  keepLocalCopy,
  pick,
} from '@react-native-documents/picker';

import {
  FILE_KINDS,
  formatBytes,
  formatDate,
  getRoots,
  listDirectory,
  parentOf,
  RNFS,
} from '../utils/fileSystem';
import {
  isPermissionError,
  openAllFilesAccessSettings,
  requestStoragePermissions,
} from '../utils/permissions';
import { colors } from '../theme/colors';

function FileRow({ entry, onPress }) {
  const kind = FILE_KINDS[entry.kind] || FILE_KINDS.other;
  const meta = entry.isDirectory
    ? formatDate(entry.mtime)
    : [formatBytes(entry.size), formatDate(entry.mtime)].filter(Boolean).join('  ·  ');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${kind.label} ${entry.name}`}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <Text style={styles.rowGlyph}>{kind.glyph}</Text>
      <View style={styles.rowBody}>
        <Text style={styles.rowName} numberOfLines={1}>
          {entry.name}
        </Text>
        {meta ? <Text style={styles.rowMeta}>{meta}</Text> : null}
      </View>
      {entry.isDirectory ? <Text style={styles.rowChevron}>›</Text> : null}
    </Pressable>
  );
}

function PermissionView({ onRetry }) {
  return (
    <View style={styles.centered}>
      <Text style={styles.stateTitle}>Storage access needed</Text>
      <Text style={styles.stateBody}>
        NaviFile needs permission to browse this folder. Media permissions
        cover music, photos and videos; full folder traversal on Android 11+
        also needs “All files access”.
      </Text>
      <Pressable
        style={styles.primaryButton}
        onPress={async () => {
          await requestStoragePermissions();
          onRetry();
        }}>
        <Text style={styles.primaryButtonText}>Grant media access</Text>
      </Pressable>
      <Pressable
        style={styles.secondaryButton}
        onPress={() => openAllFilesAccessSettings()}>
        <Text style={styles.secondaryButtonText}>Open “All files access” settings</Text>
      </Pressable>
      <Pressable style={styles.secondaryButton} onPress={onRetry}>
        <Text style={styles.secondaryButtonText}>Try again</Text>
      </Pressable>
    </View>
  );
}

export default function FileExplorerPane({ path, refreshKey, onNavigate }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await requestStoragePermissions();
      setEntries(await listDirectory(path));
    } catch (e) {
      setEntries([]);
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const openEntry = useCallback(
    entry => {
      if (entry.isDirectory) {
        onNavigate(`file://${entry.path}`);
        return;
      }
      // Native viewers (audio/video/PDF/image) arrive in a later phase.
      const kind = FILE_KINDS[entry.kind] || FILE_KINDS.other;
      Alert.alert(
        entry.name,
        [
          `Type: ${kind.label}`,
          `Size: ${formatBytes(entry.size) || '—'}`,
          `Modified: ${formatDate(entry.mtime) || '—'}`,
          `Path: ${entry.path}`,
        ].join('\n'),
      );
    },
    [onNavigate],
  );

  const importFile = useCallback(async () => {
    try {
      const [file] = await pick();
      const [copy] = await keepLocalCopy({
        files: [{ uri: file.uri, fileName: file.name ?? 'imported-file' }],
        destination: 'documentDirectory',
      });
      if (copy.status !== 'success') {
        throw new Error(copy.copyError || 'Copy failed');
      }
      // Jump to the app documents folder so the imported file is visible.
      onNavigate(`file://${RNFS.DocumentDirectoryPath}`);
    } catch (e) {
      const cancelled =
        isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED;
      if (!cancelled) {
        Alert.alert('Import failed', String(e?.message || e));
      }
    }
  }, [onNavigate]);

  const parent = parentOf(path);

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <Pressable
          onPress={() => parent && onNavigate(`file://${parent}`)}
          disabled={!parent}
          accessibilityRole="button"
          accessibilityLabel="Parent folder"
          style={({ pressed }) => [styles.toolButton, pressed && styles.rowPressed]}>
          <Text style={[styles.toolButtonText, !parent && styles.toolButtonDisabled]}>
            ↑ Up
          </Text>
        </Pressable>
        <Text style={styles.pathText} numberOfLines={1} ellipsizeMode="head">
          {path}
        </Text>
        <Pressable
          onPress={importFile}
          accessibilityRole="button"
          accessibilityLabel="Import a file"
          style={({ pressed }) => [styles.toolButton, pressed && styles.rowPressed]}>
          <Text style={styles.toolButtonText}>＋ Import</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.rootsBar}
        contentContainerStyle={styles.rootsContent}>
        {getRoots().map(root => (
          <Pressable
            key={root.path}
            onPress={() => onNavigate(`file://${root.path}`)}
            style={({ pressed }) => [
              styles.rootChip,
              path === root.path && styles.rootChipActive,
              pressed && styles.rowPressed,
            ]}>
            <Text
              style={[
                styles.rootChipText,
                path === root.path && styles.rootChipTextActive,
              ]}>
              {root.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.accentFile} size="large" />
        </View>
      ) : error && isPermissionError(error) ? (
        <PermissionView onRetry={load} />
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.stateTitle}>Can’t open this folder</Text>
          <Text style={styles.stateBody}>{String(error?.message || error)}</Text>
          <Pressable style={styles.primaryButton} onPress={load}>
            <Text style={styles.primaryButtonText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={item => item.path}
          renderItem={({ item }) => (
            <FileRow entry={item} onPress={() => openEntry(item)} />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={entries.length === 0 && styles.emptyContainer}
          ListEmptyComponent={
            <Text style={styles.stateBody}>This folder is empty.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  toolButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  toolButtonText: {
    color: colors.accentFile,
    fontSize: 14,
    fontWeight: '600',
  },
  toolButtonDisabled: {
    color: colors.border,
  },
  pathText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 12,
    marginHorizontal: 6,
  },
  rootsBar: {
    flexGrow: 0,
    backgroundColor: colors.surface,
  },
  rootsContent: {
    paddingHorizontal: 8,
    paddingBottom: 8,
    gap: 6,
  },
  rootChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  rootChipActive: {
    borderColor: colors.accentFile,
    backgroundColor: colors.surfaceLight,
  },
  rootChipText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  rootChipTextActive: {
    color: colors.accentFile,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  rowPressed: {
    backgroundColor: colors.surfaceLight,
  },
  rowGlyph: {
    fontSize: 22,
    marginRight: 12,
  },
  rowBody: {
    flex: 1,
  },
  rowName: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '500',
  },
  rowMeta: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  rowChevron: {
    color: colors.textSecondary,
    fontSize: 20,
    marginLeft: 8,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: 48,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stateTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 10,
    textAlign: 'center',
  },
  stateBody: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 16,
  },
  primaryButton: {
    backgroundColor: colors.accentFile,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginBottom: 10,
  },
  primaryButtonText: {
    color: colors.background,
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  secondaryButtonText: {
    color: colors.accentFile,
    fontSize: 13,
    fontWeight: '600',
  },
});
