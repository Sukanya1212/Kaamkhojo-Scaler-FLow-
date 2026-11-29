import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Job from './models/Job.js';

dotenv.config();

const initialSeedJobs = [
  {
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
  }
];

const seedDB = async () => {
  try {
    if (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes('admin:password')) {
      console.log('⚠️ Please set valid MONGODB_URI in server/.env before seeding.');
      process.exit(1);
    }
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB Atlas...');
    await Job.deleteMany({});
    await Job.insertMany(initialSeedJobs);
    console.log('🌱 Seed data successfully populated into MongoDB Atlas!');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seedDB();
