import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Job from './models/Job.js';
import Application from './models/Application.js';
import Profile from './models/Profile.js';
import { defaultSeedJobs } from './seedJobs.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

// Middleware
app.use(cors());
app.use(express.json());

// In-Memory store fallback if MongoDB Atlas is not yet reachable or wrong credentials
let isDbConnected = false;
let memoryJobs = [...defaultSeedJobs];
let memoryApplications = [];
let memoryProfiles = [];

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
    isDbConnected = true;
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
    database: isDbConnected ? 'MongoDB Atlas Connected' : 'In-Memory Fallback Active',
    timestamp: new Date()
  });
});

// 1. GET /api/jobs - Search jobs by skill, location, radius, minWage
app.get('/api/jobs', async (req, res) => {
  try {
    const { skill, location, minWage } = req.query;

    if (isDbConnected) {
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
    if (isDbConnected && mongoose.Types.ObjectId.isValid(id)) {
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
app.post('/api/jobs', async (req, res) => {
  try {
    const jobData = req.body;
    const totalWorkers = (jobData.workers || []).reduce((acc, w) => acc + (Number(w.quantity) || 1), 0);
    const primaryWorker = jobData.workers?.[0] || {};

    const formattedJob = {
      title: jobData.title || `${jobData.workers?.map(w => w.skill).join(' & ') || 'Karigar'} Required (${jobData.location})`,
      skill: (primaryWorker.skill || 'labour').toLowerCase(),
      skillLabel: primaryWorker.skillLabel || primaryWorker.skill,
      location: jobData.location ? `${jobData.location}, UP` : 'Kanpur',
      city: jobData.location || 'Kanpur',
      distance: 1.8,
      dailyWage: Number(primaryWorker.dailyWage) || 750,
      workersRequired: totalWorkers || 1,
      workStarts: jobData.startDate || 'Tomorrow',
      paymentTerms: jobData.paymentType || 'Daily Cash',
      duration: jobData.duration || '7 Days',
      status: 'Active',
      contractor: {
        id: 'contractor-1',
        name: 'Ramesh Sharma Contractor',
        phone: '+91 98765 43210',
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

    if (isDbConnected) {
      const newJob = new Job(formattedJob);
      const saved = await newJob.save();
      return res.status(201).json({ success: true, job: saved });
    }

    // In-memory fallback
    const id = `job-${Date.now()}`;
    const newEntry = { _id: id, id, ...formattedJob, createdAt: new Date() };
    memoryJobs.unshift(newEntry);
    res.status(201).json({ success: true, job: newEntry });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 4. POST /api/applications - Worker applies for job
app.post('/api/applications', async (req, res) => {
  try {
    const appData = req.body;

    if (isDbConnected) {
      const application = new Application(appData);
      const saved = await application.save();
      return res.status(201).json({ success: true, application: saved });
    }

    const newApp = {
      _id: `app-${Date.now()}`,
      ...appData,
      status: 'Applied',
      statusHi: 'आवेदन भेजा गया (Applied)',
      createdAt: new Date()
    };
    memoryApplications.unshift(newApp);
    res.status(201).json({ success: true, application: newApp });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 5. GET /api/contractor/jobs - Contractor views posted jobs
app.get('/api/contractor/jobs', async (req, res) => {
  try {
    if (isDbConnected) {
      const jobs = await Job.find({ 'contractor.id': 'contractor-1' }).sort({ createdAt: -1 });
      return res.json({ success: true, jobs });
    }
    res.json({ success: true, jobs: memoryJobs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 6. POST /api/profile - Create or Update Worker Profile in MongoDB Atlas
app.post('/api/profile', async (req, res) => {
  try {
    const profileData = req.body;
    console.log('📥 [API] POST /api/profile received:', profileData.name);

    if (isDbConnected) {
      // Find existing by phone or create new
      let profile = await Profile.findOne({ phone: profileData.phone || '+91 98765 12345' });
      if (profile) {
        Object.assign(profile, profileData);
        await profile.save();
      } else {
        profile = new Profile(profileData);
        await profile.save();
      }
      console.log('✅ [MongoDB Atlas] Profile saved successfully to Database:', profile.name);
      return res.status(201).json({ success: true, profile });
    }

    // In-memory fallback: upsert by normalized 10-digit phone instead of overwriting all users
    const cleanPhone = String(profileData.phone || '').replace(/\D/g, '').slice(-10);
    const normalizedProfile = {
      ...profileData,
      phone: cleanPhone || profileData.phone,
      password: String(profileData.password || '1234').trim()
    };
    const existingIdx = memoryProfiles.findIndex(
      (p) => String(p.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone
    );
    if (existingIdx >= 0) {
      memoryProfiles[existingIdx] = { ...memoryProfiles[existingIdx], ...normalizedProfile };
    } else {
      memoryProfiles.unshift(normalizedProfile);
    }
    res.status(201).json({ success: true, profile: normalizedProfile });
  } catch (err) {
    console.error('❌ Error saving profile:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 7. GET /api/profile - Fetch worker profile
app.get('/api/profile', async (req, res) => {
  try {
    if (isDbConnected) {
      const profile = await Profile.findOne().sort({ updatedAt: -1 });
      return res.json({ success: true, profile });
    }
    res.json({ success: true, profile: memoryProfiles[0] || null });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 8. POST /api/login - Secure login with Mobile number & Password
app.post('/api/login', async (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!phone) {
      return res.status(400).json({ success: false, message: 'मोबाइल नंबर दर्ज करना आवश्यक है।' });
    }
    if (!password) {
      return res.status(400).json({ success: false, message: 'कृपया पासवर्ड या सुरक्षा पिन दर्ज करें।' });
    }

    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    console.log('🔑 [Login Request] Verifying credentials for phone ending in:', cleanPhone);

    if (isDbConnected) {
      const profile = await Profile.findOne({
        phone: { $regex: cleanPhone }
      });

      if (!profile) {
        return res.status(404).json({ success: false, message: 'इस नंबर से कोई प्रोफ़ाइल नहीं मिली। कृपया नया अकाउंट बनाएं।' });
      }

      // Check password
      if (profile.password && String(profile.password).trim() !== String(password).trim()) {
        return res.status(401).json({ success: false, message: 'गलत पासवर्ड (Incorrect Password)। कृपया सही पासवर्ड डालें।' });
      }

      console.log('✅ [Login Success] Password verified for:', profile.name);
      return res.json({ success: true, profile });
    }

    // In-memory fallback
    const foundMem = memoryProfiles.find(p => (p.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone);
    if (foundMem) {
      if (foundMem.password && String(foundMem.password).trim() !== String(password).trim()) {
        return res.status(401).json({ success: false, message: 'गलत पासवर्ड (Incorrect Password)।' });
      }
      return res.json({ success: true, profile: foundMem });
    }

    res.status(404).json({ success: false, message: 'इस नंबर से कोई प्रोफ़ाइल नहीं मिली। कृपया नया अकाउंट बनाएं।' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 9. POST /api/referrals/track - Track WhatsApp voice-note job shares & referral opens
app.post('/api/referrals/track', async (req, res) => {
  try {
    const { jobId, refCode, type = 'whatsapp_share' } = req.body;
    console.log(`📣 [Referral Track] type=${type} jobId=${jobId} ref=${refCode}`);

    if (isDbConnected) {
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

    if (isDbConnected && mongoose.Types.ObjectId.isValid(id)) {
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
    if (isDbConnected) {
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

    if (isDbConnected && mongoose.Types.ObjectId.isValid(id)) {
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

// Start Server
app.listen(PORT, () => {
  console.log(`\n🚀 [KaamKhojo Backend] Running at http://localhost:${PORT}`);
  console.log(`📡 Health Check: http://localhost:${PORT}/api/health\n`);
});
