import mongoose from "mongoose";
import { connection } from "next/server";
import { connectDb } from "@/server/db/connect";

/** GET /api/v1/health: uptime check with database reachability (API 13). */
export async function GET() {
  await connection(); // checked on every request, never prerendered at build time
  try {
    await connectDb();
    await mongoose.connection.db?.admin().ping();
    return Response.json({ ok: true, database: "reachable" }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[api] health", err);
    return Response.json({ ok: false, database: "unreachable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
