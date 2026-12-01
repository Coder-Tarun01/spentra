/**
 * Forgot Password Modal for Spentra.
 *
 * Implements a full 2-step password reset workflow:
 * Step 1: User enters their email address and requests a 6-digit OTP code.
 * Step 2: User verifies the 6-digit OTP code and creates a new password.
 */

import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  CheckCircle,
  Eye,
  EyeSlash,
  Key,
  LockKey,
  ShieldCheck,
  X,
} from 'phosphor-react-native';

import { useSpentra } from '../context/SpentraContext';
import { useStyles, useTheme } from '../theme';

export default function ForgotPasswordModal({
  visible,
  initialEmail = '',
  onClose,
  onResetComplete,
}) {
  const { requestForgotPasswordOtp, resetUserPassword } = useSpentra();
  const { colors, isDark, radius, spacing } = useTheme();
  const styles = useStyles(createStyles);

  const [step, setStep] = useState(1); // 1 = enter email, 2 = enter OTP & new password
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const resetState = () => {
    setStep(1);
    setOtp('');
    setGeneratedOtp(null);
    setNewPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setErrorMessage(null);
    setLoading(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  // Step 1: Request OTP
  const handleRequestOtp = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your account email address.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await requestForgotPasswordOtp(trimmedEmail);
      if (res.otp) {
        setGeneratedOtp(res.otp);
        // Pre-fill OTP for immediate testing convenience
        setOtp(res.otp);
      }
      setStep(2);
    } catch (err) {
      setErrorMessage(err?.message || 'Could not find an account with that email.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP & Reset Password
  const handleResetPassword = async () => {
    if (!otp.trim()) {
      setErrorMessage('Please enter the 6-digit verification code.');
      return;
    }
    if (!newPassword.trim()) {
      setErrorMessage('Please enter a new password.');
      return;
    }
    if (newPassword.length < 4) {
      setErrorMessage('Password must be at least 4 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    try {
      await resetUserPassword({
        email: email.trim(),
        otp: otp.trim(),
        new_password: newPassword.trim(),
      });
      Alert.alert(
        'Password Reset Successfully',
        'Your password has been updated. You can now log in with your new password.',
      );
      if (onResetComplete) {
        onResetComplete({ email: email.trim() });
      }
      handleClose();
    } catch (err) {
      setErrorMessage(err?.message || 'Failed to reset password. Please check the OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.iconCircle}>
                <Key size={18} color={colors.blue600} weight="fill" />
              </View>
              <Text style={styles.title}>
                {step === 1 ? 'Forgot Password' : 'Reset Password'}
              </Text>
            </View>
            <Pressable onPress={handleClose} style={styles.closeBtn}>
              <X size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          <Text style={styles.subtitle}>
            {step === 1
              ? 'Enter your Spentra account email to receive a 6-digit reset code.'
              : `Enter the 6-digit verification code sent to ${email}.`}
          </Text>

          {/* OTP Preview Banner */}
          {generatedOtp && step === 2 ? (
            <View style={styles.otpBanner}>
              <ShieldCheck size={16} color={colors.emerald600} weight="fill" />
              <Text style={styles.otpBannerText}>
                Verification Code: <Text style={styles.otpCode}>{generatedOtp}</Text>
              </Text>
            </View>
          ) : null}

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Form */}
          {step === 1 ? (
            <View style={styles.form}>
              <Text style={styles.fieldLabel}>Account Email</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="name@example.com"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoFocus
                  style={styles.input}
                />
              </View>

              <Pressable
                onPress={handleRequestOtp}
                disabled={loading}
                style={({ pressed }) => [
                  styles.submitBtn,
                  loading && { opacity: 0.7 },
                  pressed && { opacity: 0.85 },
                ]}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitBtnText}>Send Verification Code</Text>
                )}
              </Pressable>
            </View>
          ) : (
            <View style={styles.form}>
              {/* OTP Input */}
              <Text style={styles.fieldLabel}>6-Digit Verification Code</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  value={otp}
                  onChangeText={(v) => {
                    setOtp(v);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="e.g. 123456"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  maxLength={6}
                  style={styles.input}
                />
              </View>

              {/* New Password */}
              <Text style={styles.fieldLabel}>New Password</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  value={newPassword}
                  onChangeText={(v) => {
                    setNewPassword(v);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Minimum 4 characters"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  style={styles.input}
                />
                <Pressable
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeBtn}
                >
                  {showPassword ? (
                    <EyeSlash size={16} color={colors.textSecondary} />
                  ) : (
                    <Eye size={16} color={colors.textSecondary} />
                  )}
                </Pressable>
              </View>

              {/* Confirm Password */}
              <Text style={styles.fieldLabel}>Confirm New Password</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  value={confirmPassword}
                  onChangeText={(v) => {
                    setConfirmPassword(v);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Re-enter new password"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>

              <Pressable
                onPress={handleResetPassword}
                disabled={loading}
                style={({ pressed }) => [
                  styles.submitBtn,
                  loading && { opacity: 0.7 },
                  pressed && { opacity: 0.85 },
                ]}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitBtnText}>Reset Password</Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => setStep(1)}
                style={styles.changeEmailBtn}
              >
                <Text style={styles.changeEmailText}>← Change Email</Text>
              </Pressable>
            </View>
          )}

          <Pressable onPress={handleClose} style={styles.cancelBtn}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = ({ colors, isDark, radius, spacing }) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.65)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing.lg,
    },
    modalCard: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: isDark ? '#131B2E' : '#FFFFFF',
      borderRadius: radius.xl,
      padding: spacing.xl,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.3,
      shadowRadius: 24,
      elevation: 10,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    iconCircle: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: isDark ? 'rgba(37, 99, 235, 0.2)' : '#EFF6FF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    closeBtn: {
      padding: spacing.xs,
    },
    subtitle: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: spacing.xs,
      lineHeight: 16,
    },
    otpBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ECFDF5',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.md,
      marginTop: spacing.sm,
    },
    otpBannerText: {
      fontSize: 12,
      color: colors.emerald600,
      fontWeight: '500',
    },
    otpCode: {
      fontWeight: '700',
      letterSpacing: 2,
    },
    errorBox: {
      backgroundColor: colors.rose100,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.md,
      marginTop: spacing.sm,
    },
    errorText: {
      fontSize: 12,
      color: colors.rose600,
    },
    form: {
      marginTop: spacing.md,
      gap: spacing.xs,
    },
    fieldLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textSecondary,
      marginTop: spacing.xs,
    },
    inputWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F8FAFC',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#CBD5E1',
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      height: 42,
    },
    input: {
      flex: 1,
      height: '100%',
      fontSize: 13,
      color: colors.textPrimary,
    },
    eyeBtn: {
      padding: spacing.xs,
    },
    submitBtn: {
      height: 44,
      borderRadius: radius.md,
      backgroundColor: colors.blue600,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: spacing.md,
    },
    submitBtnText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '600',
    },
    changeEmailBtn: {
      alignItems: 'center',
      paddingVertical: spacing.xs,
      marginTop: spacing.xs,
    },
    changeEmailText: {
      fontSize: 12,
      color: colors.blue600,
      fontWeight: '500',
    },
    cancelBtn: {
      alignItems: 'center',
      paddingVertical: spacing.sm,
      marginTop: spacing.xs,
    },
    cancelBtnText: {
      fontSize: 13,
      color: colors.textSecondary,
    },
  });

