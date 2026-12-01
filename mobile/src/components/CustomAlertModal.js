/**
 * Custom Alert Modal for Spentra.
 *
 * Provides a modern, beautifully styled popup replacing the plain native
 * Android/iOS alert dialogs. Adapts seamlessly to Dark & Light themes, with
 * animated transitions, context-aware iconography, and rich styling.
 */

import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Bell,
  CheckCircle,
  Info,
  SignOut,
  Trash,
  WarningCircle,
  X,
} from 'phosphor-react-native';

import { useStyles, useTheme } from '../theme';

/**
 * Deduce semantic alert category from title/message content or button styles.
 */
function resolveType(config) {
  if (config?.type) {
    return config.type;
  }
  const combined = `${config?.title || ''} ${config?.message || ''}`.toLowerCase();
  const hasDestructiveBtn = config?.buttons?.some((b) => b.style === 'destructive');

  if (hasDestructiveBtn || /delete|remove|erase|clear/i.test(combined)) {
    return 'danger';
  }
  if (/log out|sign out/i.test(combined)) {
    return 'logout';
  }
  if (/success|saved|updated|changed successfully|exported/i.test(combined)) {
    return 'success';
  }
  if (/failed|error|unable|could not/i.test(combined)) {
    return 'danger';
  }
  if (/missing|warning|caution|invalid|add a|add an/i.test(combined)) {
    return 'warning';
  }
  if (/daily alert|notification|reminder|preview/i.test(combined)) {
    return 'notification';
  }
  return 'info';
}

function getIconDetails(type, isDark, colors) {
  switch (type) {
    case 'danger':
      return {
        IconComponent: Trash,
        bgColor: colors.rose100,
        iconColor: colors.rose600,
        borderColor: isDark ? 'rgba(251, 113, 133, 0.3)' : 'rgba(225, 29, 72, 0.18)',
      };
    case 'logout':
      return {
        IconComponent: SignOut,
        bgColor: colors.rose100,
        iconColor: colors.rose600,
        borderColor: isDark ? 'rgba(251, 113, 133, 0.3)' : 'rgba(225, 29, 72, 0.18)',
      };
    case 'success':
      return {
        IconComponent: CheckCircle,
        bgColor: colors.emerald100,
        iconColor: colors.emerald600,
        borderColor: isDark ? 'rgba(52, 211, 153, 0.3)' : 'rgba(5, 150, 105, 0.18)',
      };
    case 'warning':
      return {
        IconComponent: WarningCircle,
        bgColor: colors.amber100,
        iconColor: colors.amber600,
        borderColor: isDark ? 'rgba(251, 191, 36, 0.3)' : 'rgba(217, 119, 6, 0.18)',
      };
    case 'notification':
      return {
        IconComponent: Bell,
        bgColor: colors.blue100,
        iconColor: colors.blue600,
        borderColor: isDark ? 'rgba(96, 165, 250, 0.3)' : 'rgba(37, 99, 235, 0.18)',
      };
    case 'info':
    default:
      return {
        IconComponent: Info,
        bgColor: colors.blue100,
        iconColor: colors.blue600,
        borderColor: isDark ? 'rgba(96, 165, 250, 0.3)' : 'rgba(37, 99, 235, 0.18)',
      };
  }
}

