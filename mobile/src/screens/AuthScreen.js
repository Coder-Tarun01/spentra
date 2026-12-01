/**
 * Authentication Screen (Sign In & Sign Up).
 *
 * Rendered whenever a user is logged out or unauthenticated.
 * Completely guards the main tabs and ensures no unauthenticated user can
 * view personal financial data, daily budget limits, or transaction history.
 */

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Eye, EyeSlash, LockKey, Sparkle } from 'phosphor-react-native';

import BrandMark from '../components/BrandMark';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import { useSpentra } from '../context/SpentraContext';
import { useStyles, useTheme } from '../theme';

export default function AuthScreen() {
  const { login, loginWithCredentials, registerWithCredentials } = useSpentra();
  const { colors, radius, spacing, text } = useTheme();
  const styles = useStyles(createStyles);

  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);

  const handleSubmit = useCallback(async () => {
    setAuthError(null);
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();
    const cleanName = name.trim();

    if (!cleanEmail || !cleanPassword) {
      setAuthError('Please fill in both email and password.');
      return;
    }

    if (authTab === 'register' && !cleanName) {
      setAuthError('Please enter your full name.');
      return;
    }

    setLoading(true);
    try {
      if (authTab === 'login') {
        await loginWithCredentials({ email: cleanEmail, password: cleanPassword });
      } else {
        await registerWithCredentials({
          name: cleanName,
          email: cleanEmail,
          password: cleanPassword,
          monthly_salary: 30000,
        });
      }
    } catch (err) {
      setAuthError(err?.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  }, [authTab, email, password, name, loginWithCredentials, registerWithCredentials]);

  const handleDemoSignIn = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      await login();
    } catch (err) {
      setAuthError(err?.message || 'Demo sign in failed.');
    } finally {
      setLoading(false);
    }
  }, [login]);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <BrandMark size={72} borderRadius={24} backgroundColor={colors.blue50} />
          <Text style={styles.brandTitle}>Spentra</Text>
          <Text style={styles.brandTagline}>Personal finance, beautifully split</Text>
        </View>

        <View style={styles.card}>
          <Text style={[text.screenTitle, styles.authHeading]}>
            {authTab === 'login' ? 'Welcome Back' : 'Create an Account'}
          </Text>
          <Text style={[text.bodyMuted, styles.authSubtitle]}>
            {authTab === 'login'
              ? 'Sign in to access your daily budget and transaction history'
              : 'Sign up to automatically track bank payments and UPI expenses'}
          </Text>

          {/* Segmented Tab Switcher */}
          <View style={styles.tabSwitcher}>
            <Pressable
              onPress={() => {
                setAuthTab('login');
                setAuthError(null);
              }}
              style={[
                styles.tabButton,
                authTab === 'login' && styles.tabButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  authTab === 'login' && styles.tabTextActive,
                ]}
              >
                Sign In
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setAuthTab('register');
                setAuthError(null);
              }}
              style={[
                styles.tabButton,
                authTab === 'register' && styles.tabButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  authTab === 'register' && styles.tabTextActive,
                ]}
              >
                Create Account
              </Text>
            </Pressable>
          </View>

          {authError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{authError}</Text>
            </View>
          ) : null}

          {/* Form Fields */}
          <View style={styles.form}>
            {authTab === 'register' ? (
              <View style={styles.inputWrap}>
                <TextInput
                  value={name}
                  onChangeText={(val) => {
                    setName(val);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="Full Name (e.g. Tarun Sai)"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="words"
                  style={styles.input}
                />
              </View>
            ) : null}

            <View style={styles.inputWrap}>
              <TextInput
                value={email}
                onChangeText={(val) => {
                  setEmail(val);
                  if (authError) setAuthError(null);
                }}
                placeholder="Email address"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
              />
            </View>

            <View style={styles.passwordWrap}>
              <TextInput
                value={password}
                onChangeText={(val) => {
                  setPassword(val);
                  if (authError) setAuthError(null);
                }}
                placeholder="Password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.passwordInput}
                onSubmitEditing={handleSubmit}
              />
              <Pressable
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={8}
                style={styles.eyeButton}
              >
                {showPassword ? (
                  <EyeSlash size={18} color={colors.textSecondary} weight="regular" />
                ) : (
                  <Eye size={18} color={colors.textSecondary} weight="regular" />
                )}
              </Pressable>
            </View>

            {authTab === 'login' ? (
              <Pressable
                onPress={() => setShowForgotPasswordModal(true)}
                hitSlop={8}
                style={styles.forgotPassword}
              >
                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={handleSubmit}
              disabled={loading}
              style={({ pressed }) => [
                styles.submitButton,
                loading && { opacity: 0.7 },
                pressed && { opacity: 0.88 },
              ]}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>
                  {authTab === 'login' ? 'Sign In to Spentra' : 'Create My Account'}
                </Text>
              )}
            </Pressable>
          </View>

          {/* Quick Demo Login */}
          <Pressable
            onPress={handleDemoSignIn}
            disabled={loading}
            hitSlop={8}
            style={({ pressed }) => [
              styles.demoButton,
              pressed && { opacity: 0.75 },
            ]}
          >
            <Sparkle size={14} color={colors.blue600} weight="fill" />
            <Text style={styles.demoButtonText}>Quick Demo Access</Text>
          </Pressable>
        </View>
      </ScrollView>

      <ForgotPasswordModal
        visible={showForgotPasswordModal}
        initialEmail={email}
        onClose={() => setShowForgotPasswordModal(false)}
      />
    </KeyboardAvoidingView>
  );
}

