const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ForumLikeSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'users', required: true, index: true },
    targetType: { type: String, enum: ['post', 'comment'], required: true, index: true },
    postId: { type: Schema.Types.ObjectId, ref: 'forum_posts', default: null, index: true },
    commentId: { type: Schema.Types.ObjectId, ref: 'forum_comments', default: null, index: true },
  },
  { timestamps: true }
);

ForumLikeSchema.index({ userId: 1, targetType: 1, postId: 1 }, { unique: true, partialFilterExpression: { targetType: 'post' } });
ForumLikeSchema.index({ userId: 1, targetType: 1, commentId: 1 }, { unique: true, partialFilterExpression: { targetType: 'comment' } });

module.exports = mongoose.model('forum_likes', ForumLikeSchema);

