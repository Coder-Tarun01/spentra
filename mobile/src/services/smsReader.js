/**
 * Indian Bank & UPI SMS Parser and Reader Service.
 *
 * Interacts with native `SmsReaderModule` on Android, parses transaction
 * messages from major Indian banks and UPI apps, and returns structured
 * transaction objects ready for Spentra.
 */

import { NativeEventEmitter, NativeModules, PermissionsAndroid, Platform } from 'react-native';

const { SmsReaderModule } = NativeModules;
const smsEventEmitter =
  Platform.OS === 'android' && SmsReaderModule ? new NativeEventEmitter(SmsReaderModule) : null;

// Matches actual OTP delivery/authorization codes (not security fraud warning disclaimers)
const PURE_OTP_PATTERN =
  /\b(?:(?:is\s+your\s+(?:login\s+|txn\s+)?(?:otp|verification\s+code))|(?:\botp\s+is\s+\d{4,8}\b)|(?:use\s+otp\s+\d{4,8}\b)|(?:enter\s+otp\b)|(?:\b\d{4,8}\s+is\s+your\s+(?:otp|verification\s+code|secret\s+code)))\b/i;

// Confirmation verbs that identify active money movement in India
const TRANSACTION_KEYWORDS =
  /\b(?:debited|debit|credited|credit|spent|paid|payment|pay|sent|withdrawn|withdraw|received|transferred|transfer|refund|refunded|purchase|purchased|txn|transaction|deducted|charged|autodebit|auto-debited)\b/i;

// Comprehensive amount regex supporting Rs., INR, ₹, Amt:, debited by 500, Rs. 500/-, etc.
const AMOUNT_REGEX =
  /(?:(?:Rs\.?|INR|₹|Amt\.?|Amount)\s*[:\-\s]?\s*(?:Rs\.?|INR|₹)?\s*(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:Rs\.?|INR|₹|\/\-)|(?:debited|credited|spent|paid|deducted|charged|withdrawn|received)\s+(?:by|for|of|with)?\s*(?:Rs\.?|INR|₹)?\s*(\d[\d,]*(?:\.\d{1,2})?))/i;

// Comprehensive merchant & party extraction patterns
const MERCHANT_PATTERNS = [
  /(?:UPI(?:\/DR|\/CR)?\/\w+\/([A-Za-z0-9\s.*@\-_]{2,35}?))(?:\s+(?:avl|bal|ref|on)|$|\/|\.)/i,
  /(?:paid to|paid at|sent to|spent at|spent on)\s+([A-Za-z0-9\s.*@\-_]{2,35}?)(?:\s+(?:on|ref|via|using|is\s+successful)|\.|\,|$)/i,
  /(?:received from|credited from|credited by|refund from|from)\s+([A-Za-z0-9\s.*@\-_]{2,35}?)(?:\s+(?:on|ref|via|using|avl|bal|upi|is\s+successful)|\.|\,|$)/i,
  /(?:transfer to|transferred to|by transfer to)\s+([A-Za-z0-9\s.*@\-_]{2,35}?)(?:\s+(?:on|ref|via|upi|is\s+successful)|\.|\,|$)/i,
  /(?:towards?|for)\s+([A-Za-z0-9\s.*@\-_]{2,35}?)(?:\s+(?:on|ref|via|using|avl|bal|upi|is\s+successful)|\.|\,|$)/i,
  /(?:at|to|info:?|vpa:?)\s+([A-Za-z0-9\s.*@\-_]{2,35}?)(?:\s+(?:on|ref|via|using|avl|bal|upi|is\s+successful|not\s+you)|\.|\,|$)/i,
];

