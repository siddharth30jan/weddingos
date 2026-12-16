// Brings MongoDB indexes in line with the models when an index's options changed
// (Mongoose's autoIndex can't change an existing index). Changes indexes only, never data.
// Run: node --env-file=.env.local scripts/sync-indexes.mjs
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is not set");
await mongoose.connect(uri);
const db = mongoose.connection.db;

async function ensure(collection, key, options) {
  const coll = db.collection(collection);
  const existing = (await coll.indexes().catch(() => [])).find((i) => JSON.stringify(i.key) === JSON.stringify(key));
  const same =
    existing &&
    Boolean(existing.unique) === Boolean(options.unique) &&
    JSON.stringify(existing.partialFilterExpression ?? null) === JSON.stringify(options.partialFilterExpression ?? null);
  if (existing && !same) {
    await coll.dropIndex(existing.name);
    console.log(`dropped ${collection}.${existing.name} (options changed)`);
  }
  if (!same) {
    await coll.createIndex(key, options);
    console.log(`created ${collection} ${JSON.stringify(key)} ${JSON.stringify(options)}`);
  } else {
    console.log(`ok ${collection} ${JSON.stringify(key)}`);
  }
}

await ensure("weddings", { createdBy: 1 }, { unique: true });
await ensure("workspacemembers", { weddingId: 1, partnerRole: 1 }, { unique: true, partialFilterExpression: { role: "owner" } });
await ensure("workspaceinvites", { tokenHash: 1 }, { unique: true });
await ensure("workspaceinvites", { weddingId: 1, email: 1 }, { unique: true, partialFilterExpression: { status: "pending" } });
await ensure("workspaceinvites", { weddingId: 1, status: 1, sentAt: -1 }, {});
await ensure("events", { weddingId: 1, startAt: 1 }, {});
await ensure("households", { "invite.tokenHash": 1 }, { unique: true });
await ensure("households", { weddingId: 1, "rsvp.status": 1, nameLower: 1 }, {});
await ensure("guests", { householdId: 1 }, {});
await ensure("guests", { weddingId: 1, householdId: 1 }, {});
await ensure("guests", { weddingId: 1, "attendance.eventId": 1, "attendance.status": 1 }, {});
await ensure("budgetallocations", { weddingId: 1, categoryLower: 1 }, {});
await ensure("budgetallocations", { weddingId: 1, eventId: 1 }, {});
await ensure("expenses", { weddingId: 1, categoryLower: 1 }, {});
await ensure("expenses", { weddingId: 1, eventId: 1 }, {});
await ensure("expenses", { weddingId: 1, createdAt: -1 }, {});
await mongoose.disconnect();
