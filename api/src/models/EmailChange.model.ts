import mongoose, { Schema } from "mongoose";

const schema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    newEmail: { type: String, required: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, expires: 0 },
});

export const EmailChange = mongoose.model("EmailChange", schema);