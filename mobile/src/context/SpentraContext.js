/**
 * Global application state for Spentra.
 *
 * Holds the acting user, their settings, the dashboard metrics, the daily
 * budget and the (filtered) transaction list, and exposes the actions the
 * screens call. Every action talks to the FastAPI backend through
 * `src/api/spentraApi.js`.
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

import { AppState, Platform } from 'react-native';
import { extractErrorMessage, isUnknownUserError } from '../api/client';
import * as api from '../api/spentraApi';
import { getStoredLoggedOut, setStoredLoggedOut, setStoredUserId } from '../api/session';
import { API_BASE_URL } from '../config';
import { syncNotificationSchedule } from '../services/notificationService';
import {
  checkAppPermissions,
  requestAppPermissions,
  openAppSettings,
} from '../services/permissionService';
import {
  checkSmsPermission,
  configureSmsSync,
  fetchParsedBankSms,
  subscribeToSmsEvents,
} from '../services/smsReader';
import { getActiveCurrencySymbol, setActiveCurrency } from '../utils/format';

export const STATUS_BOOTING = 'booting';
export const STATUS_READY = 'ready';
export const STATUS_ERROR = 'error';

const SpentraContext = createContext(null);

export const EMPTY_FILTERS = { search: '', type: null, category: null };

/** Fetch the whole screen payload set in parallel. */
async function fetchSnapshot() {
  const [user, settings, dashboard, budget, categories] = await Promise.all([
    api.fetchCurrentUser(),
    api.fetchSettings(),
    api.fetchDashboardStats(),
    api.fetchDailyBudget(),
    api.fetchCategories(),
  ]);
  return { user, settings, dashboard, budget, categories };
}

