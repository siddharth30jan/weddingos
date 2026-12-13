import { connection, type NextRequest } from "next/server";
import { requireWeddingAccess } from "@/server/weddings/access";
import { exportCsv } from "@/server/guests/households";
import { serverError } from "@/server/http/respond";

type Ctx = { params: Promise<{ weddingId: string }> };

/** GET /api/v1/weddings/{weddingId}/guests/export (API 6.1): CSV of everyone and their answer per event. Admins only. */
export async function GET(request: NextRequest, { params }: Ctx) {
  await connection(); // per request: reads the session cookie
  const { weddingId } = await params;
  try {
    const gate = await requireWeddingAccess(request, weddingId, "guests", "export");
    if (gate.response) return gate.response;
    const csv = await exportCsv(gate.access.wedding);
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="guest-list.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return serverError(err, "guests:export");
  }
}
