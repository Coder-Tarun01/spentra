/**
 * Tab 3 - Daily Budget.
 *
 * Mirrors `screens&logo/daily_budget_screen_preview.html`: dark month card with
 * the editable salary input and the auto-split daily allowance, today's budget
 * summary with a progress bar + motivational badge, and today's expense log.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Bell, CheckCircle, Plus, Warning, WarningCircle, Wallet } from 'phosphor-react-native';

import AppHeader, { HeaderIconButton } from '../components/AppHeader';
import GradientCard from '../components/GradientCard';
import ProgressBar from '../components/ProgressBar';
import ScreenContainer from '../components/ScreenContainer';
import StatTile from '../components/StatTile';
import TransactionRow from '../components/TransactionRow';
import { EmptyState, ErrorBanner, LoadingState } from '../components/common';
import { STATUS_BOOTING, useSpentra } from '../context/SpentraContext';
import { STACK_ROUTES } from '../navigation/routes';
import { useStyles, useTheme } from '../theme';
import { STATUS_EXCEEDED, statusTheme } from '../utils/budget';
import { formatDayProgress, formatTime } from '../utils/dateUtils';
import { formatCurrency, formatCurrencyPrecise, formatPercent, parseAmountInput } from '../utils/format';

const STATUS_ICONS = {
  exceeded: WarningCircle,
  caution: Warning,
  on_track: CheckCircle,
};

export default function DailyBudgetScreen({ navigation }) {
  const {
    status,
    error,
    budget,
    refreshing,
    savingSalary,
    refreshAll,
    saveMonthlySalary,
    clearError,
  } = useSpentra();
  const { colors, gradients, radius, text } = useTheme();
  const styles = useStyles(createStyles);

  const [salaryText, setSalaryText] = useState('');

  useEffect(() => {
    if (budget) {
      const salary = Number(budget.monthly_salary) || 0;
      setSalaryText(salary > 0 ? String(salary) : '');
    }
  }, [budget?.monthly_salary]);

  const commitSalary = useCallback(async () => {
    const parsed = parseAmountInput(salaryText);
    const current = Number(budget?.monthly_salary) || 0;
    if (parsed === current) {
      return;
    }
    try {
      await saveMonthlySalary(parsed);
    } catch (saveError) {
      setSalaryText(current > 0 ? String(current) : '');
    }
  }, [budget?.monthly_salary, salaryText, saveMonthlySalary]);

  const today = budget?.today;
  const todayTheme = useMemo(() => statusTheme(today?.status, colors), [today?.status, colors]);
  const StatusIcon = STATUS_ICONS[todayTheme.icon] || CheckCircle;
  const todayTransactions = budget?.today_transactions || [];
  const loading = status === STATUS_BOOTING && !budget;
  const isExceeded = today?.status === STATUS_EXCEEDED;

  const header = (
    <AppHeader
      left={
        <View style={styles.headerLeft}>
          <View style={styles.headerBadge}>
            <Wallet size={16} color={colors.blue600} weight="fill" />
          </View>
          <Text style={text.screenTitle}>Daily Budget</Text>
        </View>
      }
      right={
        <HeaderIconButton
          accessibilityLabel="Budget alerts"
          showDot
          onPress={() => navigation.navigate('Profile')}
        >
          <Bell size={18} color={colors.slate600} weight="regular" />
        </HeaderIconButton>
      }
    />
  );

  if (loading) {
    return (
      <View style={styles.root}>
        {header}
        <LoadingState message="Splitting your salary..." />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {header}
      <ScreenContainer refreshing={refreshing} onRefresh={refreshAll} contentContainerStyle={styles.content}>
        {error ? <ErrorBanner message={error} onRetry={refreshAll} onDismiss={clearError} /> : null}

        <GradientCard gradientColors={gradients.dark} glowOpacity={0.05}>
          <View style={styles.monthRow}>
            <View style={styles.monthText}>
              <Text style={styles.monthLabel}>Current Month</Text>
              <Text style={styles.monthValue}>
                {budget?.month_name} {budget?.year}{' '}
                <Text style={styles.monthDays}>({budget?.total_days} Days)</Text>
              </Text>
            </View>
            <View style={styles.autoSplitPill}>
              <Text style={styles.autoSplitText}>Auto-Split Active</Text>
            </View>
          </View>

          <View style={styles.salaryRow}>
            <View style={styles.salaryLeft}>
              <Text style={styles.salaryLabel}>Monthly Salary Input</Text>
              <View style={styles.salaryInputRow}>
                <Text style={styles.currencySymbol}>₹</Text>
                <TextInput
                  value={salaryText}
                  onChangeText={setSalaryText}
                  onEndEditing={commitSalary}
                  onSubmitEditing={commitSalary}
                  keyboardType="numeric"
                  maxLength={9}
                  placeholder="0"
                  placeholderTextColor={colors.slate500}
                  returnKeyType="done"
                  style={styles.salaryInput}
                  selectionColor={colors.emerald400}
                />
                {savingSalary ? (
                  <ActivityIndicator size="small" color={colors.emerald400} />
                ) : null}
              </View>
            </View>
            <View style={styles.allowanceRight}>
              <Text style={styles.salaryLabel}>Daily Allowance</Text>
              <Text style={styles.allowanceValue} numberOfLines={1} adjustsFontSizeToFit>
                {formatCurrencyPrecise(budget?.per_day_budget ?? 0)}{' '}
                <Text style={styles.allowanceUnit}>/day</Text>
              </Text>
            </View>
          </View>
        </GradientCard>

        <View style={styles.todayCard}>
          <View style={styles.todayHeader}>
            <View style={styles.todayHeaderText}>
              <Text style={styles.todayTitle}>Today's Budget Summary</Text>
              <Text style={styles.todaySubtitle}>
                {formatDayProgress(new Date(), budget?.total_days ?? 30)}
              </Text>
            </View>
            <View style={styles.percentBadge}>
              <Text style={styles.percentBadgeText}>
                {formatPercent(today?.percent_used ?? 0, 0)}
              </Text>
            </View>
          </View>

          <View style={styles.metricsGrid}>
            <StatTile label="Daily Limit" value={formatCurrency(today?.daily_limit ?? 0)} />
            <StatTile
              label="Spent Today"
              value={formatCurrency(today?.spent ?? 0)}
              valueColor={colors.rose600}
            />
            <StatTile
              label="Remaining"
              value={formatCurrency(today?.remaining ?? 0)}
              valueColor={(today?.remaining ?? 0) < 0 ? colors.rose600 : colors.emerald600}
            />
          </View>

          <ProgressBar
            percent={today?.percent_used ?? 0}
            color={isExceeded ? colors.rose500 : colors.blue600}
            trackColor={colors.slate200}
            style={styles.progress}
          />

          <View
            style={[
              styles.motivation,
              { backgroundColor: todayTheme.background, borderColor: todayTheme.border },
            ]}
          >
            <StatusIcon size={16} color={todayTheme.text} weight="fill" />
            <Text style={[styles.motivationText, { color: todayTheme.text }]}>
              {today?.message}
            </Text>
          </View>
        </View>

        <View>
          <View style={styles.sectionHeader}>
            <Text style={text.cardTitle}>Today's Expenses</Text>
            <Pressable
              onPress={() =>
                navigation.navigate(STACK_ROUTES.ADD_TRANSACTION, { type: 'expense' })
              }
              hitSlop={8}
              style={styles.addExpense}
            >
              <Plus size={14} color={colors.blue600} weight="bold" />
              <Text style={text.link}>Add Expense</Text>
            </Pressable>
          </View>

          {todayTransactions.length === 0 ? (
            <EmptyState
              title="Nothing spent today"
              message="Your daily allowance is untouched. Nice work!"
              action="Add Expense"
              onAction={() =>
                navigation.navigate(STACK_ROUTES.ADD_TRANSACTION, { type: 'expense' })
              }
            />
          ) : (
            <View style={styles.list}>
              {todayTransactions.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  iconSize={36}
                  amountTone="rose"
                  metaText={`${formatTime(transaction.date)} • ${transaction.category}`}
                />
              ))}
            </View>
          )}
        </View>
      </ScreenContainer>
    </View>
  );
}

const createStyles = ({ colors, radius, spacing, text }) =>
  StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    gap: spacing.lg,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    flex: 1,
  },
  headerBadge: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.blue50,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.blue100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  monthText: {
    flex: 1,
  },
  monthLabel: {
    fontFamily: text.label.fontFamily,
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.slate400,
  },
  monthValue: {
    marginTop: 2,
    fontFamily: text.sectionTitle.fontFamily,
    fontSize: 14,
    color: colors.slate200,
  },
  monthDays: {
    fontFamily: text.caption.fontFamily,
    fontSize: 12,
    color: colors.emerald400,
  },
  autoSplitPill: {
    backgroundColor: 'rgba(59,130,246,0.2)',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: 'rgba(59,130,246,0.3)',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: 999,
  },
  autoSplitText: {
    ...text.pill,
    color: colors.blue300,
  },
  salaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: 'rgba(51,65,85,0.6)',
  },
  salaryLeft: {
    flex: 1,
    flexShrink: 1,
  },
  salaryLabel: {
    fontFamily: text.label.fontFamily,
    fontSize: 11,
    color: colors.slate400,
  },
  salaryInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  currencySymbol: {
    fontFamily: text.amountMedium.fontFamily,
    fontSize: 18,
    color: colors.white,
  },
  salaryInput: {
    minWidth: 96,
    flexShrink: 1,
    paddingVertical: 2,
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderBottomColor: colors.slate500,
    fontFamily: text.amountMedium.fontFamily,
    fontSize: 18,
    color: colors.white,
  },
  allowanceRight: {
    alignItems: 'flex-end',
    marginLeft: spacing.md,
  },
  allowanceValue: {
    marginTop: 2,
    fontFamily: text.amountMedium.fontFamily,
    fontSize: 18,
    color: colors.emerald400,
  },
  allowanceUnit: {
    fontFamily: text.caption.fontFamily,
    fontSize: 10,
    color: colors.slate400,
  },
  todayCard: {
    backgroundColor: 'rgba(239,246,255,0.6)',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.blue100,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  todayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  todayHeaderText: {
    flex: 1,
  },
  todayTitle: {
    fontFamily: text.cardTitle.fontFamily,
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.slate800,
  },
  todaySubtitle: {
    marginTop: 2,
    fontFamily: text.caption.fontFamily,
    fontSize: 10,
    color: colors.slate500,
  },
  percentBadge: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: colors.blue100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  percentBadgeText: {
    fontFamily: text.cardTitle.fontFamily,
    fontSize: 11,
    color: colors.blue600,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  progress: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  motivation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  motivationText: {
    flex: 1,
    fontFamily: text.body.fontFamily,
    fontSize: 12,
    lineHeight: 17,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 2,
  },
  addExpense: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  list: {
    gap: spacing.sm + 2,
  },
});
