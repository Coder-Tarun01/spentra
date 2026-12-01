/**
 * Notification Time Adjustment Modal for Spentra.
 *
 * Allows users to customize the exact time for:
 * 1. Morning Budget Motivation Alert
 * 2. Evening Daily Summary Report
 */

import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Bell, Check, Clock, MoonStars, Sun, X } from 'phosphor-react-native';

import { useStyles, useTheme } from '../theme';

const MORNING_PRESETS = [
  '06:30 AM',
  '07:00 AM',
  '07:30 AM',
  '08:00 AM',
  '08:30 AM',
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
];

const EVENING_PRESETS = [
  '07:00 PM',
  '07:30 PM',
  '08:00 PM',
  '08:30 PM',
  '09:00 PM',
  '09:30 PM',
  '10:00 PM',
  '10:30 PM',
  '11:00 PM',
];

export default function NotificationTimeModal({
  visible,
  type = 'morning', // 'morning' | 'evening'
  currentTime = '09:00 AM',
  onClose,
  onSaveTime,
}) {
  const { colors, isDark, radius, spacing } = useTheme();
  const styles = useStyles(createStyles);

  const [selectedTime, setSelectedTime] = useState(currentTime || (type === 'morning' ? '09:00 AM' : '09:00 PM'));

  const presets = type === 'morning' ? MORNING_PRESETS : EVENING_PRESETS;
  const isMorning = type === 'morning';

  const handleSave = () => {
    onSaveTime(selectedTime);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: isMorning
                      ? isDark
                        ? 'rgba(245, 158, 11, 0.2)'
                        : '#FEF3C7'
                      : isDark
                      ? 'rgba(139, 92, 246, 0.2)'
                      : '#EDE9FE',
                  },
                ]}
              >
                {isMorning ? (
                  <Sun size={20} color={colors.amber600} weight="fill" />
                ) : (
                  <MoonStars size={20} color={colors.violet600} weight="fill" />
                )}
              </View>
              <View>
                <Text style={styles.title}>
                  {isMorning ? 'Morning Alert Time' : 'Night Summary Time'}
                </Text>
                <Text style={styles.subtitle}>
                  {isMorning
                    ? 'Start your day with budget motivation'
                    : 'Review your day’s spending report'}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Current Selection Indicator */}
          <View style={styles.selectedBanner}>
            <Clock size={16} color={colors.blue600} weight="regular" />
            <Text style={styles.selectedBannerLabel}>Current Schedule:</Text>
            <Text style={styles.selectedBannerTime}>{selectedTime}</Text>
          </View>

          {/* Presets Grid */}
          <Text style={styles.presetsLabel}>Choose Alert Time</Text>
          <View style={styles.presetsGrid}>
            {presets.map((time) => {
              const active = selectedTime === time;
              return (
                <Pressable
                  key={time}
                  onPress={() => setSelectedTime(time)}
                  style={[
                    styles.presetPill,
                    active && styles.presetPillActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.presetPillText,
                      active && styles.presetPillTextActive,
                    ]}
                  >
                    {time}
                  </Text>
                  {active ? (
                    <Check size={14} color="#FFFFFF" weight="bold" />
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          {/* Save Button */}
          <Pressable onPress={handleSave} style={styles.saveBtn}>
            <Text style={styles.saveBtnText}>Save Notification Time</Text>
          </Pressable>

          <Pressable onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = ({ colors, isDark, radius, spacing }) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.65)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing.lg,
    },
    modalCard: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: isDark ? '#131B2E' : '#FFFFFF',
      borderRadius: radius.xl,
      padding: spacing.xl,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.3,
      shadowRadius: 24,
      elevation: 10,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      flex: 1,
    },
    iconCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    subtitle: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 2,
    },
    closeBtn: {
      padding: spacing.xs,
    },
    selectedBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      backgroundColor: isDark ? 'rgba(37, 99, 235, 0.15)' : '#EFF6FF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(59, 130, 246, 0.3)' : '#BFDBFE',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.md,
      marginTop: spacing.md,
    },
    selectedBannerLabel: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    selectedBannerTime: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.blue600,
    },
    presetsLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textSecondary,
      marginTop: spacing.md,
      marginBottom: spacing.xs,
    },
    presetsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.xs,
      marginTop: spacing.xs,
    },
    presetPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.pill,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
    },
    presetPillActive: {
      backgroundColor: colors.blue600,
      borderColor: colors.blue600,
    },
    presetPillText: {
      fontSize: 12,
      fontWeight: '500',
      color: colors.textPrimary,
    },
    presetPillTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    saveBtn: {
      height: 44,
      borderRadius: radius.md,
      backgroundColor: colors.blue600,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: spacing.xl,
    },
    saveBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '600',
    },
    cancelBtn: {
      alignItems: 'center',
      paddingVertical: spacing.sm,
      marginTop: spacing.xs,
    },
    cancelBtnText: {
      fontSize: 13,
      color: colors.textSecondary,
    },
  });

