const UserModel = require('../Models/user.model');

const listFarmers = async (req, res) => {
  try {
    const status = req.query.status;
    const filter = { role: 'farmer' };
    if (status) filter['verification.status'] = status;
    const farmers = await UserModel.find(filter).select('-password').sort({ createdAt: -1 });
    return res.json({ success: true, farmers });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const reviewFarmerStep = async (req, res) => {
  try {
    const { farmerId } = req.params;
    const { stepKey, action, note } = req.body; // action: approved|rejected
    if (!stepKey || !['approved', 'rejected'].includes(action)) {
      return res.status(400).json({ success: false, message: 'stepKey and action are required' });
    }

    const farmer = await UserModel.findById(farmerId);
    if (!farmer || farmer.role !== 'farmer') return res.status(404).json({ success: false, message: 'Farmer not found' });

    const step = farmer.verification?.steps?.find((s) => s.key === stepKey);
    if (!step) return res.status(400).json({ success: false, message: 'Invalid stepKey' });

    step.status = action;
    step.note = String(note || '');
    step.reviewedAt = new Date();

    // recompute overall status
    const steps = farmer.verification.steps;
    const hasRejected = steps.some((s) => s.status === 'rejected');
    const allApproved = steps.every((s) => s.status === 'approved');
    const anySubmitted = steps.some((s) => s.status === 'submitted');

    if (hasRejected) farmer.verification.status = 'rejected';
    else if (allApproved) farmer.verification.status = 'verified';
    else if (anySubmitted) farmer.verification.status = 'in_review';
    else farmer.verification.status = 'unverified';

    await farmer.save();
    const safe = await UserModel.findById(farmerId).select('-password');
    return res.json({ success: true, farmer: safe });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { listFarmers, reviewFarmerStep };

