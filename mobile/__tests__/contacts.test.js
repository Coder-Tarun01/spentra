/**
 * Tests for the contacts-resolution helpers used by the SMS importer.
 *
 * The native lookup is exercised on-device; these cover the pure number
 * extraction that decides which numbers we even ask the address book about.
 */

import { extractPhoneNumbers } from '../src/services/smsReader';

describe('extractPhoneNumbers', () => {
  it('finds a bare 10 digit mobile number', () => {
    expect(extractPhoneNumbers('Paid Rs.450 to 9876543210 on 30-Oct-26')).toEqual(['9876543210']);
  });

  it('finds the number inside a UPI VPA', () => {
    expect(extractPhoneNumbers('UPI/DR/12345/9876543210@ybl/Swiggy')).toEqual(['9876543210']);
  });

  it('strips the +91 country code and separators', () => {
    expect(extractPhoneNumbers('Sent to +91 98765 43210 via UPI')).toEqual(['9876543210']);
  });

  it('deduplicates and keeps at most one entry per number', () => {
    const text = '9876543210 debited, ref 9876543210';
    expect(extractPhoneNumbers(text)).toEqual(['9876543210']);
  });

  it('ignores amounts, short numbers and long reference ids', () => {
    expect(extractPhoneNumbers('Rs 450 spent, ref 12345')).toEqual([]);
  });

  it('returns an empty list for empty or non-string input', () => {
    expect(extractPhoneNumbers('')).toEqual([]);
    expect(extractPhoneNumbers(null)).toEqual([]);
    expect(extractPhoneNumbers(undefined)).toEqual([]);
  });

  it('finds several different numbers', () => {
    const text = 'Transfer 9876543210 to 9123456780';
    expect(extractPhoneNumbers(text)).toEqual(['9876543210', '9123456780']);
  });
});
