import { requestAs } from './accountApi.js';
import { localizeText } from '../utils/localize.js';

/**
 * Worker Skill-Matched Job Notifications Service
 * - Fetches skill-matched alerts from Express/MongoDB backend
 * - Triggers native browser notifications (free Notification API) when permitted
 */
export const notificationService = {
  async getNotifications(profile) {
    if (!profile?.phone) return { notifications: [], unreadCount: 0 };
    try {
      const res = await requestAs(profile, {
        method: 'get',
        url: '/notifications',
        timeout: 6000
      });
      if (res?.data?.success) {
        return {
          notifications: res.data.notifications || [],
          unreadCount: res.data.unreadCount || 0
        };
      }
    } catch (e) {
      // Offline / backend asleep
    }
    return null;
  },

  async markRead(profile, notifId) {
    if (!profile?.phone || !notifId) return;
    try {
      await requestAs(profile, {
        method: 'patch',
        url: `/notifications/${notifId}/read`,
        timeout: 4000
      });
    } catch (e) {
      // ignore offline error
    }
  },

  async markAllRead(profile) {
    if (!profile?.phone) return;
    try {
      await requestAs(profile, {
        method: 'patch',
        url: '/notifications/read-all',
        timeout: 4000
      });
    } catch (e) {
      // ignore offline error
    }
  },

  isBrowserNotificationSupported() {
    return typeof window !== 'undefined' && 'Notification' in window;
  },

  getPermission() {
    if (!this.isBrowserNotificationSupported()) return 'unsupported';
    return window.Notification.permission; // 'default' | 'granted' | 'denied'
  },

  async requestPermission() {
    if (!this.isBrowserNotificationSupported()) return 'unsupported';
    try {
      return await window.Notification.requestPermission();
    } catch (e) {
      return 'denied';
    }
  },

  showBrowserNotification(notif, isHi = true) {
    if (!this.isBrowserNotificationSupported()) return;
    if (window.Notification.permission !== 'granted') return;

    try {
      const title = localizeText(notif.jobTitle, isHi);
      const heading = isHi ? `🔔 नया काम मिला: ${title}` : `🔔 New Job Match: ${title}`;
      const body = isHi
        ? `₹${notif.dailyWage}/दिन • ${notif.location || notif.city} • ${notif.contractorName}`
        : `₹${notif.dailyWage}/day • ${notif.location || notif.city} • ${notif.contractorName}`;

      const browserNotif = new window.Notification(heading, {
        body,
        tag: `kk-job-${notif.jobId}`
      });

      browserNotif.onclick = () => {
        window.focus();
        window.location.href = `/jobs/${notif.jobId}`;
        browserNotif.close();
      };
    } catch (e) {
      // Some mobile browsers require ServiceWorkerRegistration for notifications
    }
  }
};
