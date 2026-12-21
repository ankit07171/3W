import cloudinaryPkg from 'cloudinary';

const cloudinary = cloudinaryPkg.v2;

let configured = false;

const isEnabled = () => Boolean(process.env.CLOUDINARY_URL || process.env.CLOUDINARY_CLOUD_NAME);

function configure() {
  if (configured) return;
  
  // If CLOUDINARY_URL is set, Cloudinary SDK auto-configures from it
  if (process.env.CLOUDINARY_URL) {
    cloudinary.config({ secure: true });
  } else {
    // Otherwise use individual credentials
    const { CLOUDINARY_CLOUD_NAME: name, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
    if (name && key && secret) {
      cloudinary.config({ cloud_name: name, api_key: key, api_secret: secret, secure: true });
    } else {
      throw new Error('Cloudinary credentials not configured. Set CLOUDINARY_URL or individual credentials.');
    }
  }
  
  configured = true;
}

function uploadBuffer(buffer) {
  configure();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'pulse-posts',
        resource_type: 'image',
        transformation: [{ width: 1600, crop: 'limit' }, { quality: 'auto', fetch_format: 'auto' }],
      },
      (err, result) => {
        if (err) {
          console.error('Cloudinary upload error:', err);
          reject(err);
        } else {
          resolve(result);
        }
      }
    );
    stream.end(buffer);
  });
}

async function destroy(publicId) {
  configure();
  return cloudinary.uploader.destroy(publicId);
}

export { isEnabled, uploadBuffer, destroy };
