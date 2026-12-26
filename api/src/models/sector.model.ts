import mongoose, { Schema } from "mongoose";

export const CURRENT_SECTOR_SCHEMA_VERSION = 1;

export interface ISector {
  schemaVersion: number;
  name: string;
}

const sectorSchema = new Schema<ISector>(
  {
    schemaVersion: {
      type: Number,
      default: CURRENT_SECTOR_SCHEMA_VERSION,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
  },
  { timestamps: false }
);

export const Sector = mongoose.model<ISector>("Sector", sectorSchema);