// Expanded Indian Bank & payment app identifier patterns
const BANK_NAMES = [
  'HDFC', 'SBI', 'ICICI', 'AXIS', 'KOTAK', 'PNB', 'BOB', 'CANARA',
  'INDUSIND', 'YES BANK', 'IDFC', 'UNION BANK', 'PAYTM', 'GPAY', 'PHONEPE',
  'FEDERAL', 'RBL', 'IOB', 'UCO', 'CBI', 'CENTRAL BANK', 'BANK OF BARODA',
  'BANK OF INDIA', 'JUPITER', 'FI MONEY', 'SLICE', 'UNI', 'CRED', 'AMEX',
  'STANDARD CHARTERED', 'SCB', 'CITI', 'AUBANK', 'AIRTEL', 'JIO'
];

/** Auto-tag category from merchant / title */
function guessCategory(title, body) {
  const text = `${title} ${body}`.toLowerCase();
  if (/swiggy|zomato|mcdonald|domino|pizza|cafe|coffee|restaurant|burger|starbucks|chai|baker|eats|dine/i.test(text)) {
    return 'Food';
  }
  if (/dmart|d-mart|blinkit|zepto|instamart|bigbasket|grocer|supermarket|kirana|provisions|reliance fresh/i.test(text)) {
    return 'Groceries';
  }
  if (/amazon|flipkart|myntra|zara|h&m|nykaa|ajio|tata cliq|shopping|mall|cloth/i.test(text)) {
    return 'Shopping';
  }
  if (/uber|ola|rapido|metro|petrol|fuel|hpcl|bpcl|ioc|indian oil|irctc|flight|indigo|air india|trip/i.test(text)) {
    return 'Transport';
  }
  if (/airtel|jio|vi|vodafone|bescom|electricity|bill|broadband|wifi|water|gas|recharge|dth/i.test(text)) {
    return 'Bills';
  }
  if (/apollo|pharmacy|medplus|netmeds|1mg|practo|hospital|clinic|dr\.|health|dental/i.test(text)) {
    return 'Health';
  }
  if (/netflix|spotify|prime|hotstar|pvr|inox|bookmyshow|youtube|movie|cinema/i.test(text)) {
    return 'Entertainment';
  }
  if (/salary|payroll|stipend|bonus/i.test(text)) {
    return 'Salary';
  }
  if (/freelance|upwork|fiverr|client|consulting/i.test(text)) {
    return 'Freelance';
  }
  return 'Other';
}

/**
 * Parses a single SMS body into a structured transaction, or returns null if not a payment SMS.
 */
