import mongoose, {Schema} from "mongoose";

export interface ISector {
    name: string
}

const sectorSchema = new Schema<ISector>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
  },
  { timestamps: false }
);

export const Sector = mongoose.model<ISector>("Sector", sectorSchema);
