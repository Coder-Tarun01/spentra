/**
 * Tests for the API error helpers.
 *
 * `isUnknownUserError` drives the stale-session recovery in SpentraContext: the
 * device remembers its user id, and if that user no longer exists (database
 * recreated, different backend) the stored id has to be dropped or every
 * request would fail forever.
 */

import { extractErrorMessage, isUnknownUserError } from '../src/api/client';

const axiosError = (overrides = {}) => ({
  isAxiosError: true,
  code: undefined,
  response: undefined,
  message: 'Request failed',
  ...overrides,
});

describe('isUnknownUserError', () => {
  it('detects a 404 about a missing user', () => {
    expect(
      isUnknownUserError(
        axiosError({ response: { status: 404, data: { detail: 'User 7 not found' } } }),
      ),
    ).toBe(true);
  });

  it('matches the backend wording used by the users router', () => {
    expect(
      isUnknownUserError(
        axiosError({ response: { status: 404, data: { detail: 'User not found' } } }),
      ),
    ).toBe(true);
  });

  it('ignores other 404s (e.g. a deleted transaction)', () => {
    expect(
      isUnknownUserError(
        axiosError({ response: { status: 404, data: { detail: 'Transaction not found' } } }),
      ),
    ).toBe(false);
  });

  it('ignores non-404 responses', () => {
    expect(
      isUnknownUserError(
        axiosError({ response: { status: 422, data: { detail: 'User 7 not found' } } }),
      ),
    ).toBe(false);
  });

  it('ignores network failures without a response', () => {
    expect(isUnknownUserError(axiosError({ code: 'ECONNABORTED' }))).toBe(false);
  });

  it('ignores plain (non-axios) errors', () => {
    expect(isUnknownUserError(new Error('boom'))).toBe(false);
    expect(isUnknownUserError(undefined)).toBe(false);
  });
});

describe('extractErrorMessage', () => {
  it('explains a timeout', () => {
    expect(extractErrorMessage(axiosError({ code: 'ECONNABORTED' }))).toMatch(/timed out/i);
  });

  it('explains an unreachable API', () => {
    expect(extractErrorMessage(axiosError())).toMatch(/cannot reach the spentra api/i);
  });

  it('passes through a string detail', () => {
    expect(
      extractErrorMessage(
        axiosError({ response: { status: 409, data: { detail: 'Email already exists' } } }),
      ),
    ).toBe('Email already exists');
  });

  it('joins validation errors', () => {
    const message = extractErrorMessage(
      axiosError({
        response: {
          status: 422,
          data: { detail: [{ msg: 'amount must be greater than 0' }, { msg: 'title required' }] },
        },
      }),
    );
    expect(message).toBe('amount must be greater than 0, title required');
  });

  it('falls back to the status code', () => {
    expect(
      extractErrorMessage(axiosError({ response: { status: 500, data: {} } })),
    ).toBe('Request failed with status 500');
  });

  it('handles non-axios errors', () => {
    expect(extractErrorMessage(new Error('boom'))).toBe('boom');
    expect(extractErrorMessage(undefined)).toBe('Something went wrong');
  });
});
