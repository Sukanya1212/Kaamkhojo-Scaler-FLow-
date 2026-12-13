import api from './api.js';

const REFERRAL_STORAGE_KEY = 'kk_referral_stats';

/**
 * Share & WhatsApp Voice-Note Referral Service
 * Enables 1-tap WhatsApp job alert forwarding + optional recorded voice note via Web Share API.
 */
export const shareService = {
  getReferralCode(profile) {
    if (!profile) return 'guest-karigar';
    if (profile.referralCode) return profile.referralCode;
    const digits = (profile.phone || '').replace(/\D/g, '').slice(-6);
    return digits ? `KK-${digits}` : `KK-${(profile.name || 'worker').slice(0, 4).toUpperCase()}`;
  },

  buildJobShareUrl(job, profile) {
    const jobId = job?._id || job?.id || 'job-1';
    const refCode = this.getReferralCode(profile);
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'http://localhost:3000';
    return `${origin}/jobs/${jobId}?ref=${encodeURIComponent(refCode)}&audio=1`;
  },

  buildHindiVoiceScript(job) {
    const cleanTitle = (job?.skillLabel || job?.title || 'काम').replace(/\(.*?\)/g, '').trim();
    return `कामखोजो पर नया काम मिला है! ${cleanTitle} की ज़रूरत है। स्थान: ${job?.location || job?.city || 'उत्तर प्रदेश'}। रोज़ाना दिहाड़ी ₹${job?.dailyWage || 700} नकद, 0% कमीशन। कुल ${job?.workersRequired || 1} कारीगर चाहिए, काम ${job?.workStarts || 'जल्द'} शुरू होगा।`;
  },

  buildWhatsAppMessage(job, profile, isHi = true) {
    const shareUrl = this.buildJobShareUrl(job, profile);
    const title = job?.title || job?.skillLabel || 'Daily Wage Job';
    const wage = job?.dailyWage || 700;
    const loc = job?.location || job?.city || 'Kanpur';
    const starts = job?.workStarts || 'Tomorrow';

    if (isHi) {
      return (
        `🔊 *कामखोजो — ऑडियो जॉब अलर्ट (0% कमीशन)*\n\n` +
        `🔨 *काम:* ${title}\n` +
        `📍 *जगह:* ${loc}\n` +
        `💰 *दिहाड़ी:* ₹${wage}/दिन (नकद)\n` +
        `📅 *शुरुआत:* ${starts}\n\n` +
        `🎧 *आवाज़ में सुनें और 1-क्लिक में अप्लाई करें:*\n${shareUrl}\n\n` +
        `_(कारीगरों के लिए 100% मुफ़्त — अपने दोस्त को भी भेजें)_`
      );
    }

    return (
      `🔊 *KaamKhojo — Audio Job Alert (0% Commission)*\n\n` +
      `🔨 *Role:* ${title}\n` +
      `📍 *Location:* ${loc}\n` +
      `💰 *Daily Wage:* ₹${wage}/day\n` +
      `📅 *Starts:* ${starts}\n\n` +
      `🎧 *Listen & Apply in 1 Tap:*\n${shareUrl}\n\n` +
      `_(100% Free Forever for Workers)_`
    );
  },

  /**
   * 1-tap WhatsApp share (opens native share sheet or WhatsApp URL).
   * If audioBlob is provided and browser supports Web Share API Level 2 with files,
   * attaches the recorded audio note directly!
   */
  async shareJobOnWhatsApp({ job, profile, isHi = true, audioBlob = null }) {
    const text = this.buildWhatsAppMessage(job, profile, isHi);
    const url = this.buildJobShareUrl(job, profile);
    const jobId = job?._id || job?.id;
    const refCode = this.getReferralCode(profile);

    // Track referral share asynchronously
    this.trackReferralEvent({ jobId, refCode, type: audioBlob ? 'voice_note_share' : 'whatsapp_share' });

    // Try native Web Share API with audio file if available (Android Chrome -> WhatsApp)
    if (audioBlob && typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
      try {
        const ext = audioBlob.type?.includes('ogg') ? 'ogg' : 'webm';
        const audioFile = new File([audioBlob], `kaamkhojo-job-alert.${ext}`, {
          type: audioBlob.type || 'audio/webm'
        });

        if (navigator.canShare({ files: [audioFile] })) {
          await navigator.share({
            title: job?.title || 'KaamKhojo Job Alert',
            text,
            files: [audioFile]
          });
          return { shared: true, mode: 'native_audio' };
        }
      } catch (err) {
        if (err?.name === 'AbortError') {
          return { shared: false, cancelled: true };
        }
      }
    }

    // Fallback: Direct WhatsApp deep link (works on mobile & desktop)
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
    return { shared: true, mode: 'whatsapp_url', url };
  },

  async trackReferralEvent({ jobId, refCode, type = 'whatsapp_share' }) {
    // Update local stats immediately
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const current = JSON.parse(window.localStorage.getItem(REFERRAL_STORAGE_KEY) || '{}');
        current.totalShares = (current.totalShares || 0) + 1;
        current.lastSharedAt = new Date().toISOString();
        window.localStorage.setItem(REFERRAL_STORAGE_KEY, JSON.stringify(current));
      }
    } catch (e) {
      // ignore storage errors
    }

    // Notify backend API (fire-and-forget resilient)
    try {
      await api.post('/referrals/track', { jobId, refCode, type }, { timeout: 2500 });
    } catch (e) {
      // Offline resilient
    }
  }
};
