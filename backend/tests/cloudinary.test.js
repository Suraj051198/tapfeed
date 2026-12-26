// Unit tests for config/cloudinary.js with the Cloudinary SDK mocked.
// (posts.test.js mocks this whole module; here the wrapper itself runs.)
jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: { upload_stream: jest.fn() },
  },
}));

const cloudinary = require('cloudinary').v2;
const { isCloudinaryConfigured, uploadImage } = require('../config/cloudinary');

const KEYS = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
const saved = {};

beforeEach(() => {
  KEYS.forEach((key) => {
    saved[key] = process.env[key];
  });
});

afterEach(() => {
  KEYS.forEach((key) => {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  });
  jest.clearAllMocks();
});

function setKeys(name, key, secret) {
  process.env.CLOUDINARY_CLOUD_NAME = name;
  process.env.CLOUDINARY_API_KEY = key;
  process.env.CLOUDINARY_API_SECRET = secret;
}

describe('isCloudinaryConfigured', () => {
  it('is false when the keys are missing', () => {
    KEYS.forEach((key) => delete process.env[key]);
    expect(isCloudinaryConfigured()).toBe(false);
  });

  it('is false for the placeholders from .env.example', () => {
    setKeys('your_cloud_name', 'your_api_key', 'your_api_secret');
    expect(isCloudinaryConfigured()).toBe(false);
  });

  it('is false when only some keys are set', () => {
    setKeys('mycloud', '123456', '');
    expect(isCloudinaryConfigured()).toBe(false);
  });

  it('is true when all three keys are real values', () => {
    setKeys('mycloud', '123456789', 'abcSecret');
    expect(isCloudinaryConfigured()).toBe(true);
  });
});

describe('uploadImage', () => {
  it('streams the buffer to Cloudinary (tapfeed folder) and resolves with the result', async () => {
    setKeys('mycloud', '123456789', 'abcSecret');
    let written;
    cloudinary.uploader.upload_stream.mockImplementation((options, callback) => ({
      end(buffer) {
        written = buffer;
        callback(null, { secure_url: 'https://res.cloudinary.com/mycloud/image/upload/tapfeed/x.jpg' });
      },
    }));
    const buffer = Buffer.from('image-bytes');

    const result = await uploadImage(buffer);

    expect(result.secure_url).toBe('https://res.cloudinary.com/mycloud/image/upload/tapfeed/x.jpg');
    expect(written).toBe(buffer);
    expect(cloudinary.uploader.upload_stream).toHaveBeenCalledWith(
      expect.objectContaining({ folder: 'tapfeed', resource_type: 'image' }),
      expect.any(Function)
    );
    expect(cloudinary.config).toHaveBeenCalledWith(
      expect.objectContaining({ cloud_name: 'mycloud', api_key: '123456789', api_secret: 'abcSecret', secure: true })
    );
  });

  it('rejects when Cloudinary returns an error', async () => {
    cloudinary.uploader.upload_stream.mockImplementation((options, callback) => ({
      end() {
        callback(new Error('Invalid api_key'));
      },
    }));

    await expect(uploadImage(Buffer.from('x'))).rejects.toThrow('Invalid api_key');
  });
});
