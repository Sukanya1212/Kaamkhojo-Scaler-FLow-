import crypto from 'node:crypto';
import Application from './models/Application.js';
import Contractor from './models/Contractor.js';
import Job from './models/Job.js';
import Notification from './models/Notification.js';
import Photo from './models/Photo.js';
import Profile from './models/Profile.js';
import { defaultSeedJobs } from './seedJobs.js';

/**
 * Data access for accounts, photos and applications.
 * Uses MongoDB when connected, otherwise the in-memory store.
 */
export const db = { connected: false };

export const memory = {
  jobs: [],
  applications: [],
  profiles: [],
  contractors: [],
  notifications: [],
  photos: new Map()
};

const ACCOUNT_STORES = {
  worker: { model: Profile, list: memory.profiles },
  contractor: { model: Contractor, list: memory.contractors }
};

export const normalizePhone = (phone) => String(phone ?? '').replace(/\D/g, '').slice(-10);
export const idOf = (doc) => String(doc._id || doc.id);

/* ---------- Accounts (kind: 'worker' | 'contractor') ---------- */

export async function findAccount(kind, phone) {
  const clean = normalizePhone(phone);
  if (clean.length !== 10) return null;
  const { model, list } = ACCOUNT_STORES[kind];
  if (db.connected) {
    // Older records may hold formatted numbers such as "+91 98765 12345"
    return model.findOne({ phone: { $regex: `${clean.split('').join('\\D*')}$` } }).sort({ updatedAt: -1 });
  }
  return list.find((a) => normalizePhone(a.phone) === clean) || null;
}

export async function createAccount(kind, fields) {
  const { model, list } = ACCOUNT_STORES[kind];
  if (db.connected) return model.create(fields);
  const account = { _id: crypto.randomUUID(), verified: true, ...fields, createdAt: new Date() };
  list.unshift(account);
  return account;
}

export async function updateAccount(account, fields) {
  Object.assign(account, fields);
  if (db.connected) await account.save();
  return account;
}

// Never send the PIN (even hashed) back to a client
export function publicAccount(account) {
  const { password, __v, ...rest } = account.toObject ? account.toObject() : account;
  return rest;
}

/* ---------- Photos ---------- */

export async function savePhoto(workerId, data) {
  const id = crypto.randomBytes(16).toString('hex');
  if (db.connected) await Photo.create({ _id: id, workerId, data });
  else memory.photos.set(id, { workerId, data });
  return id;
}

export async function getPhoto(id) {
  const photo = db.connected ? await Photo.findById(id) : memory.photos.get(id);
  return photo?.data || null;
}

// Removes every photo of this worker, except the one just saved (if any)
export async function deletePhotos(workerId, keepId = null) {
  if (db.connected) {
    await Photo.deleteMany({ workerId, _id: { $ne: keepId } });
    return;
  }
  for (const [id, photo] of memory.photos) {
    if (photo.workerId === workerId && id !== keepId) memory.photos.delete(id);
  }
}

/* ---------- Jobs ---------- */

// Accepts either the server's job id or the id the contractor's app generated
export async function findJob(id) {
  const key = String(id ?? '');
  if (!key) return null;
  if (db.connected) {
    const byId = /^[a-f\d]{24}$/i.test(key) ? await Job.findById(key) : null;
    return byId || Job.findOne({ clientJobId: key });
  }
  return memory.jobs.find((j) => j._id === key || j.id === key || j.clientJobId === key) || null;
}

// Deletes one job, or all jobs, of this contractor only. Returns how many were deleted.
export async function deleteJobs(contractorId, jobId = null) {
  if (db.connected) {
    const filter = { 'contractor.id': contractorId, ...(jobId ? { _id: jobId } : {}) };
    return (await Job.deleteMany(filter)).deletedCount;
  }
  const isTarget = (j) => j.contractor.id === contractorId && (!jobId || idOf(j) === jobId);
  const kept = memory.jobs.filter((j) => !isTarget(j));
  const deletedCount = memory.jobs.length - kept.length;
  memory.jobs.splice(0, memory.jobs.length, ...kept);
  return deletedCount;
}

/* ---------- Applications ---------- */

const findExistingApplication = (workerId, jobId) =>
  db.connected
    ? Application.findOne({ workerId, jobId })
    : memory.applications.find((a) => a.workerId === workerId && a.jobId === jobId) || null;

// One application per worker per job: a retry returns the first one
export async function createApplication(fields) {
  const existing = await findExistingApplication(fields.workerId, fields.jobId);
  if (existing) return existing;

  if (db.connected) {
    try {
      return await Application.create(fields);
    } catch (err) {
      if (err.code === 11000) return findExistingApplication(fields.workerId, fields.jobId);
      throw err;
    }
  }
  const application = { _id: crypto.randomUUID(), status: 'Applied', ...fields, createdAt: new Date() };
  memory.applications.unshift(application);
  return application;
}

export async function listApplications(filter) {
  if (db.connected) return Application.find(filter).sort({ createdAt: -1 }).lean();
  return memory.applications.filter((a) => Object.entries(filter).every(([k, v]) => a[k] === v));
}

// Adds each worker's current photo, so a changed or removed photo updates everywhere
export async function withWorkerPhotos(applications) {
  const ids = [...new Set(applications.map((a) => a.workerId))];
  const workers = db.connected
    ? await Profile.find({ _id: { $in: ids } }).select('photoUrl').lean()
    : memory.profiles.filter((p) => ids.includes(p._id));
  const photos = new Map(workers.map((w) => [String(w._id), w.photoUrl || null]));
  return applications.map((a) => ({ ...a, workerPhotoUrl: photos.get(a.workerId) || null }));
}

