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
    // If backend is running, try calling the real API first
    try {
      const params = {};
      if (skill) params.skill = skill;
      if (location) params.location = location;
      if (radius) params.radius = radius;
      if (minWage) params.minWage = minWage;

      const response = await api.get('/jobs', { params, timeout: 2000 });
      if (response?.data?.jobs && (response.data.jobs.length > 0 || skill || location || radius || minWage)) {
        return response.data.jobs;
      }
    } catch (err) {
      // Fallback gracefully to client-side sample data
      console.info('[KaamKhojo] Serving local verified sample jobs repository');
    }

    // Include original sample jobs + any contractor-published synced jobs
    let results = [...sampleJobs];
    try {
      const storedCross = safeStorage.getItem('kk_published_worker_jobs');
      if (storedCross) {
        const publishedJobs = JSON.parse(storedCross);
        results = [...publishedJobs, ...results];
      }
    } catch (e) {
      // fallback
    }

    if (skill) {
      const cleanSkill = skill.toLowerCase();
      results = results.filter(j => j.skill.toLowerCase().includes(cleanSkill) || cleanSkill.includes(j.skill.toLowerCase()));
    }

    if (location) {
      const cleanLoc = location.toLowerCase();
      results = results.filter(j =>
        j.city.toLowerCase().includes(cleanLoc) ||
        j.location.toLowerCase().includes(cleanLoc)
      );
    }

    if (radius && typeof radius === 'number') {
      results = results.filter(j => j.distance <= radius + 1); // Allow slight leeway
    }

    if (minWage && typeof minWage === 'number') {
      results = results.filter(j => j.dailyWage >= minWage);
    }

    // Skill-based matching & prioritization:
    // If a skill or user profile skill is present, prioritize exact & related trade jobs to top
    if (skill) {
      const cleanSkill = skill.toLowerCase();
      results.sort((a, b) => {
        const aMatches = a.skill.toLowerCase().includes(cleanSkill) ? 1 : 0;
        const bMatches = b.skill.toLowerCase().includes(cleanSkill) ? 1 : 0;
        if (aMatches !== bMatches) return bMatches - aMatches; // direct skill match first
        return a.distance - b.distance; // nearest second
      });
    } else {
      // Sort by nearest distance
      results.sort((a, b) => a.distance - b.distance);
    }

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
