import { sampleContractorJobs, defaultContractorProfile } from '../data/sampleContractorJobs.js';
import api from './api.js';
import { credentialsOf, describeError, normalizePhone10, requestAs, requestWithAccount } from './accountApi.js';

// Local storage keys
const CONTRACTOR_JOBS_KEY = 'kk_contractor_jobs';
const PUBLISHED_CROSS_JOBS_KEY = 'kk_published_worker_jobs';
const CONTRACTOR_PROFILE_KEY = 'kk_contractor_profile';
const CONTRACTOR_ACCOUNTS_KEY = 'kk_contractor_accounts';
// Last applications received from the server, for the menu badge and offline viewing
const RECEIVED_APPS_KEY = 'kk_contractor_received_applications';
const PENDING_DELETES_KEY = 'kk_contractor_pending_deletes';
const JOBS_RESET_FLAG_KEY = 'kk_jobs_blanked_v1';
export const APPLICATIONS_UPDATED_EVENT = 'kk:applications-updated';

// One-time cleanup to blank previously posted jobs in browser storage
const ensureInitialBlankReset = () => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (!window.localStorage.getItem(JOBS_RESET_FLAG_KEY)) {
        window.localStorage.setItem(CONTRACTOR_JOBS_KEY, JSON.stringify([]));
        window.localStorage.setItem(PUBLISHED_CROSS_JOBS_KEY, JSON.stringify([]));
        window.localStorage.setItem(JOBS_RESET_FLAG_KEY, '1');
      }
    }
  } catch (e) {
    // ignore storage errors
  }
};
ensureInitialBlankReset();

const postContractorProfile = ({ name, company, phone, password, location, serverAuth }) =>
  requestAs(
    { phone, password, serverAuth },
    { method: 'post', url: '/contractor/profile', data: { name, company, phone, password, location }, timeout: 6000 }
  );

// Contractors see one "Pending" state; the server also has Applied and Viewed
const toContractorStatus = (status) => (['Accepted', 'Rejected'].includes(status) ? status : 'Pending');

const formatAppliedAt = (date) =>
  new Date(date).toLocaleString('hi-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const fromServerApplication = (app) => ({
  id: app._id,
  serverId: app._id,
  workerName: app.workerName,
  workerPhotoUrl: app.workerPhotoUrl,
  phone: app.workerPhone,
  skill: app.skill,
  experience: app.experience,
  status: toContractorStatus(app.status),
  appliedAt: formatAppliedAt(app.createdAt),
  jobId: app.clientJobId || app.jobId,
  jobTitle: app.jobTitle,
  jobLocation: app.location
});

