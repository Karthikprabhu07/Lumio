import { v2 as cloudinary } from "cloudinary";
import { AppError } from "../middleware/errorMiddleware.js";
import { ALLOWED_IMAGE_MIMES } from "../middleware/uploadMiddleware.js";

const ensureCloudinaryConfigured = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError(
      "Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) must be configured in server/.env",
      503
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
};

export const formatFileSize = (bytes = 0) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const uploadBufferStream = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) {
        return reject(new AppError(error.message || "Cloudinary upload failed", 502));
      }
      return resolve(result);
    });
    stream.end(buffer);
  });

export const uploadAttachmentToCloudinary = async (file) => {
  ensureCloudinaryConfigured();

  const isImage = ALLOWED_IMAGE_MIMES.has(file.mimetype);
  const sanitizedOriginal = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");

  const result = await uploadBufferStream(file.buffer, {
    folder: "lumio/attachments",
    resource_type: isImage ? "image" : "raw",
    use_filename: true,
    unique_filename: true,
    filename_override: sanitizedOriginal,
  });

  return {
    type: isImage ? "image" : "file",
    url: result.secure_url,
    publicId: result.public_id,
    name: file.originalname,
    size: formatFileSize(file.size),
    mimeType: file.mimetype,
  };
};

export const uploadAvatarToCloudinary = async (
  file,
  previousPublicId = "",
  { isGroup = false } = {}
) => {
  ensureCloudinaryConfigured();

  const result = await uploadBufferStream(file.buffer, {
    folder: isGroup ? "lumio/group-avatars" : "lumio/avatars",
    resource_type: "image",
    transformation: [
      {
        width: 320,
        height: 320,
        crop: "fill",
        gravity: isGroup ? "auto" : "face",
      },
    ],
  });

  if (previousPublicId) {
    cloudinary.uploader.destroy(previousPublicId, { resource_type: "image" }).catch(() => {});
  }

  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
};
