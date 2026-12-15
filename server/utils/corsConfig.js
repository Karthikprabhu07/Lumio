const normalizeOrigin = (value = "") => String(value).trim().replace(/\/+$/, "");

const DEFAULT_ALLOWED_ORIGINS = [
  "https://lumio-eight-iota.vercel.app",
  "https://localhost",
  "capacitor://localhost",
  "http://localhost",
];

export const getAllowedOrigins = () => {
  const raw = process.env.CLIENT_URL || "";
  const envOrigins = raw
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  return Array.from(new Set([...envOrigins, ...DEFAULT_ALLOWED_ORIGINS]));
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
