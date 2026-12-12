/** Checks the task form before it is sent, with the same rules as the API (src/lib/taskRules). */
import { TASK_DESCRIPTION_MAX, TASK_TITLE_MAX } from "@/lib/taskRules";
import { isRealDay } from "@/lib/weddingRules";
import { tasksCopy as c } from "./tasksContent";

export interface TaskValues {
  title: string;
  description: string;
  /** "" for none. */
  eventId: string;
  assigneeId: string;
  priority: string;
  deadline: string;
  status: string;
}

export type TaskErrors = Partial<Record<keyof TaskValues, string>>;

/** The past-date and 5-year limits are checked by the server, in the wedding's time zone. */
export function validateTask(v: TaskValues): TaskErrors {
  const errors: TaskErrors = {};
  const title = v.title.trim();
  if (!title) errors.title = c.errors.title.missing;
  else if (title.length > TASK_TITLE_MAX) errors.title = c.errors.title.long;
  if (v.description.trim().length > TASK_DESCRIPTION_MAX) errors.description = c.errors.description.long;
  if (v.deadline && !isRealDay(v.deadline)) errors.deadline = c.errors.deadline.invalid;
  return errors;
}
