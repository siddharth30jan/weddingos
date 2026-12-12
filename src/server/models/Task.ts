import "server-only";
import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";
import { TASK_DESCRIPTION_MAX, TASK_HISTORY_MAX, TASK_PRIORITIES, TASK_STATUSES, TASK_TITLE_MAX } from "@/lib/taskRules";

/**
 * Database design 5.2. A task of a wedding, optionally for one event. `deadline` is a calendar day
 * stored at 00:00 UTC (like the wedding's dates); "overdue" is worked out when read.
 */
const taskSchema = new Schema(
  {
    weddingId: { type: Schema.Types.ObjectId, ref: "Wedding", required: true },
    eventId: { type: Schema.Types.ObjectId, ref: "Event" },
    title: { type: String, required: true, trim: true, maxlength: TASK_TITLE_MAX },
    description: { type: String, trim: true, maxlength: TASK_DESCRIPTION_MAX, default: "" },
    assigneeId: { type: Schema.Types.ObjectId, ref: "User" },
    priority: { type: String, enum: TASK_PRIORITIES, default: "medium" },
    status: { type: String, enum: TASK_STATUSES, default: "pending" },
    deadline: { type: Date },
    completedAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    history: {
      type: [
        {
          _id: false,
          at: { type: Date, required: true },
          by: { type: Schema.Types.ObjectId, ref: "User", required: true },
          byName: { type: String, required: true },
          field: { type: String, required: true, enum: ["created", "status", "assignee"] },
          from: { type: String },
          to: { type: String },
        },
      ],
      default: [],
      validate: [(v: unknown[]) => v.length <= TASK_HISTORY_MAX, `At most ${TASK_HISTORY_MAX} history entries`],
    },
  },
  { timestamps: true },
);
taskSchema.index({ weddingId: 1, status: 1, deadline: 1 });
taskSchema.index({ weddingId: 1, assigneeId: 1, status: 1 });
taskSchema.index({ weddingId: 1, eventId: 1 });

export type TaskDoc = InferSchemaType<typeof taskSchema> & { _id: Types.ObjectId; createdAt?: Date; updatedAt?: Date };

export const Task: Model<InferSchemaType<typeof taskSchema>> = models.Task ?? model("Task", taskSchema);
