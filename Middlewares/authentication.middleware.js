const jwt = require('jsonwebtoken');
const UserModel = require('../Models/user.model');
const ensureAuthenticated = async (req, res, next) => {
    const auth = req.headers['authorization'] || req.headers['Authorization'];

    // console.log(auth);
    
    if (!auth) {
        return res.status(403)
            .json({ message: 'Unauthorized, JWT token is require' });
    }
     
  

    try {
        const decoded = jwt.verify(auth, process.env.JWT_SECRET);
        if (decoded._id && !decoded.id) decoded.id = decoded._id;
        if (decoded.id && !decoded._id) decoded._id = decoded.id;

        // attach latest role/verification from DB (keeps RBAC correct even if role changes)
        const dbUser = await UserModel.findById(decoded._id).select('role verification');
        if (!dbUser) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        req.user = {
            ...decoded,
            role: dbUser.role,
            verificationStatus: dbUser.verification?.status || 'unverified',
        };
        next();
    } catch (err) {
        console.error('JWT verification error:', err.message);
        return res.status(403)
            .json({ message: 'Unauthorized, JWT token wrong or expired', error: err.message });
    }
}

module.exports = ensureAuthenticated;