/**
 * Tab 1 - Dashboard.
 *
 * Mirrors `screens&logo/dashboard_screen_preview.html`: greeting header with
 * the Spentra logo, gradient budget summary card, two quick actions and the
 * recent transaction feed.
 */

import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Bell, ChartDonut, PlusCircle, WarningCircle } from 'phosphor-react-native';

import AppHeader, { HeaderIconButton } from '../components/AppHeader';
import BrandMark from '../components/BrandMark';
import GradientCard from '../components/GradientCard';
import ProgressBar from '../components/ProgressBar';
import QuickActionButton from '../components/QuickActionButton';
import ScreenContainer from '../components/ScreenContainer';
import TransactionRow from '../components/TransactionRow';
import { EmptyState, ErrorBanner, LoadingState } from '../components/common';
import { STATUS_BOOTING, useSpentra } from '../context/SpentraContext';
import { STACK_ROUTES } from '../navigation/routes';
import { useStyles, useTheme } from '../theme';
import { MONTH_SHORT, formatTime } from '../utils/dateUtils';
import { firstNameOf, formatCurrency, formatPercent } from '../utils/format';

/** `Today, 08:30 PM • Food` */
function transactionMeta(transaction) {
  const date = new Date(transaction.date);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const prefix = isToday ? 'Today' : `${date.getDate()} ${MONTH_SHORT[date.getMonth()]}`;
  return `${prefix}, ${formatTime(date)} • ${transaction.category}`;
}

/** Percentage without a trailing `.0`. */
function percentLabel(value) {
  const numeric = Number(value) || 0;
  return formatPercent(numeric, numeric % 1 === 0 ? 0 : 1);
}

export default function DashboardScreen({ navigation }) {
  const { status, error, user, dashboard, refreshing, refreshAll, clearError, permissions, requestPermissions, openAppSettings } = useSpentra();
  const { colors, gradients, text } = useTheme();
  const styles = useStyles(createStyles);

  const loading = status === STATUS_BOOTING && !dashboard;
  const salary = dashboard?.monthly_salary ?? 0;
  const spentPercent = dashboard?.spent_percent ?? 0;
  const leftPercent = Math.max(0, Math.round((100 - spentPercent) * 100) / 100);
  const recent = dashboard?.recent_transactions || [];
  const openAddTransaction = () =>
    navigation.navigate(STACK_ROUTES.ADD_TRANSACTION, { type: 'expense' });

  const header = (
    <AppHeader
      left={
        <View style={styles.headerLeft}>
          <BrandMark size={40} borderRadius={20} />
          <View style={styles.headerText}>
            <Text style={text.greeting}>Welcome back,</Text>
            <Text style={text.greetingName} numberOfLines={1}>
              Hello, {firstNameOf(user?.name)}
            </Text>
          </View>
        </View>
      }
      right={
        <HeaderIconButton
          accessibilityLabel="Notifications"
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
        <LoadingState message="Crunching your numbers..." />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {header}
      <ScreenContainer
        refreshing={refreshing}
        onRefresh={refreshAll}
        contentContainerStyle={styles.content}
      >
        {error ? (
          <ErrorBanner message={error} onRetry={refreshAll} onDismiss={clearError} />
        ) : null}

        {!permissions?.allGranted && permissions?.checked ? (
          <View style={styles.permBanner}>
            <View style={styles.permBannerLeft}>
              <View style={styles.permIconCircle}>
                <WarningCircle size={20} color={colors.amber600} weight="fill" />
              </View>
              <View style={styles.permTextContainer}>
                <Text style={styles.permTitle}>Permissions Required</Text>
                <Text style={styles.permBody}>
                  Allow SMS & Notifications to auto-detect UPI payments and receive daily budget alerts.
                </Text>
              </View>
            </View>
            <Pressable
              style={styles.permButton}
              onPress={async () => {
                const res = await requestPermissions();
                if (!res.allGranted) {
                  Alert.alert(
                    'Permissions Required',
                    'Please enable SMS and Notification access in Android App Settings so Spentra can automatically track your bank transactions.\n\nTip: On Android 13+, tap the 3 dots (⋮) in App Info > "Allow restricted settings", then turn on SMS under Permissions.',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Open Settings', onPress: openAppSettings },
                    ],
                  );
                }
              }}
            >
              <Text style={styles.permButtonText}>Enable</Text>
            </Pressable>
          </View>
        ) : null}

        <GradientCard gradientColors={gradients.primary}>
          <View style={styles.summaryTop}>
            <View>
              <Text style={styles.summaryLabel}>Monthly Budget / Salary</Text>
              <Text style={text.amountLarge}>{formatCurrency(salary)}</Text>
            </View>
            <View style={[styles.statusPill, salary <= 0 && styles.statusPillWarn]}>
              <Text style={styles.statusPillText}>
                {salary > 0 ? 'Active' : 'Set Salary'}
              </Text>
            </View>
          </View>

          <View style={styles.summaryGrid}>
            <View style={styles.summaryCell}>
              <Text style={styles.summaryCellLabel}>Spent So Far</Text>
              <Text style={styles.summaryCellValue}>
                {formatCurrency(dashboard?.monthly_spent ?? 0)}
              </Text>
            </View>
            <View style={styles.summaryCell}>
              <Text style={styles.summaryCellLabel}>Remaining</Text>
              <Text style={[styles.summaryCellValue, { color: colors.emerald300 }]}>
                {formatCurrency(dashboard?.remaining_budget ?? 0)}
              </Text>
            </View>
          </View>

          <View style={styles.progressBlock}>
            <View style={styles.progressLabels}>
              <Text style={styles.progressText}>
                Progress ({percentLabel(spentPercent)} spent)
              </Text>
              <Text style={styles.progressText}>{formatPercent(leftPercent, 0)} left</Text>
            </View>
            <ProgressBar
              percent={spentPercent}
              trackColor="rgba(0,0,0,0.2)"
              color={colors.emerald400}
            />
          </View>
        </GradientCard>

        <View style={styles.quickActions}>
          <QuickActionButton
            label="Add Expense"
            icon={<PlusCircle size={18} color={colors.blue600} weight="regular" />}
            onPress={openAddTransaction}
          />
          <QuickActionButton
            label="View Analytics"
            icon={<ChartDonut size={18} color={colors.indigo600} weight="regular" />}
            onPress={() => navigation.navigate('Transactions')}
          />
        </View>

        <View>
          <View style={styles.sectionHeader}>
            <Text style={text.sectionTitle}>Recent Transactions</Text>
            <Pressable onPress={() => navigation.navigate('Transactions')} hitSlop={8}>
              <Text style={text.link}>See All</Text>
            </Pressable>
          </View>

          {recent.length === 0 ? (
            <EmptyState
              title="No transactions yet"
              message="Add your first expense to see it appear here."
              action="Add Expense"
              onAction={openAddTransaction}
            />
          ) : (
            <View style={styles.list}>
              {recent.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  amountTone="rose"
                  metaText={transactionMeta(transaction)}
                />
              ))}
            </View>
          )}
        </View>
      </ScreenContainer>
    </View>
  );
}

