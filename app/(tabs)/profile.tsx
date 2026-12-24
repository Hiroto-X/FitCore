import { useCallback, useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { exerciseAnimations } from '../../src/animations';
import { ConfirmDialog } from '../../src/components/ConfirmDialog';
import { exercises, workouts } from '../../src/data';
import {
  DEFAULT_SETTINGS,
  exportStoreAsJson,
  importStoreFromJson,
  loadStore,
  resetAllData,
  saveSettings,
} from '../../src/storage';
import type { AvatarId, UserSettings } from '../../src/storage/types';
import { c, radius, space, type as t } from '../../src/theme';
import { PrimaryButton, Screen, s } from '../../src/ui';

const REPDB_URL = 'https://repdb.co';
const AVATAR_OPTIONS: readonly AvatarId[] = ['barbell', 'walk', 'flame', 'leaf', 'star', 'person'];

export default function Profile() {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [exportJson, setExportJson] = useState<string | null>(null);
  const [importVisible, setImportVisible] = useState(false);
  const [importText, setImportText] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const demoCount = exercises.filter((e) => exerciseAnimations[e.id] !== undefined).length;
  const placeholderCount = exercises.length - demoCount;

  const refresh = useCallback(async () => {
    const res = await loadStore();
    if (!res.ok) {
      setLoadError(res.error);
      return;
    }
    setLoadError(null);
    setSettings(res.data.settings);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const updateSettings = async (patch: Partial<UserSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    const res = await saveSettings(next);
    if (!res.saved) {
      setStatusMessage(res.error ?? 'Could not save settings.');
    } else {
      setStatusMessage(null);
    }
  };

  const handleOpenExport = async () => {
    const json = await exportStoreAsJson();
    setExportJson(json);
  };

  const handleImport = async () => {
    if (!importText.trim()) {
      setImportFeedback('Paste a valid FitCore JSON backup first.');
      return;
    }
    const res = await importStoreFromJson(importText);
    if (!res.ok) {
      setImportFeedback(res.error);
      return;
    }
    setImportFeedback(
      `Imported ${res.addedSessions} new session(s) and ${res.addedMeasurements} measurement(s).`,
    );
    setImportText('');
    await refresh();
  };

  const handleResetAll = async () => {
    setConfirmDelete(false);
    await resetAllData();
    setSettings(DEFAULT_SETTINGS);
    setLoadError(null);
    setStatusMessage('All local data deleted.');
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={s.h1}>Profile</Text>
      </View>

      {loadError ? (
        <View style={styles.noticeCard}>
          <Text style={s.titleMd}>Saved data issue</Text>
          <Text style={s.dim}>{loadError} Use Export JSON to inspect raw data before resetting.</Text>
        </View>
      ) : null}

      {statusMessage ? (
        <View style={styles.noticeCard}>
          <Text style={s.body}>{statusMessage}</Text>
        </View>
      ) : null}

      {/* Name & Avatar */}
      <View style={styles.section}>
        <Text style={styles.groupLabel}>You</Text>
        <View style={styles.groupCardPadded}>
          <View style={{ gap: 6 }}>
            <Text style={s.dim}>Display name</Text>
            <TextInput
              value={settings.name}
              onChangeText={(name) => setSettings((prev) => ({ ...prev, name }))}
              onBlur={() => void updateSettings({ name: settings.name.trim() })}
              placeholder="Optional (shown on Home)"
              placeholderTextColor={c.muted}
              style={styles.input}
              maxLength={48}
            />
          </View>

          <View style={{ gap: 8 }}>
            <Text style={s.dim}>Avatar icon</Text>
            <View style={styles.avatarRow}>
              {AVATAR_OPTIONS.map((icon) => {
                const selected = settings.avatar === icon;
                return (
                  <Pressable
                    key={icon}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => void updateSettings({ avatar: icon })}
                    style={[styles.avatarChoice, selected && styles.avatarChoiceActive]}
                  >
                    <Ionicons
                      name={icon}
                      size={20}
                      color={selected ? c.onMain : c.primary}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </View>

      {/* Workout & App Settings */}
      <View style={styles.section}>
        <Text style={styles.groupLabel}>Workout settings</Text>
        <View style={styles.groupCard}>
          <View style={[styles.groupRow, styles.dividerBottom]}>
            <Text style={s.titleMd}>Sound cues</Text>
            <Switch
              value={settings.soundEnabled}
              onValueChange={(val) => void updateSettings({ soundEnabled: val })}
              trackColor={{ false: c.surfaceHighest, true: c.main }}
              thumbColor={c.onMain}
            />
          </View>

          <View style={[styles.groupRow, styles.dividerBottom]}>
            <Text style={s.titleMd}>Vibration / haptics</Text>
            <Switch
              value={settings.vibrationEnabled}
              onValueChange={(val) => void updateSettings({ vibrationEnabled: val })}
              trackColor={{ false: c.surfaceHighest, true: c.main }}
              thumbColor={c.onMain}
            />
          </View>

          <View style={[styles.groupRow, styles.dividerBottom]}>
            <Text style={s.titleMd}>Exercise demos</Text>
            <Switch
              value={settings.showDemos}
              onValueChange={(val) => void updateSettings({ showDemos: val })}
              trackColor={{ false: c.surfaceHighest, true: c.main }}
              thumbColor={c.onMain}
            />
          </View>

          <View style={[styles.groupRow, styles.dividerBottom]}>
            <Text style={s.titleMd}>Default rest</Text>
            <View style={styles.stepper}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Decrease default rest"
                onPress={() =>
                  void updateSettings({
                    defaultRestSeconds: Math.max(0, settings.defaultRestSeconds - 5),
                  })
                }
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={16} color={c.text} />
              </Pressable>
              <Text style={styles.stepValue}>{settings.defaultRestSeconds}s</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Increase default rest"
                onPress={() =>
                  void updateSettings({
                    defaultRestSeconds: Math.min(300, settings.defaultRestSeconds + 5),
                  })
                }
                style={styles.stepBtn}
              >
                <Ionicons name="add" size={16} color={c.text} />
              </Pressable>
            </View>
          </View>

          <View style={[styles.groupRow, styles.dividerBottom]}>
            <Text style={s.titleMd}>Default timer</Text>
            <View style={styles.stepper}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Decrease default timer"
                onPress={() =>
                  void updateSettings({
                    defaultTimerSeconds: Math.max(5, settings.defaultTimerSeconds - 5),
                  })
                }
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={16} color={c.text} />
              </Pressable>
              <Text style={styles.stepValue}>{settings.defaultTimerSeconds}s</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Increase default timer"
                onPress={() =>
                  void updateSettings({
                    defaultTimerSeconds: Math.min(600, settings.defaultTimerSeconds + 5),
                  })
                }
                style={styles.stepBtn}
              >
                <Ionicons name="add" size={16} color={c.text} />
              </Pressable>
            </View>
          </View>

          <View style={styles.groupRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.titleMd}>Private measurements</Text>
              <Text style={s.dim}>Off by default. Shows height/weight log in Progress.</Text>
            </View>
            <Switch
              value={settings.measurementsEnabled}
              onValueChange={(val) => void updateSettings({ measurementsEnabled: val })}
              trackColor={{ false: c.surfaceHighest, true: c.main }}
              thumbColor={c.onMain}
            />
          </View>
        </View>
      </View>

      {/* Data backup / reset */}
      <View style={styles.section}>
        <Text style={styles.groupLabel}>Data & backup</Text>
        <View style={styles.groupCard}>
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleOpenExport()}
            style={({ pressed }) => [
              styles.groupRow,
              styles.dividerBottom,
              pressed && { backgroundColor: c.surface },
            ]}
          >
            <View style={styles.rowLeft}>
              <View style={styles.iconBox}>
                <Ionicons name="download-outline" size={20} color={c.primary} />
              </View>
              <Text style={s.titleMd}>Export data as JSON</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.dim} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setImportFeedback(null);
              setImportVisible(true);
            }}
            style={({ pressed }) => [
              styles.groupRow,
              styles.dividerBottom,
              pressed && { backgroundColor: c.surface },
            ]}
          >
            <View style={styles.rowLeft}>
              <View style={styles.iconBox}>
                <Ionicons name="cloud-upload-outline" size={20} color={c.primary} />
              </View>
              <Text style={s.titleMd}>Import JSON backup</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.dim} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => setConfirmDelete(true)}
            style={({ pressed }) => [styles.groupRow, pressed && { backgroundColor: c.surface }]}
          >
            <View style={styles.rowLeft}>
              <View style={styles.iconBox}>
                <Ionicons name="trash-outline" size={20} color={c.primary} />
              </View>
              <Text style={s.titleMd}>Delete all local data</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.dim} />
          </Pressable>
        </View>
      </View>

      {/* About & Credits */}
      <View style={styles.section}>
        <Text style={styles.groupLabel}>About this app</Text>
        <View style={styles.groupCard}>
          <View style={[styles.groupRow, styles.dividerBottom]}>
            <Text style={s.titleMd}>Catalog</Text>
            <Text style={s.dimTabular}>
              {workouts.length} workouts · {exercises.length} exercises
            </Text>
          </View>
          <View style={[styles.groupRow, styles.dividerBottom]}>
            <Text style={s.titleMd}>Exercise demos</Text>
            <Text style={s.dimTabular}>
              {demoCount} RepDB · {placeholderCount} pending
            </Text>
          </View>
          <Pressable
            accessibilityRole="link"
            onPress={() => {
              void Linking.openURL(REPDB_URL);
            }}
            style={({ pressed }) => [styles.groupRow, pressed && { backgroundColor: c.surface }]}
          >
            <View style={[styles.rowLeft, { flex: 1 }]}>
              <View style={styles.iconBox}>
                <Ionicons name="open-outline" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.titleMd}>Exercise data by RepDB (repdb.co)</Text>
                <Text style={s.dim}>Flat illustrations bundled for matched exercises.</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.dim} />
          </Pressable>
        </View>
      </View>

      {/* Export JSON Modal */}
      <Modal
        visible={exportJson !== null}
        animationType="slide"
        onRequestClose={() => setExportJson(null)}
      >
        <View style={styles.modalScreen}>
          <View style={styles.modalHeader}>
            <Text style={s.h2}>Export JSON</Text>
            <Pressable onPress={() => setExportJson(null)} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={c.text} />
            </Pressable>
          </View>
          <Text style={s.dim}>Select all and copy this backup somewhere safe.</Text>
          <ScrollView style={styles.jsonBox}>
            <Text selectable style={styles.jsonText}>
              {exportJson ?? ''}
            </Text>
          </ScrollView>
          <PrimaryButton label="Close" onPress={() => setExportJson(null)} />
        </View>
      </Modal>

      {/* Import JSON Modal */}
      <Modal
        visible={importVisible}
        animationType="slide"
        onRequestClose={() => setImportVisible(false)}
      >
        <View style={styles.modalScreen}>
          <View style={styles.modalHeader}>
            <Text style={s.h2}>Import JSON</Text>
            <Pressable onPress={() => setImportVisible(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={c.text} />
            </Pressable>
          </View>
          <Text style={s.dim}>
            Paste a FitCore JSON backup below. Existing sessions are preserved and duplicates are skipped.
          </Text>
          <TextInput
            value={importText}
            onChangeText={setImportText}
            multiline
            placeholder='{"schemaVersion": 1, "sessions": []}'
            placeholderTextColor={c.muted}
            style={styles.importInput}
            textAlignVertical="top"
          />
          {importFeedback ? <Text style={styles.noticeText}>{importFeedback}</Text> : null}
          <PrimaryButton label="Import" onPress={() => void handleImport()} />
        </View>
      </Modal>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete all local data?"
        body="This permanently removes your workout history, active session, settings, and measurements from this device."
        confirmLabel="Delete everything"
        cancelLabel="Cancel"
        onConfirm={() => void handleResetAll()}
        onCancel={() => setConfirmDelete(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  noticeCard: {
    backgroundColor: c.mainSoft,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.main,
    padding: space.l,
    gap: space.xs,
  },
  noticeText: {
    ...t.bodyMd,
    color: c.primary,
    fontWeight: '600',
  },
  section: {
    gap: space.s,
  },
  groupLabel: {
    ...t.labelMd,
    color: c.dim,
    paddingHorizontal: space.xs,
  },
  groupCard: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    overflow: 'hidden',
  },
  groupCardPadded: {
    backgroundColor: c.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.l,
    gap: space.l,
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.m,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    flex: 1,
  },
  dividerBottom: {
    borderBottomWidth: 1,
    borderBottomColor: c.divider,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: c.mainSoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  input: {
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: radius.md,
    backgroundColor: c.bg,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    color: c.text,
    ...t.bodyMd,
  },
  avatarRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.s,
  },
  avatarChoice: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: c.mainSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarChoiceActive: {
    backgroundColor: c.main,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    ...t.titleMd,
    color: c.text,
    minWidth: 38,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  modalScreen: {
    flex: 1,
    backgroundColor: c.bg,
    padding: space.page,
    paddingTop: space.xl + space.l,
    gap: space.m,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jsonBox: {
    flex: 1,
    backgroundColor: c.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.m,
  },
  jsonText: {
    color: c.text,
    fontSize: 12,
    lineHeight: 18,
  },
  importInput: {
    flex: 1,
    backgroundColor: c.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.line,
    padding: space.m,
    color: c.text,
    fontSize: 13,
  },
});
