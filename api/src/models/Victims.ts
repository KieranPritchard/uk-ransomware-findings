import mongoose, {Schema} from "mongoose";

export interface IVictim {
    name: string
    website: string
    sector: string
    groupId: number
    discoveredAt: Date
    attackDate: Date 
    postUrl: string 
    permalink: string 
    pressUrl: string 
    dataSize: number 
    description: string
}

// Creates the schema
const victimSchema = new Schema<IVictim>(
    {
        name: { type: String, required: true, trim: true},
        website: { type: String, required: true, trim: true},
        sector: { type: String, required: true, trim: true},
        groupId: { type: Number, required: true, trim: true},
        discoveredAt: { type: Date, required: true, trim: true},
        attackDate: { type: Date, required: true, trim: true},
        postUrl: { type: String, required: true, trim: true},
        permalink: { type: String, required: true, trim: true},
        pressUrl: { type: String, required: true, trim: true},
        dataSize: { type: Number, required: true, trim: true},
        description: { type: String, required: true, trim: true},
    },
    {timestamps: false}
)

export const Victim = mongoose.model<IVictim>("Victim", victimSchema);