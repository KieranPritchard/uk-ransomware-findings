import mongoose, { Schema, Types } from "mongoose";

export interface IInfostealerFamily {
  snapshotId: Types.ObjectId; // ref InfostealerSnapshot
  victimId: string; // denormalised ransomware.live id, for cross-victim queries
  family: string; // e.g. "RedLine", "Lumma", "Generic Stealer"
  count: number;
  sourceUpdatedAt: Date; // copied from the snapshot, for time-series queries
  createdAt?: Date;
  updatedAt?: Date;
}

const infostealerFamilySchema = new Schema<IInfostealerFamily>(
  {
    snapshotId: {
      type: Schema.Types.ObjectId,
      ref: "InfostealerSnapshot",
      required: true,
      index: true,
    },
    victimId: { type: String, required: true, trim: true },
    family: { type: String, required: true, trim: true, maxlength: 100 },
    count: { type: Number, required: true, min: 0 },
    sourceUpdatedAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// One row per family per snapshot, so re-running ingest is idempotent
infostealerFamilySchema.index({ snapshotId: 1, family: 1 }, { unique: true });

// Fast "which victims were hit by family X, and when"
infostealerFamilySchema.index({ family: 1, sourceUpdatedAt: -1 });

// Fast "family breakdown for one victim over time"
infostealerFamilySchema.index({ victimId: 1, sourceUpdatedAt: -1 });

export const InfostealerFamily = mongoose.model<IInfostealerFamily>(
  "InfostealerFamily",
  infostealerFamilySchema
);