export function SpentraProvider({ children }) {
  const [status, setStatus] = useState(STATUS_BOOTING);
  const [error, setError] = useState(null);
  const [loggedOut, setLoggedOut] = useState(false);
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [budget, setBudget] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [transactionsSummary, setTransactionsSummary] = useState({
    total: 0,
    total_income: 0,
    total_expense: 0,
    net: 0,
  });
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [refreshing, setRefreshing] = useState(false);
  const [savingSalary, setSavingSalary] = useState(false);
  const [submittingTransaction, setSubmittingTransaction] = useState(false);
  const [permissions, setPermissions] = useState({
    sms: false,
    notifications: false,
    allGranted: false,
    checked: false,
  });

  // The newest filter values are needed inside the debounced loader.
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  // Guards against out-of-order responses while typing in the search box.
  const transactionRequestId = useRef(0);

  const applyEnvelope = useCallback((envelope) => {
    setTransactions(envelope.items || []);
    setTransactionsSummary({
      total: envelope.total || 0,
      total_income: envelope.total_income || 0,
      total_expense: envelope.total_expense || 0,
      net: envelope.net || 0,
    });
  }, []);

  const loadTransactions = useCallback(
    async (nextFilters = filtersRef.current) => {
      const requestId = transactionRequestId.current + 1;
      transactionRequestId.current = requestId;

      const params = {};
      if (nextFilters.search) {
        params.q = nextFilters.search;
      }
      if (nextFilters.type) {
        params.type = nextFilters.type;
      }
      if (nextFilters.category) {
        params.category = nextFilters.category;
      }
      const envelope = await api.fetchTransactions(params);

      // A newer request has started since (fast typing) - drop this stale
      // response so the list never flickers back to older results.
      if (requestId !== transactionRequestId.current) {
        return envelope;
      }

      applyEnvelope(envelope);
      return envelope;
    },
    [applyEnvelope],
  );

  /** Reload the dashboard + budget + transaction list (used after mutations). */
  const reloadSummaries = useCallback(async () => {
    const [dashboardResponse, budgetResponse] = await Promise.all([
      api.fetchDashboardStats(),
      api.fetchDailyBudget(),
    ]);
    setDashboard(dashboardResponse);
    setBudget(budgetResponse);
    await loadTransactions();
  }, [loadTransactions]);



  /** Load every screen payload (initial bootstrap + pull-to-refresh). */
  const loadAll = useCallback(async () => {
    let snapshot;
    try {
      snapshot = await fetchSnapshot();
    } catch (snapshotError) {
      // The device may still remember a user id that no longer exists (database
      // recreated, different backend targeted...). That would fail every request
      // forever, so drop the stale id and retry exactly once.
      if (!isUnknownUserError(snapshotError)) {
        throw snapshotError;
      }
      await setStoredUserId(null);
      snapshot = await fetchSnapshot();
    }

    setUser(snapshot.user);
    setSettings(snapshot.settings);
    setDashboard(snapshot.dashboard);
    setBudget(snapshot.budget);
    setCategories(snapshot.categories);
    // Remember who we are acting as for the `X-User-Id` header.
    await setStoredUserId(snapshot.user.id);
    await loadTransactions();
  }, [loadTransactions]);

  /** Batch import parsed SMS transactions with deduplication and reload summaries */
  const importSmsTransactions = useCallback(
    async (txns) => {
      if (!Array.isArray(txns) || txns.length === 0) return 0;
      setSubmittingTransaction(true);
      setError(null);
      let count = 0;
      try {
        const currentEnvelope = await api.fetchTransactions({ limit: 500 });
        const existingList = currentEnvelope?.items || [];

        const isDuplicate = (newTxn) => {
          return existingList.some((old) => {
            const sameAmount = Math.abs(Number(old.amount) - Number(newTxn.amount)) < 0.01;
            const sameType = (old.type || '').toLowerCase() === (newTxn.type || '').toLowerCase();
            const sameTitle = (old.title || '').trim().toLowerCase() === (newTxn.title || '').trim().toLowerCase();
            const oldTime = new Date(old.date).getTime();
            const newTime = new Date(newTxn.date).getTime();
            const dateDiff = Math.abs(oldTime - newTime);
            // Real duplicate: same amount, same type, same title AND within 5 minutes (or same raw timestamp)
            return sameAmount && sameType && sameTitle && dateDiff < 300000;
          });
        };

        for (const txn of txns) {
          if (isDuplicate(txn)) {
            continue;
          }
          await api.createTransaction({
            title: txn.title,
            amount: txn.amount,
            category: txn.category || 'Other',
            type: txn.type || 'expense',
            date: txn.date || new Date().toISOString(),
          });
          count++;
          // Add newly created to existingList to prevent intra-batch dupes
          existingList.push({ ...txn, amount: Number(txn.amount) });
        }
        if (count > 0) {
          await reloadSummaries();
        }
        return count;
      } catch (err) {
        const message = extractErrorMessage(err);
        setError(message);
        throw new Error(message);
      } finally {
        setSubmittingTransaction(false);
      }
    },
    [reloadSummaries],
  );


  /**
   * Reads new bank and UPI SMS messages from phone and synchronizes them to backend.
   */
  const syncSmsTransactions = useCallback(
    async (limit = 2500) => {
      if (Platform.OS !== 'android') return 0;
      try {
        const permStatus = await checkAppPermissions();
        if (!permStatus.sms) return 0;
        const parsed = await fetchParsedBankSms(limit);
        if (parsed && parsed.length > 0) {
          return await importSmsTransactions(parsed);
        }
        return 0;
      } catch (err) {
        console.warn('[SpentraContext] Error syncing SMS transactions:', err);
        return 0;
      }
    },
    [importSmsTransactions],
  );

  /**
   * Prompts user for all required runtime permissions (SMS + Notifications),
   * identical to standard payment apps on cold boot or user tap.
   */
  const requestPermissions = useCallback(async () => {
    if (Platform.OS !== 'android') {
      const res = { sms: true, notifications: true, allGranted: true, checked: true };
      setPermissions(res);
      return res;
    }
    const res = await requestAppPermissions();
    const updated = { ...res, checked: true };
    setPermissions(updated);

    if (res.sms) {
      await syncSmsTransactions();
    }
    if (res.notifications && settings) {
      await syncNotificationSchedule({
        settings,
        budget,
        currencySymbol: settings?.currency || '₹',
      });
    }
    return updated;
  }, [syncSmsTransactions, settings, budget]);

  const bootstrap = useCallback(async () => {
    setStatus(STATUS_BOOTING);
    setError(null);
    try {
      const storedLoggedOut = await getStoredLoggedOut();
      if (storedLoggedOut) {
        setUser(null);
        setLoggedOut(true);
        setStatus(STATUS_READY);
        return;
      }
      await loadAll();
      setLoggedOut(false);
      setStatus(STATUS_READY);

      // Auto-scan SMS inbox on launch if permission is granted
      if (Platform.OS === 'android') {
        const permStatus = await checkAppPermissions();
        if (permStatus.sms) {
          await syncSmsTransactions();
        }
      }
    } catch (loadError) {
      setError(extractErrorMessage(loadError));
      setStatus(STATUS_ERROR);
    }
  }, [loadAll, syncSmsTransactions]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  // Ask for required permissions when the app is opened (same like payment apps)
  useEffect(() => {
    let isMounted = true;

    // Small delay (600ms) to ensure native Activity window has focus and is visible
    const timer = setTimeout(async () => {
      if (Platform.OS === 'android') {
        const current = await checkAppPermissions();
        if (isMounted) {
          setPermissions({ ...current, checked: true });
        }
        if (!current.allGranted) {
          const asked = await requestAppPermissions();
          if (isMounted) {
            setPermissions({ ...asked, checked: true });
          }
          if (asked.sms) {
            await syncSmsTransactions();
          }
          if (asked.notifications && settings) {
            await syncNotificationSchedule({
              settings,
              budget,
              currencySymbol: settings?.currency || '₹',
            });
          }
        } else if (current.sms) {
          await syncSmsTransactions();
        }
      }
    }, 600);

    const subscription = AppState.addEventListener('change', async (nextState) => {
      if (nextState === 'active' && Platform.OS === 'android') {
        const current = await checkAppPermissions();
        if (isMounted) {
          setPermissions({ ...current, checked: true });
        }
        if (current.sms) {
          await syncSmsTransactions();
        }
      }
    });

    return () => {
      isMounted = false;
      clearTimeout(timer);
      subscription.remove();
    };
  }, [settings, budget, syncSmsTransactions]);

  useEffect(() => {
    if (settings?.currency) {
      setActiveCurrency(settings.currency);
    }
  }, [settings?.currency]);

  // Sync API configuration to native background SMS receiver
  useEffect(() => {
    if (user?.id) {
      configureSmsSync(API_BASE_URL, user.id);
    }
  }, [user?.id]);

  // Listen for incoming SMS transactions captured live by native BroadcastReceiver
  useEffect(() => {
    const unsubscribe = subscribeToSmsEvents(() => {
      loadTransactions().catch(() => {});
      reloadSummaries().catch(() => {});
    });
    return unsubscribe;
  }, [loadTransactions, reloadSummaries]);

  // Automatically sync local daily budget alert schedule whenever settings or budget change
  useEffect(() => {
    if (settings && status === STATUS_READY) {
      syncNotificationSchedule({
        settings,
        budget,
        currencySymbol: getActiveCurrencySymbol(),
      });
    }
  }, [settings, budget, status]);

  // Real-time WebSocket connection for live transaction updates
  useEffect(() => {
    if (loggedOut || status !== STATUS_READY) return;

    let socket = null;
    let reconnectTimer = null;
    let isMounted = true;

    function connect() {
      try {
        const wsUrl = API_BASE_URL.replace(/^http/, 'ws') + '/ws/transactions';
        socket = new WebSocket(wsUrl);

        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (
              data.event === 'transaction_created' ||
              data.event === 'transaction_updated' ||
              data.event === 'transaction_deleted'
            ) {
              // Automatically fetch live transactions without full screen spinner
              loadTransactions().catch(() => {});
              reloadSummaries().catch(() => {});
            }
          } catch (e) {
            // Ignore parse errors
          }
        };

        socket.onclose = () => {
          if (isMounted) {
            reconnectTimer = setTimeout(connect, 4000);
          }
        };

        socket.onerror = () => {
          socket?.close();
        };
      } catch (err) {
        if (isMounted) {
          reconnectTimer = setTimeout(connect, 4000);
        }
      }
    }

    connect();

    return () => {
      isMounted = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (socket) {
        socket.close();
      }
    };
  }, [loggedOut, status, loadTransactions, reloadSummaries]);

  /** Pull-to-refresh handler shared by all four screens. */
  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      await loadAll();
      if (Platform.OS === 'android') {
        await syncSmsTransactions();
      }
    } catch (refreshError) {
      setError(extractErrorMessage(refreshError));
    } finally {
      setRefreshing(false);
    }
  }, [loadAll, syncSmsTransactions]);

  /** Update the search box / filter chips and reload the list. */
  const applyFilters = useCallback(
    async (partial) => {
      const next = { ...filtersRef.current, ...partial };
      setFilters(next);
      try {
        await loadTransactions(next);
      } catch (filterError) {
        setError(extractErrorMessage(filterError));
      }
    },
    [loadTransactions],
  );

  const resetFilters = useCallback(async () => {
    setFilters(EMPTY_FILTERS);
    try {
      await loadTransactions(EMPTY_FILTERS);
    } catch (filterError) {
      setError(extractErrorMessage(filterError));
    }
  }, [loadTransactions]);

  /** `POST /api/users/salary` -> recalculates the per-day allowance. */
  const saveMonthlySalary = useCallback(
    async (monthlySalary) => {
      setSavingSalary(true);
      setError(null);
      try {
        const response = await api.updateMonthlySalary(monthlySalary);
        setUser(response.user);
        setSettings(response.settings);
        setBudget(response.budget);
        setDashboard(await api.fetchDashboardStats());
        await loadTransactions();
        return response;
      } catch (saveError) {
        const message = extractErrorMessage(saveError);
        setError(message);
        throw new Error(message);
      } finally {
        setSavingSalary(false);
      }
    },
    [loadTransactions],
  );

  /** `POST /api/transactions` */
  const addTransaction = useCallback(
    async (payload) => {
      setSubmittingTransaction(true);
      setError(null);
      try {
        const created = await api.createTransaction(payload);
        await reloadSummaries();
        return created;
      } catch (createError) {
        const message = extractErrorMessage(createError);
        setError(message);
        throw new Error(message);
      } finally {
        setSubmittingTransaction(false);
      }
    },
    [reloadSummaries],
  );

