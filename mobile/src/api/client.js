/** Configured axios instance used for every Spentra API call. */

import axios from 'axios';

import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config';
import { getStoredUserId } from './session';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
});

apiClient.interceptors.request.use(async (config) => {
  const userId = await getStoredUserId();
  if (userId) {
    config.headers['X-User-Id'] = String(userId);
  }
  return config;
});

/**
 * True when the API rejected the request because the acting user does not exist.
 *
 * The device remembers its user id in AsyncStorage and sends it as
 * `X-User-Id`. If that user disappears (database recreated, different backend
 * targeted) every request would fail forever - callers use this helper to drop
 * the stale id and retry once.
 */
export function isUnknownUserError(error) {
  if (!axios.isAxiosError(error)) {
    return false;
  }
  const status = error.response?.status;
  const detail = error.response?.data?.detail;
  return status === 404 && typeof detail === 'string' && /user/i.test(detail);
}

/** Human friendly error message for any axios failure. */
export function extractErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') {
      return 'The request timed out. Is the Spentra API running?';
    }
    if (!error.response) {
      return `Cannot reach the Spentra API at ${API_BASE_URL}. Start the backend and try again.`;
    }
    const detail = error.response.data?.detail;
    if (typeof detail === 'string') {
      return detail;
    }
    if (Array.isArray(detail) && detail.length > 0) {
      return detail.map((item) => item.msg || 'Invalid value').join(', ');
    }
    return `Request failed with status ${error.response.status}`;
  }
  return error?.message || 'Something went wrong';
}

export default apiClient;