export default function CustomAlertModal({ visible, config, onClose }) {
  const { colors, isDark } = useTheme();
  const styles = useStyles(createStyles);

  const opacityAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 80,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      opacityAnim.setValue(0);
      scaleAnim.setValue(0.9);
    }
  }, [visible, opacityAnim, scaleAnim]);

  if (!visible || !config) {
    return null;
  }

  const { title, message, buttons = [{ text: 'OK' }], cancelable = true, onDismiss } = config;
  const type = resolveType(config);
  const { IconComponent, bgColor, iconColor, borderColor } = getIconDetails(type, isDark, colors);

  const handleDismiss = () => {
    if (cancelable) {
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start(() => {
        onClose();
        if (typeof onDismiss === 'function') {
          onDismiss();
        }
      });
    }
  };

  const handleButtonPress = (btn) => {
    if (typeof btn.onPress === 'function') {
      try {
        btn.onPress();
      } catch (err) {
        console.warn('[CustomAlert] Button press error:', err);
      }
    }
    Animated.timing(opacityAnim, {
      toValue: 0,
      duration: 120,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  };

  const isTwoButtons = buttons.length === 2;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleDismiss}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        {/* Backdrop tap to dismiss if cancelable */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleDismiss}
          accessibilityLabel="Close alert backdrop"
        />

        <Animated.View
          style={[
            styles.card,
            {
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Close button for non-critical alerts */}
          {cancelable && (
            <Pressable
              onPress={handleDismiss}
              hitSlop={12}
              style={styles.closeButton}
              accessibilityLabel="Close alert"
            >
              <X size={18} color={colors.textMuted} weight="bold" />
            </Pressable>
          )}

          {/* Icon Badge */}
          <View
            style={[
              styles.iconBubble,
              {
                backgroundColor: bgColor,
                borderColor: borderColor,
              },
            ]}
          >
            <IconComponent size={28} color={iconColor} weight="duotone" />
          </View>

          {/* Title */}
          {Boolean(title) && <Text style={styles.title}>{title}</Text>}

          {/* Message */}
          {Boolean(message) && <Text style={styles.message}>{message}</Text>}

          {/* Action Buttons */}
          <View style={isTwoButtons ? styles.buttonRow : styles.buttonStack}>
            {buttons.map((btn, index) => {
              const isCancel = btn.style === 'cancel';
              const isDestructive = btn.style === 'destructive';

              let btnStyle = styles.primaryButton;
              let btnTextStyle = styles.primaryButtonText;

              if (isCancel) {
                btnStyle = styles.cancelButton;
                btnTextStyle = styles.cancelButtonText;
              } else if (isDestructive) {
                btnStyle = styles.destructiveButton;
                btnTextStyle = styles.destructiveButtonText;
              }

              return (
                <Pressable
                  key={`btn-${index}-${btn.text}`}
                  onPress={() => handleButtonPress(btn)}
                  style={({ pressed }) => [
                    styles.buttonBase,
                    btnStyle,
                    isTwoButtons && styles.buttonFlex,
                    pressed && styles.buttonPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={btn.text}
                >
                  <Text style={[styles.buttonTextBase, btnTextStyle]}>
                    {btn.text}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const createStyles = ({ colors, isDark }) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(11, 18, 32, 0.72)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 24,
    },
    card: {
      width: '100%',
      maxWidth: 340,
      backgroundColor: colors.card,
      borderRadius: 24,
      paddingHorizontal: 22,
      paddingTop: 26,
      paddingBottom: 22,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: isDark ? 0.45 : 0.18,
      shadowRadius: 20,
      elevation: 16,
    },
    closeButton: {
      position: 'absolute',
      top: 16,
      right: 16,
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10,
    },
    iconBubble: {
      width: 58,
      height: 58,
      borderRadius: 29,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      marginBottom: 16,
    },
    title: {
      fontSize: 18,
      fontFamily: 'Inter_700Bold',
      color: colors.textPrimary,
      textAlign: 'center',
      marginBottom: 8,
      paddingHorizontal: 10,
    },
    message: {
      fontSize: 14,
      fontFamily: 'Inter_400Regular',
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
      marginBottom: 20,
      paddingHorizontal: 6,
    },
    buttonRow: {
      flexDirection: 'row',
      width: '100%',
      gap: 12,
    },
    buttonStack: {
      width: '100%',
      gap: 10,
    },
    buttonBase: {
      height: 46,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    buttonFlex: {
      flex: 1,
    },
    buttonPressed: {
      opacity: 0.85,
      transform: [{ scale: 0.98 }],
    },
    buttonTextBase: {
      fontSize: 15,
      fontFamily: 'Inter_600SemiBold',
    },
    primaryButton: {
      backgroundColor: colors.blue600,
    },
    primaryButtonText: {
      color: '#FFFFFF',
    },
    cancelButton: {
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cancelButtonText: {
      color: colors.textPrimary,
    },
    destructiveButton: {
      backgroundColor: colors.rose600,
    },
    destructiveButtonText: {
      color: '#FFFFFF',
    },
  });
