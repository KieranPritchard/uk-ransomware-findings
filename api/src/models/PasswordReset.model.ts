import mongoose, { Schema, Types } from "mongoose";

export const CURRENT_PASSWORD_RESET_SCHEMA_VERSION = 1;

export interface IPasswordReset {
  schemaVersion: number;
  user: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
}

const passwordResetSchema = new Schema<IPasswordReset>({
  schemaVersion: {
    type: Number,
    default: CURRENT_PASSWORD_RESET_SCHEMA_VERSION,
    index: true,
  },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const PasswordReset = mongoose.model<IPasswordReset>("PasswordReset", passwordResetSchema);
