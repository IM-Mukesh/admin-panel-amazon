import express, { Application, Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
// Load environment variables
dotenv.config();
import fs from "fs";
import path from "path";
import "express-async-errors"; // handles async errors automatically

import blogRoutes from "./routes/blog.routes";
import database from "./config/database";
import logger from "./utils/logger";
import { errorHandler, notFound } from "./middleware/error.middleware";

class Server {
  public readonly app: Application;
  private readonly port: number;

  constructor() {
    this.app = express();
    this.port = parseInt(process.env.PORT || "3000", 10);

    this.createLogsDirectory();
    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private createLogsDirectory(): void {
    const logsDir = path.join(process.cwd(), "logs");
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
  }

  private initializeMiddleware(): void {
    // Security headers
    this.app.use(helmet());

    // CORS (properly configured for credentials)
    this.app.use(
      cors({
        origin:
          process.env.FRONTEND_URL ||
          "http://localhost:3000" ||
          "http://localhost:3001",
        credentials: true,
      })
    );

    // Logging
    this.app.use(
      morgan("combined", {
        stream: { write: (message) => logger.info(message.trim()) },
      })
    );

    // Body parsing
    this.app.use(express.json({ limit: "10mb" }));
    this.app.use(express.urlencoded({ extended: true, limit: "10mb" }));

    // Health check
    this.app.get("/health", (_req: Request, res: Response) => {
      res.status(200).json({
        success: true,
        message: "Server is running",
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || "development",
      });
    });
  }

  private initializeRoutes(): void {
    // API routes
    this.app.use("/api/blogs", blogRoutes);

    // Root endpoint
    this.app.get("/", (_req: Request, res: Response) => {
      res.status(200).json({
        success: true,
        message: "Blog Management API",
        version: "1.0.0",
        documentation: "/api/docs",
        endpoints: {
          blogs: "/api/blogs",
          health: "/health",
        },
      });
    });
  }

  private initializeErrorHandling(): void {
    // 404 handler
    this.app.use(notFound);

    // Global error handler
    this.app.use(errorHandler);
  }

  public async start(): Promise<void> {
    try {
      // Connect to database
      await database.connect();

      // Start server
      this.app.listen(this.port, () => {
        logger.info(`🚀 Server running on port ${this.port}`);
        logger.info(`📱 Environment: ${process.env.NODE_ENV || "development"}`);
        logger.info(`🔗 Health check: http://localhost:${this.port}/health`);
        logger.info(`📚 API Base URL: http://localhost:${this.port}/api`);
      });

      // Handle shutdown signals
      ["SIGINT", "SIGTERM"].forEach((signal) =>
        process.on(signal, () => this.gracefulShutdown(signal))
      );

      // Handle unhandled errors
      process.on("unhandledRejection", (reason, promise) => {
        logger.error("Unhandled Rejection at:", promise, "reason:", reason);
        this.gracefulShutdown("unhandledRejection");
      });

      process.on("uncaughtException", (error) => {
        logger.error("Uncaught Exception:", error);
        this.gracefulShutdown("uncaughtException");
      });
    } catch (error) {
      logger.error("Failed to start server:", error);
      process.exit(1);
    }
  }

  private gracefulShutdown = async (signal?: string): Promise<void> => {
    logger.info(
      `Received shutdown signal (${signal}), shutting down gracefully...`
    );

    try {
      if (database && database.isConnected()) {
        await database.disconnect();
        logger.info("✅ Database disconnected successfully");
      }
      logger.info("✅ Server shutdown complete");
      process.exit(0);
    } catch (error) {
      logger.error("❌ Error during graceful shutdown:", error);
      process.exit(1);
    }
  };
}

// Start server
const server = new Server();
server.start();

export default server;
