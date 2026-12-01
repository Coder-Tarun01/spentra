/** The four Spentra tabs. */

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';

import { useTheme } from '../theme';
import DailyBudgetScreen from '../screens/DailyBudgetScreen';
import DashboardScreen from '../screens/DashboardScreen';
import ProfileScreen from '../screens/ProfileScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import CustomTabBar from './CustomTabBar';
import { TAB_ROUTES } from './routes';

const Tab = createBottomTabNavigator();

// Kept as an alias so existing imports keep working.
export const ROUTES = TAB_ROUTES;

export default function MainTabs() {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tab.Screen name={TAB_ROUTES.DASHBOARD} component={DashboardScreen} />
      <Tab.Screen name={TAB_ROUTES.TRANSACTIONS} component={TransactionsScreen} />
      <Tab.Screen name={TAB_ROUTES.DAILY_BUDGET} component={DailyBudgetScreen} />
      <Tab.Screen name={TAB_ROUTES.PROFILE} component={ProfileScreen} />
    </Tab.Navigator>
  );
}
