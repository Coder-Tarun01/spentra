/**
 * Tiny wrapper around AsyncStorage that remembers which Spentra user id the
 * device is acting as (sent to the API as the `X-User-Id` header).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const USER_ID_KEY = '@spentra/userId';
const LOGGED_OUT_KEY = '@spentra/loggedOut';

let cachedUserId = null;

export async function getStoredUserId() {
  if (cachedUserId !== null) {
    return cachedUserId;
  }
  try {
    const value = await AsyncStorage.getItem(USER_ID_KEY);
    cachedUserId = value ? Number(value) : null;
  } catch (error) {
    cachedUserId = null;
  }
  return cachedUserId;
}

export async function setStoredUserId(userId) {
  cachedUserId = userId === null || userId === undefined ? null : Number(userId);
  try {
    if (cachedUserId === null) {
      await AsyncStorage.removeItem(USER_ID_KEY);
    } else {
      await AsyncStorage.setItem(USER_ID_KEY, String(cachedUserId));
    }
  } catch (error) {
    // Persisting the session is best-effort only.
  }
  return cachedUserId;
}

export async function getStoredLoggedOut() {
  try {
    return (await AsyncStorage.getItem(LOGGED_OUT_KEY)) === 'true';
  } catch (error) {
    return false;
  }
}

export async function setStoredLoggedOut(value) {
  try {
    if (value) {
      await AsyncStorage.setItem(LOGGED_OUT_KEY, 'true');
    } else {
      await AsyncStorage.removeItem(LOGGED_OUT_KEY);
    }
  } catch (error) {
    // Ignore storage failures.
  }
  return Boolean(value);
}
