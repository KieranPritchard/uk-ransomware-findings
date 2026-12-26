import type { Connection } from "mongoose";

export const id = "001-user-schema-v1";
export const version = 1;
export const description = "Baseline User v1: stamp schemaVersion=1 and ensure email unique index";

export async function up(conn: Connection) {
  const users = conn.collection("users");

  await users.updateMany(
    {
      $or: [
        { schemaVersion: { $exists: false } },
        { schemaVersion: null },
      ],
    },
    { $set: { schemaVersion: 1 } }
  );

  // Safe if index already exists with matching spec; verify in staging if options differ
  await users.createIndex(
    { email: 1 },
    { unique: true, name: "email_1" }
  );
}

export async function down(conn: Connection) {
  const users = conn.collection("users");
  await users.updateMany(
    { schemaVersion: 1 },
    { $unset: { schemaVersion: "" } }
  );
}
