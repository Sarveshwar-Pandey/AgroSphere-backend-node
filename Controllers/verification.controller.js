const path = require('path');
const fs = require('fs');
const UserModel = require('../Models/user.model');

const uploadVerificationDoc = async (req, res) => {
  try {
    const stepKey = req.params.stepKey;
    if (!stepKey) return res.status(400).json({ success: false, message: 'stepKey is required' });
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    const user = await UserModel.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.role !== 'farmer') return res.status(403).json({ success: false, message: 'Only farmers can upload verification docs' });

    const step = user.verification?.steps?.find((s) => s.key === stepKey);
    if (!step) return res.status(400).json({ success: false, message: 'Invalid stepKey' });

    step.status = 'submitted';
    step.note = '';
    step.submittedAt = new Date();
    step.reviewedAt = null;
    step.fileUrl = `/uploads/verification/${req.user._id}/${req.file.filename}`;

    // keep status in_review once something is submitted
    user.verification.status = 'in_review';

    await user.save();
    const safe = await UserModel.findById(req.user._id).select('-password');
    return res.json({ success: true, user: safe, fileUrl: step.fileUrl });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { uploadVerificationDoc };

