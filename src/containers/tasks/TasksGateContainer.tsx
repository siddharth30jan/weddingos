/** Server side of /dashboard/tasks: the board, and a task to open (`?task=`) or a new one (`?new=1&event=`). */
import { connection } from "next/server";
import { can } from "@/lib/permissions";
import { taskOf, tasksOf } from "@/server/tasks/tasks";
import { DashboardFrameContainer, loadDashboard } from "../dashboard/DashboardFrameContainer";
import { TasksContainer } from "./TasksContainer";

type Search = { task?: string | string[]; new?: string | string[]; event?: string | string[] };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function TasksGateContainer({ searchParams }: { searchParams: Promise<Search> }) {
  await connection(); // per request: reads the session
  const context = await loadDashboard();
  const { user, wedding } = context;
  const search = await searchParams;
  const [initial, openTask] = await Promise.all([
    tasksOf(wedding.id, wedding.timezone),
    one(search.task) ? taskOf(wedding.id, one(search.task)!, wedding.timezone) : Promise.resolve(null),
  ]);
  const eventId = one(search.event);
  const newTask = one(search.new) === "1" ? { eventId: initial.options.events.some((e) => e.id === eventId) ? eventId! : "" } : null;

  return (
    <DashboardFrameContainer context={context} active="tasks">
      <TasksContainer
        weddingId={wedding.id}
        viewerId={user.id}
        canAssign={can(wedding.role, "tasks", "assign")}
        canDelete={can(wedding.role, "tasks", "delete")}
        admins={[wedding.partners.bride, wedding.partners.groom].map((n) => n.split(/\s+/)[0]).filter(Boolean).join(" and ")}
        initial={initial}
        openTask={openTask}
        missingTask={Boolean(one(search.task)) && !openTask}
        newTask={newTask}
      />
    </DashboardFrameContainer>
  );
}
