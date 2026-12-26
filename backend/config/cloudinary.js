const cloudinary = require('cloudinary').v2;

const KEYS = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];

/**
 * True when all three Cloudinary values are set to something other than
 * the placeholders from .env.example ("your_cloud_name" and so on).
 */
function isCloudinaryConfigured() {
  return KEYS.every((key) => {
    const value = process.env[key];
    return Boolean(value) && !value.startsWith('your_');
  });
}

let configured = false;

function configure() {
  if (configured) return;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  configured = true;
}

/**
 * Uploads an image buffer (from multer's memory storage) to Cloudinary.
 * Resolves with Cloudinary's result; result.secure_url is the public https URL.
 */
function uploadImage(buffer) {
  configure();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'tapfeed',
        resource_type: 'image',
        // Shrink very large photos on upload; smaller ones are left as they are.
        transformation: [{ width: 1600, height: 1600, crop: 'limit' }],
      },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });
}

module.exports = { isCloudinaryConfigured, uploadImage };
