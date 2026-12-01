/**
 * Multi-Currency Selection Modal for Spentra.
 *
 * Allows users to choose their active currency across Indian Rupee,
 * US Dollar, Euro, British Pound, UAE Dirham, Saudi Riyal, and more.
 */

import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Check, CurrencyCircleDollar, X } from 'phosphor-react-native';

import { useStyles, useTheme } from '../theme';

export const SUPPORTED_CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', flag: '🇮🇳' },
  { code: 'USD', symbol: '$', name: 'US Dollar', flag: '🇺🇸' },
  { code: 'EUR', symbol: '€', name: 'Euro', flag: '🇪🇺' },
  { code: 'GBP', symbol: '£', name: 'British Pound', flag: '🇬🇧' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', flag: '🇦🇪' },
  { code: 'SAR', symbol: '﷼', name: 'Saudi Riyal', flag: '🇸🇦' },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', flag: '🇨🇦' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', flag: '🇦🇺' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', flag: '🇸🇬' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', flag: '🇯🇵' },
  { code: 'KWD', symbol: 'KD', name: 'Kuwaiti Dinar', flag: '🇰🇼' },
];

export function getCurrencySymbol(code = 'INR') {
  const match = SUPPORTED_CURRENCIES.find(
    (c) => c.code.toUpperCase() === (code || '').toUpperCase(),
  );
  return match ? match.symbol : '₹';
}

export default function CurrencyModal({
  visible,
  currentCurrency = 'INR',
  onClose,
  onSelectCurrency,
}) {
  const { colors, isDark, radius, spacing } = useTheme();
  const styles = useStyles(createStyles);

  const handleSelect = (code) => {
    onSelectCurrency(code);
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
              <View style={styles.iconCircle}>
                <CurrencyCircleDollar size={20} color={colors.blue600} weight="fill" />
              </View>
              <View>
                <Text style={styles.title}>Select Currency</Text>
                <Text style={styles.subtitle}>Choose your preferred billing currency</Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* List */}
          <ScrollView
            style={styles.currencyList}
            contentContainerStyle={styles.currencyListContent}
            showsVerticalScrollIndicator={false}
          >
            {SUPPORTED_CURRENCIES.map((item) => {
              const isSelected =
                (currentCurrency || 'INR').toUpperCase() === item.code.toUpperCase();
              return (
                <Pressable
                  key={item.code}
                  onPress={() => handleSelect(item.code)}
                  style={({ pressed }) => [
                    styles.currencyRow,
                    isSelected && styles.currencyRowSelected,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <View style={styles.currencyLeft}>
                    <Text style={styles.flag}>{item.flag}</Text>
                    <View>
                      <View style={styles.codeRow}>
                        <Text style={styles.codeText}>{item.code}</Text>
                        <Text style={styles.symbolBadge}>{item.symbol}</Text>
                      </View>
                      <Text style={styles.nameText}>{item.name}</Text>
                    </View>
                  </View>
                  {isSelected ? (
                    <View style={styles.checkCircle}>
                      <Check size={14} color="#FFFFFF" weight="bold" />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelBtnText}>Close</Text>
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
      maxHeight: '80%',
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
      marginBottom: spacing.md,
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
      backgroundColor: isDark ? 'rgba(37, 99, 235, 0.2)' : '#EFF6FF',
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
    currencyList: {
      maxHeight: 340,
    },
    currencyListContent: {
      gap: spacing.xs,
    },
    currencyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
      borderRadius: radius.md,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#F8FAFC',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
    },
    currencyRowSelected: {
      borderColor: colors.blue600,
      backgroundColor: isDark ? 'rgba(37, 99, 235, 0.15)' : '#EFF6FF',
    },
    currencyLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    flag: {
      fontSize: 22,
    },
    codeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    codeText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    symbolBadge: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.blue600,
      backgroundColor: isDark ? 'rgba(37, 99, 235, 0.2)' : '#DBEAFE',
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 4,
    },
    nameText: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 1,
    },
    checkCircle: {
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: colors.blue600,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelBtn: {
      alignItems: 'center',
      paddingVertical: spacing.sm,
      marginTop: spacing.md,
    },
    cancelBtnText: {
      fontSize: 13,
      color: colors.textSecondary,
    },
  });

