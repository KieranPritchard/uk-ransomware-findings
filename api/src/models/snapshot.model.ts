import mongoose, { Schema } from "mongoose";

export const CURRENT_INFOSTEALER_SNAPSHOT_SCHEMA_VERSION = 1;

export interface IInfostealerSnapshot {
  schemaVersion: number;
  victimId: string; // ransomware.live record id (base64 string)
  sourceUpdatedAt: Date; // the API's `infostealer.update` timestamp
  employees: number;
  users: number;
  thirdparties: number;
  employeesUrl: number;
  usersUrl: number;
  lastEmployeeCompromised: Date | null;
  lastUserCompromised: Date | null;
  stealerStats: Map<string, number>; // e.g. { RedLine: 11, Lumma: 1 }
  createdAt?: Date; // managed by Mongoose
  updatedAt?: Date; // managed by Mongoose
}

const count = { type: Number, required: true, default: 0, min: 0 };

const infostealerSnapshotSchema = new Schema<IInfostealerSnapshot>(
  {
    schemaVersion: {
      type: Number,
      default: CURRENT_INFOSTEALER_SNAPSHOT_SCHEMA_VERSION,
      index: true,
    },
    victimId: { type: String, required: true, index: true, trim: true },
    sourceUpdatedAt: { type: Date, required: true },
    employees: count,
    users: count,
    thirdparties: count,
    employeesUrl: count,
    usersUrl: count,
    lastEmployeeCompromised: { type: Date, default: null },
    lastUserCompromised: { type: Date, default: null },
    stealerStats: { type: Map, of: Number, default: {} },
  },
  { timestamps: true }
);

// One snapshot per victim per source refresh, so re-running ingest is idempotent
infostealerSnapshotSchema.index(
  { victimId: 1, sourceUpdatedAt: -1 },
  { unique: true }
);

export const InfostealerSnapshot = mongoose.model<IInfostealerSnapshot>(
  "InfostealerSnapshot",
  infostealerSnapshotSchema
);