/** Shapes returned by the events endpoints (API Reference 4). Every label is formatted by the server. */
export interface ScheduleRow {
  id: string;
  /** "19:45", in the wedding's time zone. */
  time: string;
  title: string;
  /** "7:45". */
  label: string;
  /** "7:45 PM". */
  fullLabel: string;
}

export interface WeddingEvent {
  id: string;
  name: string;
  description: string;
  /** "2027-02-13", in the wedding's time zone. */
  date: string;
  startTime: string;
  endTime: string;
  endsNextDay: boolean;
  venue: { name: string; address: string };
  schedule: ScheduleRow[];
  /** Send back with an edit, so a save made after someone else's is refused. */
  version: string;
  display: {
    /** "Saturday, 13 February". */
    day: string;
    badge: { month: string; day: string };
    clock: string;
    period: "AM" | "PM";
    startLabel: string;
    /** "7:00 PM – midnight". */
    timeRange: string;
    /** "India Standard Time": every time here is in the wedding's zone. */
    zone: string;
  };
}

export interface EventsList {
  events: WeddingEvent[];
  summary: { count: number; zone: string; days: number; firstDate: string | null; lastDate: string | null };
}

export interface EventInput {
  name: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: { name: string; address: string };
}

export interface EventsService {
  list(weddingId: string): Promise<EventsList>;
  get(weddingId: string, eventId: string): Promise<{ event: WeddingEvent }>;
  create(weddingId: string, input: EventInput): Promise<{ event: WeddingEvent }>;
  update(
    weddingId: string,
    eventId: string,
    input: Omit<Partial<EventInput>, "venue"> & {
      version: string;
      venue?: { name?: string; address?: string };
      schedule?: { time: string; title: string }[];
    },
  ): Promise<{ event: WeddingEvent }>;
  remove(weddingId: string, eventId: string): Promise<void>;
}
