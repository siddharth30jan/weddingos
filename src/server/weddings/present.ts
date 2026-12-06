import "server-only";
import type { InferSchemaType } from "mongoose";
import type { Wedding } from "../models/Wedding";
import { daysUntil, formatDay } from "./dates";

type WeddingDoc = InferSchemaType<(typeof Wedding)["schema"]> & { _id: unknown };

/** The API shape of a wedding. `daysToGo` is worked out here so the browser does no date maths. */
export function toPublicWedding(w: WeddingDoc, membership: { role: "owner" | "member"; partnerRole?: string | null }) {
  const timezone = w.timezone ?? "Asia/Kolkata";
  const bride = w.partners.find((p) => p.role === "bride")?.name ?? "";
  const groom = w.partners.find((p) => p.role === "groom")?.name ?? "";
  return {
    id: String(w._id),
    name: w.name,
    partners: { bride, groom },
    story: w.story ?? "",
    startDate: formatDay(w.startDate),
    endDate: formatDay(w.endDate),
    timezone,
    currency: w.currency ?? "INR",
    venue: { name: w.venue?.name ?? "", city: w.venue?.city ?? "" },
    daysToGo: daysUntil(w.startDate, timezone),
    role: membership.role,
    /** For owners: which partner the signed-in user is. */
    you: membership.partnerRole === "bride" || membership.partnerRole === "groom" ? membership.partnerRole : null,
  };
}

export type PublicWedding = ReturnType<typeof toPublicWedding>;
