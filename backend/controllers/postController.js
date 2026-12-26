const Post = require('../models/Post');
const httpError = require('../utils/httpError');
const { isCloudinaryConfigured, uploadImage } = require('../config/cloudinary');

const { POST_TEXT_MAX, COMMENT_TEXT_MAX } = Post;

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

function serializeComment(comment) {
  return {
    id: comment._id.toString(),
    user: comment.user.toString(),
    username: comment.username,
    text: comment.text,
    createdAt: comment.createdAt,
  };
}

/**
 * Turns a post (Mongoose document or lean object) into the JSON the client gets.
 * Counts are included so the UI doesn't have to compute them, and the
 * like/comment lists carry usernames so the UI can show who liked or commented.
 */
function serializePost(post) {
  return {
    id: post._id.toString(),
    user: post.user.toString(),
    username: post.username,
    text: post.text || '',
    imageUrl: post.imageUrl || '',
    likesCount: post.likes.length,
    commentsCount: post.comments.length,
    likes: post.likes.map((like) => ({
      user: like.user.toString(),
      username: like.username,
    })),
    comments: post.comments.map(serializeComment),
    createdAt: post.createdAt,
  };
}

/** Parses ?page= / ?limit= ; a missing value uses the default, a bad one is a 400. */
function parsePositiveInt(value, fallback, name) {
  if (value === undefined || value === '') return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value) || Number(value) < 1) {
    throw httpError(400, `${name} must be a positive whole number`);
  }
  return Number(value);
}

function str(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// GET /api/posts?page=1&limit=10  (public)
async function getFeed(req, res) {
  const page = parsePositiveInt(req.query.page, 1, 'page');
  const limit = Math.min(parsePositiveInt(req.query.limit, DEFAULT_LIMIT, 'limit'), MAX_LIMIT);

  const [posts, total] = await Promise.all([
    Post.find()
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Post.countDocuments(),
  ]);

  res.json({
    posts: posts.map(serializePost),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    hasMore: page * limit < total,
  });
}

// POST /api/posts  (auth)  multipart/form-data: text and/or image
async function createPost(req, res) {
  const text = str(req.body.text);

  if (!text && !req.file) {
    throw httpError(400, 'A post needs text, an image, or both');
  }
  if (text.length > POST_TEXT_MAX) {
    throw httpError(400, `Post must be at most ${POST_TEXT_MAX} characters`);
  }

  let imageUrl = '';
  if (req.file) {
    if (!isCloudinaryConfigured()) {
      throw httpError(
        503,
        'Image uploads are not set up on the server yet (Cloudinary keys are missing). You can still post text.'
      );
    }
    try {
      const result = await uploadImage(req.file.buffer);
      imageUrl = result.secure_url;
    } catch (err) {
      if (process.env.NODE_ENV !== 'test') console.error('Cloudinary upload failed:', err.message);
      throw httpError(502, 'Image upload failed. Please try again.');
    }
  }

  const post = await Post.create({
    user: req.user._id,
    username: req.user.name,
    text,
    imageUrl,
  });

  res.status(201).json({ post: serializePost(post) });
}

// POST /api/posts/:id/like  (auth)  toggles the current user's like
async function toggleLike(req, res) {
  const userId = req.user._id;
  const options = { returnDocument: 'after' };

  // Each step is one atomic update, so two quick clicks can't add a duplicate like.
  // Step 1: add a like, but only if this user hasn't liked the post yet.
  let post = await Post.findOneAndUpdate(
    { _id: req.params.id, 'likes.user': { $ne: userId } },
    { $push: { likes: { user: userId, username: req.user.name } } },
    options
  );
  let liked = true;

  // Step 2: nothing matched, so the user already liked it (or the post doesn't exist): remove the like.
  if (!post) {
    post = await Post.findOneAndUpdate(
      { _id: req.params.id, 'likes.user': userId },
      { $pull: { likes: { user: userId } } },
      options
    );
    liked = false;
  }

  if (!post) throw httpError(404, 'Post not found');

  res.json({ liked, post: serializePost(post) });
}

// POST /api/posts/:id/comment  (auth)  body: { text }
async function addComment(req, res) {
  const text = str(req.body.text);

  if (!text) throw httpError(400, 'Comment cannot be empty');
  if (text.length > COMMENT_TEXT_MAX) {
    throw httpError(400, `Comment must be at most ${COMMENT_TEXT_MAX} characters`);
  }

  const post = await Post.findByIdAndUpdate(
    req.params.id,
    { $push: { comments: { user: req.user._id, username: req.user.name, text } } },
    { returnDocument: 'after', runValidators: true }
  );

  if (!post) throw httpError(404, 'Post not found');

  // The new comment is the last one in the array.
  const comment = post.comments[post.comments.length - 1];
  res.status(201).json({ post: serializePost(post), comment: serializeComment(comment) });
}

module.exports = { getFeed, createPost, toggleLike, addComment, serializePost };
