import mongoose from "mongoose";

const DB_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

export const getHealthStatus = (_req, res) => {
  const dbState = DB_STATES[mongoose.connection.readyState] || "unknown";
  const isHealthy = dbState === "connected";

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    service: "Lumio API",
    environment: process.env.NODE_ENV || "development",
    uptimeSeconds: Math.floor(process.uptime()),
    database: dbState,
    timestamp: new Date().toISOString(),
  });
};
