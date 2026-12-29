import mongoose, { Schema, Types } from "mongoose";

export const CURRENT_EMAIL_CHANGE_SCHEMA_VERSION = 1;

export interface IEmailChange {
    schemaVersion: number;
    user: Types.ObjectId;
    newEmail: string;
    tokenHash: string;
    expiresAt: Date;
}

const emailChangeSchema = new Schema<IEmailChange>({
    schemaVersion: {
        type: Number,
        default: CURRENT_EMAIL_CHANGE_SCHEMA_VERSION,
        index: true,
    },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    newEmail: { type: String, required: true, trim: true, lowercase: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, expires: 0 },
});

export const EmailChange = mongoose.model<IEmailChange>("EmailChange", emailChangeSchema);