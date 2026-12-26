import type { Connection } from "mongoose";

export const id = "007-victim-schema-v1";
export const version = 7;
export const description =
  "Baseline Victim v1: stamp schemaVersion=1, ensure schemaVersion index and sparse unique sourceId index";

export async function up(conn: Connection) {
  const victims = conn.collection("victims");

  await victims.updateMany(
    {
      $or: [
        { schemaVersion: { $exists: false } },
        { schemaVersion: null },
      ],
    },
    { $set: { schemaVersion: 1 } }
  );

  await victims.createIndex(
    { schemaVersion: 1 },
    { name: "schemaVersion_1" }
  );

  // Sparse unique index allows multiple docs with missing/null sourceId
  await victims.createIndex(
    { sourceId: 1 },
    { unique: true, sparse: true, name: "sourceId_1" }
  );
}

export async function down(conn: Connection) {
  const victims = conn.collection("victims");

  await victims.updateMany(
    { schemaVersion: 1 },
    { $unset: { schemaVersion: "" } }
  );

  const existing = await victims.indexes();
  if (existing.some((idx) => idx.name === "schemaVersion_1")) {
    await victims.dropIndex("schemaVersion_1");
  }
}
