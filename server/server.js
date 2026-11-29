import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Job from './models/Job.js';
import Application from './models/Application.js';
import Profile from './models/Profile.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

// Middleware
app.use(cors());
app.use(express.json());

// In-Memory store fallback if MongoDB Atlas is not yet reachable or wrong credentials
let isDbConnected = false;

const defaultSeedJobs = [
  {
    _id: "seed-job-1",
    id: "seed-job-1",
    title: "Rajmistri Required (राजमिस्त्री)",
    skill: "rajmistri",
    skillLabel: "राजमिस्त्री (Mason)",
    location: "Kalyanpur, Kanpur",
    city: "Kanpur",
    distance: 2.1,
    dailyWage: 800,
    workersRequired: 2,
    workStarts: "Tomorrow (कल से)",
    paymentTerms: "Daily Cash (रोजाना नकद)",
    duration: "15 Days (15 दिन)",
    status: "Active",
    contractor: {
      name: "Ramesh Sharma Contractor",
      rating: 4.8,
      verified: true,
      phone: "+91 98765 43210",
      totalHires: 140
    },
    workDescription: "Residential 2-storey house brickwork and plastering. Standard 8-hour shift. Tea and lunch break provided.",
    workDescriptionHi: "2 मंजिला मकान की ईंट की जुड़ाई और प्लास्टर का काम। 8 घंटे की ड्यूटी। चाय का ब्रेक मिलेगा।",
    address: "Plot 42, Awas Vikas, Kalyanpur, Kanpur",
    tags: ["Daily Payment", "Urgent", "Tea Included"]
  },
  {
    _id: "seed-job-2",
    id: "seed-job-2",
    title: "Construction Labour (मजदूर / बेलदार)",
    skill: "labour",
    skillLabel: "मजदूर (Labour)",
    location: "Swaroop Nagar, Kanpur",
    city: "Kanpur",
    distance: 3.4,
    dailyWage: 550,
    workersRequired: 5,
    workStarts: "Today (आज से शुरू)",
    paymentTerms: "Daily (रोजाना भुगतान)",
    duration: "7 Days (7 दिन)",
    status: "Active",
    contractor: {
      name: "Gupta Construction Agency",
      rating: 4.6,
      verified: true,
      phone: "+91 98123 45678",
      totalHires: 320
    },
    workDescription: "Shifting bricks, sand mixing, and assisting master mason on site. Immediate joining today morning.",
    workDescriptionHi: "ईंट, मौरंग और सीमेंट का मसाला मिलाना और मिस्त्री का हाथ बंटाना। आज सुबह से ही काम शुरू।",
    address: "Near Medical College Road, Swaroop Nagar, Kanpur",
    tags: ["Immediate Start", "Daily Cash"]
  },
  {
    _id: "seed-job-3",
    id: "seed-job-3",
    title: "House Electrician (इलेक्ट्रीशियन)",
    skill: "electrician",
    skillLabel: "इलेक्ट्रीशियन (Electrician)",
    location: "Civil Lines, Kanpur",
    city: "Kanpur",
    distance: 4.8,
    dailyWage: 850,
    workersRequired: 2,
    workStarts: "Tomorrow (कल से)",
    paymentTerms: "Daily (रोजाना)",
    duration: "4 Days (4 दिन)",
    status: "Active",
    contractor: {
      name: "Sunil Electrical Works",
      rating: 4.7,
      verified: true,
      phone: "+91 97890 12345",
      totalHires: 95
    },
    workDescription: "Conduit piping wiring, switch board fitting and MCB installation for new showroom.",
    workDescriptionHi: "शोरूम में वायरिंग, स्विच बोर्ड फिटिंग और एमसीबी बॉक्स लगाने का काम।",
    address: "Mall Road Near Z Square, Civil Lines, Kanpur",
    tags: ["Skilled", "Commercial Site"]
  },
  {
    _id: "seed-job-4",
    id: "seed-job-4",
    title: "Plumber / Pipefitter (प्लंबर)",
    skill: "plumber",
    skillLabel: "प्लंबर (Plumber)",
    location: "Govind Nagar, Kanpur",
    city: "Kanpur",
    distance: 3.2,
    dailyWage: 750,
    workersRequired: 1,
    workStarts: "Tomorrow (कल से)",
    paymentTerms: "Daily Cash",
    duration: "3 Days",
    status: "Active",
    contractor: {
      name: "Verma Sanitary & Fitting",
      rating: 4.5,
      verified: true,
      phone: "+91 98321 65432",
      totalHires: 80
    },
    workDescription: "CPVC water line connection, sanitary tank fitting, and bathroom pipeline testing.",
    workDescriptionHi: "बाथरूम में पानी की पाइपलाइन और टंकी फिटिंग का काम।",
    address: "Block 7, Govind Nagar, Kanpur",
    tags: ["Verified", "Cash Daily"]
  },
  {
    _id: "seed-job-5",
    id: "seed-job-5",
    title: "Wall Painter (पेंटर)",
    skill: "painter",
    skillLabel: "पेंटर (Painter)",
    location: "Kakadeo, Kanpur",
    city: "Kanpur",
    distance: 2.7,
    dailyWage: 700,
    workersRequired: 3,
    workStarts: "Today (आज से)",
    paymentTerms: "Weekly / Daily",
    duration: "10 Days",
    status: "Active",
    contractor: {
      name: "Apex Painting Services",
      rating: 4.9,
      verified: true,
      phone: "+91 98456 78901",
      totalHires: 210
    },
    workDescription: "Putty application, primer coating, and royal emulsion interior painting.",
    workDescriptionHi: "दीवारों पर पुट्टी, प्राइमर और प्लास्टिक पेंट करने का काम।",
    address: "Coaching Hub Road, Kakadeo, Kanpur",
    tags: ["Immediate Start", "Urgent"]
  }
];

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

    // In-memory fallback
    memoryProfiles = [profileData];
    res.status(201).json({ success: true, profile: profileData });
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
      if (profile.password && profile.password !== password) {
        return res.status(401).json({ success: false, message: 'गलत पासवर्ड (Incorrect Password)। कृपया सही पासवर्ड डालें।' });
      }

      console.log('✅ [Login Success] Password verified for:', profile.name);
      return res.json({ success: true, profile });
    }

    // In-memory fallback
    const foundMem = memoryProfiles.find(p => (p.phone || '').replace(/\D/g, '').includes(cleanPhone));
    if (foundMem) {
      if (foundMem.password && foundMem.password !== password) {
        return res.status(401).json({ success: false, message: 'गलत पासवर्ड (Incorrect Password)।' });
      }
      return res.json({ success: true, profile: foundMem });
    }

    res.status(404).json({ success: false, message: 'इस नंबर से कोई प्रोफ़ाइल नहीं मिली। कृपया नया अकाउंट बनाएं।' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`\n🚀 [KaamKhojo Backend] Running at http://localhost:${PORT}`);
  console.log(`📡 Health Check: http://localhost:${PORT}/api/health\n`);
});
