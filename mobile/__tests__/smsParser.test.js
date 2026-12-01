import { parseSmsText } from '../src/services/smsReader';

describe('Indian Bank & UPI SMS Parser', () => {
  it('parses HDFC bank debit SMS with UPI merchant', () => {
    const text = 'Sent Rs.450.00 from HDFC Bank A/C **1234 to SWIGGY on 30-OCT-26 via UPI Ref 123456789.';
    const result = parseSmsText(text, 1793385000000);
    expect(result).not.toBeNull();
    expect(result.amount).toBe(450);
    expect(result.type).toBe('expense');
    expect(result.title.toLowerCase()).toContain('swiggy');
    expect(result.category).toBe('Food');
  });

  it('parses SBI bank debit SMS with Transfer to merchant', () => {
    const text = 'Dear SBI User, A/C 9876 debited by Rs 300.0 on 30Oct26 transfer to Swiggy UPI Ref No 654321.';
    const result = parseSmsText(text, 1793385000000);
    expect(result).not.toBeNull();
    expect(result.amount).toBe(300);
    expect(result.type).toBe('expense');
    expect(result.title.toLowerCase()).toContain('swiggy');
    expect(result.category).toBe('Food');
  });

  it('parses SBI SMS with comma before Rs without failing', () => {
    const text = 'Dear SBI UPI User, Rs 100.00 debited from a/c 1234 by transfer to XYZ Store on 03Nov26.';
    const result = parseSmsText(text, 1793385000000);
    expect(result).not.toBeNull();
    expect(result.amount).toBe(100);
    expect(result.type).toBe('expense');
    expect(result.title.toLowerCase()).toContain('xyz store');
  });

  it('parses UPI/DR formatted SMS', () => {
    const text = 'A/c *1234 debited for Rs.10.00 on 03-11-26. UPI/DR/12345/Kalyan Store';
    const result = parseSmsText(text, 1793385000000);
    expect(result).not.toBeNull();
    expect(result.amount).toBe(10);
    expect(result.type).toBe('expense');
    expect(result.title.toLowerCase()).toContain('kalyan store');
  });

  it('parses payment toward merchant', () => {
    const text = 'Dear Customer, Rs 120.00 debited from A/c **5678 on 03-11-26 toward Petrol Pump. UPI ref 987654.';
    const result = parseSmsText(text, 1793385000000);
    expect(result).not.toBeNull();
    expect(result.amount).toBe(120);
    expect(result.type).toBe('expense');
    expect(result.category).toBe('Transport');
  });

  it('parses salary credit SMS as income', () => {
    const text = 'Your A/C XX1234 is credited with INR 35,000.00 on 30-Oct-26 by Salary.';
    const result = parseSmsText(text, 1793385000000);
    expect(result).not.toBeNull();
    expect(result.amount).toBe(35000);
    expect(result.type).toBe('income');
    expect(result.category).toBe('Salary');
  });

  it('parses PhonePe / DMart payment SMS', () => {
    const text = 'Paid Rs. 2,120.00 to DMART GROCERIES via PhonePe on 29-Oct-26.';
    const result = parseSmsText(text, 1793385000000);
    expect(result).not.toBeNull();
    expect(result.amount).toBe(2120);
    expect(result.type).toBe('expense');
    expect(result.category).toBe('Groceries');
  });

  it('parses ICICI bank debit SMS with Cafe Coffee Day', () => {
    const text = 'Acct XX5678 debited INR 150.00 on 28-Oct-26 at CAFE COFFEE DAY via UPI.';
    const result = parseSmsText(text, 1793385000000);
    expect(result).not.toBeNull();
    expect(result.amount).toBe(150);
    expect(result.type).toBe('expense');
    expect(result.category).toBe('Food');
  });

  it('ignores non-financial OTP messages', () => {
    const text = 'Your OTP for logging into HDFC NetBanking is 584920. Do not share this OTP with anyone.';
    const result = parseSmsText(text, 1793385000000);
    expect(result).toBeNull();
  });

  it('parses real payment SMS with Do not share OTP fraud disclaimer', () => {
    const text = 'Paid Rs. 150.00 to Chai Point on 04-Nov-26 via PhonePe. Do not share OTP with anyone.';
    const result = parseSmsText(text, 1793385000000);
    expect(result).not.toBeNull();
    expect(result.amount).toBe(150);
    expect(result.type).toBe('expense');
  });

  it('correctly classifies credit card spending as expense not income', () => {
    const text = 'Alert: INR 500 spent on ICICI Bank Credit Card ending 1234 at Starbucks on 04-Nov-26. Call 1930 for fraud. Do not share OTP.';
    const result = parseSmsText(text, 1793385000000);
    expect(result).not.toBeNull();
    expect(result.amount).toBe(500);
    expect(result.type).toBe('expense');
    expect(result.category).toBe('Food');
  });

  it('parses SMS with Rs: amount colon separator', () => {
    const text = 'Your A/C *5678 is debited for Rs: 250.00 on 04-Nov-26 towards Reliance Retail. Avl Bal: Rs 1200.';
    const result = parseSmsText(text, 1793385000000);
    expect(result).not.toBeNull();
    expect(result.amount).toBe(250);
    expect(result.type).toBe('expense');
  });

  it('parses received from incoming payment as income with sender name', () => {
    const text = 'Rs. 700.00 received from Suresh Kumar via UPI on 04-Nov-26. Ref: 987654.';
    const result = parseSmsText(text, 1793385000000);
    expect(result).not.toBeNull();
    expect(result.amount).toBe(700);
    expect(result.type).toBe('income');
    expect(result.title.toLowerCase()).toContain('suresh kumar');
  });

  it('parses ATM cash withdrawal', () => {
    const text = 'Cash withdrawal of Rs. 2,000.00 from ATM using SBI Debit Card ending 4321 on 04Nov26.';
    const result = parseSmsText(text, 1793385000000);
    expect(result).not.toBeNull();
    expect(result.amount).toBe(2000);
    expect(result.type).toBe('expense');
  });
});
