/**
 * Biometric authentication service for Spentra.
 *
 * Provides hardware detection, enrollment status, biometric type labels,
 * local persistence of biometric lock preference, and native BiometricPrompt
 * authentication with device PIN/pattern fallback.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';

const BIOMETRIC_ENABLED_KEY = '@spentra_biometric_enabled';

/**
 * Check whether the device supports biometric hardware and has enrolled credentials.
 */
export async function checkBiometricSupport() {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

    let typeLabel = 'Biometrics';
    if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      typeLabel = 'Face Unlock';
    } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      typeLabel = 'Fingerprint';
    } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.IRIS)) {
      typeLabel = 'Iris';
    }

    return {
      available: hasHardware && isEnrolled,
      hasHardware,
      isEnrolled,
      supportedTypes,
      typeLabel,
    };
  } catch (err) {
    console.warn('[Biometrics] Error checking support:', err);
    return {
      available: false,
      hasHardware: false,
      isEnrolled: false,
      supportedTypes: [],
      typeLabel: 'Biometrics',
    };
  }
}

/**
 * Get locally cached biometric lock preference.
 */
export async function getStoredBiometricEnabled() {
  try {
    const value = await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY);
    return value === 'true';
  } catch (err) {
    return false;
  }
}

/**
 * Store biometric lock preference in persistent local storage.
 */
export async function setStoredBiometricEnabled(enabled) {
  try {
    await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch (err) {
    console.warn('[Biometrics] Failed to persist biometric state:', err);
  }
}

/**
 * Trigger the native biometric / device lock authentication dialog.
 * Supports fingerprint, facial recognition, and device PIN / pattern fallback.
 */
export async function authenticateWithBiometrics(options = {}) {
  try {
    const {
      promptMessage = 'Unlock Spentra',
      subTitle = 'Verify your identity to access payment & transaction history',
      fallbackLabel = 'Use Device PIN / Pattern',
      cancelLabel = 'Cancel',
      disableDeviceFallback = false,
    } = options;

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel,
      fallbackLabel,
      disableDeviceFallback,
    });

    if (result.success) {
      return { success: true, error: null };
    }

    return {
      success: false,
      error: result.error || 'Authentication cancelled or failed',
      warning: result.warning,
    };
  } catch (err) {
    console.warn('[Biometrics] Authentication error:', err);
    return { success: false, error: err?.message || 'Authentication error' };
  }
}
