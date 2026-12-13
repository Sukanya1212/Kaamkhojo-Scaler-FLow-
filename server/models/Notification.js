import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  workerId: { type: String, required: true, index: true },
  workerPhone: { type: String, index: true },
  jobId: { type: String, required: true, index: true },
  jobTitle: { type: String, required: true },
  skill: { type: String, lowercase: true, index: true },
  skillLabel: { type: String },
  city: { type: String },
  location: { type: String },
  dailyWage: { type: Number },
  contractorName: { type: String },
  isUrgent: { type: Boolean, default: false },
  read: { type: Boolean, default: false, index: true }
}, { timestamps: true });

notificationSchema.index({ workerId: 1, jobId: 1 }, { unique: true });

export default mongoose.model('Notification', notificationSchema);
