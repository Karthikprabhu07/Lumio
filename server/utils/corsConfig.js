const normalizeOrigin = (value = "") => String(value).trim().replace(/\/+$/, "");

export const getAllowedOrigins = () => {
  const raw = process.env.CLIENT_URL || "";
  return raw
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
};

export const corsOriginValidator = (origin, callback) => {
  // Allow non-browser probes (health checks, curl, server-to-server) with no Origin header
  if (!origin) {
    return callback(null, true);
  }

  const allowedOrigins = getAllowedOrigins();
  const normalizedOrigin = normalizeOrigin(origin);

  if (allowedOrigins.includes(normalizedOrigin)) {
    return callback(null, true);
  }

  const err = new Error(`Origin ${origin} is not allowed by CORS`);
  err.statusCode = 403;
  err.isOperational = true;
  return callback(err);
};

export const getCorsOptions = () => ({
  origin: corsOriginValidator,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
});
