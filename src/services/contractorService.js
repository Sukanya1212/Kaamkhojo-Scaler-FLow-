import { sampleContractorJobs, defaultContractorProfile } from '../data/sampleContractorJobs.js';
import { sampleJobs } from '../data/sampleJobs.js';
import api from './api.js';

// Local storage keys
const CONTRACTOR_JOBS_KEY = 'kk_contractor_jobs';
const PUBLISHED_CROSS_JOBS_KEY = 'kk_published_worker_jobs';
const CONTRACTOR_PROFILE_KEY = 'kk_contractor_profile';
const CONTRACTOR_ACCOUNTS_KEY = 'kk_contractor_accounts';

const normalizePhone10 = (phone = '') => String(phone).replace(/\D/g, '').slice(-10);

// Safe memory storage fallback for SSR/Node environments
const memoryStorage = new Map();
export const safeStorage = {
  getItem(key) {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
    return memoryStorage.get(key) || null;
  },
  setItem(key, value) {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    } else {
      memoryStorage.set(key, value);
    }
  }
};

/**
 * Contractor Service
 * Handles listing, publishing, updating job status, and syncing created jobs
 * into the main Worker Mode dataset so workers can immediately discover them!
 */
export const contractorService = {
  // Get all contractor posted jobs strictly isolated by logged-in contractor
  getPostedJobs() {
    try {
      const currentContractor = this.getContractorProfile();
      // If contractor is not logged in / profile not created yet, return empty list
      if (!currentContractor) {
        return [];
      }

      const currentPhone = (currentContractor.phone || '').replace(/\D/g, '').slice(-10);
      const currentId = currentContractor.id;

      const stored = safeStorage.getItem(CONTRACTOR_JOBS_KEY);
      let allJobs = stored ? JSON.parse(stored) : [];

      // If user is the demo contractor (phone ending in 43210 or id contractor-1)
      // and no jobs are stored yet, populate sampleContractorJobs for the demo account
      if (allJobs.length === 0 && (currentPhone === '9876543210' || currentId === 'contractor-1')) {
        allJobs = [...sampleContractorJobs];
        safeStorage.setItem(CONTRACTOR_JOBS_KEY, JSON.stringify(allJobs));
      }

      // Filter strictly for this contractor: one contractor CANNOT see another contractor's jobs
      const myJobs = allJobs.filter(job => {
        const jobPhone = (job.contractorPhone || '').replace(/\D/g, '').slice(-10);
        const jobId = job.contractorId;
        const matchesPhone = Boolean(currentPhone && jobPhone && jobPhone === currentPhone);
        const matchesId = Boolean(currentId && jobId && jobId === currentId);
        return matchesPhone || matchesId;
      });

      return myJobs;
    } catch (e) {
      console.warn('Error reading contractor jobs from storage:', e);
      return [];
    }
  },

  // Get job by ID (only within active contractor's scope)
  getJobById(id) {
    const list = this.getPostedJobs();
    return list.find(j => j.id === id) || null;
  },

  // Publish a new contractor job
  publishJob(jobData) {
    const activeContractor = this.getContractorProfile() || defaultContractorProfile;

    const stored = safeStorage.getItem(CONTRACTOR_JOBS_KEY);
    let allJobs = stored ? JSON.parse(stored) : [];

    const newId = `cjob-${Date.now()}`;
    const totalQty = (jobData.workers || []).reduce((acc, w) => acc + (parseInt(w.quantity, 10) || 1), 0);
    const primaryWorker = jobData.workers?.[0];

    const title = jobData.title || (
      jobData.workers?.length > 1
        ? `${jobData.workers.map(w => w.skill).join(' & ')} Required`
        : `${primaryWorker?.skill || 'Worker'} Required (${jobData.location})`
    );

    const newContractorJob = {
      id: newId,
      contractorId: activeContractor.id,
      contractorName: activeContractor.company || activeContractor.name,
      contractorPhone: activeContractor.phone,
      title: title,
      location: jobData.location ? `${jobData.location}, UP` : 'Kanpur',
      city: jobData.location || 'Kanpur',
      distance: 1.8,
      status: 'Active',
      statusHi: 'सक्रिय (Active)',
      createdAt: new Date().toISOString().split('T')[0],
      createdAtFormatted: 'आज (Today)',
      startDate: jobData.startDate || 'Tomorrow (कल से)',
      paymentType: jobData.paymentType || 'Daily Cash (रोजाना नकद)',
      duration: jobData.duration || '7 Days (7 दिन)',
      workers: jobData.workers || [],
      totalWorkersRequired: totalQty,
      totalWorkersHired: 0,
      applicationsCount: 0,
      workDescription: jobData.workDescription || `Required ${totalQty} skilled workers in ${jobData.location}. Direct daily payment on site.`,
      workDescriptionHi: jobData.workDescriptionHi || `${jobData.location} में ${totalQty} कारीगरों की तत्काल जरूरत। साइट पर रोजाना नकद भुगतान।`,
      isUrgent: Boolean(jobData.isUrgent),
      isFeatured: Boolean(jobData.isFeatured),
      boostPlan: jobData.boostPlan || 'free',
      smsBlast: jobData.smsBlast || { sent: false, recipientCount: 0 },
      applications: []
    };

    const updatedJobs = [newContractorJob, ...allJobs];
    safeStorage.setItem(CONTRACTOR_JOBS_KEY, JSON.stringify(updatedJobs));

    // CRITICAL REQUIREMENT: Sync into Worker Mode jobs dataset so workers can discover it!
    this.syncToWorkerDataset(newContractorJob);

    // Fire-and-forget sync to backend API
    api.post('/jobs', newContractorJob, { timeout: 2500 }).catch(() => {});

    return newContractorJob;
  },

  // Sync contractor job to worker dataset
  syncToWorkerDataset(contractorJob) {
    try {
      const storedCross = safeStorage.getItem(PUBLISHED_CROSS_JOBS_KEY);
      let crossList = storedCross ? JSON.parse(storedCross) : [];

      // Remove stale synced entries for this contractor job before re-adding
      crossList = crossList.filter(j => !String(j.id).startsWith(`wjob-sync-${contractorJob.id}-`));

      // For each worker category in the contractor job, create a worker job listing
      contractorJob.workers.forEach((w, idx) => {
        const workerJobEntry = {
          id: `wjob-sync-${contractorJob.id}-${idx}`,
          title: `${w.skillLabel || w.skill} Required (${contractorJob.location})`,
          skill: (w.skill || 'labour').toLowerCase(),
          skillLabel: w.skillLabel || w.skill,
          location: contractorJob.location,
          city: contractorJob.city,
          distance: contractorJob.distance || 2.0,
          dailyWage: parseInt(w.dailyWage, 10) || 700,
          workersRequired: parseInt(w.quantity, 10) || 1,
          workStarts: contractorJob.startDate,
          paymentTerms: contractorJob.paymentType,
          duration: contractorJob.duration,
          isUrgent: Boolean(contractorJob.isUrgent),
          isFeatured: Boolean(contractorJob.isFeatured),
          boostPlan: contractorJob.boostPlan || 'free',
          smsBlast: contractorJob.smsBlast || { sent: false, recipientCount: 0 },
          contractor: {
            name: contractorJob.contractorName,
            rating: 4.8,
            verified: true,
            phone: contractorJob.contractorPhone || defaultContractorProfile.phone,
            totalHires: 140
          },
          workDescription: contractorJob.workDescription,
          workDescriptionHi: contractorJob.workDescriptionHi,
          address: `${contractorJob.location}`,
          tags: [
            ...(contractorJob.isUrgent ? ['Urgent'] : []),
            ...(contractorJob.isFeatured ? ['Featured'] : []),
            'Direct Employer',
            'Daily Cash'
          ]
        };
        crossList = [workerJobEntry, ...crossList];
      });

      safeStorage.setItem(PUBLISHED_CROSS_JOBS_KEY, JSON.stringify(crossList));
    } catch (e) {
      console.warn('Failed to sync to worker mode:', e);
    }
  },

  // Upgrade an existing job with Contractor Freemium Boost (Urgent/Featured + optional 50-Worker SMS Blast)
  async boostJob(jobId, plan = 'combo') {
    const isUrgent = plan === 'urgent' || plan === 'combo';
    const isFeatured = plan === 'urgent' || plan === 'combo';
    const sendSms = plan === 'sms_blast' || plan === 'combo';

    const stored = safeStorage.getItem(CONTRACTOR_JOBS_KEY);
    let allJobs = stored ? JSON.parse(stored) : [];
    const targetJob = allJobs.find(j => j.id === jobId);

    let smsBlast = targetJob?.smsBlast || { sent: false, recipientCount: 0 };
    if (sendSms) {
      smsBlast = {
        sent: true,
        recipientCount: 50,
        targetCity: targetJob?.city || 'Kanpur',
        targetSkill: targetJob?.workers?.[0]?.skill || 'Rajmistri',
        sentAt: new Date().toISOString()
      };
    }

    const updatedJobs = allJobs.map(j => {
      if (j.id === jobId) {
        return {
          ...j,
          isUrgent: j.isUrgent || isUrgent,
          isFeatured: j.isFeatured || isFeatured,
          boostPlan: plan,
          smsBlast
        };
      }
      return j;
    });

    safeStorage.setItem(CONTRACTOR_JOBS_KEY, JSON.stringify(updatedJobs));
    const updatedJob = updatedJobs.find(j => j.id === jobId);

    if (updatedJob) {
      this.syncToWorkerDataset(updatedJob);
    }

    // Call backend boost & SMS blast endpoints (offline resilient)
    try {
      if (isUrgent || isFeatured) {
        await api.post(`/jobs/${jobId}/boost`, { plan }, { timeout: 2500 });
      }
      if (sendSms) {
        await api.post(
          `/jobs/${jobId}/sms-blast`,
          {
            city: updatedJob?.city || 'Kanpur',
            skill: updatedJob?.workers?.[0]?.skill || 'rajmistri',
            dailyWage: updatedJob?.workers?.[0]?.dailyWage || 800,
            title: updatedJob?.title || 'Daily Wage Work'
          },
          { timeout: 2500 }
        );
      }
    } catch (e) {
      // Offline fallback already persisted locally
    }

    return { success: true, job: updatedJob, smsBlast };
  },

  // Mark job as filled
  markJobFilled(id) {
    const stored = safeStorage.getItem(CONTRACTOR_JOBS_KEY);
    let allJobs = stored ? JSON.parse(stored) : [];
    const updated = allJobs.map(j => {
      if (j.id === id) {
        return {
          ...j,
          status: 'Filled',
          statusHi: 'पूरा हुआ (Filled)'
        };
      }
      return j;
    });
    safeStorage.setItem(CONTRACTOR_JOBS_KEY, JSON.stringify(updated));
    return updated.find(j => j.id === id);
  },

  // Update existing job
  updateJob(id, updatedFields) {
    const stored = safeStorage.getItem(CONTRACTOR_JOBS_KEY);
    let allJobs = stored ? JSON.parse(stored) : [];
    const updated = allJobs.map(j => (j.id === id ? { ...j, ...updatedFields } : j));
    safeStorage.setItem(CONTRACTOR_JOBS_KEY, JSON.stringify(updated));
    return updated.find(j => j.id === id);
  },

  // Get all received applications from workers for THIS contractor's jobs only
  getReceivedApplications() {
    const myJobs = this.getPostedJobs();
    if (!myJobs || myJobs.length === 0) {
      return [];
    }

    let allApps = [];

    // 1. Gather embedded applications from THIS contractor's jobs
    myJobs.forEach(job => {
      (job.applications || []).forEach(app => {
        allApps.push({
          ...app,
          jobId: job.id,
          jobTitle: job.title,
          jobLocation: job.location
        });
      });
    });

    // 2. Also incorporate worker applications submitted on site IF applied to THIS contractor's job
    try {
      const workerSubmitted = safeStorage.getItem('kk_applications');
      if (workerSubmitted) {
        const workerApps = JSON.parse(workerSubmitted);
        const myJobIds = new Set(myJobs.map(j => j.id));

        workerApps.forEach(wApp => {
          if (myJobIds.has(wApp.jobId) && !allApps.some(a => a.id === wApp.id)) {
            const matchedJob = myJobs.find(j => j.id === wApp.jobId);
            const workerProfileStr = safeStorage.getItem('kk_worker_profile');
            const workerProfile = workerProfileStr ? JSON.parse(workerProfileStr) : null;
            allApps.push({
              id: wApp.id,
              workerName: workerProfile?.name || 'Worker (कारीगर)',
              skill: workerProfile?.primarySkillLabel || workerProfile?.primarySkill || 'Labour',
              phone: workerProfile?.phone || '+91 98765 12345',
              experience: workerProfile?.experience || '3 साल',
              status: wApp.status || 'Pending',
              appliedAt: wApp.appliedDateFormatted || 'अभी-अभी (Just now)',
              jobId: wApp.jobId,
              jobTitle: matchedJob?.title || wApp.jobTitle || 'Construction Work',
              jobLocation: matchedJob?.location || wApp.location || 'Kanpur'
            });
          }
        });
      }
    } catch (e) {
      console.warn('Error reading worker applications:', e);
    }

    return allApps;
  },

  // Update status of an application (Accepted / Rejected / Pending)
  updateApplicationStatus(applicationId, newStatus) {
    const stored = safeStorage.getItem(CONTRACTOR_JOBS_KEY);
    let allJobs = stored ? JSON.parse(stored) : [];
    let updatedAny = false;

    const updatedJobs = allJobs.map(job => {
      const apps = job.applications || [];
      const updatedApps = apps.map(app => {
        if (app.id === applicationId) {
          updatedAny = true;
          return {
            ...app,
            status: newStatus,
            statusHi: newStatus === 'Accepted' ? 'स्वीकृत' : newStatus === 'Rejected' ? 'अस्वीकृत' : 'प्रतीक्षारत'
          };
        }
        return app;
      });
      return { ...job, applications: updatedApps };
    });

    if (updatedAny) {
      safeStorage.setItem(CONTRACTOR_JOBS_KEY, JSON.stringify(updatedJobs));
    }

    // Also sync back to worker applications if present
    try {
      const workerSubmitted = safeStorage.getItem('kk_applications');
      if (workerSubmitted) {
        let workerApps = JSON.parse(workerSubmitted);
        workerApps = workerApps.map(wApp => {
          if (wApp.id === applicationId) {
            return {
              ...wApp,
              status: newStatus,
              statusHi: newStatus === 'Accepted' ? 'स्वीकृत (Accepted)' : newStatus === 'Rejected' ? 'अस्वीकृत (Rejected)' : 'आवेदन भेजा गया',
              statusDesc: newStatus === 'Accepted'
                ? 'ठेकेदार ने आपका आवेदन स्वीकार कर लिया है! कृपया दिए गए समय पर साइट पर पहुंचें।'
                : newStatus === 'Rejected'
                ? 'माफ कीजिए, यह पद भर चुका है।'
                : wApp.statusDesc
            };
          }
          return wApp;
        });
        safeStorage.setItem('kk_applications', JSON.stringify(workerApps));
      }
    } catch (e) {
      console.warn('Error updating worker app status:', e);
    }

    return true;
  },

  // Contractor Profile Management
  getContractorProfile() {
    try {
      const stored = safeStorage.getItem(CONTRACTOR_PROFILE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Error reading contractor profile:', e);
    }
    return null; // Null initially so contractor is prompted to create profile before posting
  },

  getSavedContractorAccounts() {
    try {
      const stored = safeStorage.getItem(CONTRACTOR_ACCOUNTS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  },

  saveContractorProfile(profileData) {
    const cleanPhone = normalizePhone10(profileData.phone);
    const profile = {
      id: profileData.id || `contractor-${Date.now()}`,
      name: (profileData.name || 'Contractor').trim(),
      company: (profileData.company || `${profileData.name || 'Contractor'} Construction`).trim(),
      phone: cleanPhone || (profileData.phone || '').trim(),
      password: String(profileData.password || '1234').trim(),
      location: profileData.location || profileData.city || 'Kanpur',
      verified: true,
      rating: 4.8,
      createdAt: profileData.createdAt || new Date().toISOString()
    };

    // Save active session
    safeStorage.setItem(CONTRACTOR_PROFILE_KEY, JSON.stringify(profile));

    // Also persist in registered accounts registry so logout never deletes credentials
    if (cleanPhone) {
      const accounts = this.getSavedContractorAccounts();
      const idx = accounts.findIndex((a) => normalizePhone10(a.phone) === cleanPhone);
      if (idx >= 0) {
        accounts[idx] = { ...accounts[idx], ...profile };
      } else {
        accounts.unshift(profile);
      }
      safeStorage.setItem(CONTRACTOR_ACCOUNTS_KEY, JSON.stringify(accounts));
    }

    return profile;
  },

  loginContractor(phone, password) {
    const cleanPhone = normalizePhone10(phone);
    const cleanPass = String(password || '').trim();

    // 1. Check active session + persistent accounts registry
    const active = this.getContractorProfile();
    const accounts = this.getSavedContractorAccounts();
    const pool = active ? [active, ...accounts] : accounts;

    const existing = pool.find((acc) => normalizePhone10(acc.phone) === cleanPhone);
    if (existing) {
      if (!existing.password || String(existing.password).trim() === cleanPass) {
        // Restore active session
        safeStorage.setItem(CONTRACTOR_PROFILE_KEY, JSON.stringify(existing));
        return { success: true, profile: existing };
      } else {
        return { success: false, message: 'गलत पासवर्ड दर्ज किया गया है। (Incorrect password)' };
      }
    }

    // 2. Fallback: check default demo contractor (9876543210)
    if (cleanPhone === '9876543210') {
      const demoProfile = {
        ...defaultContractorProfile,
        phone: '9876543210',
        password: cleanPass || '1234'
      };
      this.saveContractorProfile(demoProfile);
      return { success: true, profile: demoProfile };
    }

    return { success: false, message: 'इस मोबाइल नंबर से ठेकेदार प्रोफाइल नहीं मिली। कृपया पहले प्रोफाइल बनाएं।' };
  },

  logoutContractor() {
    // Only clear active session; keep kk_contractor_accounts intact so re-login works
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(CONTRACTOR_PROFILE_KEY);
    } else {
      safeStorage.setItem(CONTRACTOR_PROFILE_KEY, '');
    }
    return true;
  }
};
