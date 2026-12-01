/**
 * Biometric Lock Screen for Spentra.
 *
 * Modeled after premium payment apps (PhonePe, Google Pay, Paytm, CRED).
 * Displayed when the app is locked by the biometric security guard.
 * Features auto-prompt on mount, biometric button with glow effect,
 * device PIN fallback, and full Email & Password fallback authentication.
 */

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Eye,
  EyeSlash,
  Fingerprint,
  Key,
  LockKey,
  ShieldCheck,
  SignOut,
  User,
} from 'phosphor-react-native';

import BrandMark from './BrandMark';
import ForgotPasswordModal from './ForgotPasswordModal';
import { useStyles, useTheme } from '../theme';

export default function BiometricLockScreen({
  onUnlock,
  onPasswordUnlock,
  onLogout,
  userEmail = '',
  biometricType = 'Biometrics',
}) {
  const { colors, isDark, radius, spacing } = useTheme();
  const styles = useStyles(createStyles);

  const [authenticating, setAuthenticating] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [pulseAnim] = useState(() => new Animated.Value(1));

  // Password fallback mode
  const [showPasswordFallback, setShowPasswordFallback] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [submittingPassword, setSubmittingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState(null);
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Gentle breathing animation on the lock ring
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1600,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1600,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  const triggerAuth = async () => {
    if (authenticating) return;
    setAuthenticating(true);
    setAuthError(null);
    try {
      const result = await onUnlock();
      if (!result?.success) {
        if (result?.error && !result.error.toLowerCase().includes('cancel')) {
          setAuthError('Biometric verification failed. Use your password to unlock.');
          // Auto-suggest password entry when biometrics fail
          setShowPasswordFallback(true);
        }
      }
    } catch (err) {
      setAuthError('Biometric error. Please enter your account password.');
      setShowPasswordFallback(true);
    } finally {
      setAuthenticating(false);
    }
  };

  const handlePasswordSubmit = async () => {
    if (!passwordInput.trim() || submittingPassword) return;
    setSubmittingPassword(true);
    setPasswordError(null);
    try {
      const result = await onPasswordUnlock(passwordInput.trim());
      if (!result?.success) {
        setPasswordError(result?.error || 'Incorrect password. Please try again.');
      }
    } catch (err) {
      setPasswordError(err?.message || 'Password verification failed.');
    } finally {
      setSubmittingPassword(false);
    }
  };

  // Automatically prompt on screen appearance
  useEffect(() => {
    const timer = setTimeout(() => {
      triggerAuth();
    }, 350);
    return () => clearTimeout(timer);
  }, []);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      {/* Top Branding */}
      <View style={styles.brandContainer}>
        <Animated.View style={[styles.logoGlow, { transform: [{ scale: pulseAnim }] }]} />
        <BrandMark size={68} borderRadius={20} />
        <Text style={styles.appName}>Spentra</Text>
        <View style={styles.badge}>
          <ShieldCheck size={14} color={colors.emerald500} weight="fill" />
          <Text style={styles.badgeText}>Secured Payment Hub</Text>
        </View>
      </View>

      {/* Central Action Area: Password Fallback vs Biometric */}
      {showPasswordFallback ? (
        <View style={styles.passwordCard}>
          <View style={styles.passwordHeader}>
            <LockKey size={22} color={colors.blue500} weight="fill" />
            <Text style={styles.passwordTitle}>Unlock with Password</Text>
          </View>

          {userEmail ? (
            <View style={styles.accountBadge}>
              <User size={13} color={colors.textSecondary} weight="regular" />
              <Text style={styles.accountEmail} numberOfLines={1}>
                {userEmail}
              </Text>
            </View>
          ) : null}

          <View style={styles.passwordInputWrap}>
            <TextInput
              value={passwordInput}
              onChangeText={(text) => {
                setPasswordInput(text);
                if (passwordError) setPasswordError(null);
              }}
              placeholder="Enter account password"
              placeholderTextColor={colors.textMuted}
              secureTextEntry={!showPasswordText}
              autoCapitalize="none"
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handlePasswordSubmit}
              style={styles.passwordInput}
            />
            <Pressable
              onPress={() => setShowPasswordText(!showPasswordText)}
              style={styles.eyeButton}
            >
              {showPasswordText ? (
                <EyeSlash size={18} color={colors.textSecondary} weight="regular" />
              ) : (
                <Eye size={18} color={colors.textSecondary} weight="regular" />
              )}
            </Pressable>
          </View>

          {passwordError ? (
            <Text style={styles.passwordErrorText}>{passwordError}</Text>
          ) : null}

          <Pressable
            onPress={handlePasswordSubmit}
            disabled={submittingPassword || !passwordInput.trim()}
            style={({ pressed }) => [
              styles.submitPasswordButton,
              (!passwordInput.trim() || submittingPassword) && { opacity: 0.6 },
              pressed && { opacity: 0.85 },
            ]}
          >
            {submittingPassword ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.submitPasswordText}>Unlock Spentra</Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => setShowForgotModal(true)}
            style={styles.forgotPasswordButton}
          >
            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setShowPasswordFallback(false);
              setPasswordError(null);
            }}
            style={styles.backToBiometricButton}
          >
            <Fingerprint size={16} color={colors.blue500} weight="regular" />
            <Text style={styles.backToBiometricText}>
              Use {biometricType} Instead
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.centerArea}>
          <Pressable
            onPress={triggerAuth}
            disabled={authenticating}
            style={({ pressed }) => [
              styles.biometricButton,
              pressed && styles.biometricButtonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Unlock with ${biometricType}`}
          >
            {authenticating ? (
              <ActivityIndicator size="large" color={colors.blue500} />
            ) : (
              <Fingerprint size={54} color={colors.blue500} weight="light" />
            )}
          </Pressable>

          <Text style={styles.unlockPrompt}>
            Tap to unlock with {biometricType}
          </Text>

          {authError ? (
            <Text style={styles.errorText}>{authError}</Text>
          ) : (
            <Text style={styles.subPrompt}>
              Your financial data is protected by biometrics
            </Text>
          )}

          <View style={styles.fallbackActions}>
            <Pressable
              onPress={() => setShowPasswordFallback(true)}
              style={({ pressed }) => [
                styles.actionPillButton,
                pressed && { opacity: 0.75 },
              ]}
            >
              <LockKey size={15} color={colors.blue500} weight="bold" />
              <Text style={[styles.actionPillText, { color: colors.blue500 }]}>
                Use Email Password
              </Text>
            </Pressable>

            <Pressable
              onPress={triggerAuth}
              style={({ pressed }) => [
                styles.actionPillButton,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Key size={15} color={colors.textSecondary} weight="regular" />
              <Text style={styles.actionPillText}>Use Device PIN</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Bottom Switch / Logout */}
      {onLogout ? (
        <View style={styles.bottomArea}>
          <Pressable
            onPress={onLogout}
            style={({ pressed }) => [
              styles.logoutButton,
              pressed && { opacity: 0.7 },
            ]}
          >
            <SignOut size={16} color={colors.rose500} weight="regular" />
            <Text style={styles.logoutText}>Switch Account / Log Out</Text>
          </Pressable>
        </View>
      ) : null}
      <ForgotPasswordModal
        visible={showForgotModal}
        initialEmail={userEmail}
        onClose={() => setShowForgotModal(false)}
      />
    </KeyboardAvoidingView>
  );
}

const createStyles = ({ colors, isDark, radius, spacing, text }) =>
  StyleSheet.create({
    container: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: isDark ? '#0B0F19' : '#F8FAFC',
      zIndex: 9999,
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: spacing['2xl'],
      paddingHorizontal: spacing.lg,
    },
    brandContainer: {
      alignItems: 'center',
      marginTop: spacing.xl,
    },
    logoGlow: {
      position: 'absolute',
      width: 90,
      height: 90,
      borderRadius: 45,
      backgroundColor: 'rgba(37, 99, 235, 0.15)',
      top: -12,
    },
    appName: {
      fontSize: 22,
      fontWeight: '700',
      color: colors.textPrimary,
      letterSpacing: -0.5,
      marginTop: spacing.sm,
    },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ECFDF5',
      paddingHorizontal: spacing.md,
      paddingVertical: 4,
      borderRadius: radius.pill,
      marginTop: spacing.xs,
    },
    badgeText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.emerald600,
    },
    centerArea: {
      alignItems: 'center',
      width: '100%',
    },
    biometricButton: {
      width: 104,
      height: 104,
      borderRadius: 52,
      backgroundColor: isDark ? 'rgba(37, 99, 235, 0.12)' : '#EFF6FF',
      borderWidth: 2,
      borderColor: isDark ? 'rgba(59, 130, 246, 0.35)' : '#BFDBFE',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: colors.blue600,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.25,
      shadowRadius: 16,
      elevation: 6,
    },
    biometricButtonPressed: {
      transform: [{ scale: 0.96 }],
      opacity: 0.85,
    },
    unlockPrompt: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.textPrimary,
      marginTop: spacing.lg,
      textAlign: 'center',
    },
    subPrompt: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: spacing.xs,
      textAlign: 'center',
      maxWidth: 260,
    },
    errorText: {
      fontSize: 13,
      color: colors.rose500,
      fontWeight: '500',
      marginTop: spacing.xs,
      textAlign: 'center',
      maxWidth: 280,
    },
    fallbackActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginTop: spacing.xl,
    },
    actionPillButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#E2E8F0',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.pill,
    },
    actionPillText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    passwordCard: {
      width: '100%',
      maxWidth: 340,
      backgroundColor: isDark ? '#131B2E' : '#FFFFFF',
      borderRadius: radius.xl,
      padding: spacing.xl,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.15,
      shadowRadius: 20,
      elevation: 8,
      alignItems: 'center',
    },
    passwordHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      marginBottom: spacing.xs,
    },
    passwordTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    accountBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#F1F5F9',
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
      borderRadius: radius.sm,
      marginVertical: spacing.sm,
    },
    accountEmail: {
      fontSize: 12,
      color: colors.textSecondary,
      fontWeight: '500',
    },
    passwordInputWrap: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F8FAFC',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#CBD5E1',
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      marginTop: spacing.sm,
    },
    passwordInput: {
      flex: 1,
      height: 44,
      color: colors.textPrimary,
      fontSize: 14,
    },
    eyeButton: {
      padding: spacing.xs,
    },
    passwordErrorText: {
      fontSize: 12,
      color: colors.rose500,
      marginTop: spacing.xs,
      textAlign: 'center',
    },
    submitPasswordButton: {
      width: '100%',
      height: 44,
      borderRadius: radius.md,
      backgroundColor: colors.blue600,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: spacing.md,
    },
    submitPasswordText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '600',
    },
    forgotPasswordButton: {
      paddingVertical: spacing.xs,
      marginTop: spacing.sm,
      alignItems: 'center',
    },
    forgotPasswordText: {
      fontSize: 12,
      color: colors.blue500,
      fontWeight: '600',
    },
    backToBiometricButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: spacing.xs,
      padding: spacing.xs,
    },
    backToBiometricText: {
      color: colors.blue500,
      fontSize: 13,
      fontWeight: '600',
    },
    bottomArea: {
      alignItems: 'center',
      marginBottom: spacing.xs,
    },
    logoutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      padding: spacing.sm,
    },
    logoutText: {
      fontSize: 13,
      color: colors.rose500,
      fontWeight: '600',
    },
  });
