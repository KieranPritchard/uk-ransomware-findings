import type { Connection } from "mongoose";

export const id = "005-sector-schema-v1";
export const version = 5;
export const description =
  "Baseline Sector v1: stamp schemaVersion=1 and ensure schemaVersion index";

export async function up(conn: Connection) {
  const sectors = conn.collection("sectors");

  await sectors.updateMany(
    {
      $or: [
        { schemaVersion: { $exists: false } },
        { schemaVersion: null },
      ],
    },
    { $set: { schemaVersion: 1 } }
  );

  await sectors.createIndex(
    { schemaVersion: 1 },
    { name: "schemaVersion_1" }
  );
}

export async function down(conn: Connection) {
  const sectors = conn.collection("sectors");

  await sectors.updateMany(
    { schemaVersion: 1 },
    { $unset: { schemaVersion: "" } }
  );

  const existing = await sectors.indexes();
  if (existing.some((idx) => idx.name === "schemaVersion_1")) {
    await sectors.dropIndex("schemaVersion_1");
  }
}
