/**
 * Biometric Guard Component and Context for Spentra.
 *
 * Provides application-wide biometric security:
 * 1. Automatically locks app on cold boot if biometrics are enabled.
 * 2. Automatically locks app when returning from background / task switcher.
 * 3. Renders the sleek `BiometricLockScreen` over children until authenticated.
 * 4. Exposes `useBiometrics()` context for ProfileScreen to securely enable/disable.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';

import BiometricLockScreen from './BiometricLockScreen';
import { useSpentra } from '../context/SpentraContext';
import {
  authenticateWithBiometrics,
  checkBiometricSupport,
  getStoredBiometricEnabled,
  setStoredBiometricEnabled,
} from '../services/biometricService';

const BiometricContext = createContext(null);

export function useBiometrics() {
  const ctx = useContext(BiometricContext);
  if (!ctx) {
    throw new Error('useBiometrics must be used within a BiometricGuard');
  }
  return ctx;
}

export default function BiometricGuard({ children }) {
  const { user, settings, saveSettings, logout, verifyUserPassword, loggedOut } = useSpentra();

  const [supportInfo, setSupportInfo] = useState({
    available: false,
    hasHardware: false,
    isEnrolled: false,
    typeLabel: 'Biometrics',
  });
  const [isEnabled, setIsEnabled] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [ready, setReady] = useState(false);

  const appStateRef = useRef(AppState.currentState);
  const isLockedRef = useRef(isLocked);
  isLockedRef.current = isLocked;

  const isEnabledRef = useRef(isEnabled);
  isEnabledRef.current = isEnabled;

  // Check hardware capability and load stored lock setting on mount
  useEffect(() => {
    let active = true;
    async function init() {
      const [info, storedEnabled] = await Promise.all([
        checkBiometricSupport(),
        getStoredBiometricEnabled(),
      ]);

      if (!active) return;
      setSupportInfo(info);

      const effectiveEnabled = Boolean(storedEnabled || settings?.biometric_lock_enabled);
      setIsEnabled(effectiveEnabled);

      // If enabled, boot locked
      if (effectiveEnabled) {
        setIsLocked(true);
      }
      setReady(true);
    }

    init();
    return () => {
      active = false;
    };
  }, []);

  // Sync when backend settings update
  useEffect(() => {
    if (settings?.biometric_lock_enabled !== undefined) {
      const serverEnabled = Boolean(settings.biometric_lock_enabled);
      setIsEnabled(serverEnabled);
      setStoredBiometricEnabled(serverEnabled);
    }
  }, [settings?.biometric_lock_enabled]);

  // Handle app lifecycle: lock when returning from background
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      const prev = appStateRef.current;
      appStateRef.current = nextAppState;

      if (
        (prev === 'background' || prev === 'inactive') &&
        nextAppState === 'active'
      ) {
        if (isEnabledRef.current) {
          setIsLocked(true);
        }
      }
    });

    return () => subscription.remove();
  }, []);

  const handleUnlock = useCallback(async () => {
    const res = await authenticateWithBiometrics({
      promptMessage: 'Unlock Spentra',
    });
    if (res.success) {
      setIsLocked(false);
    }
    return res;
  }, []);

  const lockNow = useCallback(() => {
    if (isEnabledRef.current) {
      setIsLocked(true);
    }
  }, []);

  /**
   * Securely toggle biometric lock: requires authentication before changing state!
   */
  const toggleBiometricSecurity = useCallback(
    async (targetEnabled) => {
      // If hardware isn't available, warn user
      if (targetEnabled && !supportInfo.available) {
        return {
          success: false,
          error:
            'Biometric hardware or screen lock is not set up on this device. Please register a fingerprint or screen lock in Android Settings first.',
        };
      }

      // Verify fingerprint/PIN before modifying lock status
      const prompt = targetEnabled
        ? 'Confirm your fingerprint or PIN to enable Spentra App Lock'
        : 'Verify identity to disable Spentra App Lock';

      const verify = await authenticateWithBiometrics({ promptMessage: prompt });
      if (!verify.success) {
        return {
          success: false,
          error: verify.error || 'Authentication required to change security settings.',
        };
      }

      setIsEnabled(targetEnabled);
      await setStoredBiometricEnabled(targetEnabled);

      if (saveSettings) {
        await saveSettings({ biometric_lock_enabled: targetEnabled });
      }

      return { success: true };
    },
    [supportInfo, saveSettings],
  );

  const handlePasswordUnlock = useCallback(
    async (password) => {
      if (!verifyUserPassword) {
        return { success: false, error: 'Verification service unavailable.' };
      }
      const valid = await verifyUserPassword(password);
      if (valid) {
        setIsLocked(false);
        return { success: true };
      }
      return { success: false, error: 'Incorrect password. Please try again.' };
    },
    [verifyUserPassword],
  );

  const contextValue = useMemo(
    () => ({
      isEnabled,
      isLocked,
      supportInfo,
      lockNow,
      unlock: handleUnlock,
      toggleBiometricSecurity,
    }),
    [isEnabled, isLocked, supportInfo, lockNow, handleUnlock, toggleBiometricSecurity],
  );

  return (
    <BiometricContext.Provider value={contextValue}>
      {children}
      {ready && isEnabled && isLocked && !loggedOut && Boolean(user) ? (
        <BiometricLockScreen
          onUnlock={handleUnlock}
          onPasswordUnlock={handlePasswordUnlock}
          onLogout={logout}
          userEmail={user?.email}
          biometricType={supportInfo.typeLabel}
        />
      ) : null}
    </BiometricContext.Provider>
  );
}
