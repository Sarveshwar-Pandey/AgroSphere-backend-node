const ForumPost = require('../Models/forumPost.model');
const ForumComment = require('../Models/forumComment.model');
const ForumLike = require('../Models/forumLike.model');
const UserModel = require('../Models/user.model');

const listPosts = async (req, res) => {
  try {
    const posts = await ForumPost.find({}).sort({ createdAt: -1 }).limit(50);
    return res.json({ success: true, posts });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const createPost = async (req, res) => {
  try {
    const text = String(req.body?.text || '').trim();
    if (!text) return res.status(400).json({ success: false, message: 'Text is required' });

    const images = (req.files || []).map((f) => ({
      url: `/uploads/forum/${req.user._id}/${f.filename}`,
      filename: f.originalname,
      mimetype: f.mimetype,
      size: f.size,
    }));

    const post = await ForumPost.create({
      authorId: req.user._id,
      text,
      images,
    });

    return res.status(201).json({ success: true, post });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const getPost = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.postId);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
    return res.json({ success: true, post });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const listComments = async (req, res) => {
  try {
    const postId = req.params.postId;
    const comments = await ForumComment.find({ postId }).sort({ createdAt: 1 }).limit(500);
    return res.json({ success: true, comments });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const addComment = async (req, res) => {
  try {
    const postId = req.params.postId;
    const text = String(req.body?.text || '').trim();
    const parentCommentId = req.body?.parentCommentId || null;
    if (!text) return res.status(400).json({ success: false, message: 'Text is required' });

    const post = await ForumPost.findById(postId);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    let parent = null;
    if (parentCommentId) {
      parent = await ForumComment.findById(parentCommentId);
      if (!parent || String(parent.postId) !== String(postId)) {
        return res.status(400).json({ success: false, message: 'Invalid parentCommentId' });
      }
    }

    const comment = await ForumComment.create({
      postId,
      authorId: req.user._id,
      parentCommentId: parentCommentId || null,
      text,
    });

    if (parent) {
      parent.replyCount += 1;
      await parent.save();
    }

    post.commentCount += 1;
    await post.save();

    return res.status(201).json({ success: true, comment });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const toggleLikePost = async (req, res) => {
  try {
    const postId = req.params.postId;
    const post = await ForumPost.findById(postId);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    const existing = await ForumLike.findOne({ userId: req.user._id, targetType: 'post', postId });
    if (existing) {
      await existing.deleteOne();
      post.likeCount = Math.max(0, post.likeCount - 1);
      await post.save();
      return res.json({ success: true, liked: false, likeCount: post.likeCount });
    }

    await ForumLike.create({ userId: req.user._id, targetType: 'post', postId });
    post.likeCount += 1;
    await post.save();
    return res.json({ success: true, liked: true, likeCount: post.likeCount });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const toggleLikeComment = async (req, res) => {
  try {
    const commentId = req.params.commentId;
    const comment = await ForumComment.findById(commentId);
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });

    const existing = await ForumLike.findOne({ userId: req.user._id, targetType: 'comment', commentId });
    if (existing) {
      await existing.deleteOne();
      comment.likeCount = Math.max(0, comment.likeCount - 1);
      await comment.save();
      return res.json({ success: true, liked: false, likeCount: comment.likeCount });
    }

    await ForumLike.create({ userId: req.user._id, targetType: 'comment', commentId });
    comment.likeCount += 1;
    await comment.save();
    return res.json({ success: true, liked: true, likeCount: comment.likeCount });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const deletePost = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.postId);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    const isOwner = String(post.authorId) === String(req.user._id);
    const isAdmin = req.user?.role === 'admin';
    if (!isOwner && !isAdmin) return res.status(403).json({ success: false, message: 'Forbidden' });

    await ForumComment.deleteMany({ postId: post._id });
    await ForumLike.deleteMany({ targetType: 'post', postId: post._id });
    await ForumLike.deleteMany({ targetType: 'comment', postId: post._id });
    await post.deleteOne();
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const deleteComment = async (req, res) => {
  try {
    const comment = await ForumComment.findById(req.params.commentId);
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });

    const isOwner = String(comment.authorId) === String(req.user._id);
    const isAdmin = req.user?.role === 'admin';
    if (!isOwner && !isAdmin) return res.status(403).json({ success: false, message: 'Forbidden' });

    // delete replies (one level) and likes
    const replies = await ForumComment.find({ parentCommentId: comment._id }).select('_id');
    const replyIds = replies.map((r) => r._id);

    await ForumLike.deleteMany({ targetType: 'comment', commentId: { $in: [comment._id, ...replyIds] } });
    await ForumComment.deleteMany({ _id: { $in: [comment._id, ...replyIds] } });

    // adjust post comment count best-effort
    const post = await ForumPost.findById(comment.postId);
    if (post) {
      post.commentCount = Math.max(0, post.commentCount - (1 + replyIds.length));
      await post.save();
    }

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  listPosts,
  createPost,
  getPost,
  listComments,
  addComment,
  toggleLikePost,
  toggleLikeComment,
  deletePost,
  deleteComment,
};

