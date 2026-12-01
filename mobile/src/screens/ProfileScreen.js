/**
 * Tab 4 - Profile & Settings.
 *
 * Mirrors `screens&logo/profile_screen_preview.html`: gradient profile card,
 * account stats, preference / notification / security groups, logout button and
 * a dedicated logged-out state.
 */

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  ArrowsClockwise,
  Bell,
  Clock,
  CurrencyInr,
  Export,
  Eye,
  EyeSlash,
  Fingerprint,
  Gear,
  Info,
  LockKey,
  Moon,
  MoonStars,
  PencilSimple,
  Question,
  ShieldCheck,
  SignOut,
  Sun,
} from 'phosphor-react-native';

import AppHeader, { HeaderIconButton } from '../components/AppHeader';
import BrandMark from '../components/BrandMark';
import { useBiometrics } from '../components/BiometricGuard';
import ChangePasswordModal from '../components/ChangePasswordModal';
import CurrencyModal, { getCurrencySymbol } from '../components/CurrencyModal';
import GradientCard from '../components/GradientCard';
import NotificationTimeModal from '../components/NotificationTimeModal';
import ScreenContainer from '../components/ScreenContainer';
import SettingRow from '../components/SettingRow';
import StatTile from '../components/StatTile';
import { ErrorBanner, GroupCard, SectionLabel } from '../components/common';
import { APP_VERSION, EVENING_SUMMARY_TIME, MORNING_ALERT_TIME } from '../config';
import { useSpentra } from '../context/SpentraContext';
import { requestNotificationPermission, testNotification } from '../services/notificationService';
import { fetchParsedBankSms } from '../services/smsReader';
import { useStyles, useTheme } from '../theme';
import { csvFileName, transactionsToCsv } from '../utils/csv';
import { formatCurrency, setActiveCurrency } from '../utils/format';

