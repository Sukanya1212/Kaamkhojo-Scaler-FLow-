import mongoose from 'mongoose';

const contractorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  company: { type: String },
  phone: { type: String, required: true, unique: true },
  password: { type: String, required: true }, // scrypt hash, see auth.js
  location: { type: String, default: 'Kanpur' },
  verified: { type: Boolean, default: true },
  rating: { type: Number, default: 4.8 }
}, { timestamps: true });

export default mongoose.model('Contractor', contractorSchema);
