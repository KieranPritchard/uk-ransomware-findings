import mongoose, { Schema, Types } from "mongoose";

export interface IPasswordReset {
  user: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
}

const schema = new Schema<IPasswordReset>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const PasswordReset = mongoose.model<IPasswordReset>("PasswordReset", schema);