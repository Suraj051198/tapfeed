const request = require('supertest');
const { app, connectTestDb, clearTestDb, closeTestDb, createUser } = require('./helpers');

// Cloudinary is mocked: tests never upload real files or need real API keys.
jest.mock('../config/cloudinary', () => ({
  isCloudinaryConfigured: jest.fn(() => true),
  uploadImage: jest.fn(async () => ({
    secure_url: 'https://res.cloudinary.com/demo/image/upload/tapfeed/test.jpg',
  })),
}));
const cloudinary = require('../config/cloudinary');

// A tiny valid PNG (1x1 pixel).
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

beforeAll(connectTestDb);
afterEach(async () => {
  await clearTestDb();
  jest.clearAllMocks();
  cloudinary.isCloudinaryConfigured.mockReturnValue(true);
});
afterAll(closeTestDb);

const auth = (token) => ({ Authorization: `Bearer ${token}` });

async function createPost(token, text) {
  const res = await request(app).post('/api/posts').set(auth(token)).send({ text });
  expect(res.status).toBe(201);
  return res.body.post;
}

describe('POST /api/posts', () => {
  it('requires a login', async () => {
    const res = await request(app).post('/api/posts').send({ text: 'Hello' });

    expect(res.status).toBe(401);
  });

  it('creates a text-only post with the author username', async () => {
    const { token, user } = await createUser({ name: 'Ravi Kumar' });
    const res = await request(app)
      .post('/api/posts')
      .set(auth(token))
      .send({ text: '  My first post  ' });

    expect(res.status).toBe(201);
    expect(res.body.post).toMatchObject({
      id: expect.any(String),
      user: user.id,
      username: 'Ravi Kumar',
      text: 'My first post', // trimmed
      imageUrl: '',
      likesCount: 0,
      commentsCount: 0,
      likes: [],
      comments: [],
    });
    expect(cloudinary.uploadImage).not.toHaveBeenCalled();
  });

  it('creates a post with text and an image (multipart)', async () => {
    const { token } = await createUser();
    const res = await request(app)
      .post('/api/posts')
      .set(auth(token))
      .field('text', 'Sunset today')
      .attach('image', PNG, { filename: 'photo.png', contentType: 'image/png' });

    expect(res.status).toBe(201);
    expect(res.body.post.text).toBe('Sunset today');
    expect(res.body.post.imageUrl).toBe('https://res.cloudinary.com/demo/image/upload/tapfeed/test.jpg');
    expect(cloudinary.uploadImage).toHaveBeenCalledWith(expect.any(Buffer));
  });

  it('creates an image-only post', async () => {
    const { token } = await createUser();
    const res = await request(app)
      .post('/api/posts')
      .set(auth(token))
      .attach('image', PNG, { filename: 'photo.png', contentType: 'image/png' });

    expect(res.status).toBe(201);
    expect(res.body.post.text).toBe('');
    expect(res.body.post.imageUrl).not.toBe('');
  });

  it.each([
    ['missing', {}],
    ['empty', { text: '' }],
    ['only spaces', { text: '   ' }],
  ])('returns 400 when text is %s and there is no image', async (_label, body) => {
    const { token } = await createUser();
    const res = await request(app).post('/api/posts').set(auth(token)).send(body);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('A post needs text, an image, or both');
  });

  it('returns 400 for text over 1000 characters', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/posts').set(auth(token)).send({ text: 'a'.repeat(1001) });

    expect(res.status).toBe(400);
  });

  it('returns 400 for a file that is not an image', async () => {
    const { token } = await createUser();
    const res = await request(app)
      .post('/api/posts')
      .set(auth(token))
      .attach('image', Buffer.from('hello'), { filename: 'notes.txt', contentType: 'text/plain' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Only JPEG, PNG, WEBP or GIF/);
  });

  it('returns 400 for an image over 5 MB', async () => {
    const { token } = await createUser();
    const big = Buffer.alloc(5 * 1024 * 1024 + 1);
    const res = await request(app)
      .post('/api/posts')
      .set(auth(token))
      .attach('image', big, { filename: 'big.png', contentType: 'image/png' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Image must be 5 MB or smaller');
  });

  it('returns 503 for an image when Cloudinary is not configured', async () => {
    cloudinary.isCloudinaryConfigured.mockReturnValue(false);
    const { token } = await createUser();
    const res = await request(app)
      .post('/api/posts')
      .set(auth(token))
      .attach('image', PNG, { filename: 'photo.png', contentType: 'image/png' });

    expect(res.status).toBe(503);
    expect(res.body.message).toMatch(/not set up/);
  });

  it('returns 502 when the Cloudinary upload fails', async () => {
    cloudinary.uploadImage.mockRejectedValueOnce(new Error('network down'));
    const { token } = await createUser();
    const res = await request(app)
      .post('/api/posts')
      .set(auth(token))
      .attach('image', PNG, { filename: 'photo.png', contentType: 'image/png' });

    expect(res.status).toBe(502);
    expect(res.body.message).toBe('Image upload failed. Please try again.');
  });
});

describe('GET /api/posts (feed)', () => {
  it('is public and returns an empty page when there are no posts', async () => {
    const res = await request(app).get('/api/posts');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      posts: [],
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
      hasMore: false,
    });
  });

  it('returns posts from all users, newest first, with pagination', async () => {
    const alice = await createUser({ name: 'Alice' });
    const bob = await createUser({ name: 'Bob' });
    await createPost(alice.token, 'post 1');
    await createPost(bob.token, 'post 2');
    await createPost(alice.token, 'post 3');

    const page1 = await request(app).get('/api/posts?page=1&limit=2');
    expect(page1.status).toBe(200);
    expect(page1.body.posts.map((p) => p.text)).toEqual(['post 3', 'post 2']);
    expect(page1.body.posts.map((p) => p.username)).toEqual(['Alice', 'Bob']);
    expect(page1.body).toMatchObject({ page: 1, limit: 2, total: 3, totalPages: 2, hasMore: true });

    const page2 = await request(app).get('/api/posts?page=2&limit=2');
    expect(page2.body.posts.map((p) => p.text)).toEqual(['post 1']);
    expect(page2.body.hasMore).toBe(false);
  });

  it('includes like/comment counts and usernames', async () => {
    const alice = await createUser({ name: 'Alice' });
    const bob = await createUser({ name: 'Bob' });
    const post = await createPost(alice.token, 'Hello');
    await request(app).post(`/api/posts/${post.id}/like`).set(auth(bob.token));
    await request(app).post(`/api/posts/${post.id}/comment`).set(auth(bob.token)).send({ text: 'Nice!' });

    const res = await request(app).get('/api/posts');
    const [feedPost] = res.body.posts;

    expect(feedPost.likesCount).toBe(1);
    expect(feedPost.commentsCount).toBe(1);
    expect(feedPost.likes).toEqual([{ user: bob.user.id, username: 'Bob' }]);
    expect(feedPost.comments[0]).toMatchObject({ username: 'Bob', text: 'Nice!' });
  });

  it('caps limit at 50', async () => {
    const res = await request(app).get('/api/posts?limit=500');

    expect(res.body.limit).toBe(50);
  });

  it.each(['0', '-1', 'abc', '1.5'])('returns 400 for page=%s', async (page) => {
    const res = await request(app).get(`/api/posts?page=${page}`);

    expect(res.status).toBe(400);
  });

  it('turns an unexpected error into a JSON 500', async () => {
    const Post = require('../models/Post');
    const spy = jest.spyOn(Post, 'countDocuments').mockRejectedValueOnce(new Error('db exploded'));

    const res = await request(app).get('/api/posts');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ message: 'db exploded' }); // masked as "Something went wrong" in production
    spy.mockRestore();
  });
});