/** `DELETE /api/transactions/:id` */
  const removeTransaction = useCallback(
    async (transactionId) => {
      setError(null);
      try {
        await api.deleteTransaction(transactionId);
        await reloadSummaries();
      } catch (deleteError) {
        const message = extractErrorMessage(deleteError);
        setError(message);
        throw new Error(message);
      }
    },
    [reloadSummaries],
  );

  /** `PUT /api/users/me/settings` - optimistic toggle for the Profile screen. */
  const saveSettings = useCallback(
    async (partial) => {
      const previous = settings;
      setSettings((current) => ({ ...(current || {}), ...partial }));
      try {
        const updated = await api.updateSettings(partial);
        setSettings(updated);
        return updated;
      } catch (settingsError) {
        setSettings(previous);
        const message = extractErrorMessage(settingsError);
        setError(message);
        throw new Error(message);
      }
    },
    [settings],
  );

  /** `PUT /api/users/me` */
  const saveProfile = useCallback(async (partial) => {
    setError(null);
    try {
      const updated = await api.updateProfile(partial);
      setUser(updated);
      setDashboard(await api.fetchDashboardStats());
      return updated;
    } catch (profileError) {
      const message = extractErrorMessage(profileError);
      setError(message);
      throw new Error(message);
    }
  }, []);

  const logout = useCallback(async () => {
    await setStoredLoggedOut(true);
    await setStoredUserId(null);
    setUser(null);
    setDashboard(null);
    setBudget(null);
    setTransactions([]);
    setLoggedOut(true);
  }, []);

  const loginWithCredentials = useCallback(
    async ({ email, password }) => {
      setError(null);
      try {
        const response = await api.loginWithEmailPassword({ email, password });
        await setStoredUserId(response.user.id);
        await setStoredLoggedOut(false);
        setUser(response.user);
        setLoggedOut(false);
        await loadAll();
        if (Platform.OS === 'android') {
          await syncSmsTransactions();
        }
        return response;
      } catch (authErr) {
        const message = extractErrorMessage(authErr);
        setError(message);
        throw new Error(message);
      }
    },
    [loadAll, syncSmsTransactions],
  );

  const registerWithCredentials = useCallback(
    async ({ name, email, password, monthly_salary }) => {
      setError(null);
      try {
        const response = await api.registerWithEmailPassword({
          name,
          email,
          password,
          monthly_salary,
        });
        await setStoredUserId(response.user.id);
        await setStoredLoggedOut(false);
        setUser(response.user);
        setLoggedOut(false);
        await loadAll();
        if (Platform.OS === 'android') {
          await syncSmsTransactions();
        }
        return response;
      } catch (authErr) {
        const message = extractErrorMessage(authErr);
        setError(message);
        throw new Error(message);
      }
    },
    [loadAll, syncSmsTransactions],
  );

  const verifyUserPassword = useCallback(
    async (password) => {
      try {
        const res = await api.verifyPassword({ password, email: user?.email });
        return Boolean(res.valid);
      } catch (err) {
        return false;
      }
    },
    [user?.email],
  );

  const changeUserPassword = useCallback(
    async ({ current_password, new_password }) => {
      try {
        const res = await api.changePassword({ current_password, new_password });
        return res;
      } catch (err) {
        const message = extractErrorMessage(err);
        throw new Error(message);
      }
    },
    [],
  );

  const requestForgotPasswordOtp = useCallback(async (email) => {
    try {
      const res = await api.forgotPassword({ email });
      return res;
    } catch (err) {
      const message = extractErrorMessage(err);
      throw new Error(message);
    }
  }, []);

  const resetUserPassword = useCallback(async ({ email, otp, new_password }) => {
    try {
      const res = await api.resetPassword({ email, otp, new_password });
      return res;
    } catch (err) {
      const message = extractErrorMessage(err);
      throw new Error(message);
    }
  }, []);

  const login = useCallback(async () => {
    await setStoredLoggedOut(false);
    setLoggedOut(false);
    await bootstrap();
  }, [bootstrap]);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo(
    () => ({
      status,
      error,
      loggedOut,
      user,
      settings,
      dashboard,
      budget,
      transactions,
      transactionsSummary,
      categories,
      filters,
      refreshing,
      savingSalary,
      submittingTransaction,
      bootstrap,
      refreshAll,
      applyFilters,
      resetFilters,
      saveMonthlySalary,
      addTransaction,
      removeTransaction,
      saveSettings,
      saveProfile,
      importSmsTransactions,
      permissions,
      requestPermissions,
      openAppSettings,
      syncSmsTransactions,
      logout,
      login,
      loginWithCredentials,
      registerWithCredentials,
      verifyUserPassword,
      changeUserPassword,
      requestForgotPasswordOtp,
      resetUserPassword,
      clearError,
    }),
    [
      status,
      error,
      loggedOut,
      user,
      settings,
      dashboard,
      budget,
      transactions,
      transactionsSummary,
      categories,
      filters,
      refreshing,
      savingSalary,
      submittingTransaction,
      bootstrap,
      refreshAll,
      applyFilters,
      resetFilters,
      saveMonthlySalary,
      addTransaction,
      removeTransaction,
      saveSettings,
      saveProfile,
      importSmsTransactions,
      permissions,
      requestPermissions,
      openAppSettings,
      syncSmsTransactions,
      logout,
      login,
      loginWithCredentials,
      registerWithCredentials,
      verifyUserPassword,
      changeUserPassword,
      requestForgotPasswordOtp,
      resetUserPassword,
      clearError,
    ],
  );

  return <SpentraContext.Provider value={value}>{children}</SpentraContext.Provider>;
}

/** Access the Spentra application state. */
export function useSpentra() {
  const context = useContext(SpentraContext);
  if (!context) {
    throw new Error('useSpentra must be used inside a <SpentraProvider>');
  }
  return context;
}

export default SpentraContext;
