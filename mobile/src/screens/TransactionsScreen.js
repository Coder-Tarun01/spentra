/**
 * Tab 2 - Transactions History.
 *
 * Mirrors `screens&logo/transactions_screen_preview.html`: search bar,
 * horizontally scrollable filter chips and a chronological list grouped by day
 * (`Today, Oct 24`, `Yesterday, Oct 23`, `22 Oct 2026`).
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, SectionList, Share, StyleSheet, Text, View } from 'react-native';

import { ArrowsClockwise, Export } from 'phosphor-react-native';

import AppHeader, { HeaderIconButton } from '../components/AppHeader';
import FilterChips from '../components/FilterChips';
import SearchBar from '../components/SearchBar';
import TransactionRow from '../components/TransactionRow';
import { EmptyState, ErrorBanner } from '../components/common';
import { useSpentra } from '../context/SpentraContext';
import { fetchParsedBankSms } from '../services/smsReader';
import { useStyles, useTheme } from '../theme';
import { TRANSACTION_FILTERS } from '../utils/categories';
import { csvFileName, transactionsToCsv } from '../utils/csv';
import { formatTime, groupByDay } from '../utils/dateUtils';
import { formatCurrency, formatSignedCurrency } from '../utils/format';

const SEARCH_DEBOUNCE_MS = 350;

/** `expense` -> `expense`, `category:Food` -> `category:Food`, none -> `all` */
function activeFilterKey(filters) {
  if (filters.category) {
    return `category:${filters.category}`;
  }
  if (filters.type) {
    return filters.type;
  }
  return 'all';
}

