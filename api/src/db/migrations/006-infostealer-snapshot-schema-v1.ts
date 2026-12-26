import type { Connection } from "mongoose";

export const id = "006-infostealer-snapshot-schema-v1";
export const version = 6;
export const description =
  "Baseline InfostealerSnapshot v1: stamp schemaVersion=1, normalize defaults, and ensure indexes";

export async function up(conn: Connection) {
  const snapshots = conn.collection("infostealersnapshots");

  await snapshots.updateMany(
    {
      $or: [
        { schemaVersion: { $exists: false } },
        { schemaVersion: null },
      ],
    },
    { $set: { schemaVersion: 1 } }
  );

  // Backfill missing Map/nullable defaults on legacy records without overwriting existing values
  await snapshots.updateMany(
    { stealerStats: { $exists: false } },
    { $set: { stealerStats: {} } }
  );

  await snapshots.createIndex(
    { schemaVersion: 1 },
    { name: "schemaVersion_1" }
  );

  await snapshots.createIndex(
    { victimId: 1 },
    { name: "victimId_1" }
  );

  await snapshots.createIndex(
    { victimId: 1, sourceUpdatedAt: -1 },
    { unique: true, name: "victimId_1_sourceUpdatedAt_-1" }
  );
}

export async function down(conn: Connection) {
  const snapshots = conn.collection("infostealersnapshots");

  await snapshots.updateMany(
    { schemaVersion: 1 },
    { $unset: { schemaVersion: "" } }
  );

  const existing = await snapshots.indexes();
  if (existing.some((idx) => idx.name === "schemaVersion_1")) {
    await snapshots.dropIndex("schemaVersion_1");
  }
}
