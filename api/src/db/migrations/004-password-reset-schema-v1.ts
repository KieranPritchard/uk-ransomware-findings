import type { Connection } from "mongoose";

export const id = "004-password-reset-schema-v1";
export const version = 4;
export const description =
  "Baseline PasswordReset v1: stamp schemaVersion=1, ensure user/tokenHash unique indexes and expiresAt TTL index";

export async function up(conn: Connection) {
  const passwordResets = conn.collection("passwordresets");

  await passwordResets.updateMany(
    {
      $or: [
        { schemaVersion: { $exists: false } },
        { schemaVersion: null },
      ],
    },
    { $set: { schemaVersion: 1 } }
  );

  await passwordResets.createIndex(
    { user: 1 },
    { unique: true, name: "user_1" }
  );

  await passwordResets.createIndex(
    { tokenHash: 1 },
    { unique: true, name: "tokenHash_1" }
  );

  // Matches Mongoose `expires: 0` on `expiresAt`
  await passwordResets.createIndex(
    { expiresAt: 1 },
    { expireAfterSeconds: 0, name: "expiresAt_1" }
  );
}

export async function down(conn: Connection) {
  const passwordResets = conn.collection("passwordresets");

  await passwordResets.updateMany(
    { schemaVersion: 1 },
    { $unset: { schemaVersion: "" } }
  );

  const existing = await passwordResets.indexes();
  if (existing.some((idx) => idx.name === "expiresAt_1")) {
    await passwordResets.dropIndex("expiresAt_1");
  }
}
