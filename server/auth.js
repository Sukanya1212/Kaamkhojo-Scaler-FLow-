import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { createAccount, findAccount, idOf, normalizePhone, updateAccount } from './store.js';

const scrypt = promisify(crypto.scrypt);
const MAX_FAILURES = 10;
const LOCK_MS = 15 * 60 * 1000;
const failures = new Map(); // account id -> { count, resetAt }

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = await scrypt(String(pin).trim(), salt, 32);
  return `scrypt$${salt}$${key.toString('hex')}`;
}

async function pinMatches(pin, stored) {
  const value = String(stored ?? '');
  if (!value.startsWith('scrypt$')) return value.trim() === String(pin).trim(); // saved before hashing existed
  const [, salt, hex] = value.split('$');
  const key = await scrypt(String(pin).trim(), salt, 32);
  return crypto.timingSafeEqual(key, Buffer.from(hex, 'hex'));
}

/** Checks a PIN, blocking repeated guesses. Upgrades old plain-text PINs to a hash. */
export async function checkPin(account, pin) {
  const key = idOf(account);
  const record = failures.get(key);
  if (record && record.resetAt < Date.now()) failures.delete(key);
  else if (record?.count >= MAX_FAILURES) {
    throw new HttpError(429, 'RATE_LIMITED', 'बहुत बार गलत पिन डाला गया। कृपया 15 मिनट बाद कोशिश करें।');
  }

  if (!(await pinMatches(pin, account.password))) {
    const current = failures.get(key) || { count: 0, resetAt: Date.now() + LOCK_MS };
    failures.set(key, { ...current, count: current.count + 1 });
    throw new HttpError(401, 'BAD_PIN', 'गलत पासवर्ड (Incorrect Password)। कृपया सही पासवर्ड डालें।');
  }

  failures.delete(key);
  if (!String(account.password).startsWith('scrypt$')) {
    await updateAccount(account, { password: await hashPin(pin) });
  }
}

// "Authorization: Basic base64(phone:pin)"
function readCredentials(req) {
  const [scheme, encoded] = String(req.headers.authorization || '').split(' ');
  const decoded = scheme === 'Basic' && encoded ? Buffer.from(encoded, 'base64').toString('utf8') : '';
  const split = decoded.indexOf(':');
  if (split < 1) throw new HttpError(401, 'LOGIN_REQUIRED', 'कृपया पहले लॉगिन करें।');
  return { phone: normalizePhone(decoded.slice(0, split)), pin: decoded.slice(split + 1) };
}

/** Express middleware: sets req.account, or answers 401 */
export const requireAccount = (kind) => async (req, res, next) => {
  try {
    const { phone, pin } = readCredentials(req);
    const account = await findAccount(kind, phone);
    if (!account) throw new HttpError(401, 'ACCOUNT_NOT_FOUND', 'इस नंबर से कोई प्रोफ़ाइल नहीं मिली।');
    await checkPin(account, pin);
    req.account = account;
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Creates the account, or updates the one the credentials belong to.
 * The credentials are the last ones the server accepted, so the phone number itself can be changed.
 */
export async function upsertAccount(kind, req, allowedFields) {
  const credentials = readCredentials(req);
  const phone = normalizePhone(req.body.phone);
  if (phone.length !== 10) throw new HttpError(400, 'INVALID_PHONE', 'कृपया 10 अंकों का सही मोबाइल नंबर डालें।');

  const current = await findAccount(kind, credentials.phone);
  const owner = phone === credentials.phone ? current : await findAccount(kind, phone);
  const phoneTaken = new HttpError(409, 'PHONE_TAKEN', 'यह मोबाइल नंबर पहले से रजिस्टर है। कृपया लॉगिन करें।');
  if (owner && (!current || idOf(owner) !== idOf(current))) throw phoneTaken;
  if (current) {
    try {
      await checkPin(current, credentials.pin);
    } catch (err) {
      // Someone filling the sign-up form with a registered number should be told to log in
      throw err.code === 'BAD_PIN' ? phoneTaken : err;
    }
  }

  const pin = String(req.body.password || credentials.pin).trim();
  if (!pin) throw new HttpError(400, 'INVALID_PIN', 'कृपया पासवर्ड या पिन डालें।');

  const fields = { phone };
  for (const key of allowedFields) {
    if (req.body[key] !== undefined) fields[key] = req.body[key];
  }
  if (!current || pin !== credentials.pin.trim()) fields.password = await hashPin(pin);

  if (current) return updateAccount(current, fields);
  try {
    return await createAccount(kind, fields);
  } catch (err) {
    if (err.code !== 11000) throw err;
    // Another request created this account a moment ago: fine if it was the same person
    const created = await findAccount(kind, phone);
    await checkPin(created, pin);
    return created;
  }
}
