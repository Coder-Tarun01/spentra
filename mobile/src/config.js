/**
 * Runtime configuration for the Spentra mobile client.
 *
 * `EXPO_PUBLIC_API_URL` (see `.env`) can point the app at any deployed backend;
 * when it is not set the local development server is used. Android emulators
 * reach the host machine through `10.0.2.2` instead of `localhost`.
 */

import { Platform } from 'react-native';

const DEFAULT_PORT = 8000;

function defaultApiOrigin() {
  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${DEFAULT_PORT}`;
  }
  return `http://localhost:${DEFAULT_PORT}`;
}

export const API_ORIGIN = (process.env.EXPO_PUBLIC_API_URL || defaultApiOrigin()).replace(
  /\/+$/,
  '',
);

/** Every backend route lives under `/api`. */
export const API_BASE_URL = `${API_ORIGIN}/api`;

export const REQUEST_TIMEOUT_MS = 15000;

/** Notification times surfaced on the Profile screen. */
export const MORNING_ALERT_TIME = '8:00 AM';
export const EVENING_SUMMARY_TIME = '11:00 PM';

export const CURRENCY_SYMBOL = '₹';

export const APP_NAME = 'Spentra';
export const APP_TAGLINE = 'Track every rupee, own every day';
export const APP_VERSION = '1.0.0';
