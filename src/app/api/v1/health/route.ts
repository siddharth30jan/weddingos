import mongoose from "mongoose";
import { connectDb } from "@/server/db/connect";

/** GET /api/v1/health: uptime check with database reachability (API 13). */
export async function GET() {
  try {
    await connectDb();
    await mongoose.connection.db?.admin().ping();
    return Response.json({ ok: true, database: "reachable" });
  } catch (err) {
    console.error("[api] health", err);
    return Response.json({ ok: false, database: "unreachable" }, { status: 503 });
  }
}
