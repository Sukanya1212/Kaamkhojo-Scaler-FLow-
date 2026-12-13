import React, { createContext, useContext, useState, useEffect } from 'react';
import { defaultWorkerProfile, sampleInitialApplications, sampleJobs } from '../data/sampleJobs';
import { profileService } from '../services/profileService';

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

  // Apply for a job
  const applyForJob = (job) => {
    // Check if already applied
    const existing = applications.find(app => app.jobId === job.id);
    if (existing) {
      return { success: false, alreadyApplied: true, application: existing };
    }

    const newApplication = {
      id: `app-${Date.now()}`,
      jobId: job.id,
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

    setApplications(prev => [newApplication, ...prev]);
    return { success: true, application: newApplication };
  };

  const updateProfile = async (updatedFields) => {
    const updated = {
      ...(profile || {}),
      ...updatedFields,
      ...(referredBy && !profile?.referredBy ? { referredBy } : {})
    };
    setProfile(updated);
    // Explicitly send POST request to MongoDB backend API
    await profileService.saveProfile(updated);
  };

  const logout = () => {
    setProfile(null);
    localStorage.removeItem('kk_worker_profile');
    localStorage.removeItem('kk_applications');
    setApplications([]);
  };

  const hasApplied = (jobId) => {
    return applications.some(app => app.jobId === jobId);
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
        setReferredBy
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
