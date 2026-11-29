import { sampleContractorJobs, defaultContractorProfile } from '../data/sampleContractorJobs.js';
import { sampleJobs } from '../data/sampleJobs.js';

// Local storage keys
const CONTRACTOR_JOBS_KEY = 'kk_contractor_jobs';
const PUBLISHED_CROSS_JOBS_KEY = 'kk_published_worker_jobs';
const CONTRACTOR_PROFILE_KEY = 'kk_contractor_profile';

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
  // Get all contractor posted jobs
  getPostedJobs() {
    try {
      const stored = safeStorage.getItem(CONTRACTOR_JOBS_KEY);
      if (stored) {
        let jobs = JSON.parse(stored);
        let updatedStorage = false;

        // Ensure each job has its full applications list matching sampleContractorJobs
        jobs = jobs.map(j => {
          const sample = sampleContractorJobs.find(sj => sj.id === j.id);
          if (sample && (!j.applications || j.applications.length < sample.applications.length)) {
            updatedStorage = true;
            return {
              ...j,
              applications: sample.applications,
              applicationsCount: sample.applications.length
            };
          }
          return {
            ...j,
            applicationsCount: (j.applications || []).length
          };
        });

        if (updatedStorage) {
          safeStorage.setItem(CONTRACTOR_JOBS_KEY, JSON.stringify(jobs));
        }
        return jobs;
      }
    } catch (e) {
      console.warn('Error reading contractor jobs from storage:', e);
    }
    return sampleContractorJobs;
  },

  // Get job by ID
  getJobById(id) {
    const list = this.getPostedJobs();
    return list.find(j => j.id === id) || null;
  },

  // Publish a new contractor job
  publishJob(jobData) {
    const jobs = this.getPostedJobs();
    const newId = `cjob-${Date.now()}`;

    const totalQty = (jobData.workers || []).reduce((acc, w) => acc + (parseInt(w.quantity, 10) || 1), 0);
    const primaryWorker = jobData.workers?.[0];

    const title = jobData.title || (
      jobData.workers?.length > 1
        ? `${jobData.workers.map(w => w.skill).join(' & ')} Required`
        : `${primaryWorker?.skill || 'Worker'} Required (${jobData.location})`
    );

    const activeContractor = this.getContractorProfile() || defaultContractorProfile;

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
      applications: []
    };

    const updatedJobs = [newContractorJob, ...jobs];
    safeStorage.setItem(CONTRACTOR_JOBS_KEY, JSON.stringify(updatedJobs));

    // CRITICAL REQUIREMENT: Sync into Worker Mode jobs dataset so workers can discover it!
    this.syncToWorkerDataset(newContractorJob);

    return newContractorJob;
  },

  // Sync contractor job to worker dataset
  syncToWorkerDataset(contractorJob) {
    try {
      const storedCross = safeStorage.getItem(PUBLISHED_CROSS_JOBS_KEY);
      let crossList = storedCross ? JSON.parse(storedCross) : [];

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
          contractor: {
            name: contractorJob.contractorName,
            rating: 4.8,
            verified: true,
            phone: defaultContractorProfile.phone,
            totalHires: 140
          },
          workDescription: contractorJob.workDescription,
          workDescriptionHi: contractorJob.workDescriptionHi,
          address: `${contractorJob.location}`,
          tags: ["Direct Employer", "Daily Cash", "New"]
        };
        crossList = [workerJobEntry, ...crossList];
      });

      safeStorage.setItem(PUBLISHED_CROSS_JOBS_KEY, JSON.stringify(crossList));
    } catch (e) {
      console.warn('Failed to sync to worker mode:', e);
    }
  },

  // Mark job as filled
  markJobFilled(id) {
    const jobs = this.getPostedJobs();
    const updated = jobs.map(j => {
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
    const jobs = this.getPostedJobs();
    const updated = jobs.map(j => (j.id === id ? { ...j, ...updatedFields } : j));
    safeStorage.setItem(CONTRACTOR_JOBS_KEY, JSON.stringify(updated));
    return updated.find(j => j.id === id);
  },

  // Get all received applications from workers across all jobs
  getReceivedApplications() {
    const jobs = this.getPostedJobs();
    let allApps = [];

    // 1. Gather embedded applications from contractor jobs
    jobs.forEach(job => {
      (job.applications || []).forEach(app => {
        allApps.push({
          ...app,
          jobId: job.id,
          jobTitle: job.title,
          jobLocation: job.location
        });
      });
    });

    // 2. Also incorporate worker applications submitted on site if any
    try {
      const workerSubmitted = safeStorage.getItem('kk_applications');
      if (workerSubmitted) {
        const workerApps = JSON.parse(workerSubmitted);
        workerApps.forEach(wApp => {
          if (!allApps.some(a => a.id === wApp.id)) {
            const workerProfileStr = safeStorage.getItem('kk_worker_profile');
            const workerProfile = workerProfileStr ? JSON.parse(workerProfileStr) : null;
            allApps.push({
              id: wApp.id,
              workerName: workerProfile?.name || 'Sukanya (सुकन्या)',
              skill: workerProfile?.primarySkillLabel || workerProfile?.primarySkill || 'Rajmistri',
              phone: workerProfile?.phone || '+91 98765 12345',
              experience: workerProfile?.experience || '5 साल',
              status: wApp.status || 'Pending',
              appliedAt: wApp.appliedDateFormatted || 'अभी-अभी (Just now)',
              jobId: wApp.jobId || 'cjob-101',
              jobTitle: wApp.jobTitle || 'Construction Work',
              jobLocation: wApp.location || 'Kanpur'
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
    const jobs = this.getPostedJobs();
    let updatedAny = false;

    const updatedJobs = jobs.map(job => {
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

  saveContractorProfile(profileData) {
    const profile = {
      id: profileData.id || `contractor-${Date.now()}`,
      name: profileData.name || 'Contractor',
      company: profileData.company || `${profileData.name || 'Contractor'} Construction`,
      phone: profileData.phone || '',
      password: profileData.password || '',
      location: profileData.location || profileData.city || 'Kanpur',
      verified: true,
      rating: 4.8,
      createdAt: new Date().toISOString()
    };
    safeStorage.setItem(CONTRACTOR_PROFILE_KEY, JSON.stringify(profile));
    return profile;
  },

  loginContractor(phone, password) {
    const existing = this.getContractorProfile();
    if (existing && existing.phone === phone) {
      if (!existing.password || existing.password === password) {
        return { success: true, profile: existing };
      } else {
        return { success: false, message: 'गलत पासवर्ड दर्ज किया गया है।' };
      }
    }
    // If not found in localStorage, check default demo contractor
    if (phone === defaultContractorProfile.phone || phone.endsWith('43210') || phone === '9876543210') {
      const demoProfile = {
        ...defaultContractorProfile,
        password: password || '1234'
      };
      this.saveContractorProfile(demoProfile);
      return { success: true, profile: demoProfile };
    }
    return { success: false, message: 'इस मोबाइल नंबर से ठेकेदार प्रोफाइल नहीं मिली। कृपया पहले प्रोफाइल बनाएं।' };
  },

  logoutContractor() {
    safeStorage.setItem(CONTRACTOR_PROFILE_KEY, '');
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(CONTRACTOR_PROFILE_KEY);
    }
    return true;
  }
};
