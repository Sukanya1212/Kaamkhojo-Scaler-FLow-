import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema({
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
  jobTitle: { type: String, required: true },
  contractorName: { type: String, required: true },
  contractorPhone: { type: String },
  workerName: { type: String, required: true },
  workerPhone: { type: String, required: true },
  skill: { type: String, required: true },
  location: { type: String },
  dailyWage: { type: Number },
  status: {
    type: String,
    enum: ['Applied', 'Viewed', 'Accepted', 'Rejected'],
    default: 'Applied',
    index: true
  },
  statusHi: { type: String, default: 'आवेदन भेजा गया (Applied)' },
  statusDesc: { type: String, default: 'आपका आवेदन ठेकेदार को भेज दिया गया है।' }
}, { timestamps: true });

export default mongoose.model('Application', applicationSchema);