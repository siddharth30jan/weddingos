import "server-only";
import mongoose, { type ClientSession } from "mongoose";

/**
 * Runs `work` in a transaction, so a change and its activity entry are saved together
 * (Database design 12.2). `work` may run more than once if MongoDB retries it.
 */
export async function inTransaction<T>(work: (session: ClientSession) => Promise<T>): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let result: T | undefined;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result as T;
  } finally {
    await session.endSession();
  }
}
