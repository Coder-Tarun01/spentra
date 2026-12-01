/**
 * Jest setup: mocks for native modules that have no JS fallback.
 * - AsyncStorage ships an official mock:
 *   https://react-native-async-storage.github.io/async-storage/docs/advanced/jest
 * - react-native-safe-area-context ships an official mock that reports zero
 *   insets, so components using `useSafeAreaInsets` can render head-less.
 * - phosphor-react-native re-exports ~1500 icon components; importing it
 *   eagerly makes Jest take minutes. Components only need something renderable,
 *   and `icons.test.js` validates the real icon names against the package.
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('phosphor-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');

  const makeIcon = (name) => {
    const Icon = (props) => React.createElement(View, { ...props, accessibilityLabel: name });
    Icon.displayName = name;
    return Icon;
  };

  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === '__esModule') return true;
        if (prop === 'default') return {};
        if (typeof prop !== 'string') return undefined;
        return makeIcon(prop);
      },
    },
  );
});
