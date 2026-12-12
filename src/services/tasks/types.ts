/** Shapes returned by the tasks endpoints (API Reference 5). Every label is formatted by the server. */
export type TaskStatus = "pending" | "in_progress" | "delayed" | "completed";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type DueTone = "overdue" | "today" | "soon" | "normal" | "none" | "done";

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** "2027-02-20", or null. */
  deadline: string | null;
  event: { id: string; name: string } | null;
  assignee: { id: string; name: string } | null;
  version: string;
  display: { due: string; dueTone: DueTone; overdue: boolean };
  /** Only on a single task (GET one, create, update). */
  history?: { id: string; text: string; when: string }[];
}

export interface TasksList {
  tasks: Task[];
  summary: { total: number; done: number; overdue: number; byStatus: Record<TaskStatus, number> };
  options: { events: { id: string; name: string }[]; people: { id: string; name: string }[] };
}

export interface TaskInput {
  title: string;
  description: string;
  eventId: string | null;
  assigneeId?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  deadline: string | null;
}

export interface TasksService {
  list(weddingId: string): Promise<TasksList>;
  get(weddingId: string, taskId: string): Promise<{ task: Task }>;
  create(weddingId: string, input: TaskInput): Promise<{ task: Task; emailSent?: boolean }>;
  update(weddingId: string, taskId: string, input: Partial<TaskInput> & { version: string }): Promise<{ task: Task; emailSent?: boolean }>;
  remove(weddingId: string, taskId: string): Promise<void>;
}
