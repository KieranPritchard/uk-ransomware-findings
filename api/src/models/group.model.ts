import mongoose, {Schema} from "mongoose";

export interface IGroup {
    name: string
}

const groupSchema = new Schema<IGroup>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
  },
  { timestamps: false }
);

export const Group = mongoose.model<IGroup>("Group", groupSchema);
