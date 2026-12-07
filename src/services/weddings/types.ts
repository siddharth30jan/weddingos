/** A wedding as returned by the API (API Reference 3.1). */
export interface Wedding {
  id: string;
  name: string;
  partners: { bride: string; groom: string };
  story: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  timezone: string;
  currency: string;
  venue: { name: string; city: string };
  /** Worked out by the server in the wedding's time zone. */
  daysToGo: number;
  role: "owner" | "member";
  /** For owners: which partner the signed-in user is. */
  you: "bride" | "groom" | null;
}

export interface CreateWeddingInput {
  brideName: string;
  groomName: string;
  creatorRole: "bride" | "groom";
  story: string;
  startDate: string;
  endDate: string;
  city: string;
  venueName: string;
}

export interface WeddingService {
  create(input: CreateWeddingInput): Promise<Wedding>;
  /** Which wedding the dashboard shows (API 3.1). */
  setActive(weddingId: string): Promise<void>;
}
