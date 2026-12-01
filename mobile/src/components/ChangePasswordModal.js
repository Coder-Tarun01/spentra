/**
 * Change Password Modal for Spentra.
 *
 * Allows logged-in users to update their account password with validation:
 * current password check, minimum length, and matching password confirmation.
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
import { Eye, EyeSlash, LockKey, X } from 'phosphor-react-native';

import { useSpentra } from '../context/SpentraContext';
import { useStyles, useTheme } from '../theme';

export default function ChangePasswordModal({ visible, onClose }) {
  const { changeUserPassword } = useSpentra();
  const { colors, isDark, radius, spacing, text } = useTheme();
  const styles = useStyles(createStyles);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const resetForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrent(false);
    setShowNew(false);
    setErrorMessage(null);
    setLoading(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (!newPassword.trim()) {
      setErrorMessage('New password cannot be empty.');
      return;
    }
    if (newPassword.length < 4) {
      setErrorMessage('New password must be at least 4 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('New passwords do not match. Please verify.');
      return;
    }
    if (currentPassword.trim() && newPassword.trim() === currentPassword.trim()) {
      setErrorMessage('New password must be different from your current password.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    try {
      await changeUserPassword({
        current_password: currentPassword.trim() || undefined,
        new_password: newPassword.trim(),
      });
      Alert.alert('Success', 'Your password has been changed successfully!');
      handleClose();
    } catch (err) {
      setErrorMessage(err?.message || 'Failed to update password.');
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
                <LockKey size={18} color={colors.blue600} weight="fill" />
              </View>
              <Text style={styles.title}>Change Password</Text>
            </View>
            <Pressable onPress={handleClose} style={styles.closeBtn}>
              <X size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          <Text style={styles.subtitle}>
            Enter your current password and choose a new secure password.
          </Text>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Form */}
          <View style={styles.form}>
            {/* Current Password */}
            <Text style={styles.fieldLabel}>Current Password</Text>
            <View style={styles.inputWrap}>
              <TextInput
                value={currentPassword}
                onChangeText={(v) => {
                  setCurrentPassword(v);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="Enter current password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showCurrent}
                autoCapitalize="none"
                style={styles.input}
              />
              <Pressable
                onPress={() => setShowCurrent(!showCurrent)}
                style={styles.eyeBtn}
              >
                {showCurrent ? (
                  <EyeSlash size={16} color={colors.textSecondary} />
                ) : (
                  <Eye size={16} color={colors.textSecondary} />
                )}
              </Pressable>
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
                secureTextEntry={!showNew}
                autoCapitalize="none"
                style={styles.input}
              />
              <Pressable
                onPress={() => setShowNew(!showNew)}
                style={styles.eyeBtn}
              >
                {showNew ? (
                  <EyeSlash size={16} color={colors.textSecondary} />
                ) : (
                  <Eye size={16} color={colors.textSecondary} />
                )}
              </Pressable>
            </View>

            {/* Confirm New Password */}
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
                secureTextEntry={!showNew}
                autoCapitalize="none"
                style={styles.input}
              />
            </View>

            {/* Submit */}
            <Pressable
              onPress={handleSubmit}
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
                <Text style={styles.submitBtnText}>Update Password</Text>
              )}
            </Pressable>

            <Pressable onPress={handleClose} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
          </View>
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
    errorBox: {
      backgroundColor: colors.rose100,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.md,
      marginTop: spacing.md,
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

