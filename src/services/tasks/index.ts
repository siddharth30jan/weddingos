import { apiRequest } from "../api/http";
import type { Task, TasksList, TasksService } from "./types";

export type { DueTone, Task, TaskInput, TaskPriority, TaskStatus, TasksList } from "./types";

const tasks = (weddingId: string) => `/weddings/${encodeURIComponent(weddingId)}/tasks`;
const one = (weddingId: string, taskId: string) => `${tasks(weddingId)}/${encodeURIComponent(taskId)}`;

export const tasksService: TasksService = {
  list: (weddingId) => apiRequest<TasksList>("GET", tasks(weddingId)),
  get: (weddingId, taskId) => apiRequest<{ task: Task }>("GET", one(weddingId, taskId)),
  create: (weddingId, input) => apiRequest<{ task: Task; emailSent?: boolean }>("POST", tasks(weddingId), input),
  update: (weddingId, taskId, input) => apiRequest<{ task: Task; emailSent?: boolean }>("PATCH", one(weddingId, taskId), input),
  remove: (weddingId, taskId) => apiRequest<void>("DELETE", one(weddingId, taskId)),
};