export function parseSmsText(body, dateMs, address = '') {
  if (!body || typeof body !== 'string') return null;

  // Skip pure OTP verification code requests that do not represent an already completed transaction
  if (PURE_OTP_PATTERN.test(body) && !/\b(?:debited|credited|spent|paid|deducted|charged|withdrawn|transferred|is\s+successful|successful|txn\s+of)\b/i.test(body)) {
    return null;
  }

  // Must have transaction keywords
  if (!TRANSACTION_KEYWORDS.test(body)) {
    return null;
  }

  // Extract amount
  const amountMatch = body.match(AMOUNT_REGEX);
  if (!amountMatch) return null;

  const rawAmountStr = amountMatch[1] || amountMatch[2] || amountMatch[3];
  if (!rawAmountStr) return null;
  const amount = parseFloat(rawAmountStr.replace(/,/g, ''));
  if (isNaN(amount) || amount <= 0) return null;

  // Determine type: remove "credit card" / "credit limit" to avoid classifying card spending as income
  const bodyWithoutCardTerms = body.replace(/\bcredit\s+(?:card|limit|line|score)\b/gi, '');
  const isDebit = /\b(?:debited|debit|spent|paid|payment|pay|sent|withdrawn|withdraw|deducted|charged|purchase|purchased|autodebit|auto-debited|transfer to|transferred to)\b/i.test(bodyWithoutCardTerms);
  const isCredit = /\b(?:credited|credit|received|refund|refunded|deposited)\b/i.test(bodyWithoutCardTerms);

  if (!isDebit && !isCredit) return null;

  let type = 'expense';
  if (isCredit && !isDebit) {
    type = 'income';
  } else if (isCredit && isDebit) {
    if (/\b(?:debited|spent|paid|deducted|charged|sent|withdrawn)\b/i.test(bodyWithoutCardTerms)) {
      type = 'expense';
    } else {
      type = 'income';
    }
  }

  // Extract merchant / party
  let merchant = '';
  for (const pattern of MERCHANT_PATTERNS) {
    const match = body.match(pattern);
    if (match && match[1]) {
      merchant = match[1].trim();
      break;
    }
  }

  // Clean up merchant name
  merchant = merchant
    .replace(/\b(?:vpa|upi ref|ref no|account|acct|a\/c|ending in|\*+|xx+)\b/gi, '')
    .trim();

  // If no merchant found, try to identify bank
  let bankName = '';
  const searchCorpus = `${address} ${body}`.toUpperCase();
  for (const b of BANK_NAMES) {
    if (searchCorpus.includes(b)) {
      bankName = b;
      break;
    }
  }

  let title = merchant;
  if (!title || title.length < 2) {
    title = isCredit ? `${bankName || 'Bank'} Credit` : `${bankName || 'UPI'} Payment`;
  } else {
    // Format title neatly (capitalize words)
    title = title
      .split(' ')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ')
      .slice(0, 50);
  }

  const category = guessCategory(title, body);
  const txnDate = dateMs ? new Date(dateMs).toISOString() : new Date().toISOString();

  // Same fingerprint the native parser builds: "timestamp|sender|normalised body".
  // The API stores one row per fingerprint, which keeps re-imports idempotent.
  const sourceRef = `${dateMs}|${address}|${body.replace(/\s+/g, ' ').trim().slice(0, 120)}`;

  return {
    title,
    amount,
    category,
    type,
    date: txnDate,
    rawSms: body.slice(0, 160),
    sourceRef,
    source: 'sms',
  };
}

/**
 * Checks whether READ_SMS and RECEIVE_SMS permissions are currently granted without showing a popup.
 */
export async function checkSmsPermission() {
  if (Platform.OS !== 'android') return false;
  try {
    const hasRead = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS);
    const hasReceive = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECEIVE_SMS);
    return Boolean(hasRead && hasReceive);
  } catch (err) {
    return false;
  }
}

/**
 * Request SMS permissions (READ_SMS and RECEIVE_SMS) from the Android OS.
 */
export async function requestSmsPermission() {
  if (Platform.OS !== 'android') return false;

  try {
    const isGranted = await checkSmsPermission();
    if (isGranted) return true;

    const results = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.READ_SMS,
      PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
    ]);

    const readGranted =
      results[PermissionsAndroid.PERMISSIONS.READ_SMS] === PermissionsAndroid.RESULTS.GRANTED;
    const receiveGranted =
      results[PermissionsAndroid.PERMISSIONS.RECEIVE_SMS] === PermissionsAndroid.RESULTS.GRANTED;

    return Boolean(readGranted && receiveGranted);
  } catch (err) {
    console.warn('Error requesting SMS permission:', err);
    return false;
  }
}

/**
 * Reads bank SMS messages from the phone and returns parsed transactions.
 */
export async function fetchParsedBankSms(limit = 2000) {
  if (Platform.OS !== 'android' || !SmsReaderModule) {
    return [];
  }

  const hasPermission = await requestSmsPermission();
  if (!hasPermission) {
    throw new Error('READ_SMS permission was denied by user.');
  }

  await requestContactsPermission();

  const rawMessages = await SmsReaderModule.readBankSms({ limit });
  const parsedTransactions = [];

  for (const sms of rawMessages) {
    const parsed = parseSmsText(sms.body, sms.date, sms.address);
    if (parsed) {
      parsedTransactions.push(await applyContactName(parsed, sms.body, sms.address));
    }
  }

  return parsedTransactions;
}

