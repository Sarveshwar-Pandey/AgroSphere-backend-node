const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ForumCommentSchema = new Schema(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'forum_posts', required: true, index: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'users', required: true, index: true },
    parentCommentId: { type: Schema.Types.ObjectId, ref: 'forum_comments', default: null, index: true },
    text: { type: String, required: true, trim: true, maxlength: 3000 },
    likeCount: { type: Number, default: 0 },
    replyCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

ForumCommentSchema.index({ createdAt: 1 });

module.exports = mongoose.model('forum_comments', ForumCommentSchema);

