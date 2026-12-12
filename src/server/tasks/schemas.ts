import "server-only";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { TASK_DESCRIPTION_MAX, TASK_PRIORITIES, TASK_STATUSES, TASK_TITLE_MAX } from "@/lib/taskRules";
import { isRealDay } from "@/lib/weddingRules";

const title = z
  .string({ error: "Enter what needs doing" })
  .trim()
  .min(1, "Enter what needs doing")
  .max(TASK_TITLE_MAX, `Use ${TASK_TITLE_MAX} characters or fewer`);
const description = z.string().trim().max(TASK_DESCRIPTION_MAX, `Use ${TASK_DESCRIPTION_MAX} characters or fewer`);
const id = (message: string) => z.string().refine((v) => isValidObjectId(v), message);
/** `null` clears it (no event, nobody, no deadline). */
const eventId = id("Pick an event from the list").nullable();
const assigneeId = id("Pick someone from the list").nullable();
const deadline = z.string().refine(isRealDay, "Enter a real date").nullable();
const priority = z.enum(TASK_PRIORITIES, { error: "Pick a priority" });
const status = z.enum(TASK_STATUSES, { error: "Pick a status" });

/** POST /weddings/{id}/tasks. */
export const createTaskSchema = z
  .object({
    title,
    description: description.default(""),
    eventId: eventId.optional(),
    assigneeId: assigneeId.optional(),
    priority: priority.default("medium"),
    status: status.default("pending"),
    deadline: deadline.optional(),
  })
  .strict();

/** PATCH /weddings/{id}/tasks/{taskId}: any field, plus the `version` the edit started from. */
export const updateTaskSchema = z
  .object({
    version: z.string({ error: "Reload the task and try again" }).min(1, "Reload the task and try again"),
    title: title.optional(),
    description: description.optional(),
    eventId: eventId.optional(),
    assigneeId: assigneeId.optional(),
    priority: priority.optional(),
    status: status.optional(),
    deadline: deadline.optional(),
  })
  .strict();

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
