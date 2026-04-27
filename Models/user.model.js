const { required } = require('joi');
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const VerificationStepSchema = new Schema(
  {
    key: { type: String, required: true }, // e.g. "identity", "land", "bank"
    status: { type: String, enum: ['missing', 'submitted', 'approved', 'rejected'], default: 'missing' },
    note: { type: String, default: '' },
    fileUrl: { type: String, default: '' },
    submittedAt: { type: Date, default: null },
    reviewedAt: { type: Date, default: null },
  },
  { _id: false }
);

const UserSchema = new Schema({
  clerkUserId: {
    type: String,
    unique: true,
    sparse: true,
    index: true,
  },
  name:{
    type:String,
    required:true
  },
  email:{
    type:String,
    required:true,
    unique:true
  },
  password:{
    type:String,
    required:true
  },
  role: {
    type: String,
    enum: ['admin', 'farmer'],
    default: 'farmer',
    index: true
  },
  verification: {
    status: { type: String, enum: ['unverified', 'in_review', 'verified', 'rejected'], default: 'unverified', index: true },
    steps: {
      type: [VerificationStepSchema],
      default: () => ([
        { key: 'identity', status: 'missing' },
        { key: 'land', status: 'missing' },
        { key: 'bank', status: 'missing' },
      ]),
    },
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
})

const UserModel = mongoose.model('users', UserSchema);
module.exports = UserModel;