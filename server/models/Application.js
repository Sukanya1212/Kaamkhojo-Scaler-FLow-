import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema({
  jobId: { type: String, required: true, index: true },
  clientJobId: { type: String },
  contractorId: { type: String, index: true },
  workerId: { type: String, index: true },
  jobTitle: { type: String, required: true },
  contractorName: { type: String, required: true },
  contractorPhone: { type: String },
  workerName: { type: String, required: true },
  workerPhone: { type: String, required: true },
  skill: { type: String, required: true },
  experience: { type: String },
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

// A worker can apply only once to each job (older records have no workerId)
applicationSchema.index(
  { workerId: 1, jobId: 1 },
  { unique: true, partialFilterExpression: { workerId: { $exists: true } } }
);

export default mongoose.model('Application', applicationSchema);