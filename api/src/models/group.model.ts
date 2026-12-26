import mongoose, { Schema } from "mongoose";

export const CURRENT_GROUP_SCHEMA_VERSION = 1;

export interface IGroup {
  schemaVersion: number;
  name: string;
}

const groupSchema = new Schema<IGroup>(
  {
    schemaVersion: {
      type: Number,
      default: CURRENT_GROUP_SCHEMA_VERSION,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
  },
  { timestamps: false }
);

export const Group = mongoose.model<IGroup>("Group", groupSchema);
