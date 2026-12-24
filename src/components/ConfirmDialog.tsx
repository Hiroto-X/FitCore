import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { c, radius, space, type as t } from '../theme';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  secondaryLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  onSecondary?: () => void;
}

/** In-app modal dialog used for finish early, restart, and leave confirmations (works on web & native). */
export function ConfirmDialog({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel = 'Keep going',
  secondaryLabel,
  onConfirm,
  onCancel,
  onSecondary,
}: ConfirmDialogProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.copy}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.body}>{body}</Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={onConfirm}
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && { backgroundColor: c.mainPressed },
              ]}
            >
              <Text style={styles.primaryText}>{confirmLabel}</Text>
            </Pressable>

            {secondaryLabel && onSecondary ? (
              <Pressable
                accessibilityRole="button"
                onPress={onSecondary}
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  pressed && { backgroundColor: c.surfaceContainer },
                ]}
              >
                <Text style={styles.secondaryText}>{secondaryLabel}</Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={({ pressed }) => [
                styles.cancelBtn,
                pressed && { backgroundColor: c.surface },
              ]}
            >
              <Text style={styles.cancelText}>{cancelLabel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: c.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.page,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: c.card,
    borderRadius: radius.xl,
    padding: space.xl,
    gap: space.xl,
  },
  copy: {
    gap: space.s,
  },
  title: {
    ...t.headlineMd,
    color: c.text,
  },
  body: {
    ...t.bodyLg,
    color: c.dim,
  },
  actions: {
    gap: space.s,
  },
  primaryBtn: {
    width: '100%',
    minHeight: 48,
    borderRadius: radius.pill,
    backgroundColor: c.main,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.l,
  },
  primaryText: {
    ...t.labelLg,
    color: c.onMain,
  },
  secondaryBtn: {
    width: '100%',
    minHeight: 48,
    borderRadius: radius.pill,
    backgroundColor: c.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.l,
  },
  secondaryText: {
    ...t.labelLg,
    color: c.onSecondaryContainer,
  },
  cancelBtn: {
    width: '100%',
    minHeight: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.l,
  },
  cancelText: {
    ...t.labelLg,
    color: c.dim,
  },
});
