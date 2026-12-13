import api from './api';

const WORKER_ACCOUNTS_KEY = 'kk_worker_accounts';
const normalizePhone10 = (phone = '') => String(phone).replace(/\D/g, '').slice(-10);

const getLocalWorkerAccounts = () => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem(WORKER_ACCOUNTS_KEY);
      return stored ? JSON.parse(stored) : [];
    }
  } catch (e) {
    // ignore storage errors
  }
  return [];
};

const upsertLocalWorkerAccount = (profileData) => {
  try {
    const cleanPhone = normalizePhone10(profileData?.phone);
    if (!cleanPhone || typeof window === 'undefined' || !window.localStorage) return;

    const normalized = {
      ...profileData,
      phone: cleanPhone,
      password: String(profileData.password || '1234').trim()
    };

    const accounts = getLocalWorkerAccounts();
    const idx = accounts.findIndex((a) => normalizePhone10(a.phone) === cleanPhone);
    if (idx >= 0) {
      accounts[idx] = { ...accounts[idx], ...normalized };
    } else {
      accounts.unshift(normalized);
    }
    window.localStorage.setItem(WORKER_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch (e) {
    // ignore storage errors
  }
};

export const profileService = {
  // Save profile to local accounts registry + MongoDB Atlas via backend API
  async saveProfile(profileData) {
    // Always persist in local registry so re-login works even offline or after in-memory server restarts
    upsertLocalWorkerAccount(profileData);

    try {
      console.log('🚀 [profileService] Sending POST /api/profile to backend...');
      const response = await api.post('/profile', profileData, { timeout: 4000 });
      if (response?.data?.success) {
        console.log('✅ [profileService] Profile saved:', response.data.profile);
        return response.data.profile;
      }
    } catch (err) {
      console.warn('⚠️ [profileService] Backend API failed or offline, saved locally:', err.message);
    }
    return profileData;
  },

  // Fetch profile from MongoDB Atlas via backend API
  async getProfile() {
    try {
      const response = await api.get('/profile', { timeout: 3000 });
      if (response?.data?.profile) {
        return response.data.profile;
      }
    } catch (err) {
      // fallback
    }
    return null;
  },

  // Login via mobile number and password (Backend API + resilient local accounts fallback)
  async loginByPhone(phone, password) {
    const cleanPhone = normalizePhone10(phone);
    const cleanPass = String(password || '').trim();

    try {
      const response = await api.post(
        '/login',
        { phone: cleanPhone, password: cleanPass },
        { timeout: 4000 }
      );
      if (response?.data?.success && response.data.profile) {
        upsertLocalWorkerAccount(response.data.profile);
        return { success: true, profile: response.data.profile };
      }
    } catch (err) {
      // If server explicitly rejected password (401), surface that error immediately
      if (err?.response?.status === 401) {
        return {
          success: false,
          message: err.response?.data?.message || 'गलत पासवर्ड (Incorrect Password)। कृपया सही पासवर्ड डालें।'
        };
      }
      // Otherwise (offline, deployed frontend-only, or in-memory server reset -> 404), fall back to local registry
    }

    // Check persistent local worker accounts registry
    const localAccounts = getLocalWorkerAccounts();
    const matched = localAccounts.find((a) => normalizePhone10(a.phone) === cleanPhone);
    if (matched) {
      if (!matched.password || String(matched.password).trim() === cleanPass) {
        return { success: true, profile: matched };
      }
      return {
        success: false,
        message: 'गलत पासवर्ड (Incorrect Password)। कृपया सही पासवर्ड डालें।'
      };
    }

    return {
      success: false,
      message: 'इस नंबर से कोई प्रोफ़ाइल नहीं मिली। कृपया नया अकाउंट बनाएं।'
    };
  }
};
