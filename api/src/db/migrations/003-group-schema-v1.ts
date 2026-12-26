import type { Connection } from "mongoose";

export const id = "003-group-schema-v1";
export const version = 3;
export const description =
  "Baseline Group v1: stamp schemaVersion=1 and ensure schemaVersion index";

export async function up(conn: Connection) {
  const groups = conn.collection("groups");

  await groups.updateMany(
    {
      $or: [
        { schemaVersion: { $exists: false } },
        { schemaVersion: null },
      ],
    },
    { $set: { schemaVersion: 1 } }
  );

  await groups.createIndex(
    { schemaVersion: 1 },
    { name: "schemaVersion_1" }
  );
}

export async function down(conn: Connection) {
  const groups = conn.collection("groups");

  await groups.updateMany(
    { schemaVersion: 1 },
    { $unset: { schemaVersion: "" } }
  );

  const existing = await groups.indexes();
  if (existing.some((idx) => idx.name === "schemaVersion_1")) {
    await groups.dropIndex("schemaVersion_1");
  }
}
