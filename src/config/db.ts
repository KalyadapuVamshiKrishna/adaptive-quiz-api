// src/config/db.ts
import mongoose from "mongoose";

/**
 * Connect to MongoDB with robust options and event logging.
 * Ensures graceful handling of connection errors and reconnection.
 */
export async function connectDb(uri: string): Promise<void> {
  try {
    if (!uri) {
      throw new Error("MongoDB connection URI is missing. Check your .env file.");
    }

    // Optional: enable mongoose debug logs in development
    if (process.env.NODE_ENV === "development") {
      mongoose.set("debug", true);
    }

    // Connection options for production stability
    await mongoose.connect(uri, {
      maxPoolSize: 20,           // maintain up to 20 socket connections
      minPoolSize: 5,            // keep at least 5 sockets ready
      serverSelectionTimeoutMS: 10000, // fail fast if MongoDB is unreachable
      socketTimeoutMS: 45000,    // close sockets after 45s of inactivity
      autoIndex: false,          // disable auto index builds in production
      family: 4,                 // use IPv4, skip IPv6
    });

    const conn = mongoose.connection;

    conn.on("connected", () => {
      console.log(`✅ MongoDB connected: ${conn.host}`);
    });

    conn.on("error", (err) => {
      console.error("❌ MongoDB connection error:", err);
    });

    conn.on("disconnected", () => {
      console.warn("⚠️ MongoDB disconnected. Retrying in 5 seconds...");
      setTimeout(() => connectDb(uri), 5000);
    });

    // Graceful shutdown on process termination
    process.on("SIGINT", async () => {
      await mongoose.connection.close();
      console.log("🧹 MongoDB connection closed on app termination");
      process.exit(0);
    });

  } catch (err) {
    console.error("❌ Failed to connect to MongoDB:", err);
    process.exit(1);
  }
}