const createStyles = ({ colors, spacing, text, radius }) =>
  StyleSheet.create({
  permBanner: {
    backgroundColor: colors.amber50 || '#FFFBEB',
    borderColor: colors.amber200 || '#FDE68A',
    borderWidth: 1,
    borderRadius: radius?.md || 12,
    padding: spacing.md,
    marginBottom: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  permBannerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginRight: spacing.sm,
  },
  permIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.amber100 || '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    marginTop: 2,
  },
  permTextContainer: {
    flex: 1,
  },
  permTitle: {
    fontFamily: text.sectionTitle.fontFamily,
    fontSize: 13,
    fontWeight: '700',
    color: colors.amber900 || '#78350F',
    marginBottom: 2,
  },
  permBody: {
    fontFamily: text.label.fontFamily,
    fontSize: 11,
    lineHeight: 15,
    color: colors.amber800 || '#92400E',
  },
  permButton: {
    backgroundColor: colors.amber600 || '#D97706',
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 3,
    borderRadius: radius?.sm || 8,
    alignSelf: 'center',
  },
  permButtonText: {
    fontFamily: text.sectionTitle.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    gap: spacing.xl,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerText: {
    marginLeft: spacing.md,
    flex: 1,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  summaryLabel: {
    fontFamily: text.label.fontFamily,
    fontSize: 11,
    color: colors.blue100,
  },
  statusPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusPillWarn: {
    backgroundColor: 'rgba(251,191,36,0.28)',
  },
  statusPillText: {
    ...text.pill,
    color: colors.white,
  },
  summaryGrid: {
    flexDirection: 'row',
    marginTop: spacing.md + 2,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  summaryCell: {
    flex: 1,
  },
  summaryCellLabel: {
    fontFamily: text.label.fontFamily,
    fontSize: 11,
    color: colors.blue200,
  },
  summaryCellValue: {
    marginTop: 2,
    fontFamily: text.sectionTitle.fontFamily,
    fontSize: 16,
    color: colors.white,
  },
  progressBlock: {
    marginTop: spacing.md,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
  },
  progressText: {
    fontFamily: text.label.fontFamily,
    fontSize: 11,
    color: colors.blue100,
  },
  quickActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  list: {
    gap: spacing.sm + 2,
  },
});
