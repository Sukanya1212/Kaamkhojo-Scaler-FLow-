import crypto from 'node:crypto';
import Application from './models/Application.js';
import Contractor from './models/Contractor.js';
import Job from './models/Job.js';
import Photo from './models/Photo.js';
import Profile from './models/Profile.js';
import { defaultSeedJobs } from './seedJobs.js';

/**
 * Data access for accounts, photos and applications.
 * Uses MongoDB when connected, otherwise the in-memory store.
 */
export const db = { connected: false };

export const memory = {
  jobs: [...defaultSeedJobs],
  applications: [],
  profiles: [],
  contractors: [],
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
