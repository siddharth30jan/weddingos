import "server-only";
import mongoose from "mongoose";

/**
 * One shared Mongoose connection. Cached on globalThis so dev hot reloads and
 * serverless invocations reuse it instead of opening a new pool each time.
 */
const cache = globalThis as unknown as { __mongoose?: Promise<typeof mongoose> };

export function connectDb(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env.local (see .env.example).");
  cache.__mongoose ??= mongoose.connect(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 8000 }).catch((err) => {
    cache.__mongoose = undefined;
    throw err;
  });
  return cache.__mongoose;
}
