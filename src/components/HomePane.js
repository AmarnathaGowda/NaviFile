import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { getShortcutSections } from '../config/shortcuts';
import { colors } from '../theme/colors';

function ShortcutTile({ item, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.label}`}
      style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}>
      <View style={[styles.tileIcon, { backgroundColor: item.color }]}>
        <Text style={styles.tileIconText}>{item.icon}</Text>
      </View>
      <Text style={styles.tileLabel} numberOfLines={1}>
        {item.label}
      </Text>
    </Pressable>
  );
}

export default function HomePane({ onNavigate }) {
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <Text style={styles.brand}>
        Navi<Text style={styles.brandAccent}>File</Text>
      </Text>
      <Text style={styles.tagline}>The web and your files, one address bar</Text>

      {getShortcutSections().map(section => (
        <View key={section.title} style={styles.section}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <View style={styles.grid}>
            {section.items.map(item => (
              <ShortcutTile
                key={item.id}
                item={item}
                onPress={() => onNavigate(item.address)}
              />
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  container: {
    padding: 20,
    paddingTop: 36,
  },
  brand: {
    color: colors.textPrimary,
    fontSize: 30,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  brandAccent: {
    color: colors.accentFile,
  },
  tagline: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 28,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  tile: {
    width: '21%',
    minWidth: 72,
    alignItems: 'center',
  },
  tilePressed: {
    opacity: 0.7,
  },
  tileIcon: {
    width: 58,
    height: 58,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  tileIconText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
  },
  tileLabel: {
    color: colors.textPrimary,
    fontSize: 12,
    textAlign: 'center',
  },
});