export async function setApplicationStatus(id, contractorId, fields) {
  if (db.connected) {
    if (!/^[a-f\d]{24}$/i.test(id)) return null;
    return Application.findOneAndUpdate({ _id: id, contractorId }, fields, { new: true }).lean();
  }
  const application = memory.applications.find((a) => a._id === id && a.contractorId === contractorId);
  return application ? Object.assign(application, fields) : null;
}

/* ---------- Skill-Matched Worker Job Notifications ---------- */

const SKILL_ALIASES = {
  rajmistri: ['rajmistri', 'mason', 'mistri', 'राजमिस्त्री', 'मिस्त्री'],
  labour: ['labour', 'labor', 'mazdoor', 'majdoor', 'beldar', 'helper', 'मजदूर', 'बेलदार'],
  electrician: ['electrician', 'bijli', 'wiring', 'इलेक्ट्रीशियन', 'बिजली'],
  plumber: ['plumber', 'nal', 'pipe', 'प्लंबर'],
  carpenter: ['carpenter', 'badhai', 'barhai', 'woodwork', 'बढ़ई', 'कारपेंटर'],
  painter: ['painter', 'paint', 'rangai', 'पेंटर']
};

const canonicalSkillKey = (raw = '') => {
  const lower = String(raw).toLowerCase().trim();
  for (const [key, aliases] of Object.entries(SKILL_ALIASES)) {
    if (aliases.some((a) => lower.includes(a))) return key;
  }
  return lower;
};

export async function notifyMatchingWorkers(job) {
  const jobId = idOf(job);
  const requiredSkills = new Set();
  if (job.skill) requiredSkills.add(canonicalSkillKey(job.skill));
  (job.workers || []).forEach((w) => {
    if (w?.skill) requiredSkills.add(canonicalSkillKey(w.skill));
    if (w?.skillLabel) requiredSkills.add(canonicalSkillKey(w.skillLabel));
  });
  if (requiredSkills.size === 0) return 0;

  // Fetch all available workers and match by canonical skill
  const allWorkers = db.connected
    ? await Profile.find({ availability: { $ne: 'NotAvailable' } }).lean()
    : memory.profiles.filter((p) => p.availability !== 'NotAvailable');

  const matchingWorkers = allWorkers.filter((worker) => {
    const workerKeys = new Set();
    if (worker.primarySkill) workerKeys.add(canonicalSkillKey(worker.primarySkill));
    if (worker.primarySkillLabel) workerKeys.add(canonicalSkillKey(worker.primarySkillLabel));
    (worker.skills || []).forEach((s) => workerKeys.add(canonicalSkillKey(s)));
    for (const reqSkill of requiredSkills) {
      if (workerKeys.has(reqSkill)) return true;
    }
    return false;
  });

  if (matchingWorkers.length === 0) return 0;

  let createdCount = 0;
  for (const worker of matchingWorkers) {
    const workerId = idOf(worker);
    const payload = {
      workerId,
      workerPhone: worker.phone || '',
      jobId,
      jobTitle: job.title || 'New Job Available',
      skill: job.skill || [...requiredSkills][0],
      skillLabel: job.skillLabel || job.skill,
      city: job.city || 'Kanpur',
      location: job.location || job.city || 'Kanpur',
      dailyWage: Number(job.dailyWage) || 500,
      contractorName: job.contractor?.name || 'Verified Contractor',
      isUrgent: Boolean(job.isUrgent),
      read: false
    };

    if (db.connected) {
      try {
        await Notification.updateOne(
          { workerId, jobId },
          { $setOnInsert: payload },
          { upsert: true }
        );
        createdCount++;
      } catch (err) {
        if (err.code !== 11000) console.warn('[Notification insert error]', err.message);
      }
    } else {
      const exists = memory.notifications.some((n) => n.workerId === workerId && n.jobId === jobId);
      if (!exists) {
        memory.notifications.unshift({
          _id: crypto.randomUUID(),
          ...payload,
          createdAt: new Date()
        });
        createdCount++;
      }
    }
  }

  console.log(`🔔 [Job Match Alert] Notified ${createdCount} matching worker(s) for "${job.title}" (${[...requiredSkills].join(', ')})`);
  return createdCount;
}

export async function listNotifications(workerId) {
  if (db.connected) {
    return Notification.find({ workerId }).sort({ createdAt: -1 }).limit(25).lean();
  }
  return memory.notifications
    .filter((n) => n.workerId === workerId)
    .slice(0, 25);
}

export async function markNotificationRead(workerId, notifId) {
  if (db.connected) {
    if (!/^[a-f\d]{24}$/i.test(notifId)) return null;
    return Notification.findOneAndUpdate({ _id: notifId, workerId }, { read: true }, { new: true }).lean();
  }
  const found = memory.notifications.find((n) => n._id === notifId && n.workerId === workerId);
  if (found) found.read = true;
  return found || null;
}

export async function markAllNotificationsRead(workerId) {
  if (db.connected) {
    await Notification.updateMany({ workerId, read: false }, { read: true });
    return true;
  }
  memory.notifications.forEach((n) => {
    if (n.workerId === workerId) n.read = true;
  });
  return true;
}
