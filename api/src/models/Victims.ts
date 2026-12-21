import mongoose, {Schema} from "mongoose";

export interface IVictim {
    sourceId?: string;
    name: string;
    website?: string;
    sector?: string;
    groupId?: number;
    group?: string;
    country?: string;
    discoveredAt?: Date;
    attackDate?: Date;
    postUrl?: string;
    permalink?: string;
    screenshot?: string;
    pressUrl?: string;
    press?: unknown;
    dataSize?: number;
    description?: string;
}

const victimSchema = new Schema<IVictim>(
    {
        sourceId: { type: String, trim: true, unique: true, sparse: true },
        name: { type: String, required: true, trim: true },
        website: { type: String, trim: true },
        sector: { type: String, trim: true },
        groupId: { type: Number },
        group: { type: String, trim: true },
        country: { type: String, trim: true },
        discoveredAt: { type: Date },
        attackDate: { type: Date },
        postUrl: { type: String, trim: true },
        permalink: { type: String, trim: true },
        screenshot: { type: String, trim: true },
        pressUrl: { type: String, trim: true },
        press: { type: Schema.Types.Mixed },
        dataSize: { type: Number, min: 0 },
        description: { type: String, trim: true },
    },
    { timestamps: false },
);

export const Victim = mongoose.model<IVictim>("Victim", victimSchema);