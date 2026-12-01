/**
 * Modal screen used by the "Add Expense" quick actions.
 *
 * Posts to `POST /api/transactions` through the shared context so the
 * dashboard, budget and transaction list all refresh together.
 */

import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { X } from 'phosphor-react-native';

import FilterChips from '../components/FilterChips';
import ScreenContainer from '../components/ScreenContainer';
import { SectionLabel } from '../components/common';
import { useSpentra } from '../context/SpentraContext';
import { useStyles, useTheme } from '../theme';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../utils/categories';
import { addDays, toApiDateTime } from '../utils/dateUtils';
import { parseAmountInput } from '../utils/format';

const DATE_OPTIONS = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'two-days', label: '2 days ago' },
];

const TYPE_OPTIONS = [
  { key: 'expense', label: 'Expense' },
  { key: 'income', label: 'Income' },
];

export default function AddTransactionScreen({ navigation, route }) {
  const { addTransaction, submittingTransaction } = useSpentra();
  const insets = useSafeAreaInsets();
  const { colors, spacing, text } = useTheme();
  const styles = useStyles(createStyles);

  const initialType = route?.params?.type === 'income' ? 'income' : 'expense';
  const [type, setType] = useState(initialType);
  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState(
    initialType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
  );
  const [dateKey, setDateKey] = useState('today');

  const categoryOptions = useMemo(
    () =>
      (type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((name) => ({
        key: name,
        label: name,
      })),
    [type],
  );

  const onTypeChange = (nextType) => {
    setType(nextType);
    setCategory(nextType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
  };

  const resolveDate = () => {
    const now = new Date();
    if (dateKey === 'yesterday') {
      return toApiDateTime(addDays(now, -1), 12, 0);
    }
    if (dateKey === 'two-days') {
      return toApiDateTime(addDays(now, -2), 12, 0);
    }
    return toApiDateTime(now, now.getHours(), now.getMinutes());
  };

  const submit = async () => {
    const parsedAmount = parseAmountInput(amountText);
    if (!title.trim()) {
      Alert.alert('Add a title', 'Give the transaction a short name, e.g. "Swiggy Lunch".');
      return;
    }
    if (parsedAmount <= 0) {
      Alert.alert('Add an amount', 'The amount must be greater than zero.');
      return;
    }

    try {
      await addTransaction({
        title: title.trim(),
        amount: parsedAmount,
        category,
        type,
        date: resolveDate(),
      });
      navigation.goBack();
    } catch (submitError) {
      Alert.alert('Could not save transaction', submitError.message);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { paddingTop: spacing.md + insets.top }]}>
        <Text style={text.screenTitle}>Add Transaction</Text>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityLabel="Close"
          style={styles.closeButton}
        >
          <X size={16} color={colors.slate600} weight="bold" />
        </Pressable>
      </View>

      <ScreenContainer
        contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl + insets.bottom }]}
      >
        <View>
          <SectionLabel style={styles.label}>Transaction Type</SectionLabel>
          <FilterChips
            options={TYPE_OPTIONS}
            activeKey={type}
            onChange={onTypeChange}
            style={styles.chipsRow}
          />
        </View>

        <View>
          <SectionLabel style={styles.label}>Title</SectionLabel>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Swiggy Lunch"
            placeholderTextColor={colors.slate400}
            style={styles.input}
            selectionColor={colors.blue500}
          />
        </View>

        <View>
          <SectionLabel style={styles.label}>Amount</SectionLabel>
          <View style={styles.amountRow}>
            <Text style={styles.amountSymbol}>₹</Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              placeholder="0"
              placeholderTextColor={colors.slate400}
              keyboardType="numeric"
              style={styles.amountInput}
              selectionColor={colors.blue500}
            />
          </View>
        </View>

        <View>
          <SectionLabel style={styles.label}>Category</SectionLabel>
          <FilterChips
            options={categoryOptions}
            activeKey={category}
            onChange={setCategory}
            style={styles.chipsRow}
          />
        </View>

        <View>
          <SectionLabel style={styles.label}>When</SectionLabel>
          <FilterChips
            options={DATE_OPTIONS}
            activeKey={dateKey}
            onChange={setDateKey}
            style={styles.chipsRow}
          />
        </View>

        <Pressable
          onPress={submit}
          disabled={submittingTransaction}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.submit,
            pressed && { opacity: 0.9 },
            submittingTransaction && { opacity: 0.7 },
          ]}
        >
          {submittingTransaction ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.submitText}>
              Save {type === 'income' ? 'Income' : 'Expense'}
            </Text>
          )}
        </Pressable>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}

const createStyles = ({ colors, radius, spacing, text }) =>
  StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.slate100,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.slate50,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.slate100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    gap: spacing.lg,
  },
  label: {
    marginBottom: spacing.sm,
  },
  chipsRow: {
    paddingRight: spacing.sm,
  },
  input: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.slate50,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.slate200,
    borderRadius: radius.md,
    fontFamily: text.body.fontFamily,
    fontSize: 13,
    color: colors.slate800,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md - 2,
    backgroundColor: colors.slate50,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.slate200,
    borderRadius: radius.md,
  },
  amountSymbol: {
    fontFamily: text.amountMedium.fontFamily,
    fontSize: 18,
    color: colors.slate500,
  },
  amountInput: {
    flex: 1,
    fontFamily: text.amountMedium.fontFamily,
    fontSize: 18,
    color: colors.slate800,
  },
  submit: {
    marginTop: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.blue600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    fontFamily: text.cardTitle.fontFamily,
    fontSize: 13,
    color: colors.white,
  },
});