export default function ProfileScreen() {
  const {
    user,
    settings,
    dashboard,
    transactions,
    error,
    refreshing,
    loggedOut,
    refreshAll,
    saveSettings,
    saveProfile,
    logout,
    login,
    loginWithCredentials,
    registerWithCredentials,
    importSmsTransactions,
    permissions,
    requestPermissions,
    openAppSettings,
    clearError,
  } = useSpentra();
  const { colors, gradients, radius, text } = useTheme();
  const styles = useStyles(createStyles);

  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [timeModalConfig, setTimeModalConfig] = useState({
    visible: false,
    type: 'morning',
    currentTime: '09:00 AM',
  });

  const [syncingSms, setSyncingSms] = useState(false);
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(user?.name || '');
  const [emailDraft, setEmailDraft] = useState(user?.email || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const onSyncSms = useCallback(async () => {
    if (syncingSms) return;
    try {
      setSyncingSms(true);
      const parsed = await fetchParsedBankSms(2500);
      if (parsed.length === 0) {
        Alert.alert(
          'No Bank SMS Found',
          'No new bank or UPI transaction messages were detected in your SMS inbox.',
        );
        return;
      }
      const count = await importSmsTransactions(parsed);
      Alert.alert(
        'SMS Synced Successfully',
        `Imported ${count} transaction${count === 1 ? '' : 's'} from your bank & UPI messages!`,
      );
    } catch (err) {
      Alert.alert('SMS Sync', err?.message || 'Failed to read SMS messages.');
    } finally {
      setSyncingSms(false);
    }
  }, [syncingSms, importSmsTransactions]);

  const startEditing = useCallback(() => {
    setNameDraft(user?.name || '');
    setEmailDraft(user?.email || '');
    setEditing(true);
  }, [user?.name, user?.email]);

  const cancelEditing = useCallback(() => setEditing(false), []);

  const submitProfile = useCallback(async () => {
    const name = nameDraft.trim();
    const email = emailDraft.trim();
    if (!name || !email) {
      Alert.alert('Missing details', 'Name and email cannot be empty.');
      return;
    }
    setSavingProfile(true);
    try {
      await saveProfile({ name, email });
      setEditing(false);
    } catch (profileError) {
      Alert.alert('Could not save profile', profileError.message);
    } finally {
      setSavingProfile(false);
    }
  }, [emailDraft, nameDraft, saveProfile]);

  const {
    isEnabled: biometricEnabled,
    toggleBiometricSecurity,
    supportInfo,
  } = useBiometrics();

  const handleToggleBiometric = useCallback(
    async (nextValue) => {
      const result = await toggleBiometricSecurity(nextValue);
      if (!result.success && result.error) {
        Alert.alert('Biometric App Lock', result.error);
      }
    },
    [toggleBiometricSecurity],
  );

  const toggleSetting = useCallback(
    (key) => async (value) => {
      if (
        value &&
        (key === 'morning_alert_enabled' || key === 'evening_summary_enabled')
      ) {
        await requestNotificationPermission();
      }
      saveSettings({ [key]: value }).catch((settingsError) =>
        Alert.alert('Could not update preference', settingsError.message),
      );
    },
    [saveSettings],
  );

  const handleSelectCurrency = useCallback(
    async (newCurrency) => {
      try {
        await saveSettings({ currency: newCurrency });
        setActiveCurrency(newCurrency);
      } catch (err) {
        Alert.alert('Currency', err.message || 'Could not update currency.');
      }
    },
    [saveSettings],
  );

  const handleSaveNotificationTime = useCallback(
    async (newTime) => {
      const field =
        timeModalConfig.type === 'morning' ? 'morning_alert_time' : 'evening_summary_time';
      try {
        await saveSettings({ [field]: newTime });
        setTimeModalConfig((prev) => ({ ...prev, visible: false }));
      } catch (err) {
        Alert.alert('Notification Time', err.message || 'Could not update notification time.');
      }
    },
    [saveSettings, timeModalConfig.type],
  );

  const onExport = useCallback(async () => {
    if (transactions.length === 0) {
      Alert.alert('Nothing to export', 'There are no transactions to export yet.');
      return;
    }
    try {
      await Share.share({ title: csvFileName(), message: transactionsToCsv(transactions) });
    } catch (shareError) {
      Alert.alert('Export failed', 'Sharing is not available on this device.');
    }
  }, [transactions]);

  const confirmLogout = useCallback(() => {
    Alert.alert('Log out of Spentra?', 'You can sign back in at any time.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => logout() },
    ]);
  }, [logout]);

  if (loggedOut || !user) {
    return null;
  }

  return (
    <View style={styles.root}>
      <AppHeader
        title="Profile & Settings"
        right={
          <>
            <HeaderIconButton accessibilityLabel="Notifications" showDot onPress={refreshAll}>
              <Bell size={18} color={colors.slate600} weight="regular" />
            </HeaderIconButton>
            <HeaderIconButton
              accessibilityLabel="Preferences"
              onPress={() =>
                Alert.alert(
                  'Preferences',
                  `Currency: ${settings?.currency || 'INR'} (₹)\n` +
                    `Theme: ${settings?.dark_mode_enabled ? 'Dark' : 'Light'}\n` +
                    `Morning alert: ${settings?.morning_alert_enabled ? 'On' : 'Off'} (${MORNING_ALERT_TIME})\n` +
                    `Night summary: ${settings?.evening_summary_enabled ? 'On' : 'Off'} (${EVENING_SUMMARY_TIME})\n` +
                    `Biometric lock: ${settings?.biometric_lock_enabled ? 'On' : 'Off'}`,
                )
              }
            >
              <Gear size={18} color={colors.slate600} weight="regular" />
            </HeaderIconButton>
          </>
        }
      />
      <ScreenContainer refreshing={refreshing} onRefresh={refreshAll} contentContainerStyle={styles.content}>
        {error ? <ErrorBanner message={error} onRetry={refreshAll} onDismiss={clearError} /> : null}

        <GradientCard gradientColors={gradients.primary}>
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <BrandMark size={44} borderRadius={12} backgroundColor="transparent" borderColor="transparent" />
            </View>

            <View style={styles.profileText}>
              {editing ? (
                <>
                  <TextInput
                    value={nameDraft}
                    onChangeText={setNameDraft}
                    placeholder="Full name"
                    placeholderTextColor="rgba(255,255,255,0.6)"
                    style={styles.editInput}
                    selectionColor={colors.white}
                  />
                  <TextInput
                    value={emailDraft}
                    onChangeText={setEmailDraft}
                    placeholder="Email"
                    placeholderTextColor="rgba(255,255,255,0.6)"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={styles.editInput}
                    selectionColor={colors.white}
                  />
                  <View style={styles.editActions}>
                    <Pressable onPress={submitProfile} style={styles.pillButton}>
                      {savingProfile ? (
                        <ActivityIndicator size="small" color={colors.white} />
                      ) : (
                        <Text style={styles.pillButtonText}>Save</Text>
                      )}
                    </Pressable>
                    <Pressable onPress={cancelEditing} style={styles.pillButtonGhost}>
                      <Text style={styles.pillButtonText}>Cancel</Text>
                    </Pressable>
                  </View>
                </>
              ) : (
                <>
                  <Text style={styles.profileName} numberOfLines={1}>
                    {user?.name || 'Spentra User'}
                  </Text>
                  <Text style={styles.profileEmail} numberOfLines={1}>
                    {user?.email || '—'}
                  </Text>
                  <Pressable onPress={startEditing} style={styles.pillButton}>
                    <PencilSimple size={12} color={colors.white} weight="regular" />
                    <Text style={styles.pillButtonText}>Edit Profile</Text>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        </GradientCard>

        <View style={styles.statsGrid}>
          <StatTile
            label="Monthly Budget"
            value={formatCurrency(dashboard?.monthly_salary ?? user?.monthly_salary ?? 0)}
            backgroundColor={colors.slate50}
          />
          <StatTile
            label="Linked Accounts"
            value="3 Banks"
            valueColor={colors.blue600}
            backgroundColor={colors.slate50}
          />
          <StatTile
            label="Savings Streak"
            value={`${dashboard?.savings_streak_days ?? 0} Days 🔥`}
            valueColor={colors.emerald600}
            backgroundColor={colors.slate50}
          />
        </View>

        <View style={styles.groups}>
          <View>
            <SectionLabel style={styles.groupLabel}>Preferences</SectionLabel>
            <GroupCard>
              <SettingRow
                icon={<CurrencyInr size={16} color={colors.blue600} weight="regular" />}
                label="Currency Format"
                value={`${settings?.currency || 'INR'} (${getCurrencySymbol(settings?.currency || 'INR')})`}
                showCaret
                onPress={() => setShowCurrencyModal(true)}
              />
              <SettingRow
                icon={<Moon size={16} color={colors.indigo600} weight="regular" />}
                iconBackground={colors.indigo100}
                label="Dark Mode Theme"
                hint="Applies instantly across the app"
                toggle
                toggleValue={Boolean(settings?.dark_mode_enabled)}
                onToggleChange={toggleSetting('dark_mode_enabled')}
                divider={false}
              />
            </GroupCard>
          </View>

          <View>
            <SectionLabel style={styles.groupLabel}>Daily Notifications</SectionLabel>
            <GroupCard>
              <SettingRow
                icon={<Sun size={16} color={colors.amber600} weight="fill" />}
                iconBackground={colors.amber100}
                label="Morning Motivation"
                hint="Daily budget limit alert"
                toggle
                toggleValue={Boolean(settings?.morning_alert_enabled)}
                onToggleChange={toggleSetting('morning_alert_enabled')}
              />
              <SettingRow
                icon={<Clock size={16} color={colors.amber600} weight="regular" />}
                iconBackground={colors.amber100}
                label="Morning Alert Time"
                value={settings?.morning_alert_time || MORNING_ALERT_TIME || '09:00 AM'}
                showCaret
                onPress={() =>
                  setTimeModalConfig({
                    visible: true,
                    type: 'morning',
                    currentTime: settings?.morning_alert_time || MORNING_ALERT_TIME || '09:00 AM',
                  })
                }
              />
              <SettingRow
                icon={<MoonStars size={16} color={colors.purple600} weight="fill" />}
                iconBackground={colors.purple100}
                label="Night Summary"
                hint="Daily spending report"
                toggle
                toggleValue={Boolean(settings?.evening_summary_enabled)}
                onToggleChange={toggleSetting('evening_summary_enabled')}
              />
              <SettingRow
                icon={<Clock size={16} color={colors.purple600} weight="regular" />}
                iconBackground={colors.purple100}
                label="Night Summary Time"
                value={settings?.evening_summary_time || EVENING_SUMMARY_TIME || '09:00 PM'}
                showCaret
                onPress={() =>
                  setTimeModalConfig({
                    visible: true,
                    type: 'evening',
                    currentTime: settings?.evening_summary_time || EVENING_SUMMARY_TIME || '09:00 PM',
                  })
                }
                divider
              />
              <SettingRow
                icon={<Bell size={16} color={colors.blue600} weight="regular" />}
                iconBackground={colors.blue100}
                label="Test Daily Alert"
                hint="Preview morning or night notification"
                showCaret
                divider
                onPress={() => {
                  Alert.alert(
                    'Preview Daily Alert',
                    'Choose which scheduled notification you want to preview instantly on your device:',
                    [
                      {
                        text: 'Morning Motivation',
                        onPress: () => {
                          testNotification('morning');
                        },
                      },
                      {
                        text: 'Night Summary',
                        onPress: () => {
                          testNotification('evening');
                        },
                      },
                      { text: 'Cancel', style: 'cancel' },
                    ],
                  );
                }}
              />
              <SettingRow
                icon={<ShieldCheck size={16} color={colors.emerald600} weight="regular" />}
                iconBackground={colors.emerald100}
                label="App Permissions"
                hint="SMS tracking & notifications"
                value={permissions?.allGranted ? 'Allowed' : 'Check Access'}
                showCaret
                divider={false}
                onPress={async () => {
                  const res = await requestPermissions();
                  if (!res.allGranted) {
                    Alert.alert(
                      'App Permissions',
                      'SMS and notification access are needed to track payments and deliver daily budget alerts. Would you like to open Settings?\n\nTip: On Android 13+, tap the 3 dots (⋮) in App Info > "Allow restricted settings", then turn on SMS under Permissions.',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Open Settings', onPress: openAppSettings },
                      ],
                    );
                  } else {
                    Alert.alert(
                      'All Permissions Allowed',
                      'Spentra has full access to SMS tracking and daily budget notifications!',
                    );
                  }
                }}
              />
            </GroupCard>
          </View>

          <View>
            <SectionLabel style={styles.groupLabel}>Security & Data</SectionLabel>
            <GroupCard>
              <SettingRow
                icon={<ArrowsClockwise size={16} color={colors.blue600} weight="bold" />}
                iconBackground={colors.blue100}
                label={syncingSms ? "Syncing Bank SMS..." : "Sync Bank & UPI SMS"}
                hint="Import real transactions from SMS messages"
                showCaret
                onPress={onSyncSms}
              />
              <SettingRow
                icon={<Export size={16} color={colors.emerald600} weight="regular" />}
                iconBackground={colors.emerald100}
                label="Export Transactions (CSV)"
                showCaret
                onPress={onExport}
              />
              <SettingRow
                icon={<Fingerprint size={16} color={colors.sky600} weight="regular" />}
                iconBackground={colors.sky100}
                label="Biometric App Lock"
                hint={
                  biometricEnabled
                    ? `Secured with ${supportInfo?.typeLabel || 'biometrics'}`
                    : 'Require fingerprint or PIN to open app'
                }
                toggle
                toggleValue={biometricEnabled}
                onToggleChange={handleToggleBiometric}
                divider
              />
              <SettingRow
                icon={<LockKey size={16} color={colors.amber600} weight="regular" />}
                iconBackground={colors.amber100}
                label="Change Password"
                hint="Update account security password"
                showCaret
                onPress={() => setShowChangePasswordModal(true)}
                divider={false}
              />
            </GroupCard>
          </View>

          <View>
            <SectionLabel style={styles.groupLabel}>Support & About</SectionLabel>
            <GroupCard>
              <SettingRow
                icon={<Question size={16} color={colors.slate600} weight="regular" />}
                iconBackground={colors.slate200}
                label="Help & FAQ"
                showCaret
                onPress={() =>
                  Alert.alert(
                    'Help & FAQ',
                    '1. Set your monthly salary on the Daily Budget tab.\n' +
                      '2. Spentra splits it across every day of the month.\n' +
                      '3. Log expenses and watch the progress bar stay green.',
                  )
                }
              />
              <SettingRow
                icon={<Info size={16} color={colors.slate600} weight="regular" />}
                iconBackground={colors.slate200}
                label="App Version"
                value={`v${APP_VERSION}`}
                divider={false}
              />
            </GroupCard>
          </View>

          <Pressable
            onPress={confirmLogout}
            accessibilityRole="button"
            style={({ pressed }) => [styles.logout, pressed && { backgroundColor: colors.rose100 }]}
          >
            <SignOut size={16} color={colors.rose600} weight="regular" />
            <Text style={styles.logoutText}>Log Out</Text>
          </Pressable>
        </View>
      </ScreenContainer>

      <ChangePasswordModal
        visible={showChangePasswordModal}
        onClose={() => setShowChangePasswordModal(false)}
      />
      <CurrencyModal
        visible={showCurrencyModal}
        currentCurrency={settings?.currency || 'INR'}
        onClose={() => setShowCurrencyModal(false)}
        onSelectCurrency={handleSelectCurrency}
      />
      <NotificationTimeModal
        visible={timeModalConfig.visible}
        type={timeModalConfig.type}
        currentTime={timeModalConfig.currentTime}
        onClose={() => setTimeModalConfig((prev) => ({ ...prev, visible: false }))}
        onSaveTime={handleSaveNotificationTime}
      />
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
    gap: spacing.xl,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  profileText: {
    flex: 1,
    marginLeft: spacing.lg,
    minWidth: 0,
  },
  profileName: {
    fontFamily: text.greetingName.fontFamily,
    fontSize: 16,
    letterSpacing: -0.3,
    color: colors.white,
  },
  profileEmail: {
    marginTop: 2,
    fontFamily: text.caption.fontFamily,
    fontSize: 12,
    color: colors.blue100,
  },
  pillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    marginTop: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  pillButtonGhost: {
    marginTop: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  pillButtonText: {
    fontFamily: text.pill.fontFamily,
    fontSize: 11,
    color: colors.white,
  },
  editActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  editInput: {
    marginTop: spacing.sm,
    paddingVertical: 5,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(255,255,255,0.15)',
    fontFamily: text.body.fontFamily,
    fontSize: 12,
    color: colors.white,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  groups: {
    gap: spacing.lg,
  },
  groupLabel: {
    marginBottom: spacing.sm,
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md + 2,
    borderRadius: radius.lg,
    backgroundColor: colors.rose50,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.rose200,
  },
  logoutText: {
    fontFamily: text.cardTitle.fontFamily,
    fontSize: 12,
    color: colors.rose600,
  },
  loggedOut: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    gap: spacing.md,
  },
  loggedOutTitle: {
    marginTop: spacing.md,
  },
  loggedOutText: {
    textAlign: 'center',
    lineHeight: 18,
  },
  loginButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xxxl,
    paddingVertical: spacing.md + 2,
    borderRadius: radius.lg,
    backgroundColor: colors.blue600,
  },
  loginButtonText: {
    fontFamily: text.cardTitle.fontFamily,
    fontSize: 13,
    color: colors.white,
  },
  authContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  authTitle: {
    marginTop: spacing.md,
    textAlign: 'center',
  },
  authSubtitle: {
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
    marginTop: spacing.xs,
    maxWidth: 320,
  },
  authTabSwitcher: {
    flexDirection: 'row',
    backgroundColor: colors.slate100,
    borderRadius: radius.pill,
    padding: 3,
    marginTop: spacing.lg,
    width: '100%',
    maxWidth: 320,
  },
  authTabButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.pill,
  },
  authTabButtonActive: {
    backgroundColor: colors.card,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  authTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  authTabTextActive: {
    color: colors.blue600,
  },
  authErrorBanner: {
    backgroundColor: colors.rose100,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    marginTop: spacing.md,
    width: '100%',
    maxWidth: 320,
  },
  authErrorBannerText: {
    fontSize: 12,
    color: colors.rose600,
    textAlign: 'center',
  },
  authForm: {
    width: '100%',
    maxWidth: 320,
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  authInput: {
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.textPrimary,
  },
  authPasswordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
  },
  authPasswordInput: {
    flex: 1,
    height: '100%',
    fontSize: 14,
    color: colors.textPrimary,
  },
  authEyeButton: {
    padding: spacing.xs,
  },
  authSubmitButton: {
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.blue600,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  authSubmitButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  forgotPasswordLink: {
    alignSelf: 'flex-end',
    paddingVertical: 2,
    marginTop: -2,
    marginBottom: spacing.xs,
  },
  forgotPasswordLinkText: {
    fontSize: 12,
    color: colors.blue600,
    fontWeight: '600',
  },
  quickLoginButton: {
    marginTop: spacing.lg,
    padding: spacing.sm,
  },
  quickLoginText: {
    fontSize: 12,
    color: colors.blue600,
    fontWeight: '500',
  },
});