describe('POST /api/posts/:id/like', () => {
  it('toggles the like on and off and saves the username', async () => {
    const alice = await createUser({ name: 'Alice' });
    const bob = await createUser({ name: 'Bob' });
    const post = await createPost(alice.token, 'Like me');

    const liked = await request(app).post(`/api/posts/${post.id}/like`).set(auth(bob.token));
    expect(liked.status).toBe(200);
    expect(liked.body.liked).toBe(true);
    expect(liked.body.post.likesCount).toBe(1);
    expect(liked.body.post.likes).toEqual([{ user: bob.user.id, username: 'Bob' }]);

    const unliked = await request(app).post(`/api/posts/${post.id}/like`).set(auth(bob.token));
    expect(unliked.body.liked).toBe(false);
    expect(unliked.body.post.likesCount).toBe(0);
  });

  it('counts likes from different users separately', async () => {
    const alice = await createUser({ name: 'Alice' });
    const bob = await createUser({ name: 'Bob' });
    const post = await createPost(alice.token, 'Like me');

    await request(app).post(`/api/posts/${post.id}/like`).set(auth(alice.token));
    const res = await request(app).post(`/api/posts/${post.id}/like`).set(auth(bob.token));

    expect(res.body.post.likesCount).toBe(2);
    expect(res.body.post.likes.map((l) => l.username)).toEqual(['Alice', 'Bob']);
  });

  it('never stores two likes from one user, even with parallel requests', async () => {
    const alice = await createUser();
    const post = await createPost(alice.token, 'Race');

    await Promise.all([
      request(app).post(`/api/posts/${post.id}/like`).set(auth(alice.token)),
      request(app).post(`/api/posts/${post.id}/like`).set(auth(alice.token)),
      request(app).post(`/api/posts/${post.id}/like`).set(auth(alice.token)),
    ]);
    const res = await request(app).get('/api/posts');

    expect(res.body.posts[0].likesCount).toBeLessThanOrEqual(1);
  });

  it('requires a login', async () => {
    const alice = await createUser();
    const post = await createPost(alice.token, 'x');
    const res = await request(app).post(`/api/posts/${post.id}/like`);

    expect(res.status).toBe(401);
  });

  it.each(['507f1f77bcf86cd799439011', 'not-an-id'])('returns 404 for post %s', async (id) => {
    const { token } = await createUser();
    const res = await request(app).post(`/api/posts/${id}/like`).set(auth(token));

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Post not found');
  });
});

