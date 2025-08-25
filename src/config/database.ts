import mongoose from "mongoose";
import logger from "../utils/logger";

class Database {
  private readonly mongoUri: string;

  constructor() {
    this.mongoUri =
      process.env.MONGODB_URI || "mongodb://localhost:27017/blog-db"; // fallback
    console.log("MongoDB URL is", this.mongoUri);
  }

  public async connect(): Promise<void> {
    try {
      // ✅ Updated options compatible with Mongoose 7+ / MongoDB Node driver v4+
      const options = {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        bufferCommands: false, // ok
      };

      await mongoose.connect(this.mongoUri, options);
      logger.info("✅ Connected to MongoDB successfully");

      mongoose.connection.on("error", (error) => {
        logger.error("MongoDB connection error:", error);
      });

      mongoose.connection.on("disconnected", () => {
        logger.warn("MongoDB disconnected");
      });

      // Optional graceful shutdown on SIGINT
      process.on("SIGINT", async () => {
        await this.disconnect();
        logger.info("MongoDB connection closed due to app termination");
        process.exit(0);
      });
    } catch (error) {
      logger.error("❌ MongoDB connection failed:", error);
      process.exit(1);
    }
  }

  public async disconnect(): Promise<void> {
    try {
      if (this.isConnected()) {
        await mongoose.connection.close();
        logger.info("MongoDB connection closed");
      } else {
        logger.info("MongoDB was already disconnected");
      }
    } catch (error) {
      logger.error("Error closing MongoDB connection:", error);
    }
  }

  // ✅ Helper to check if DB is connected
  public isConnected(): boolean {
    // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
    return mongoose.connection.readyState === 1;
  }
}

export default new Database();
