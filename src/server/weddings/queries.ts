import "server-only";
import { connectDb } from "../db/connect";
import { Wedding } from "../models/Wedding";
import { WorkspaceMember } from "../models/WorkspaceMember";
import { toPublicWedding, type PublicWedding } from "./present";

/** Weddings the user belongs to: ones they own first ("owner" sorts after "member"), then newest. */
export async function weddingsForUser(userId: string): Promise<PublicWedding[]> {
  await connectDb();
  const memberships = await WorkspaceMember.find({ userId }).sort({ role: -1, createdAt: -1 }).lean();
  if (!memberships.length) return [];
  const weddings = await Wedding.find({ _id: { $in: memberships.map((m) => m.weddingId) } }).lean();
  const byId = new Map(weddings.map((w) => [String(w._id), w]));
  return memberships.flatMap((m) => {
    const w = byId.get(String(m.weddingId));
    return w ? [toPublicWedding(w, { role: m.role as "owner" | "member", partnerRole: m.partnerRole })] : [];
  });
}
