/**
 * Automated Local Daily Budget Alerts and Summary Notification Service.
 *
 * Bridges with native `NotificationSchedulerModule` and `DailyAlarmReceiver`
 * using Android's exact AlarmManager to deliver:
 * 1. Morning Budget Motivation Alert at the user's configured morning time.
 * 2. Evening Expense Summary Report at the user's configured night time.
 */

import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

const { NotificationSchedulerModule } = NativeModules;

/**
 * Request notification permission on Android 13+ (API 33+).
 */
export async function requestNotificationPermission() {
  if (Platform.OS !== 'android') return true;

  try {
    if (Platform.Version >= 33) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        {
          title: 'Daily Budget Notifications',
          message:
            'Spentra would like to send you morning budget motivation and evening spending summary alerts.',
          buttonPositive: 'Allow',
          buttonNegative: 'Not Now',
        },
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }
    return true;
  } catch (err) {
    console.warn('[NotificationService] Error requesting permission:', err);
    return false;
  }
}

/**
 * Sync profile notification settings and budget limits to native AlarmManager.
 */
export async function syncNotificationSchedule({
  settings,
  budget,
  currencySymbol = '₹',
}) {
  if (Platform.OS !== 'android' || !NotificationSchedulerModule) {
    return false;
  }

  try {
    const morningEnabled = Boolean(settings?.morning_alert_enabled);
    const morningTime = settings?.morning_alert_time || '09:00 AM';

    const eveningEnabled = Boolean(settings?.evening_summary_enabled);
    const eveningTime = settings?.evening_summary_time || '09:00 PM';

    const dailyLimit = Number(
      budget?.today?.daily_limit || budget?.per_day_budget || 968,
    );
    const todaySpent = Number(budget?.today?.spent || 0);

    await NotificationSchedulerModule.scheduleDailyAlerts({
      morningEnabled,
      morningTime,
      eveningEnabled,
      eveningTime,
      dailyLimit,
      todaySpent,
      currencySymbol,
    });

    return true;
  } catch (err) {
    console.warn('[NotificationService] Failed to schedule daily alerts:', err);
    return false;
  }
}

/**
 * Send an immediate test notification for developer verification.
 */
export async function testNotification(type = 'morning') {
  if (Platform.OS !== 'android' || !NotificationSchedulerModule) {
    return false;
  }
  try {
    return await NotificationSchedulerModule.triggerTestNotification(type);
  } catch (err) {
    console.warn('[NotificationService] Test notification failed:', err);
    return false;
  }
}

