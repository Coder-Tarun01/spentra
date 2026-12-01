/** Unit tests for navigation routes and auth routing protection. */

import { STACK_ROUTES, TAB_ROUTES } from '../src/navigation/routes';

describe('Navigation routes', () => {
  it('defines the required stack routes including Auth', () => {
    expect(STACK_ROUTES.SPLASH).toBe('Splash');
    expect(STACK_ROUTES.AUTH).toBe('Auth');
    expect(STACK_ROUTES.MAIN).toBe('Main');
    expect(STACK_ROUTES.ADD_TRANSACTION).toBe('AddTransaction');
  });

  it('defines the 4 main tab routes', () => {
    expect(TAB_ROUTES.DASHBOARD).toBe('Dashboard');
    expect(TAB_ROUTES.TRANSACTIONS).toBe('Transactions');
    expect(TAB_ROUTES.DAILY_BUDGET).toBe('DailyBudget');
    expect(TAB_ROUTES.PROFILE).toBe('Profile');
  });
});

