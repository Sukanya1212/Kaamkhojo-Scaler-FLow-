import api from './api';

export const profileService = {
  // Save profile to MongoDB Atlas via backend API
  async saveProfile(profileData) {
    try {
      console.log('🚀 [profileService] Sending POST /api/profile to MongoDB Atlas backend...');
      const response = await api.post('/profile', profileData, { timeout: 4000 });
      if (response?.data?.success) {
        console.log('✅ [profileService] Profile saved in MongoDB Atlas:', response.data.profile);
        return response.data.profile;
      }
    } catch (err) {
      console.warn('⚠️ [profileService] Backend API failed or offline, saving locally:', err.message);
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

  // Login via mobile number and password
  async loginByPhone(phone, password) {
    try {
      const response = await api.post('/login', { phone, password }, { timeout: 4000 });
      if (response?.data?.success && response.data.profile) {
        return { success: true, profile: response.data.profile };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed or incorrect credentials';
      return { success: false, message: msg };
    }
    return { success: false, message: 'Server not reachable' };
  }
};
