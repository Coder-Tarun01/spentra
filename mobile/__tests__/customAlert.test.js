import React from 'react';
import { Alert, Pressable, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import CustomAlertModal from '../src/components/CustomAlertModal';
import { AlertProvider, useAlert } from '../src/context/AlertContext';
import { ThemeProvider, LIGHT } from '../src/theme';

function TestConsumer() {
  const { showAlert, hideAlert } = useAlert();
  return (
    <>
      <Pressable
        testID="btn-open-alert"
        onPress={() =>
          showAlert('Test Alert', 'This is a test message', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Confirm', onPress: jest.fn() },
          ])
        }
      >
        <Text>Open Alert</Text>
      </Pressable>
      <Pressable testID="btn-close-alert" onPress={hideAlert}>
        <Text>Close Alert</Text>
      </Pressable>
    </>
  );
}

describe('Custom Alert System', () => {
  it('renders CustomAlertModal with title and message when visible', () => {
    let tree;
    const onDismiss = jest.fn();

    act(() => {
      tree = renderer.create(
        <ThemeProvider mode={LIGHT}>
          <CustomAlertModal
            visible={true}
            config={{
              title: 'Delete Expense',
              message: 'Are you sure you want to delete this expense?',
              buttons: [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: onDismiss },
              ],
            }}
            onClose={jest.fn()}
          />
        </ThemeProvider>,
      );
    });

    const root = tree.root;
    const textNodes = root.findAllByType(Text);
    const textStrings = textNodes.map((n) => n.props.children);

    expect(textStrings).toContain('Delete Expense');
    expect(textStrings).toContain('Are you sure you want to delete this expense?');
    expect(textStrings).toContain('Cancel');
    expect(textStrings).toContain('Delete');
  });

  it('triggers button callback when button is clicked', () => {
    jest.useFakeTimers();
    const onPressMock = jest.fn();
    const onCloseMock = jest.fn();
    let tree;

    act(() => {
      tree = renderer.create(
        <ThemeProvider mode={LIGHT}>
          <CustomAlertModal
            visible={true}
            config={{
              title: 'Success',
              message: 'Saved successfully',
              buttons: [{ text: 'Done', onPress: onPressMock }],
            }}
            onClose={onCloseMock}
          />
        </ThemeProvider>,
      );
    });

    const root = tree.root;
    const doneButton = root.findByProps({ accessibilityLabel: 'Done' });

    act(() => {
      doneButton.props.onPress();
      jest.advanceTimersByTime(200);
    });

    expect(onPressMock).toHaveBeenCalledTimes(1);
    expect(onCloseMock).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it('integrates with AlertProvider and intercepts native Alert.alert calls', () => {
    let tree;

    act(() => {
      tree = renderer.create(
        <ThemeProvider mode={LIGHT}>
          <AlertProvider>
            <TestConsumer />
          </AlertProvider>
        </ThemeProvider>,
      );
    });

    // Verify Alert.alert has been hooked by AlertProvider
    act(() => {
      Alert.alert('Native Intercepted Alert', 'Testing intercept mechanism');
    });

    const root = tree.root;
    const textNodes = root.findAllByType(Text);
    const textStrings = textNodes.map((n) => n.props.children);

    expect(textStrings).toContain('Native Intercepted Alert');
    expect(textStrings).toContain('Testing intercept mechanism');
  });
});
