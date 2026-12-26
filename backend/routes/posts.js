const express = require('express');
const requireAuth = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');
const httpError = require('../utils/httpError');
const {
  getFeed,
  createPost,
  toggleLike,
  addComment,
} = require('../controllers/postController');

const router = express.Router();

// Any :id that isn't a valid MongoDB ObjectId can't be a post, so answer 404 early.
router.param('id', (req, res, next, id) => {
  if (!/^[a-f\d]{24}$/i.test(id)) return next(httpError(404, 'Post not found'));
  next();
});

router.get('/', getFeed); // public feed
router.post('/', requireAuth, imageUpload, createPost);
router.post('/:id/like', requireAuth, toggleLike);
router.post('/:id/comment', requireAuth, addComment);

module.exports = router;
