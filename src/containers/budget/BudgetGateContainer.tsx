/** Server side of /dashboard/budget: owners get the budget; members get a short "this is private" page. */
import { connection } from "next/server";
import { can } from "@/lib/permissions";
import { routes } from "@/lib/routes";
import { budgetOf } from "@/server/budget/budget";
import { Wedding } from "@/server/models/Wedding";
import { todayIn } from "@/server/weddings/dates";
import { BudgetPrivate } from "@/presentation/budget/BudgetView";
import { DashboardFrameContainer, loadDashboard } from "../dashboard/DashboardFrameContainer";
import { BudgetContainer } from "./BudgetContainer";
import { budgetContent as c } from "./budgetContent";

type Search = { expense?: string | string[] };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function BudgetGateContainer({ searchParams }: { searchParams: Promise<Search> }) {
  await connection(); // per request: reads the session
  const context = await loadDashboard();
  const { wedding } = context;
  const couple = [wedding.partners.bride, wedding.partners.groom].map((n) => n.split(/\s+/)[0]).filter(Boolean).join(" and ");

  if (!can(wedding.role, "budget", "view")) {
    return (
      <DashboardFrameContainer context={context} active="budget">
        <BudgetPrivate title={c.private.title} body={c.private.body(couple)} back={{ label: c.private.back, href: routes.dashboard }} />
      </DashboardFrameContainer>
    );
  }

  const search = await searchParams;
  const doc = await Wedding.findById(wedding.id, { budget: 1 }).lean();
  const initial = JSON.parse(JSON.stringify(await budgetOf({ _id: doc!._id, budget: doc?.budget })));

  return (
    <DashboardFrameContainer context={context} active="budget">
      <BudgetContainer weddingId={wedding.id} initial={initial} couple={couple} today={todayIn(wedding.timezone)} openExpense={one(search.expense)} />
    </DashboardFrameContainer>
  );
}
