import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true, index: true },
  password: { type: String, required: true, default: '1234' }, // scrypt hash, see auth.js
  primarySkill: { type: String, required: true },
  primarySkillLabel: { type: String },
  skills: [{ type: String }],
  experience: { type: String, default: '5 साल' },
  preferredLocation: { type: String, default: 'Kanpur' },
  preferredLanguage: { type: String, default: 'hi-IN' },
  dailyWageExpectation: { type: String, default: '₹800' },
  availability: {
    type: String,
    enum: ['Available', 'Working', 'NotAvailable'],
    default: 'Available'
  },
  availabilityLabel: { type: String, default: 'Available for work' },
  verified: { type: Boolean, default: true },
  photoUrl: { type: String, default: null }, // e.g. /photos/<random id>, see Photo.js
  // WhatsApp Referral attribution
  referralCode: { type: String, index: true },
  referredBy: { type: String },
  referralCount: { type: Number, default: 0 }
}, { timestamps: true });

export default mongoose.model('Profile', profileSchema);