export default function TransactionsScreen() {
  const {
    transactions,
    transactionsSummary,
    filters,
    refreshing,
    error,
    refreshAll,
    applyFilters,
    resetFilters,
    removeTransaction,
    importSmsTransactions,
    syncSmsTransactions,
    requestPermissions,
    openAppSettings,
    clearError,
  } = useSpentra();
  const { colors, text } = useTheme();
  const styles = useStyles(createStyles);

  const [syncingSms, setSyncingSms] = useState(false);
  const [searchText, setSearchText] = useState(filters.search || '');
  const debounceRef = useRef(null);

  const onSyncSms = useCallback(async () => {
    if (syncingSms) return;
    try {
      setSyncingSms(true);
      const permRes = await requestPermissions();
      if (!permRes?.sms) {
        Alert.alert(
          'SMS Permission Required',
          'Spentra needs SMS permission to read your bank and UPI transactions. Please enable SMS access in Settings.\n\nTip: On Android 13+, tap the 3 dots (⋮) in App Info > "Allow restricted settings", then turn on SMS under Permissions.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: openAppSettings },
          ],
        );
        return;
      }
      const count = await syncSmsTransactions(2500);
      if (count === 0) {
        Alert.alert(
          'Up to Date',
          'All your bank and UPI transactions are already synchronized.',
        );
        return;
      }
      Alert.alert(
        'SMS Synced Successfully',
        `Imported ${count} new transaction${count === 1 ? '' : 's'} from your bank & UPI messages!`,
      );
    } catch (err) {
      Alert.alert('SMS Sync', err?.message || 'Failed to read SMS messages.');
    } finally {
      setSyncingSms(false);
    }
  }, [syncingSms, requestPermissions, openAppSettings, syncSmsTransactions]);

  useEffect(() => {
    setSearchText(filters.search || '');
  }, [filters.search]);

  useEffect(
    () => () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    },
    [],
  );

  const onSearchChange = useCallback(
    (value) => {
      setSearchText(value);
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      debounceRef.current = setTimeout(() => {
        applyFilters({ search: value.trim() });
      }, SEARCH_DEBOUNCE_MS);
    },
    [applyFilters],
  );

  const onChipChange = useCallback(
    (key) => {
      if (key === 'all') {
        applyFilters({ type: null, category: null });
        return;
      }
      if (key.startsWith('category:')) {
        applyFilters({ category: key.slice('category:'.length), type: null });
        return;
      }
      applyFilters({ type: key, category: null });
    },
    [applyFilters],
  );

  const sections = useMemo(() => groupByDay(transactions), [transactions]);

  const onExport = useCallback(async () => {
    if (transactions.length === 0) {
      Alert.alert('Nothing to export', 'Add a transaction first, then export the CSV.');
      return;
    }
    try {
      await Share.share({
        title: csvFileName(),
        message: transactionsToCsv(transactions),
      });
    } catch (shareError) {
      Alert.alert('Export failed', 'Sharing is not available on this device.');
    }
  }, [transactions]);

  const confirmDelete = useCallback(
    (transaction) => {
      Alert.alert(
        'Delete transaction?',
        `${transaction.title} • ${formatSignedCurrency(
          transaction.type,
          transaction.amount,
        )}`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => removeTransaction(transaction.id).catch(() => {}),
          },
        ],
      );
    },
    [removeTransaction],
  );

  const showDetails = useCallback(
    (transaction) => {
      Alert.alert(
        transaction.title,
        [
          `Amount: ${formatSignedCurrency(transaction.type, transaction.amount)}`,
          `Category: ${transaction.category}`,
          `Recorded: ${formatCurrency(transaction.amount)} on ${new Date(
            transaction.date,
          ).toDateString()}`,
        ].join('\n'),
        [
          { text: 'Close', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => removeTransaction(transaction.id).catch(() => {}),
          },
        ],
      );
    },
    [removeTransaction],
  );

  const listHeader = (
    <View style={styles.listHeader}>
      {error ? (
        <ErrorBanner message={error} onRetry={refreshAll} onDismiss={clearError} />
      ) : null}
      <SearchBar value={searchText} onChangeText={onSearchChange} />
      <FilterChips
        options={TRANSACTION_FILTERS}
        activeKey={activeFilterKey(filters)}
        onChange={onChipChange}
      />
      <View style={styles.summaryStrip}>
        <Text style={text.caption}>
          {transactionsSummary.total} transaction
          {transactionsSummary.total === 1 ? '' : 's'} shown
        </Text>
        <Text style={text.caption}>
          <Text style={{ color: colors.emerald600 }}>
            +{formatCurrency(transactionsSummary.total_income)}
          </Text>
          {'   '}
          <Text style={{ color: colors.rose600 }}>
            -{formatCurrency(transactionsSummary.total_expense)}
          </Text>
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      <AppHeader
        title="Transactions History"
        right={
          <>
            <HeaderIconButton
              accessibilityLabel="Sync Bank SMS"
              onPress={onSyncSms}
            >
              {syncingSms ? (
                <ActivityIndicator size="small" color={colors.blue600} />
              ) : (
                <ArrowsClockwise size={18} color={colors.slate600} weight="bold" />
              )}
            </HeaderIconButton>
            <HeaderIconButton accessibilityLabel="Export transactions" onPress={onExport}>
              <Export size={18} color={colors.slate600} weight="regular" />
            </HeaderIconButton>
          </>
        }
      />
      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={listHeader}
        ListHeaderComponentStyle={styles.headerSpacing}
        renderSectionHeader={({ section }) => (
          <Text style={[text.sectionLabel, styles.sectionHeader]}>{section.title}</Text>
        )}
        renderItem={({ item }) => (
          <TransactionRow
            transaction={item}
            amountTone="slate"
            metaText={`${formatTime(item.date)} • ${item.category}`}
            onPress={() => showDetails(item)}
            onLongPress={() => confirmDelete(item)}
            style={styles.row}
          />
        )}
        renderSectionFooter={() => <View style={styles.sectionGap} />}
        ListEmptyComponent={
          <EmptyState
            title="No transactions found"
            message="Try a different search or filter, or add a new expense."
            action="Clear filters"
            onAction={resetFilters}
          />
        }
        refreshing={refreshing}
        onRefresh={refreshAll}
      />
    </View>
  );
}

const createStyles = ({ colors, SCREEN_PADDING, spacing }) =>
  StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: SCREEN_PADDING,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  listHeader: {
    gap: spacing.md,
  },
  headerSpacing: {
    marginBottom: spacing.lg,
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  sectionHeader: {
    marginBottom: spacing.sm + 2,
  },
  row: {
    marginBottom: spacing.sm + 2,
  },
  sectionGap: {
    height: spacing.sm,
  },
});
