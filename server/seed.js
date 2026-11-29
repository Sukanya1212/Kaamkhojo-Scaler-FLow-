import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Job from './models/Job.js';
import { defaultSeedJobs } from './seedJobs.js';

dotenv.config();

const seedDB = async () => {
  try {
    if (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes('admin:password')) {
      console.log('⚠️ Please set a valid MONGODB_URI in server/.env before seeding.');
      process.exit(1);
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB Atlas...');

    // Clear existing jobs and insert canonical seed jobs
    await Job.deleteMany({});

    // Strip client-side fallback IDs so MongoDB Atlas generates native ObjectIds
    const mongoSeedJobs = defaultSeedJobs.map(({ _id, ...rest }) => rest);
    await Job.insertMany(mongoSeedJobs);

    console.log(`🌱 Successfully populated ${mongoSeedJobs.length} seed jobs into MongoDB Atlas!`);
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seedDB();
