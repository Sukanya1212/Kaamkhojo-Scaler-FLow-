import { sampleContractorJobs, defaultContractorProfile } from '../data/sampleContractorJobs.js';
import { sampleJobs } from '../data/sampleJobs.js';

// Local storage keys
const CONTRACTOR_JOBS_KEY = 'kk_contractor_jobs';
const PUBLISHED_CROSS_JOBS_KEY = 'kk_published_worker_jobs';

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
        return JSON.parse(stored);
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

    const newContractorJob = {
      id: newId,
      contractorId: defaultContractorProfile.id,
      contractorName: defaultContractorProfile.name,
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
  }
};
