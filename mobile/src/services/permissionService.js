/**
 * Centralized Application Permissions Service for Spentra.
 *
 * Requests and verifies critical runtime permissions required by modern
 * payment and personal finance apps:
 * 1. SMS Permissions (READ_SMS, RECEIVE_SMS) - to detect, parse, and auto-sync
 *    bank & UPI transaction messages both at launch and in real-time background.
 * 2. Notification Permission (POST_NOTIFICATIONS) - on Android 13+ (API 33+) to
 *    deliver daily spending limits, morning motivation, and evening expense summaries.
 */

import { Linking, PermissionsAndroid, Platform } from 'react-native';

export const PERM_READ_SMS =
  PermissionsAndroid?.PERMISSIONS?.READ_SMS || 'android.permission.READ_SMS';
export const PERM_RECEIVE_SMS =
  PermissionsAndroid?.PERMISSIONS?.RECEIVE_SMS || 'android.permission.RECEIVE_SMS';
export const PERM_POST_NOTIFICATIONS =
  PermissionsAndroid?.PERMISSIONS?.POST_NOTIFICATIONS || 'android.permission.POST_NOTIFICATIONS';

/**
 * Checks whether all required app permissions are currently granted.
 * Silent check - displays no OS dialog or popup.
 *
 * @returns {Promise<{
 *   sms: boolean,
 *   notifications: boolean,
 *   allGranted: boolean,
 *   missing: string[]
 * }>}
 */
export async function checkAppPermissions() {
  if (Platform.OS !== 'android') {
    return { sms: true, notifications: true, allGranted: true, missing: [] };
  }

  try {
    const hasReadSms = await PermissionsAndroid.check(PERM_READ_SMS);
    const hasReceiveSms = await PermissionsAndroid.check(PERM_RECEIVE_SMS);
    const sms = Boolean(hasReadSms && hasReceiveSms);

    let notifications = true;
    if (Platform.Version >= 33) {
      notifications = Boolean(await PermissionsAndroid.check(PERM_POST_NOTIFICATIONS));
    }

    const missing = [];
    if (!hasReadSms) missing.push(PERM_READ_SMS);
    if (!hasReceiveSms) missing.push(PERM_RECEIVE_SMS);
    if (Platform.Version >= 33 && !notifications) {
      missing.push(PERM_POST_NOTIFICATIONS);
    }

    return {
      sms,
      notifications,
      allGranted: sms && notifications,
      missing,
    };
  } catch (err) {
    console.warn('[PermissionService] Error checking permissions:', err);
    return { sms: false, notifications: false, allGranted: false, missing: [] };
  }
}

/**
 * Requests required runtime permissions from the Android OS.
 * Triggers the native permission dialogs sequentially for SMS and notifications,
 * matching standard payment app onboarding behavior.
 *
 * @returns {Promise<{
 *   sms: boolean,
 *   notifications: boolean,
 *   allGranted: boolean
 * }>}
 */
export async function requestAppPermissions() {
  if (Platform.OS !== 'android') {
    return { sms: true, notifications: true, allGranted: true };
  }

  try {
    const status = await checkAppPermissions();
    if (status.allGranted || status.missing.length === 0) {
      return { sms: true, notifications: true, allGranted: true };
    }

    const results = await PermissionsAndroid.requestMultiple(status.missing);

    const isGranted = (perm) =>
      results[perm] === PermissionsAndroid.RESULTS.GRANTED ||
      results[perm] === true;

    // Verify current state (either from results or re-checking)
    const readSmsGranted =
      status.missing.includes(PERM_READ_SMS)
        ? isGranted(PERM_READ_SMS)
        : await PermissionsAndroid.check(PERM_READ_SMS);

    const receiveSmsGranted =
      status.missing.includes(PERM_RECEIVE_SMS)
        ? isGranted(PERM_RECEIVE_SMS)
        : await PermissionsAndroid.check(PERM_RECEIVE_SMS);

    const sms = Boolean(readSmsGranted && receiveSmsGranted);

    let notifications = true;
    if (Platform.Version >= 33) {
      notifications = status.missing.includes(PERM_POST_NOTIFICATIONS)
        ? isGranted(PERM_POST_NOTIFICATIONS)
        : await PermissionsAndroid.check(PERM_POST_NOTIFICATIONS);
    }

    return {
      sms,
      notifications,
      allGranted: sms && notifications,
    };
  } catch (err) {
    console.warn('[PermissionService] Error requesting permissions:', err);
    return { sms: false, notifications: false, allGranted: false };
  }
}

/**
 * Direct shortcut to open the application's system settings page.
 * Used when the user has permanently denied permissions or wants to manage them.
 */
export async function openAppSettings() {
  try {
    await Linking.openSettings();
  } catch (err) {
    console.warn('[PermissionService] Error opening application settings:', err);
  }
}

