const mongoose = require('mongoose');

const { ObjectId } = mongoose.Schema.Types;

const POST_TEXT_MAX = 1000;
const COMMENT_TEXT_MAX = 500;

// Likes and comments live inside the post document (only two collections:
// users and posts). The username is copied in so the feed can show names
// without joining the users collection.
const likeSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true },
    username: { type: String, required: true },
  },
  { _id: false }
);

const commentSchema = new mongoose.Schema({
  user: { type: ObjectId, ref: 'User', required: true },
  username: { type: String, required: true },
  text: {
    type: String,
    required: [true, 'Comment cannot be empty'],
    trim: true,
    maxlength: [COMMENT_TEXT_MAX, `Comment must be at most ${COMMENT_TEXT_MAX} characters`],
  },
  createdAt: { type: Date, default: Date.now },
});

const postSchema = new mongoose.Schema({
  user: { type: ObjectId, ref: 'User', required: true },
  username: { type: String, required: true },
  text: {
    type: String,
    trim: true,
    default: '',
    maxlength: [POST_TEXT_MAX, `Post must be at most ${POST_TEXT_MAX} characters`],
  },
  imageUrl: { type: String, default: '' },
  likes: { type: [likeSchema], default: [] },
  comments: { type: [commentSchema], default: [] },
  createdAt: { type: Date, default: Date.now },
});

// A post needs text, an image, or both.
postSchema.pre('validate', function requireContent() {
  if (!this.text && !this.imageUrl) {
    this.invalidate('text', 'A post needs text, an image, or both');
  }
});

// The feed sorts newest first; _id breaks ties between posts created in the same millisecond.
postSchema.index({ createdAt: -1, _id: -1 });

const Post = mongoose.model('Post', postSchema);

module.exports = Post;
module.exports.POST_TEXT_MAX = POST_TEXT_MAX;
module.exports.COMMENT_TEXT_MAX = COMMENT_TEXT_MAX;
