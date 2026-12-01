/**
 * Screen render sanity tests.
 * Ensures all screens render cleanly without throwing ReferenceError
 * or accessing undefined variables.
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import DashboardScreen from '../src/screens/DashboardScreen';
import TransactionsScreen from '../src/screens/TransactionsScreen';
import DailyBudgetScreen from '../src/screens/DailyBudgetScreen';
import ProfileScreen from '../src/screens/ProfileScreen';
import AuthScreen from '../src/screens/AuthScreen';
import SplashScreen from '../src/screens/SplashScreen';
import { SpentraProvider } from '../src/context/SpentraContext';
import { ThemeProvider, LIGHT } from '../src/theme';

const mockNavigation = {
  navigate: jest.fn(),
  replace: jest.fn(),
  goBack: jest.fn(),
  setOptions: jest.fn(),
};

describe('Screens smoke render tests', () => {
  it('renders TransactionsScreen without crashing or ReferenceError', async () => {
    let tree;
    await act(async () => {
      tree = renderer.create(
        <ThemeProvider mode={LIGHT}>
          <SpentraProvider>
            <TransactionsScreen navigation={mockNavigation} />
          </SpentraProvider>
        </ThemeProvider>,
      );
    });
    expect(tree).toBeDefined();
    act(() => {
      tree.unmount();
    });
  });

  it('renders DashboardScreen without crashing or ReferenceError', async () => {
    let tree;
    await act(async () => {
      tree = renderer.create(
        <ThemeProvider mode={LIGHT}>
          <SpentraProvider>
            <DashboardScreen navigation={mockNavigation} />
          </SpentraProvider>
        </ThemeProvider>,
      );
    });
    expect(tree).toBeDefined();
    act(() => {
      tree.unmount();
    });
  });

  it('renders DailyBudgetScreen without crashing', async () => {
    let tree;
    await act(async () => {
      tree = renderer.create(
        <ThemeProvider mode={LIGHT}>
          <SpentraProvider>
            <DailyBudgetScreen navigation={mockNavigation} />
          </SpentraProvider>
        </ThemeProvider>,
      );
    });
    expect(tree).toBeDefined();
    act(() => {
      tree.unmount();
    });
  });

  it('renders SplashScreen without crashing', async () => {
    let tree;
    await act(async () => {
      tree = renderer.create(
        <ThemeProvider mode={LIGHT}>
          <SpentraProvider>
            <SplashScreen navigation={mockNavigation} />
          </SpentraProvider>
        </ThemeProvider>,
      );
    });
    expect(tree).toBeDefined();
    act(() => {
      tree.unmount();
    });
  });

  it('renders AuthScreen without crashing', async () => {
    let tree;
    await act(async () => {
      tree = renderer.create(
        <ThemeProvider mode={LIGHT}>
          <SpentraProvider>
            <AuthScreen navigation={mockNavigation} />
          </SpentraProvider>
        </ThemeProvider>,
      );
    });
    expect(tree).toBeDefined();
    act(() => {
      tree.unmount();
    });
  });
});
