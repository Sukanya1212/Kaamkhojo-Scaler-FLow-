import mongoose from 'mongoose';

// Worker photos live in their own collection so profile queries stay light.
// _id is a random token, so a photo link cannot be guessed.
const photoSchema = new mongoose.Schema({
  _id: { type: String },
  workerId: { type: String, required: true, index: true },
  data: { type: Buffer, required: true }
}, { timestamps: true });

export default mongoose.model('Photo', photoSchema);