describe('usernames stored in the database', () => {
  it('saves the author, liker and commenter usernames in the post document', async () => {
    const Post = require('../models/Post');
    const alice = await createUser({ name: 'Alice' });
    const bob = await createUser({ name: 'Bob' });
    const post = await createPost(alice.token, 'Check the stored document');

    await request(app).post(`/api/posts/${post.id}/like`).set(auth(bob.token));
    await request(app).post(`/api/posts/${post.id}/comment`).set(auth(bob.token)).send({ text: 'Stored?' });

    const doc = await Post.findById(post.id).lean();
    expect(doc.username).toBe('Alice');
    expect(String(doc.user)).toBe(alice.user.id);
    expect(doc.likes).toEqual([{ user: expect.anything(), username: 'Bob' }]);
    expect(String(doc.likes[0].user)).toBe(bob.user.id);
    expect(doc.comments).toHaveLength(1);
    expect(doc.comments[0]).toMatchObject({ username: 'Bob', text: 'Stored?' });
    expect(String(doc.comments[0].user)).toBe(bob.user.id);
    expect(doc.comments[0].createdAt).toBeInstanceOf(Date);
  });

  it('removes the like from the document on unlike', async () => {
    const Post = require('../models/Post');
    const alice = await createUser({ name: 'Alice' });
    const post = await createPost(alice.token, 'x');

    await request(app).post(`/api/posts/${post.id}/like`).set(auth(alice.token));
    await request(app).post(`/api/posts/${post.id}/like`).set(auth(alice.token));

    const doc = await Post.findById(post.id).lean();
    expect(doc.likes).toEqual([]);
  });
});

describe('POST /api/posts/:id/comment', () => {
  it('adds a comment with the username and returns the updated post', async () => {
    const alice = await createUser({ name: 'Alice' });
    const bob = await createUser({ name: 'Bob' });
    const post = await createPost(alice.token, 'Comment on me');

    const res = await request(app)
      .post(`/api/posts/${post.id}/comment`)
      .set(auth(bob.token))
      .send({ text: '  Great post!  ' });

    expect(res.status).toBe(201);
    expect(res.body.comment).toMatchObject({
      id: expect.any(String),
      user: bob.user.id,
      username: 'Bob',
      text: 'Great post!',
      createdAt: expect.any(String),
    });
    expect(res.body.post.commentsCount).toBe(1);
    expect(res.body.post.comments[0].username).toBe('Bob');
  });

  it.each(['', '   '])('returns 400 for an empty comment (%j)', async (text) => {
    const { token } = await createUser();
    const post = await createPost(token, 'x');
    const res = await request(app).post(`/api/posts/${post.id}/comment`).set(auth(token)).send({ text });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Comment cannot be empty');
  });

  it('returns 400 for a comment over 500 characters', async () => {
    const { token } = await createUser();
    const post = await createPost(token, 'x');
    const res = await request(app)
      .post(`/api/posts/${post.id}/comment`)
      .set(auth(token))
      .send({ text: 'a'.repeat(501) });

    expect(res.status).toBe(400);
  });

  it('returns 404 for a post that does not exist', async () => {
    const { token } = await createUser();
    const res = await request(app)
      .post('/api/posts/507f1f77bcf86cd799439011/comment')
      .set(auth(token))
      .send({ text: 'Hello?' });

    expect(res.status).toBe(404);
  });

  it('requires a login', async () => {
    const { token } = await createUser();
    const post = await createPost(token, 'x');
    const res = await request(app).post(`/api/posts/${post.id}/comment`).send({ text: 'hi' });

    expect(res.status).toBe(401);
  });
});