/**
 * Configure background SMS sync endpoint and user ID in native SharedPreferences.
 */
export async function configureSmsSync(apiUrl, userId) {
  if (Platform.OS !== 'android' || !SmsReaderModule?.configureSync) {
    return false;
  }
  try {
    return await SmsReaderModule.configureSync(apiUrl, String(userId));
  } catch (err) {
    console.warn('Failed to configure native SMS sync:', err);
    return false;
  }
}

/**
 * Subscribe to real-time incoming SMS transactions received by the native BroadcastReceiver.
 */
export function subscribeToSmsEvents(onTransactionReceived) {
  if (!smsEventEmitter) {
    return () => {};
  }
  const subscription = smsEventEmitter.addListener(
    'onSmsTransactionReceived',
    (transaction) => {
      onTransactionReceived?.(transaction);
    },
  );
  return () => {
    subscription.remove();
  };
}

/* ------------------------------------------------------------------------- *
 * Contacts integration
 *
 * Bank / UPI SMS usually identify the other party by phone number - sometimes
 * hidden inside a VPA such as `9876543210@ybl`. When that number belongs to a
 * saved contact we use the contact name as the transaction title, so the ledger
 * reads "Rahul Sharma" instead of "UPI Payment".
 * ------------------------------------------------------------------------- */

export const PERM_READ_CONTACTS =
  PermissionsAndroid?.PERMISSIONS?.READ_CONTACTS || 'android.permission.READ_CONTACTS';

/** True when the address book can be read (Android only). */
export async function checkContactsPermission() {
  if (Platform.OS !== 'android') {
    return false;
  }
  try {
    return Boolean(await PermissionsAndroid.check(PERM_READ_CONTACTS));
  } catch (err) {
    return false;
  }
}

/**
 * Requests READ_CONTACTS. Contact names are an enhancement, so a denial is not
 * treated as an error - transactions simply keep the parsed merchant title.
 */
export async function requestContactsPermission() {
  if (Platform.OS !== 'android') {
    return false;
  }
  try {
    if (await checkContactsPermission()) {
      return true;
    }
    const result = await PermissionsAndroid.request(PERM_READ_CONTACTS);
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch (err) {
    return false;
  }
}

/**
 * Extracts 10 digit Indian mobile numbers from free text (deduplicated).
 * Handles `+91 98765 43210`, `9876543210` and VPA local parts
 * like `9876543210@ybl`; short numbers such as amounts are ignored.
 */
export function extractPhoneNumbers(text) {
  if (!text || typeof text !== 'string') {
    return [];
  }
  const matches = text.match(/(?:\+?91[\s-]?)?\d[\d\s-]{8,}\d/g) || [];
  const numbers = matches
    .map((value) => value.replace(/\D/g, ''))
    .filter((digits) => digits.length >= 10 && digits.length <= 13)
    .map((digits) => digits.slice(-10));
  return [...new Set(numbers)];
}

/** Resolves a single number to a contact name, or null when unknown. */
export async function resolveContactName(number) {
  if (Platform.OS !== 'android' || !SmsReaderModule?.resolveContactName) {
    return null;
  }
  try {
    return (await SmsReaderModule.resolveContactName(String(number))) || null;
  } catch (err) {
    return null;
  }
}

/**
 * Replaces the parsed merchant title with the saved contact name when one of the
 * numbers in the message belongs to the address book. The original merchant is
 * kept on `merchantTitle` for reference.
 */
export async function applyContactName(transaction, body, address = '') {
  if (!transaction) {
    return transaction;
  }
  const candidates = extractPhoneNumbers(`${body || ''} ${address || ''}`).slice(0, 3);
  for (const number of candidates) {
    const name = await resolveContactName(number);
    if (name) {
      return { ...transaction, title: name, contactName: name, merchantTitle: transaction.title };
    }
  }
  return transaction;
}
