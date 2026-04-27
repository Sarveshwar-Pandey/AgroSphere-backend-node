require('dotenv').config();
require('./Models/db')

const authRouter = require('./Routes/auth.route')
const cropRouter = require('./Routes/crop.route')
const weatherRouter = require('./Routes/weather.route')
const mlRouter = require('./Routes/ml.route')
const userRouter = require('./Routes/user.route')
const adminRouter = require('./Routes/admin.route')
const verificationRouter = require('./Routes/verification.route')
const forumRouter = require('./Routes/forum.route')
const marketplaceRouter = require('./Routes/marketplace.route')
const express = require('express');
const app = express();
const cors = require('cors')
const path = require('path');
const PORT = process.env.PORT || 4000;

app.use(express.json());
app.use(cors());
// Log all incoming requests for debugging
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/agriassist', authRouter);
app.use('/agriassist/crops', cropRouter);
app.use('/agriassist/weather', weatherRouter);
app.use('/agriassist/ml', mlRouter);
app.use('/agriassist/users', userRouter);
app.use('/agriassist/admin', adminRouter);
app.use('/agriassist/verification', verificationRouter);
app.use('/agriassist/forum', forumRouter);
app.use('/agriassist/marketplace', marketplaceRouter);

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

// 404 handler for unmatched routes
app.use((req, res) => {
  console.log(`404 - Route not found: ${req.method} ${req.path}`);
  res.status(404).json({ 
    success: false, 
    error: `Route not found: ${req.method} ${req.path}` 
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ 
    success: false, 
    error: 'Internal server error',
    message: err.message 
  });
});

app.listen(PORT, ()=>{
  console.log(`App listening on PORT: ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`API base: http://localhost:${PORT}/agriassist`);
})


