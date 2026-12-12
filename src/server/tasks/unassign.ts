import "server-only";
import type { Types } from "mongoose";
import { Task } from "../models/Task";

/**
 * Someone left or was removed: their open and done tasks in this wedding become unassigned, so
 * nothing is silently theirs again if they rejoin. History keeps who had it.
 */
export async function unassignFromWedding(weddingId: Types.ObjectId, userId: Types.ObjectId | string) {
  await Task.updateMany({ weddingId, assigneeId: userId }, { $unset: { assigneeId: 1 } });
}
