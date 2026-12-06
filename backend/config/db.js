import dns from "dns";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

let cachedPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = process.env.MONGODB_URI || "";
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is missing");
  }

  // Fallback when Node's DNS resolver defaults to loopback (127.0.0.1) and blocks SRV lookups on Windows
  if (
    uri.startsWith("mongodb+srv://") &&
    dns.getServers().every((server) => server === "127.0.0.1" || server === "::1")
  ) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }

  if (!cachedPromise) {
    cachedPromise = mongoose.connect(uri).catch((error) => {
      cachedPromise = null;
      throw error;
    });
  }

  const conn = await cachedPromise;
  console.log(`MongoDB connected: ${conn.connection.host} (${conn.connection.name})`);
  return conn.connection;
};

export default connectDB;