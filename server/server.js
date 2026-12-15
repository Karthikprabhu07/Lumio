import "dotenv/config";
import http from "node:http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import conversationRoutes from "./routes/conversationRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { apiLimiter } from "./middleware/rateLimitMiddleware.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import { initSocketServer } from "./socket/index.js";
import { getAllowedOrigins, getCorsOptions } from "./utils/corsConfig.js";

const app = express();

// Trust the first reverse-proxy hop (Render/Cloudflare) for rate limiting & IP detection
app.set("trust proxy", 1);

const corsOptions = getCorsOptions();

app.use(helmet());
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/api", apiLimiter);
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/notifications", notificationRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 16) {
    console.error("Fatal error: JWT_SECRET must be defined in server/.env (at least 16 characters)");
    process.exit(1);
  }

  if (getAllowedOrigins().length === 0) {
    console.warn("Warning: CLIENT_URL is empty; browser CORS requests will be rejected.");
  }

  await connectDB();

  const httpServer = http.createServer(app);
  const io = initSocketServer(httpServer);

  httpServer.listen(PORT, () => {
    console.log(
      `Lumio server running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`
    );
  });

  let isShuttingDown = false;
  const gracefulShutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`${signal} received. Shutting down Lumio server gracefully...`);

    const forceTimer = setTimeout(() => {
      console.error("Forced shutdown after timeout");
      process.exit(1);
    }, 10000);
    forceTimer.unref();

    try {
      await new Promise((resolve) => io.close(() => resolve()));
      if (httpServer.listening) {
        await new Promise((resolve) => httpServer.close(() => resolve()));
      }
      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
      }
      console.log("HTTP, Socket.IO, and MongoDB connections closed cleanly.");
      process.exit(0);
    } catch (error) {
      console.error("Error during graceful shutdown:", error);
      process.exit(1);
    }
  };

  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
};

startServer();
