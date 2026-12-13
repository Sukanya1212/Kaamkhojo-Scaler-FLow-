import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { profileService } from '../services/profileService';
import { credentialsOf } from '../services/accountApi';
import { notificationService } from '../services/notificationService';
import { playEarcon } from '../services/voiceService';

// "wjob-sync-<contractor job id>-<n>" is this browser's own copy of a contractor's job
const SYNCED_JOB_ID = /^wjob-sync-(.+)-\d+$/;

const WorkerContext = createContext(null);

export const WorkerProvider = ({ children }) => {
  // 1. Language state: 'hi-IN' (default) or 'en-IN'
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('kk_language') || 'hi-IN';
  });

  // App Mode: 'worker' | 'contractor'
  const [appMode, setAppMode] = useState(() => {
    return localStorage.getItem('kk_app_mode') || 'worker';
  });

  // 2. Worker Profile: null initially if not created by user yet
  const [profile, setProfile] = useState(() => {
    const saved = localStorage.getItem('kk_worker_profile');
    return saved ? JSON.parse(saved) : null;
  });

  // User current location state
  const [userLocation, setUserLocation] = useState(() => {
    const saved = localStorage.getItem('kk_user_location');
    return saved ? JSON.parse(saved) : { city: 'Kanpur', isAllowed: false };
  });

  // 3. Submitted applications: clean empty array for new users, only real submitted jobs appear
  const [applications, setApplications] = useState(() => {
    const saved = localStorage.getItem('kk_applications');
    return saved ? JSON.parse(saved) : [];
  });

  // 4. Current voice search query / parsed filter state
  const [activeVoiceSearch, setActiveVoiceSearch] = useState({
    skill: null,
    skillLabel: null,
    location: null,
    radius: null,
    minWage: null,
    rawQuery: '',
    confirmed: false
  });

  // 5. Toast / audio announcement state
  const [feedbackMessage, setFeedbackMessage] = useState(null);

  // 6. Referral attribution (WhatsApp voice-note referrals)
  const [referredBy, setReferredBy] = useState(() => {
    return localStorage.getItem('kk_referred_by') || null;
  });

  useEffect(() => {
    if (referredBy) {
      localStorage.setItem('kk_referred_by', referredBy);
    }
  }, [referredBy]);

  useEffect(() => {
    localStorage.setItem('kk_language', language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('kk_app_mode', appMode);
  }, [appMode]);

  useEffect(() => {
    if (profile) {
      localStorage.setItem('kk_worker_profile', JSON.stringify(profile));
    } else {
      localStorage.removeItem('kk_worker_profile');
    }
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('kk_user_location', JSON.stringify(userLocation));
  }, [userLocation]);

  useEffect(() => {
    localStorage.setItem('kk_applications', JSON.stringify(applications));
  }, [applications]);

  /* ---------- Server sync ----------
   * Changes show immediately and are saved on this device. Requests then run one at a time,
   * and whatever fails (no internet) is retried when the app opens or comes back online.
   */
  const profileRef = useRef(profile);
  const applicationsRef = useRef(applications);
  const queueRef = useRef(Promise.resolve());
  const sessionRef = useRef(0); // changes on logout, so late replies are ignored

  const commitProfile = (next) => {
    profileRef.current = next;
    setProfile(next);
  };

  const patchProfile = (fields) => {
    commitProfile({ ...profileRef.current, ...fields });
    profileService.rememberAccount(profileRef.current);
  };

  const commitApplications = (next) => {
    applicationsRef.current = next;
    setApplications(next);
  };

  const patchApplication = (id, fields) =>
    commitApplications(applicationsRef.current.map((app) => (app.id === id ? { ...app, ...fields } : app)));

  const enqueue = (task) => {
    const session = sessionRef.current;
    const isCurrent = () => session === sessionRef.current && Boolean(profileRef.current);
    const run = queueRef.current.then(() => (isCurrent() ? task(isCurrent) : { ok: false }));
    queueRef.current = run.catch((err) => console.warn('[KaamKhojo sync]', err));
    return run;
  };

  const pushProfile = async (isCurrent) => {
    const sent = profileRef.current;
    const result = await profileService.saveProfile(sent);
    if (!isCurrent()) return result;
    if (result.ok) {
      patchProfile({
        needsSync: false,
        serverAuth: credentialsOf({ phone: sent.phone, password: sent.password }),
        photoUrl: profileRef.current.photoRemoved ? null : result.profile.photoUrl || null
      });
    } else if (!result.rejected) {
      patchProfile({ needsSync: true });
    }
    return result;
  };

  const pushPhoto = async (isCurrent) => {
    const { photoData, photoRemoved } = profileRef.current;
    if (photoData) {
      const result = await profileService.uploadPhoto(profileRef.current, photoData);
      // Skip if the worker picked another photo meanwhile: that one is next in the queue
      if (result.ok && isCurrent() && profileRef.current.photoData === photoData) {
        patchProfile({ photoData: null, photoUrl: result.photoUrl });
      }
      return result;
    }
    if (photoRemoved) {
      const result = await profileService.deletePhoto(profileRef.current);
      if (result.ok && isCurrent()) patchProfile({ photoRemoved: false });
      return result;
    }
    return { ok: true };
  };

  const pushApplication = async (app, isCurrent) => {
    const [, contractorJobId] = SYNCED_JOB_ID.exec(app.jobId) || [];
    const result = await profileService.submitApplication(profileRef.current, contractorJobId || app.jobId);
    if (!isCurrent()) return;
    if (result.ok) {
      patchApplication(app.id, { syncState: 'sent', serverId: result.application._id });
    } else if (result.code === 'JOB_NOT_FOUND' && !contractorJobId) {
      patchApplication(app.id, { syncState: 'local' }); // built-in sample job, no real contractor
    }
  };

  const pullApplications = async (isCurrent) => {
    const result = await profileService.getMyApplications(profileRef.current);
    if (!result.ok || !isCurrent()) return;

    const fromServer = new Map(result.applications.map((app) => [app._id, app]));
    const known = applicationsRef.current.map((app) => {
      const latest = fromServer.get(app.serverId);
      if (!latest) return app;
      fromServer.delete(app.serverId);
      return {
        ...app,
        status: latest.status,
        statusHi: latest.statusHi || app.statusHi,
        statusDesc: latest.statusDesc || app.statusDesc
      };
    });
    // Applied from another phone
    const added = [...fromServer.values()].map((app) => ({
      id: app._id,
      serverId: app._id,
      syncState: 'sent',
      jobId: app.jobId,
      jobTitle: app.jobTitle,
      contractorName: app.contractorName,
      siteContact: app.contractorPhone,
      location: app.location,
      dailyWage: app.dailyWage,
      appliedDate: String(app.createdAt).split('T')[0],
      status: app.status,
      statusHi: app.statusHi,
      statusDesc: app.statusDesc
    }));
    commitApplications([...added, ...known]);
  };

  const syncWithServer = () =>
    enqueue(async (isCurrent) => {
      if (profileRef.current.needsSync) await pushProfile(isCurrent);
      if (isCurrent()) await pushPhoto(isCurrent);
      for (const app of applicationsRef.current.filter((a) => a.syncState === 'pending')) {
        if (isCurrent()) await pushApplication(app, isCurrent);
      }
      if (isCurrent()) await pullApplications(isCurrent);
    });

  useEffect(() => {
    if (!profile?.phone) return undefined;
    syncWithServer();
    window.addEventListener('online', syncWithServer);
    return () => window.removeEventListener('online', syncWithServer);
  }, [profile?.phone]);

  // Apply for a job
  const applyForJob = (job) => {
    const jobId = job._id || job.id;
    const existing = applicationsRef.current.find((app) => app.jobId === jobId);
    if (existing) {
      return { success: false, alreadyApplied: true, application: existing };
    }

    const worker = profileRef.current;
    const newApplication = {
      id: `app-${Date.now()}`,
      jobId,
      syncState: 'pending',
      workerName: worker?.name,
      workerPhone: worker?.phone,
      skill: worker?.primarySkillLabel || worker?.primarySkill,
      experience: worker?.experience,
      jobTitle: job.title,
      contractorName: job.contractor.name,
      location: job.location,
      dailyWage: job.dailyWage,
      appliedDate: new Date().toISOString().split('T')[0],
      appliedDateFormatted: 'अभी-अभी (Just now)',
      status: 'Applied',
      statusHi: 'आवेदन भेजा गया (Applied)',
      statusDesc: 'आपका आवेदन ठेकेदार को भेज दिया गया है। वे जल्द ही आपसे संपर्क करेंगे।',
      siteContact: job.contractor.phone
    };

    commitApplications([newApplication, ...applicationsRef.current]);
    enqueue((isCurrent) => pushApplication(newApplication, isCurrent));
    return { success: true, application: newApplication };
  };

  // Resolves to { ok } or { ok: false, rejected, message }. A rejected change is undone.
  const updateProfile = (updatedFields) => {
    const previous = profileRef.current;
    commitProfile({
      ...(previous || {}),
      ...updatedFields,
      needsSync: true,
      ...(referredBy && !previous?.referredBy ? { referredBy } : {})
    });

    const saved = enqueue(async (isCurrent) => {
      const result = await pushProfile(isCurrent);
      if (result.rejected && isCurrent()) commitProfile(previous);
      return result;
    });
    enqueue(pushPhoto);
    return saved;
  };

  // photoData: JPEG data URL, or null to remove the photo
  const updatePhoto = (photoData) => {
    patchProfile(
      photoData
        ? { photoData, photoRemoved: false }
        : { photoData: null, photoUrl: null, photoRemoved: true }
    );
    return enqueue(pushPhoto);
  };

  // Skill-matched job notifications
  const [notifications, setNotifications] = useState([]);
  const [latestIncomingAlert, setLatestIncomingAlert] = useState(null);
  const seenNotifIdsRef = useRef(
    new Set(JSON.parse(localStorage.getItem('kk_seen_notif_ids') || '[]'))
  );

  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  const refreshNotifications = async () => {
    const activeProfile = profileRef.current;
    if (!activeProfile?.phone) return;
    const data = await notificationService.getNotifications(activeProfile);
    if (!data) return;

    const list = data.notifications || [];
    setNotifications(list);

    // Find brand-new unread notifications we haven't alerted on yet
    const freshUnread = list.filter((n) => !n.read && !seenNotifIdsRef.current.has(String(n._id)));
    if (freshUnread.length > 0) {
      freshUnread.forEach((n) => seenNotifIdsRef.current.add(String(n._id)));
      try {
        const recentIds = [...seenNotifIdsRef.current].slice(-50);
        localStorage.setItem('kk_seen_notif_ids', JSON.stringify(recentIds));
      } catch (e) {}

      const newest = freshUnread[0];
      playEarcon('success');
      setLatestIncomingAlert(newest);
      notificationService.showBrowserNotification(newest, language === 'hi-IN');
    }
  };

  useEffect(() => {
    if (!profile?.phone || appMode !== 'worker') {
      if (!profile?.phone) setNotifications([]);
      return undefined;
    }

    refreshNotifications();
    const interval = setInterval(refreshNotifications, 15000);
    const onFocus = () => refreshNotifications();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [profile?.phone, appMode, language]);

  const markNotificationAsRead = async (notifId) => {
    setNotifications((prev) =>
      prev.map((n) => (n._id === notifId ? { ...n, read: true } : n))
    );
    if (latestIncomingAlert?._id === notifId) {
      setLatestIncomingAlert(null);
    }
    await notificationService.markRead(profileRef.current, notifId);
  };

  const markAllNotificationsAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setLatestIncomingAlert(null);
    await notificationService.markAllRead(profileRef.current);
  };

  const dismissIncomingAlert = () => setLatestIncomingAlert(null);

  const logout = () => {
    sessionRef.current += 1;
    commitProfile(null);
    commitApplications([]);
    setNotifications([]);
    setLatestIncomingAlert(null);
  };

  const hasApplied = (jobId) => {
    return Boolean(jobId) && applications.some(app => app.jobId === jobId);
  };

  return (
    <WorkerContext.Provider
      value={{
        language,
        setLanguage,
        appMode,
        setAppMode,
        profile,
        updateProfile,
        updatePhoto,
        syncWithServer,
        logout,
        userLocation,
        setUserLocation,
        applications,
        applyForJob,
        hasApplied,
        activeVoiceSearch,
        setActiveVoiceSearch,
        feedbackMessage,
        setFeedbackMessage,
        referredBy,
        setReferredBy,
        notifications,
        unreadNotificationCount,
        latestIncomingAlert,
        dismissIncomingAlert,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        refreshNotifications
      }}
    >
      {children}
    </WorkerContext.Provider>
  );
};

export const useWorker = () => {
  const context = useContext(WorkerContext);
  if (!context) {
    throw new Error('useWorker must be used within a WorkerProvider');
  }
  return context;
};