const createStyles = ({ colors, radius, spacing, text }) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.xxl,
    },
    header: {
      alignItems: 'center',
      marginBottom: spacing.xl,
    },
    brandTitle: {
      marginTop: spacing.md,
      fontFamily: text.screenTitle.fontFamily,
      fontSize: 26,
      letterSpacing: -0.5,
      color: colors.textPrimary,
    },
    brandTagline: {
      marginTop: 2,
      fontSize: 13,
      color: colors.textSecondary,
    },
    card: {
      width: '100%',
      maxWidth: 380,
      backgroundColor: colors.card,
      borderRadius: radius.xxl,
      padding: spacing.xl,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.05,
      shadowRadius: 16,
      elevation: 3,
      alignItems: 'center',
    },
    authHeading: {
      fontSize: 20,
      textAlign: 'center',
      color: colors.textPrimary,
    },
    authSubtitle: {
      textAlign: 'center',
      fontSize: 12,
      lineHeight: 17,
      marginTop: spacing.xs,
      color: colors.textSecondary,
    },
    tabSwitcher: {
      flexDirection: 'row',
      backgroundColor: colors.slate100,
      borderRadius: radius.pill,
      padding: 3,
      marginTop: spacing.lg,
      width: '100%',
    },
    tabButton: {
      flex: 1,
      paddingVertical: spacing.sm,
      alignItems: 'center',
      borderRadius: radius.pill,
    },
    tabButtonActive: {
      backgroundColor: colors.card,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
    },
    tabText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    tabTextActive: {
      color: colors.blue600,
    },
    errorBanner: {
      backgroundColor: colors.rose100,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.md,
      marginTop: spacing.md,
      width: '100%',
    },
    errorBannerText: {
      fontSize: 12,
      color: colors.rose600,
      textAlign: 'center',
      fontWeight: '500',
    },
    form: {
      width: '100%',
      marginTop: spacing.md,
      gap: spacing.md,
    },
    inputWrap: {
      width: '100%',
    },
    input: {
      height: 48,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.slate50,
      paddingHorizontal: spacing.lg,
      fontSize: 14,
      color: colors.textPrimary,
    },
    passwordWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 48,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.slate50,
      paddingHorizontal: spacing.lg,
    },
    passwordInput: {
      flex: 1,
      height: '100%',
      fontSize: 14,
      color: colors.textPrimary,
    },
    eyeButton: {
      padding: spacing.xs,
    },
    forgotPassword: {
      alignSelf: 'flex-end',
      paddingVertical: 2,
      marginTop: -spacing.xs,
    },
    forgotPasswordText: {
      fontSize: 12,
      color: colors.blue600,
      fontWeight: '600',
    },
    submitButton: {
      height: 48,
      borderRadius: radius.lg,
      backgroundColor: colors.blue600,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: spacing.xs,
    },
    submitButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    demoButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: spacing.lg,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      backgroundColor: colors.blue50,
    },
    demoButtonText: {
      fontSize: 12,
      color: colors.blue600,
      fontWeight: '600',
    },
  });

