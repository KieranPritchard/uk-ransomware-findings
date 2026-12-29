import mongoose, { Schema, Types } from "mongoose";

export const CURRENT_EMAIL_VERIFICATION_SCHEMA_VERSION = 1;

export interface IEmailVerification {
    schemaVersion: number
    user: Types.ObjectId
    tokenHash: string
    expiresAt: Date
}

const schema = new Schema<IEmailVerification>({
    schemaVersion: {
        type: Number,
        default: CURRENT_EMAIL_VERIFICATION_SCHEMA_VERSION,
        index: true,
    },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, expires: 0 },
});

export const EmailVerification = mongoose.model("EmailVerification", schema);