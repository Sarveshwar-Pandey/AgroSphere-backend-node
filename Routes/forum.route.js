const router = require('express').Router();
const ensureAuthenticated = require('../Middlewares/authentication.middleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const {
  listPosts,
  createPost,
  getPost,
  listComments,
  addComment,
  toggleLikePost,
  toggleLikeComment,
  deletePost,
  deleteComment,
} = require('../Controllers/forum.controller');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dest = path.join(__dirname, '..', 'uploads', 'forum', String(req.user._id));
    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const safeBase = (file.originalname || 'image').replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safeBase}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
});

router.use(ensureAuthenticated);

router.get('/posts', listPosts);
router.post('/posts', upload.array('images', 4), createPost);
router.get('/posts/:postId', getPost);
router.post('/posts/:postId/like', toggleLikePost);
router.delete('/posts/:postId', deletePost);

router.get('/posts/:postId/comments', listComments);
router.post('/posts/:postId/comments', addComment);
router.post('/comments/:commentId/like', toggleLikeComment);
router.delete('/comments/:commentId', deleteComment);

module.exports = router;

