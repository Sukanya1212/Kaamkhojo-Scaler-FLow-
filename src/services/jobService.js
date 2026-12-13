import api from './api.js';
import { sampleJobs } from '../data/sampleJobs.js';
import { safeStorage } from './contractorService.js';

/**
 * Job Service
 * Provides job filtering and search logic.
 * Reads from sampleJobs data, and structured for seamless fallback / axios API calls.
 */

export const jobService = {
  // Fetch matching jobs with skill, location, radius, and wage filters
  async getJobs({ skill, location, radius, minWage } = {}) {
    let serverJobs = [];
    // 1. Fetch from backend API if reachable
    try {
      const params = {};
      if (skill) params.skill = skill;
      if (location) params.location = location;
      if (radius) params.radius = radius;
      if (minWage) params.minWage = minWage;

      const response = await api.get('/jobs', { params, timeout: 3000 });
      if (Array.isArray(response?.data?.jobs)) {
        serverJobs = response.data.jobs;
      }
    } catch (err) {
      console.info('[KaamKhojo] Serving locally published jobs');
    }

    // 2. Also merge locally published contractor jobs (so newly posted / unsynced jobs appear immediately)
    let localJobs = [];
    try {
      const storedCross = safeStorage.getItem('kk_published_worker_jobs');
      if (storedCross) {
        const publishedJobs = JSON.parse(storedCross);
        if (Array.isArray(publishedJobs)) {
          localJobs = publishedJobs;
        }
      }
    } catch (e) {
      // ignore storage errors
    }

    // Apply same filters to locally published jobs
    if (skill) {
      const cleanSkill = skill.toLowerCase();
      localJobs = localJobs.filter(
        j => (j.skill || '').toLowerCase().includes(cleanSkill) || cleanSkill.includes((j.skill || '').toLowerCase())
      );
    }
    if (location) {
      const cleanLoc = location.toLowerCase();
      localJobs = localJobs.filter(
        j => (j.city || '').toLowerCase().includes(cleanLoc) || (j.location || '').toLowerCase().includes(cleanLoc)
      );
    }
    if (radius && typeof radius === 'number') {
      localJobs = localJobs.filter(j => (j.distance || 2) <= radius + 1);
    }
    if (minWage && typeof minWage === 'number') {
      localJobs = localJobs.filter(j => (j.dailyWage || 0) >= minWage);
    }

    // 3. Deduplicate: if a job is already on the server (matched by _id/id/clientJobId), keep the server copy
    const serverIds = new Set();
    serverJobs.forEach((j) => {
      if (j._id) serverIds.add(String(j._id));
      if (j.id) serverIds.add(String(j.id));
      if (j.clientJobId) serverIds.add(String(j.clientJobId));
    });

    const unsyncedLocal = localJobs.filter((lj) => {
      const lid = String(lj.id || lj._id || '');
      if (serverIds.has(lid)) return false;
      // wjob-sync-<contractorJobId>-<idx> -> check if <contractorJobId> is already in serverIds
      const match = lid.match(/^wjob-sync-(cjob-\d+)-\d+$/);
      if (match && serverIds.has(match[1])) return false;
      return true;
    });

    const results = [...serverJobs, ...unsyncedLocal];

    // 4. Skill-based & Featured/Urgent prioritization
    results.sort((a, b) => {
      const aBoost = (a.isFeatured ? 2 : 0) + (a.isUrgent ? 1 : 0);
      const bBoost = (b.isFeatured ? 2 : 0) + (b.isUrgent ? 1 : 0);
      if (aBoost !== bBoost) return bBoost - aBoost;

      if (skill) {
        const cleanSkill = skill.toLowerCase();
        const aMatches = (a.skill || '').toLowerCase().includes(cleanSkill) ? 1 : 0;
        const bMatches = (b.skill || '').toLowerCase().includes(cleanSkill) ? 1 : 0;
        if (aMatches !== bMatches) return bMatches - aMatches;
      }

      return (a.distance || 5) - (b.distance || 5);
    });

    return results;
  },

  async getJobById(id) {
    if (!id) return null;
    try {
      const response = await api.get(`/jobs/${id}`, { timeout: 3000 });
      if (response?.data?.job) return response.data.job;
    } catch (e) {
      // fallback
    }

    // Check in synced local jobs first
    try {
      const storedCross = safeStorage.getItem('kk_published_worker_jobs');
      if (storedCross) {
        const publishedJobs = JSON.parse(storedCross);
        const found = publishedJobs.find(j => j._id === id || j.id === id);
        if (found) return found;
      }
    } catch (e) {}

    // Check in sampleJobs fallback
    return sampleJobs.find(j => j._id === id || j.id === id) || null;
  }
};
