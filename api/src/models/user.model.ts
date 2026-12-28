import mongoose, { Schema } from "mongoose";

export const CURRENT_USER_SCHEMA_VERSION = 2;

export interface IUser {
  schemaVersion: number;
  name: string;
  email: string;
  password: string;
  emailVerifiedAt: Date
  createdAt?: Date;
  updatedAt?: Date;
}

const userSchema = new Schema<IUser>(
  {
    schemaVersion: {
      type: Number,
      default: CURRENT_USER_SCHEMA_VERSION,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    emailVerifiedAt: { type: Date }
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>("User", userSchema);
