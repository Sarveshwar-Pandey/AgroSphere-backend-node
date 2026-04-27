const requireRole = (...roles) => {
  return (req, res, next) => {
    const role = req.user?.role;
    if (!role) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }
    if (!roles.includes(role)) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    return next();
  };
};

const requireVerifiedFarmer = (req, res, next) => {
  const role = req.user?.role;
  if (role !== 'farmer') {
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }
  if (req.user?.verificationStatus && req.user.verificationStatus !== 'verified') {
    return res.status(403).json({ success: false, message: 'Farmer not verified' });
  }
  return next();
};

module.exports = { requireRole, requireVerifiedFarmer };

