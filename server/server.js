import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Job from './models/Job.js';
import Application from './models/Application.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

// Middleware
app.use(cors());
app.use(express.json());

// In-Memory store fallback if MongoDB Atlas is not yet reachable or wrong credentials
let isDbConnected = false;
let memoryJobs = [];
let memoryApplications = [];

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

      const jobs = await Job.find(query).sort({ createdAt: -1 });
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

// Start Server
app.listen(PORT, () => {
  console.log(`\n🚀 [KaamKhojo Backend] Running at http://localhost:${PORT}`);
  console.log(`📡 Health Check: http://localhost:${PORT}/api/health\n`);
});
