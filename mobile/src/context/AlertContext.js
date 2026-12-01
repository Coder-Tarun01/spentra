/**
 * AlertContext & AlertProvider for Spentra.
 *
 * Manages the global presentation of custom alert popups across the app.
 * Automatically integrates with standard `Alert.alert` calls so all
 * screens and modals receive the sleek Spentra custom popup design.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Alert } from 'react-native';

import CustomAlertModal from '../components/CustomAlertModal';

const AlertContext = createContext(null);

let activeAlertHandler = null;

/**
 * Programmatic invocation for custom alert popup.
 *
 * Can be called anywhere (inside or outside React components).
 *
 * @param {string} title
 * @param {string} [message]
 * @param {Array<{text: string, onPress?: Function, style?: 'default' | 'cancel' | 'destructive'}>} [buttons]
 * @param {Object} [options] - e.g. { type: 'success' | 'danger' | 'warning' | 'info' | 'logout', cancelable: boolean }
 */
export function customAlert(title, message, buttons, options) {
  if (activeAlertHandler) {
    activeAlertHandler(title, message, buttons, options);
  } else {
    Alert.alert(title, message, buttons, options);
  }
}

export function AlertProvider({ children }) {
  const [alertConfig, setAlertConfig] = useState(null);

  const showAlert = useCallback((title, message, buttons, options = {}) => {
    // Support object signature: showAlert({ title, message, ... })
    if (typeof title === 'object' && title !== null && !message) {
      const cfg = title;
      setAlertConfig({
        title: cfg.title || '',
        message: cfg.message || '',
        buttons: cfg.buttons && cfg.buttons.length > 0 ? cfg.buttons : [{ text: 'OK' }],
        type: cfg.type,
        icon: cfg.icon,
        cancelable: cfg.cancelable ?? true,
        onDismiss: cfg.onDismiss,
      });
      return;
    }

    setAlertConfig({
      title: title || '',
      message: message || '',
      buttons: buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }],
      type: options?.type,
      icon: options?.icon,
      cancelable: options?.cancelable ?? true,
      onDismiss: options?.onDismiss,
    });
  }, []);

  const hideAlert = useCallback(() => {
    setAlertConfig(null);
  }, []);

  useEffect(() => {
    activeAlertHandler = showAlert;

    // Intercept native React Native Alert.alert to render our custom popup
    const originalAlert = Alert.alert;
    Alert.alert = (title, message, buttons, options) => {
      showAlert(title, message, buttons, options);
    };

    return () => {
      activeAlertHandler = null;
      Alert.alert = originalAlert;
    };
  }, [showAlert]);

  const contextValue = useMemo(
    () => ({
      showAlert,
      hideAlert,
    }),
    [showAlert, hideAlert],
  );

  return (
    <AlertContext.Provider value={contextValue}>
      {children}
      <CustomAlertModal
        visible={Boolean(alertConfig)}
        config={alertConfig}
        onClose={hideAlert}
      />
    </AlertContext.Provider>
  );
}

export function useAlert() {
  const context = useContext(AlertContext);
  if (!context) {
    return {
      showAlert: customAlert,
      hideAlert: () => {},
    };
  }
  return context;
}