const jobUploads = new Set(); // job ids being sent right now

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
      workTiming: jobData.workTiming || '9:00 AM - 5:00 PM',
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
      applications: [],
      needsSync: true
    };

    const updatedJobs = [newContractorJob, ...allJobs];
    safeStorage.setItem(CONTRACTOR_JOBS_KEY, JSON.stringify(updatedJobs));

    // CRITICAL REQUIREMENT: Sync into Worker Mode jobs dataset so workers can discover it!
    this.syncToWorkerDataset(newContractorJob);

    // Sent in the background; if it fails it is retried by fetchReceivedApplications
    this.uploadJob(newContractorJob);

    return newContractorJob;
  },

  // Runs a server request as the logged-in contractor
  request(config) {
    const profile = this.getContractorProfile();
    return requestWithAccount(profile, () => postContractorProfile(profile), config);
  },

  async uploadJob(job) {
    if (jobUploads.has(job.id)) return;
    jobUploads.add(job.id);
    try {
      const response = await this.request({ method: 'post', url: '/jobs', data: job, timeout: 30000 });
      const isKept = this.updateJob(job.id, { needsSync: false, serverJobId: response.data.job._id });
      // Deleted while it was still being sent
      if (!isKept) await this.request({ method: 'delete', url: `/jobs/${response.data.job._id}` });
    } catch (err) {
      console.warn('[KaamKhojo] Job not sent yet:', describeError(err).code);
    } finally {
      jobUploads.delete(job.id);
    }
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
          workTiming: contractorJob.workTiming || '9:00 AM - 5:00 PM',
          createdAt: contractorJob.createdAt || new Date().toISOString(),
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

  // Removes jobs from this device and remembers them until the server has deleted them too
  removeLocalJobs(ids) {
    const isRemoved = (id) => ids.includes(id);
    const allJobs = JSON.parse(safeStorage.getItem(CONTRACTOR_JOBS_KEY) || '[]');
    safeStorage.setItem(CONTRACTOR_JOBS_KEY, JSON.stringify(allJobs.filter((j) => !isRemoved(j.id))));

    const crossList = JSON.parse(safeStorage.getItem(PUBLISHED_CROSS_JOBS_KEY) || '[]');
    const copyOf = (id) => String(id).replace(/^wjob-sync-(.+)-\d+$/, '$1');
    safeStorage.setItem(PUBLISHED_CROSS_JOBS_KEY, JSON.stringify(crossList.filter((j) => !isRemoved(copyOf(j.id)))));

    const phone = normalizePhone10(this.getContractorProfile()?.phone);
    this.setPendingDeletes([...this.getPendingDeletes(), ...ids.map((id) => ({ id, phone }))]);
  },

  getPendingDeletes() {
    return JSON.parse(safeStorage.getItem(PENDING_DELETES_KEY) || '[]');
  },

  setPendingDeletes(list) {
    safeStorage.setItem(PENDING_DELETES_KEY, JSON.stringify(list));
  },

  // Sends remembered deletes. Whatever fails (no internet) is retried by fetchReceivedApplications
  async sendPendingDeletes() {
    const phone = normalizePhone10(this.getContractorProfile()?.phone);
    for (const { id } of this.getPendingDeletes().filter((d) => d.phone === phone)) {
      try {
        await this.request({ method: 'delete', url: `/jobs/${encodeURIComponent(id)}` });
      } catch (err) {
        if (describeError(err).code !== 'NOT_YOUR_JOB') continue;
      }
      this.setPendingDeletes(this.getPendingDeletes().filter((d) => d.id !== id));
    }
  },

  // Delete one posted job
  deleteJob(id) {
    this.removeLocalJobs([id]);
    return this.sendPendingDeletes();
  },

  // Delete all jobs of the logged-in contractor (other contractors' jobs are not touched)
  async clearAllPostedJobs() {
    this.removeLocalJobs(this.getPostedJobs().map((j) => j.id));
    try {
      // Also covers jobs posted from another phone
      await this.request({ method: 'delete', url: '/jobs' });
    } catch (err) {
      console.warn('[KaamKhojo] Jobs not deleted on server yet:', describeError(err).code);
    }
    return this.sendPendingDeletes();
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

  // Loads this contractor's applications from the server.
  // Resolves to { ok } or { ok: false, message }; getReceivedApplications() then has the latest list.
  async fetchReceivedApplications() {
    const profile = this.getContractorProfile();
    if (!profile) return { ok: true };
    try {
      await this.sendPendingDeletes();
      for (const job of this.getPostedJobs().filter((j) => j.needsSync)) await this.uploadJob(job);
      const response = await this.request({ method: 'get', url: '/contractor/applications', timeout: 30000 });
      // Ignore the reply if the contractor logged out or switched account meanwhile
      if (normalizePhone10(this.getContractorProfile()?.phone) !== normalizePhone10(profile.phone)) return { ok: true };
      this.cacheServerApplications(response.data.applications.map(fromServerApplication));
      return { ok: true };
    } catch (err) {
      return describeError(err);
    }
  },

  cacheServerApplications(applications) {
    const phone = normalizePhone10(this.getContractorProfile()?.phone);
    safeStorage.setItem(RECEIVED_APPS_KEY, JSON.stringify({ phone, applications }));
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(APPLICATIONS_UPDATED_EVENT));
  },

  getCachedServerApplications() {
    try {
      const cache = JSON.parse(safeStorage.getItem(RECEIVED_APPS_KEY) || 'null');
      return cache && cache.phone === normalizePhone10(this.getContractorProfile()?.phone) ? cache.applications : [];
    } catch (e) {
      return [];
    }
  },

  // All applications for THIS contractor's jobs: from the server, demo jobs, and this browser's worker mode
  getReceivedApplications() {
    const allApps = [...this.getCachedServerApplications()];
    const myJobs = this.getPostedJobs();

    // 1. Applications embedded in demo jobs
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

    // 2. Worker applications made in this same browser that have not reached the server yet
    try {
      const workerApps = JSON.parse(safeStorage.getItem('kk_applications') || '[]');
      const worker = JSON.parse(safeStorage.getItem('kk_worker_profile') || 'null');

      workerApps.forEach(wApp => {
        if (wApp.syncState === 'sent') return;
        const jobId = String(wApp.jobId).replace(/^wjob-sync-(.+)-\d+$/, '$1');
        const matchedJob = myJobs.find(j => j.id === jobId || (j.serverJobId && j.serverJobId === jobId));
        if (!matchedJob) return;
        const isCurrentWorker = worker && normalizePhone10(worker.phone) === normalizePhone10(wApp.workerPhone);
        allApps.unshift({
          id: wApp.id,
          workerName: wApp.workerName || 'Worker (कारीगर)',
          workerPhotoUrl: isCurrentWorker ? worker.photoData || worker.photoUrl : null,
          skill: wApp.skill || 'Labour',
          phone: wApp.workerPhone || '',
          experience: wApp.experience,
          status: toContractorStatus(wApp.status),
          appliedAt: wApp.appliedDateFormatted || 'अभी-अभी (Just now)',
          jobId: matchedJob.id,
          jobTitle: matchedJob.title,
          jobLocation: matchedJob.location
        });
      });
    } catch (e) {
      console.warn('Error reading worker applications:', e);
    }

    return allApps;
  },

  // Posted jobs, each with the applications received for it
  getPostedJobsWithApplications() {
    const received = this.getReceivedApplications();
    return this.getPostedJobs().map(job => {
      const applications = received.filter(app => app.jobId === job.id);
      return { ...job, applications, applicationsCount: applications.length || job.applicationsCount || 0 };
    });
  },

  // Accept or reject. Resolves to { ok } or { ok: false, message }
  async changeApplicationStatus(app, status) {
    if (!app.serverId) {
      this.updateApplicationStatus(app.id, status);
      return { ok: true };
    }
    try {
      await this.request({ method: 'patch', url: `/contractor/applications/${app.serverId}`, data: { status } });
      this.cacheServerApplications(
        this.getCachedServerApplications().map((a) => (a.serverId === app.serverId ? { ...a, status } : a))
      );
      return { ok: true };
    } catch (err) {
      return describeError(err);
    }
  },

  // Update status of an application stored on this device (Accepted / Rejected / Pending)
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

  // Creates or updates the account on the server, then on this device.
  // Resolves to { success, profile } or { success: false, message }
  async registerContractor(profileData) {
    let { serverAuth } = profileData;
    try {
      await postContractorProfile(profileData);
      serverAuth = credentialsOf({ phone: profileData.phone, password: profileData.password });
    } catch (err) {
      const { rejected, message } = describeError(err);
      if (rejected) return { success: false, message };
      // Offline: keep it on this device, the next server request creates the account
    }
    return { success: true, profile: this.saveContractorProfile({ ...profileData, serverAuth }) };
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
      createdAt: profileData.createdAt || new Date().toISOString(),
      serverAuth: profileData.serverAuth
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

  async loginContractor(phone, password) {
    const cleanPhone = normalizePhone10(phone);
    const cleanPass = String(password || '').trim();

    // 0. Server account, so login works from any phone
    try {
      const response = await api.post(
        '/contractor/login',
        { phone: cleanPhone, password: cleanPass },
        { timeout: 6000 }
      );
      const saved = this.getSavedContractorAccounts().find((a) => normalizePhone10(a.phone) === cleanPhone);
      const { _id, name, company, location, createdAt } = response.data.profile;
      const profile = this.saveContractorProfile({
        id: saved?.id || _id,
        name,
        company,
        location,
        createdAt,
        phone: cleanPhone,
        password: cleanPass,
        serverAuth: { phone: cleanPhone, password: cleanPass }
      });
      return { success: true, profile };
    } catch (err) {
      const { rejected, message } = describeError(err);
      if (rejected) return { success: false, message };
      // Offline, or never saved on the server: use the account on this device
    }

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
      window.localStorage.removeItem(RECEIVED_APPS_KEY); // holds workers' phone numbers
      window.localStorage.removeItem(CONTRACTOR_PROFILE_KEY);
    } else {
      safeStorage.setItem(CONTRACTOR_PROFILE_KEY, '');
    }
    return true;
  }
};
