import api from './api.js';
import { credentialsOf, describeError, normalizePhone10, requestAs, requestWithAccount } from './accountApi.js';

const WORKER_ACCOUNTS_KEY = 'kk_worker_accounts';

const getLocalWorkerAccounts = () => {
  try {
    const stored = window.localStorage.getItem(WORKER_ACCOUNTS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    return [];
  }
};

const postProfile = (profile) => {
  // Photo and sync details are not part of the profile form
  const { photoData, photoUrl, photoRemoved, needsSync, serverAuth, ...fields } = profile;
  return requestAs(profile, { method: 'post', url: '/profile', data: fields, timeout: 6000 });
};

// Runs a request as this worker. Returns { ok: true, ...data } or { ok: false, code, rejected, message }
const call = async (profile, config) => {
  try {
    const response = await requestWithAccount(profile, () => postProfile(profile), config);
    return { ...response.data, ok: true };
  } catch (err) {
    return describeError(err);
  }
};

export const profileService = {
  // Keeps a copy on this device so login also works offline
  rememberAccount(profile) {
    try {
      const phone = normalizePhone10(profile?.phone);
      if (!phone) return;
      const account = { ...profile, phone, password: String(profile.password || '1234').trim() };
      const others = getLocalWorkerAccounts().filter((a) => normalizePhone10(a.phone) !== phone);
      window.localStorage.setItem(WORKER_ACCOUNTS_KEY, JSON.stringify([account, ...others]));
    } catch (e) {
      // ignore storage errors
    }
  },

  async saveProfile(profile) {
    try {
      const response = await postProfile(profile);
      return { ok: true, profile: response.data.profile };
    } catch (err) {
      return describeError(err);
    }
  },

  async uploadPhoto(profile, photoData) {
    const blob = await (await fetch(photoData)).blob();
    return call(profile, {
      method: 'post',
      url: '/profile/photo',
      data: blob,
      headers: { 'Content-Type': 'image/jpeg' },
      timeout: 30000
    });
  },

  deletePhoto(profile) {
    return call(profile, { method: 'delete', url: '/profile/photo' });
  },

  submitApplication(profile, jobId) {
    return call(profile, { method: 'post', url: '/applications', data: { jobId }, timeout: 30000 });
  },

  getMyApplications(profile) {
    return call(profile, { method: 'get', url: '/applications/mine' });
  },

  // Login via mobile number and PIN (server first, then accounts saved on this device)
  async loginByPhone(phone, password) {
    const cleanPhone = normalizePhone10(phone);
    const cleanPass = String(password || '').trim();
    const local = getLocalWorkerAccounts().find((a) => normalizePhone10(a.phone) === cleanPhone);

    try {
      const response = await api.post('/login', { phone: cleanPhone, password: cleanPass }, { timeout: 6000 });
      const profile = {
        ...response.data.profile,
        phone: cleanPhone,
        password: cleanPass,
        serverAuth: { phone: cleanPhone, password: cleanPass },
        // A photo taken offline that has not been uploaded yet
        ...(local?.photoData ? { photoData: local.photoData } : {})
      };
      return { success: true, profile };
    } catch (err) {
      const { rejected, message } = describeError(err);
      if (rejected) return { success: false, message };
      // Otherwise (offline, or in-memory server restarted) use the account saved on this device
    }

    if (local) {
      if ([credentialsOf(local).password, String(local.password).trim()].includes(cleanPass)) {
        return { success: true, profile: local };
      }
      return { success: false, message: 'गलत पासवर्ड (Incorrect Password)। कृपया सही पासवर्ड डालें।' };
    }

    return { success: false, message: 'इस नंबर से कोई प्रोफ़ाइल नहीं मिली। कृपया नया अकाउंट बनाएं।' };
  }
};
