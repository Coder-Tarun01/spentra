/**
 * Unit tests for permissionService.
 */

import { PermissionsAndroid, Platform } from 'react-native';
import {
  checkAppPermissions,
  requestAppPermissions,
  openAppSettings,
  PERM_READ_SMS,
  PERM_RECEIVE_SMS,
  PERM_POST_NOTIFICATIONS,
} from '../src/services/permissionService';

describe('Permission Service', () => {
  const originalVersion = Platform.Version;
  const originalOS = Platform.OS;

  const setPlatform = (os, version) => {
    Platform.OS = os;
    Object.defineProperty(Platform, 'Version', {
      value: version,
      configurable: true,
      writable: true,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    setPlatform('android', 33);
  });

  afterAll(() => {
    setPlatform(originalOS, originalVersion);
  });

  it('checks permissions correctly when all are granted', async () => {
    PermissionsAndroid.check = jest.fn().mockResolvedValue(true);
    setPlatform('android', 33);

    const res = await checkAppPermissions();
    expect(res.sms).toBe(true);
    expect(res.notifications).toBe(true);
    expect(res.allGranted).toBe(true);
    expect(res.missing).toHaveLength(0);
  });

  it('checks permissions correctly when some are missing', async () => {
    setPlatform('android', 33);
    PermissionsAndroid.check = jest.fn((perm) => {
      if (perm === PERM_READ_SMS) return Promise.resolve(true);
      if (perm === PERM_RECEIVE_SMS) return Promise.resolve(false);
      if (perm === PERM_POST_NOTIFICATIONS) return Promise.resolve(false);
      return Promise.resolve(false);
    });

    const res = await checkAppPermissions();
    expect(res.sms).toBe(false);
    expect(res.notifications).toBe(false);
    expect(res.allGranted).toBe(false);
    expect(res.missing).toContain(PERM_RECEIVE_SMS);
    expect(res.missing).toContain(PERM_POST_NOTIFICATIONS);
    expect(res.missing).not.toContain(PERM_READ_SMS);
  });

  it('skips notification permission on older Android versions (<33)', async () => {
    setPlatform('android', 30);
    PermissionsAndroid.check = jest.fn().mockResolvedValue(true);

    const res = await checkAppPermissions();
    expect(res.notifications).toBe(true);
    expect(res.allGranted).toBe(true);
  });

  it('requests only missing permissions and returns granted status', async () => {
    setPlatform('android', 33);
    PermissionsAndroid.check = jest.fn((perm) => {
      if (perm === PERM_READ_SMS) return Promise.resolve(true);
      return Promise.resolve(false);
    });

    PermissionsAndroid.requestMultiple = jest.fn().mockResolvedValue({
      [PERM_RECEIVE_SMS]: PermissionsAndroid.RESULTS.GRANTED,
      [PERM_POST_NOTIFICATIONS]: PermissionsAndroid.RESULTS.GRANTED,
    });

    const res = await requestAppPermissions();
    expect(PermissionsAndroid.requestMultiple).toHaveBeenCalledWith([
      PERM_RECEIVE_SMS,
      PERM_POST_NOTIFICATIONS,
    ]);
    expect(res.sms).toBe(true);
    expect(res.notifications).toBe(true);
    expect(res.allGranted).toBe(true);
  });

  it('handles user denial gracefully', async () => {
    setPlatform('android', 33);
    PermissionsAndroid.check = jest.fn().mockResolvedValue(false);
    PermissionsAndroid.requestMultiple = jest.fn().mockResolvedValue({
      [PERM_READ_SMS]: PermissionsAndroid.RESULTS.DENIED,
      [PERM_RECEIVE_SMS]: PermissionsAndroid.RESULTS.DENIED,
      [PERM_POST_NOTIFICATIONS]: PermissionsAndroid.RESULTS.DENIED,
    });

    const res = await requestAppPermissions();
    expect(res.sms).toBe(false);
    expect(res.notifications).toBe(false);
    expect(res.allGranted).toBe(false);
  });

  it('does not throw when calling openAppSettings', async () => {
    await expect(openAppSettings()).resolves.not.toThrow();
  });
});
