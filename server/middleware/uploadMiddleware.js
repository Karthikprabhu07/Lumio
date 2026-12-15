import multer from "multer";
import { AppError } from "./errorMiddleware.js";

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

export const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export const ALLOWED_DOCUMENT_MIMES = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

export const ALLOWED_ATTACHMENT_MIMES = new Set([
  ...ALLOWED_IMAGE_MIMES,
  ...ALLOWED_DOCUMENT_MIMES,
]);

const matchesMagicBytes = (buffer, mimeType) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return false;

  if (mimeType === "image/jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === "image/gif") {
    const header = buffer.subarray(0, 6).toString("ascii");
    return header === "GIF87a" || header === "GIF89a";
  }
  if (mimeType === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (mimeType === "application/pdf") {
    return buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (
    mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mimeType ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  ) {
    return (
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04
    );
  }

  // Plain text / markdown / csv / json: reject binary null bytes
  return !buffer.subarray(0, 1024).includes(0x00);
};

const createSingleFileUploader = ({ allowedMimes, maxBytes, label }) => {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxBytes,
      files: 1,
    },
    fileFilter(_req, file, cb) {
      if (!allowedMimes.has(file.mimetype)) {
        return cb(
          new AppError(
            `Unsupported ${label} type (${file.mimetype || "unknown"})`,
            400
          )
        );
      }
      return cb(null, true);
    },
  }).single("file");

  return (req, res, next) => {
    upload(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === "LIMIT_FILE_SIZE") {
            const maxMb = Math.round(maxBytes / (1024 * 1024));
            return next(new AppError(`File size exceeds ${maxMb} MB maximum limit`, 400));
          }
          return next(new AppError(err.message || "File upload error", 400));
        }
        return next(err);
      }

      if (!req.file) {
        return next(new AppError("Please select a file to upload", 400));
      }

      if (!matchesMagicBytes(req.file.buffer, req.file.mimetype)) {
        return next(
          new AppError("File content does not match the declared file type", 400)
        );
      }

      return next();
    });
  };
};

export const uploadChatAttachment = createSingleFileUploader({
  allowedMimes: ALLOWED_ATTACHMENT_MIMES,
  maxBytes: MAX_ATTACHMENT_BYTES,
  label: "attachment",
});

export const uploadAvatarFile = createSingleFileUploader({
  allowedMimes: ALLOWED_IMAGE_MIMES,
  maxBytes: MAX_AVATAR_BYTES,
  label: "avatar image",
});
