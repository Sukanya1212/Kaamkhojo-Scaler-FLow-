import api from './api.js';

export const normalizePhone10 = (phone = '') => String(phone).replace(/\D/g, '').slice(-10);

// Errors the user has to fix. Anything else (offline, server asleep) is retried later.
const REJECTIONS = ['PHONE_TAKEN', 'BAD_PIN', 'INVALID_PHONE', 'INVALID_PIN', 'RATE_LIMITED'];

export function describeError(err) {
  const { code = 'NETWORK', message } = err?.response?.data || {};
  return { ok: false, code, rejected: REJECTIONS.includes(code), message };
}

// serverAuth holds the phone and PIN the server last accepted, so either can be edited offline
export const credentialsOf = (account) =>
  account.serverAuth || {
    phone: normalizePhone10(account.phone),
    password: String(account.password || '1234').trim()
  };

function authHeader(account) {
  const { phone, password } = credentialsOf(account);
  const bytes = new TextEncoder().encode(`${phone}:${password}`);
  return `Basic ${btoa(String.fromCharCode(...bytes))}`;
}

export const requestAs = (account, config) =>
  api.request({ ...config, headers: { ...config.headers, Authorization: authHeader(account) } });

/** Like requestAs, but first creates the account on the server if it was only ever saved on this device. */
export async function requestWithAccount(account, saveAccount, config) {
  try {
    return await requestAs(account, config);
  } catch (err) {
    if (err?.response?.data?.code !== 'ACCOUNT_NOT_FOUND') throw err;
    await saveAccount();
    return requestAs(account, config);
  }
}
