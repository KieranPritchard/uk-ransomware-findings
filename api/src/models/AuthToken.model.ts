import mongoose, { Schema, Types } from "mongoose";

export interface IAuthToken {
  user: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
}

const authTokenSchema = new Schema<IAuthToken>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const AuthToken = mongoose.model<IAuthToken>("AuthToken", authTokenSchema);
