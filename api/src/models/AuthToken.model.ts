import mongoose, { Schema, Types } from "mongoose";

export const CURRENT_AUTH_TOKEN_SCHEMA_VERSION = 1;

export interface IAuthToken {
  schemaVersion: number;
  user: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
}

const authTokenSchema = new Schema<IAuthToken>({
  schemaVersion: {
    type: Number,
    default: CURRENT_AUTH_TOKEN_SCHEMA_VERSION,
    index: true,
  },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const AuthToken = mongoose.model<IAuthToken>("AuthToken", authTokenSchema);
