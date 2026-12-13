import mongoose from 'mongoose';

const workerSubSchema = new mongoose.Schema({
  skill: { type: String, required: true },
  skillLabel: { type: String },
  quantity: { type: Number, default: 1 },
  dailyWage: { type: Number, required: true },
  hired: { type: Number, default: 0 }
}, { _id: false });

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true },
  skill: { type: String, required: true, lowercase: true, index: true },
  skillLabel: { type: String },
  location: { type: String, required: true },
  city: { type: String, required: true, index: true },
  distance: { type: Number, default: 2.0 },
  dailyWage: { type: Number, required: true, index: true },
  workersRequired: { type: Number, default: 1 },
  workersHired: { type: Number, default: 0 },
  workStarts: { type: String, default: "Tomorrow" },
  paymentTerms: { type: String, default: "Daily Cash" },
  duration: { type: String, default: "7 Days" },
  status: { type: String, enum: ['Active', 'Filled', 'Expired'], default: 'Active', index: true },
  contractor: {
    id: { type: String, default: 'contractor-1' },
    name: { type: String, required: true },
    rating: { type: Number, default: 4.8 },
    verified: { type: Boolean, default: true },
    phone: { type: String, default: '+91 98765 43210' },
    totalHires: { type: Number, default: 120 }
  },
  workDescription: { type: String },
  workDescriptionHi: { type: String },
  address: { type: String },
  tags: [{ type: String }],
  // Viral WhatsApp Referral & Contractor Freemium Boost fields
  shareCount: { type: Number, default: 0 },
  isUrgent: { type: Boolean, default: false, index: true },
  isFeatured: { type: Boolean, default: false, index: true },
  boostPlan: {
    type: String,
    enum: ['free', 'urgent', 'sms_blast', 'combo'],
    default: 'free'
  },
  featuredUntil: { type: Date },
  smsBlast: {
    sent: { type: Boolean, default: false },
    recipientCount: { type: Number, default: 0 },
    targetSkill: { type: String },
    targetCity: { type: String },
    sentAt: { type: Date }
  },
  // Multi-worker categories for contractor postings
  workers: [workerSubSchema]
}, { timestamps: true });

export default mongoose.model('Job', jobSchema);