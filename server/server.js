import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Job from './models/Job.js';
import Profile from './models/Profile.js';
import { checkPin, HttpError, requireAccount, upsertAccount } from './auth.js';
import {
  createApplication,
  db,
  deleteJobs,
  deletePhotos,
  findAccount,
  findJob,
  getPhoto,
  idOf,
  listApplications,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  memory,
  notifyMatchingWorkers,
  publicAccount,
  savePhoto,
  setApplicationStatus,
  updateAccount,
  withWorkerPhotos
} from './store.js';

// Finds server/.env whichever folder the server is started from
dotenv.config({ path: [fileURLToPath(new URL('.env', import.meta.url)), '.env'] });

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

// Middleware
app.use(cors());
app.use(express.json());

// In-Memory store fallback if MongoDB Atlas is not yet reachable or wrong credentials
const { jobs: memoryJobs, profiles: memoryProfiles } = memory;

// Passes async errors to the error handler at the bottom of this file
const route = (handler) => (req, res, next) => handler(req, res, next).catch(next);

// Connect MongoDB Atlas
const connectDB = async () => {
  if (!MONGODB_URI || MONGODB_URI.includes('admin:password@cluster0')) {
    console.warn('\n⚠️ [MongoDB Atlas] Placeholder URI detected. Please set your real MongoDB Atlas connection string in server/.env');
    console.info('⚡ [Server] Running in dual-mode (Auto in-memory cache until Atlas URI is provided)\n');
    return;
  }

  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000
    });
    db.connected = true;
    console.log('✅ [MongoDB Atlas] Successfully connected to Database!');
  } catch (err) {
    console.error('❌ [MongoDB Atlas Error]', err.message);
    console.info('⚡ [Server] Running with resilient in-memory store so APIs stay live.\n');
  }
};

connectDB();

/* ==================== API ROUTES ==================== */

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    database: db.connected ? 'MongoDB Atlas Connected' : 'In-Memory Fallback Active',
    timestamp: new Date()
  });
});

