import type { Connection } from "mongoose";

export const id = "002-auth-token-schema-v1";
export const version = 2;
export const description =
  "Baseline AuthToken v1: stamp schemaVersion=1, ensure tokenHash unique index and expiresAt TTL index";

export async function up(conn: Connection) {
  const authTokens = conn.collection("authtokens");

  await authTokens.updateMany(
    {
      $or: [
        { schemaVersion: { $exists: false } },
        { schemaVersion: null },
      ],
    },
    { $set: { schemaVersion: 1 } }
  );

  await authTokens.createIndex(
    { tokenHash: 1 },
    { unique: true, name: "tokenHash_1" }
  );

  // Matches Mongoose `expires: 0` on `expiresAt`
  await authTokens.createIndex(
    { expiresAt: 1 },
    { expireAfterSeconds: 0, name: "expiresAt_1" }
  );
}

export async function down(conn: Connection) {
  const authTokens = conn.collection("authtokens");

  await authTokens.updateMany(
    { schemaVersion: 1 },
    { $unset: { schemaVersion: "" } }
  );

  // Only drop indexes if you're sure no live traffic or older code depends on them
  const existing = await authTokens.indexes();
  if (existing.some((idx) => idx.name === "expiresAt_1")) {
    await authTokens.dropIndex("expiresAt_1");
  }
}
