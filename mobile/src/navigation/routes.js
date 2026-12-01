/**
 * Route names shared by the navigators and the screens.
 *
 * These constants live in their own module so that screens can reference route
 * names without importing `RootNavigator`/`MainTabs`. That import direction used
 * to create a require cycle
 * (`RootNavigator -> MainTabs -> screen -> RootNavigator`), which Metro warns
 * about because cycles can leave values uninitialized.
 */

export const STACK_ROUTES = {
  SPLASH: 'Splash',
  AUTH: 'Auth',
  MAIN: 'Main',
  ADD_TRANSACTION: 'AddTransaction',
};

export const TAB_ROUTES = {
  DASHBOARD: 'Dashboard',
  TRANSACTIONS: 'Transactions',
  DAILY_BUDGET: 'DailyBudget',
  PROFILE: 'Profile',
};

export default { STACK_ROUTES, TAB_ROUTES };
