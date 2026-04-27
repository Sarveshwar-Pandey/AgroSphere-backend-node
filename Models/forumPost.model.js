const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ForumImageSchema = new Schema(
  {
    url: { type: String, required: true },
    filename: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { _id: false }
);

const ForumPostSchema = new Schema(
  {
    authorId: { type: Schema.Types.ObjectId, ref: 'users', required: true, index: true },
    text: { type: String, required: true, trim: true, maxlength: 5000 },
    images: { type: [ForumImageSchema], default: [] },
    likeCount: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

ForumPostSchema.index({ createdAt: -1 });

module.exports = mongoose.model('forum_posts', ForumPostSchema);