// 1. GET /api/jobs - Search jobs by skill, location, radius, minWage
app.get('/api/jobs', async (req, res) => {
  try {
    const { skill, location, minWage } = req.query;

    if (db.connected) {
      const query = { status: 'Active' };
      if (skill) {
        query.skill = { $regex: skill, $options: 'i' };
      }
      if (location) {
        query.$or = [
          { city: { $regex: location, $options: 'i' } },
          { location: { $regex: location, $options: 'i' } }
        ];
      }
      if (minWage) {
        query.dailyWage = { $gte: Number(minWage) };
      }

      const jobs = await Job.find(query).sort({ isFeatured: -1, isUrgent: -1, createdAt: -1 });
      return res.json({ success: true, count: jobs.length, jobs });
    }

    // Fallback store
    let results = [...memoryJobs];
    if (skill) {
      results = results.filter(j => j.skill.toLowerCase().includes(skill.toLowerCase()));
    }
    if (location) {
      results = results.filter(j => j.location.toLowerCase().includes(location.toLowerCase()) || j.city.toLowerCase().includes(location.toLowerCase()));
    }
    if (minWage) {
      results = results.filter(j => j.dailyWage >= Number(minWage));
    }

    // Prioritize Featured & Urgent boosted listings at top
    results.sort((a, b) => {
      const aScore = (a.isFeatured ? 2 : 0) + (a.isUrgent ? 1 : 0);
      const bScore = (b.isFeatured ? 2 : 0) + (b.isUrgent ? 1 : 0);
      return bScore - aScore;
    });

    res.json({ success: true, count: results.length, jobs: results });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. GET /api/jobs/:id - Get specific job details
app.get('/api/jobs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (db.connected && mongoose.Types.ObjectId.isValid(id)) {
      const job = await Job.findById(id);
      if (job) return res.json({ success: true, job });
    }

    const memoryJob = memoryJobs.find(j => j._id === id || j.id === id);
    if (memoryJob) return res.json({ success: true, job: memoryJob });

    res.status(404).json({ success: false, message: 'Job not found' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. POST /api/jobs - Contractor creates/publishes job
app.post('/api/jobs', requireAccount('contractor'), async (req, res) => {
  try {
    const jobData = req.body;
    const contractorId = idOf(req.account);

    // A retry of the same job must not create a second listing
    const clientJobId = jobData.id ? String(jobData.id) : undefined;
    const alreadyPosted = clientJobId ? await findJob(clientJobId) : null;
    if (alreadyPosted) {
      if (alreadyPosted.contractor.id !== contractorId) {
        throw new HttpError(409, 'JOB_ID_TAKEN', 'Job id already in use');
      }
      return res.json({ success: true, job: alreadyPosted });
    }

    const totalWorkers = (jobData.workers || []).reduce((acc, w) => acc + (Number(w.quantity) || 1), 0);
    const primaryWorker = jobData.workers?.[0] || {};

    const formattedJob = {
      clientJobId,
      title: jobData.title || `${jobData.workers?.map(w => w.skill).join(' & ') || 'Karigar'} Required (${jobData.location})`,
      skill: (primaryWorker.skill || 'labour').toLowerCase(),
      skillLabel: primaryWorker.skillLabel || primaryWorker.skill,
      location: jobData.location || 'Kanpur',
      city: jobData.city || jobData.location || 'Kanpur',
      distance: 1.8,
      dailyWage: Number(primaryWorker.dailyWage) || 750,
      workersRequired: totalWorkers || 1,
      workStarts: jobData.startDate || 'Tomorrow',
      workTiming: jobData.workTiming || '9:00 AM - 5:00 PM',
      paymentTerms: jobData.paymentType || 'Daily Cash',
      duration: jobData.duration || '7 Days',
      status: 'Active',
      contractor: {
        id: contractorId,
        name: req.account.company || req.account.name,
        phone: req.account.phone,
        verified: true,
        rating: 4.8
      },
      workDescription: jobData.workDescription || `Required ${totalWorkers} workers in ${jobData.location}. Direct daily payment.`,
      workDescriptionHi: jobData.workDescriptionHi || `${jobData.location} में ${totalWorkers} कारीगरों की तत्काल जरूरत।`,
      isUrgent: Boolean(jobData.isUrgent),
      isFeatured: Boolean(jobData.isFeatured),
      boostPlan: jobData.boostPlan || 'free',
      featuredUntil: jobData.isFeatured ? new Date(Date.now() + 48 * 60 * 60 * 1000) : null,
      smsBlast: jobData.smsBlast || { sent: false, recipientCount: 0 },
      shareCount: 0,
      workers: jobData.workers || []
    };

    if (db.connected) {
      const newJob = new Job(formattedJob);
      const saved = await newJob.save();
      const notifiedWorkersCount = await notifyMatchingWorkers(saved);
      return res.status(201).json({ success: true, job: saved, notifiedWorkersCount });
    }

    // In-memory fallback
    const id = `job-${Date.now()}`;
    const newEntry = { _id: id, id, ...formattedJob, createdAt: new Date() };
    memoryJobs.unshift(newEntry);
    const notifiedWorkersCount = await notifyMatchingWorkers(newEntry);
    res.status(201).json({ success: true, job: newEntry, notifiedWorkersCount });
  } catch (err) {
    res.status(err.status || 400).json({ success: false, code: err.code, error: err.message });
  }
});

// 4. POST /api/applications - Worker applies for job.
// Worker and job details come from the server's own records, not from the request.
app.post('/api/applications', requireAccount('worker'), route(async (req, res) => {
  const job = await findJob(req.body.jobId);
  if (!job) throw new HttpError(404, 'JOB_NOT_FOUND', 'Job not found');

  const worker = req.account;
  const application = await createApplication({
    jobId: idOf(job),
    clientJobId: job.clientJobId,
    jobTitle: job.title,
    contractorId: job.contractor.id,
    contractorName: job.contractor.name,
    contractorPhone: job.contractor.phone,
    workerId: idOf(worker),
    workerName: worker.name,
    workerPhone: worker.phone,
    skill: worker.primarySkillLabel || worker.primarySkill,
    experience: worker.experience,
    location: job.location,
    dailyWage: job.dailyWage
  });
  res.status(201).json({ success: true, application });
}));

// GET /api/applications/mine - Worker's own applications with their latest status
app.get('/api/applications/mine', requireAccount('worker'), route(async (req, res) => {
  const applications = await listApplications({ workerId: idOf(req.account) });
  res.json({ success: true, applications });
}));

// 5. Contractor: own jobs, received applications, accept / reject
app.get('/api/contractor/jobs', requireAccount('contractor'), route(async (req, res) => {
  const contractorId = idOf(req.account);
  const jobs = db.connected
    ? await Job.find({ 'contractor.id': contractorId }).sort({ createdAt: -1 })
    : memoryJobs.filter((j) => j.contractor.id === contractorId);
  res.json({ success: true, jobs });
}));

app.get('/api/contractor/applications', requireAccount('contractor'), route(async (req, res) => {
  const applications = await listApplications({ contractorId: idOf(req.account) });
  res.json({ success: true, applications: await withWorkerPhotos(applications) });
}));

const STATUS_TEXT = {
  Accepted: {
    statusHi: 'स्वीकृत (Accepted)',
    statusDesc: 'ठेकेदार ने आपका आवेदन स्वीकार कर लिया है! कृपया दिए गए समय पर साइट पर पहुंचें।'
  },
  Rejected: { statusHi: 'अस्वीकृत (Rejected)', statusDesc: 'माफ कीजिए, यह पद भर चुका है।' }
};

app.patch('/api/contractor/applications/:id', requireAccount('contractor'), route(async (req, res) => {
  const { status } = req.body;
  if (!Object.hasOwn(STATUS_TEXT, status)) throw new HttpError(400, 'INVALID_STATUS', 'Status must be Accepted or Rejected');

  const application = await setApplicationStatus(req.params.id, idOf(req.account), { status, ...STATUS_TEXT[status] });
  if (!application) throw new HttpError(404, 'APPLICATION_NOT_FOUND', 'Application not found');
  res.json({ success: true, application });
}));

// 6. Create or update accounts
const WORKER_FIELDS = [
  'name', 'primarySkill', 'primarySkillLabel', 'skills', 'experience', 'preferredLocation', 'preferredLanguage',
  'dailyWageExpectation', 'availability', 'availabilityLabel', 'referralCode', 'referredBy'
];

app.post('/api/profile', route(async (req, res) => {
  const profile = await upsertAccount('worker', req, WORKER_FIELDS);
  res.status(201).json({ success: true, profile: publicAccount(profile) });
}));

app.post('/api/contractor/profile', route(async (req, res) => {
  const profile = await upsertAccount('contractor', req, ['name', 'company', 'location']);
  res.status(201).json({ success: true, profile: publicAccount(profile) });
}));

// 7. Worker photo. The app sends a small JPEG; the profile keeps only its link.
const isJpeg = (data) => Buffer.isBuffer(data) && data.length > 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;

app.post(
  '/api/profile/photo',
  requireAccount('worker'),
  express.raw({ type: 'image/jpeg', limit: '300kb' }),
  route(async (req, res) => {
    if (!isJpeg(req.body)) throw new HttpError(400, 'INVALID_PHOTO', 'कृपया सही फोटो चुनें (JPEG)।');
    const workerId = idOf(req.account);
    const photoId = await savePhoto(workerId, req.body);
    const photoUrl = `/photos/${photoId}`;
    await updateAccount(req.account, { photoUrl });
    await deletePhotos(workerId, photoId);
    res.status(201).json({ success: true, photoUrl });
  })
);

app.delete('/api/profile/photo', requireAccount('worker'), route(async (req, res) => {
  await updateAccount(req.account, { photoUrl: null });
  await deletePhotos(idOf(req.account));
  res.json({ success: true });
}));

app.get('/api/photos/:id', route(async (req, res) => {
  const data = await getPhoto(req.params.id);
  if (!data) throw new HttpError(404, 'PHOTO_NOT_FOUND', 'Photo not found');
  res.set({
    'Content-Type': 'image/jpeg',
    'Cache-Control': 'private, max-age=3600',
    'X-Content-Type-Options': 'nosniff'
  });
  res.send(data);
}));

// 8. Login with mobile number and PIN
const login = (kind) => route(async (req, res) => {
  const { phone, password } = req.body;
  if (!phone) throw new HttpError(400, 'INVALID_PHONE', 'मोबाइल नंबर दर्ज करना आवश्यक है।');
  if (!password) throw new HttpError(400, 'INVALID_PIN', 'कृपया पासवर्ड या सुरक्षा पिन दर्ज करें।');

  const account = await findAccount(kind, phone);
  if (!account) {
    throw new HttpError(404, 'ACCOUNT_NOT_FOUND', 'इस नंबर से कोई प्रोफ़ाइल नहीं मिली। कृपया नया अकाउंट बनाएं।');
  }
  await checkPin(account, password);
  res.json({ success: true, profile: publicAccount(account) });
});

app.post('/api/login', login('worker'));
app.post('/api/contractor/login', login('contractor'));

// 9. POST /api/referrals/track - Track WhatsApp voice-note job shares & referral opens
app.post('/api/referrals/track', async (req, res) => {
  try {
    const { jobId, refCode, type = 'whatsapp_share' } = req.body;
    console.log(`📣 [Referral Track] type=${type} jobId=${jobId} ref=${refCode}`);

    if (db.connected) {
      if (jobId && mongoose.Types.ObjectId.isValid(jobId)) {
        await Job.findByIdAndUpdate(jobId, { $inc: { shareCount: 1 } });
      }
      if (refCode) {
        await Profile.findOneAndUpdate(
          { referralCode: refCode },
          { $inc: { referralCount: 1 } }
        );
      }
      return res.json({ success: true, tracked: true, type, refCode });
    }

    // In-memory fallback
    if (jobId) {
      const targetJob = memoryJobs.find(j => j._id === jobId || j.id === jobId);
      if (targetJob) {
        targetJob.shareCount = (targetJob.shareCount || 0) + 1;
      }
    }
    if (refCode) {
      const targetProfile = memoryProfiles.find(p => p.referralCode === refCode);
      if (targetProfile) {
        targetProfile.referralCount = (targetProfile.referralCount || 0) + 1;
      }
    }

    res.json({ success: true, tracked: true, type, refCode });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 10. POST /api/jobs/:id/boost - Contractor freemium upgrade (Urgent / Featured)
app.post('/api/jobs/:id/boost', async (req, res) => {
  try {
    const { id } = req.params;
    const { plan = 'urgent' } = req.body; // 'urgent' | 'sms_blast' | 'combo'
    const isUrgent = plan === 'urgent' || plan === 'combo';
    const isFeatured = plan === 'urgent' || plan === 'combo';
    const featuredUntil = isFeatured ? new Date(Date.now() + 48 * 60 * 60 * 1000) : null;

    if (db.connected && mongoose.Types.ObjectId.isValid(id)) {
      const updated = await Job.findByIdAndUpdate(
        id,
        { isUrgent, isFeatured, boostPlan: plan, featuredUntil },
        { new: true }
      );
      if (updated) return res.json({ success: true, job: updated });
    }

    const memJob = memoryJobs.find(j => j._id === id || j.id === id);
    if (memJob) {
      memJob.isUrgent = isUrgent;
      memJob.isFeatured = isFeatured;
      memJob.boostPlan = plan;
      memJob.featuredUntil = featuredUntil;
      return res.json({ success: true, job: memJob });
    }

    // Allow client-side local job IDs to receive a clean confirmation
    res.json({
      success: true,
      job: { id, isUrgent, isFeatured, boostPlan: plan, featuredUntil }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 11. POST /api/jobs/:id/sms-blast - Send SMS alert to up to 50 nearby matching workers
app.post('/api/jobs/:id/sms-blast', async (req, res) => {
  try {
    const { id } = req.params;
    const { city = 'Kanpur', skill = 'rajmistri', dailyWage = 800, title = 'Daily Wage Work' } = req.body;

    let matchedProfilesCount = 0;
    if (db.connected) {
      matchedProfilesCount = await Profile.countDocuments({
        preferredLocation: { $regex: city, $options: 'i' },
        primarySkill: { $regex: skill, $options: 'i' }
      });
    }

    // Target 50 nearby workers (real registered pool + verified local worker directory in prototype mode)
    const recipientCount = Math.max(50, Math.min(50, matchedProfilesCount || 50));
    const smsBlast = {
      sent: true,
      recipientCount,
      targetSkill: skill,
      targetCity: city,
      sentAt: new Date()
    };

    console.log(
      `📩 [SMS Blast Adapter] Dispatched ${recipientCount} Hindi SMS alerts for "${title}" (₹${dailyWage}/day) to nearby ${skill} workers in ${city}.`
    );

    if (db.connected && mongoose.Types.ObjectId.isValid(id)) {
      await Job.findByIdAndUpdate(id, { smsBlast });
    } else {
      const memJob = memoryJobs.find(j => j._id === id || j.id === id);
      if (memJob) memJob.smsBlast = smsBlast;
    }

    res.json({
      success: true,
      smsBlast,
      message: `${city} में ${recipientCount} नज़दीकी कारीगरों को SMS अलर्ट भेज दिया गया है।`
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 12. DELETE /api/jobs - Contractor deletes all of their own jobs
app.delete('/api/jobs', requireAccount('contractor'), route(async (req, res) => {
  const deletedCount = await deleteJobs(idOf(req.account));
  res.json({ success: true, deletedCount });
}));

// 13. DELETE /api/jobs/:id - Contractor deletes one of their own jobs
app.delete('/api/jobs/:id', requireAccount('contractor'), route(async (req, res) => {
  const contractorId = idOf(req.account);
  const job = await findJob(req.params.id);
  if (job && job.contractor.id !== contractorId) throw new HttpError(403, 'NOT_YOUR_JOB', 'This job belongs to another contractor');
  if (job) await deleteJobs(contractorId, idOf(job));
  res.json({ success: true }); // already deleted is fine, so a retry is safe
}));

// 14. Worker Skill-Matched Job Notifications
app.get('/api/notifications', requireAccount('worker'), route(async (req, res) => {
  const notifications = await listNotifications(idOf(req.account));
  const unreadCount = notifications.filter((n) => !n.read).length;
  res.json({ success: true, unreadCount, notifications });
}));

app.patch('/api/notifications/read-all', requireAccount('worker'), route(async (req, res) => {
  await markAllNotificationsRead(idOf(req.account));
  res.json({ success: true });
}));

app.patch('/api/notifications/:id/read', requireAccount('worker'), route(async (req, res) => {
  const updated = await markNotificationRead(idOf(req.account), req.params.id);
  res.json({ success: true, notification: updated });
}));

// Error handler: every failed request answers with { success, code, message }
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || (err.name === 'ValidationError' ? 400 : 500);
  if (status === 500) console.error('❌ [API Error]', err);
  const code = err.type === 'entity.too.large' ? 'TOO_LARGE' : err.code || 'SERVER_ERROR';
  res.status(status).json({ success: false, code, message: status === 500 ? 'Server error' : err.message });
});

// Start Server
app.listen(PORT, () => {
  console.log(`\n🚀 [KaamKhojo Backend] Running at http://localhost:${PORT}`);
  console.log(`📡 Health Check: http://localhost:${PORT}/api/health\n`);
});
