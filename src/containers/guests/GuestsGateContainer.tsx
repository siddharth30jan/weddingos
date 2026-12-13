/** Server side of /dashboard/guests: the first page of the guest list, and a household to open (`?household=`). */
import { connection } from "next/server";
import { can } from "@/lib/permissions";
import { householdOf, listHouseholds } from "@/server/guests/households";
import { Wedding } from "@/server/models/Wedding";
import { todayIn } from "@/server/weddings/dates";
import { DashboardFrameContainer, loadDashboard } from "../dashboard/DashboardFrameContainer";
import { GuestsContainer } from "./GuestsContainer";

type Search = { household?: string | string[] };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function GuestsGateContainer({ searchParams }: { searchParams: Promise<Search> }) {
  await connection(); // per request: reads the session
  const context = await loadDashboard();
  const { wedding } = context;
  const search = await searchParams;
  const doc = await Wedding.findById(wedding.id, { timezone: 1, rsvp: 1, startDate: 1 }).lean();
  const ref = { _id: doc!._id, timezone: doc?.timezone, rsvp: doc?.rsvp };
  const wanted = one(search.household);
  const [initial, openHousehold] = await Promise.all([
    listHouseholds(ref, { page: 1 }),
    wanted ? householdOf(ref, wanted) : Promise.resolve(null),
  ]);

  return (
    <DashboardFrameContainer context={context} active="guests">
      <GuestsContainer
        weddingId={wedding.id}
        initial={initial}
        openHousehold={openHousehold}
        missingHousehold={Boolean(wanted) && !openHousehold}
        canDelete={can(wedding.role, "guests", "delete")}
        canExport={can(wedding.role, "guests", "export")}
        canSetDeadline={can(wedding.role, "settings", "edit")}
        today={todayIn(wedding.timezone)}
        weddingStart={wedding.startDate}
      />
    </DashboardFrameContainer>
  );
}
