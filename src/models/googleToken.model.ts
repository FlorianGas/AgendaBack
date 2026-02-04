// src/models/GoogleToken.ts
import mongoose, { Document, Schema } from "mongoose";

export interface IGoogleToken extends Document {
    userId: mongoose.Types.ObjectId;
    accessToken: string;
    refreshToken?: string;
    expiryDate?: number;
}

const GoogleTokenSchema = new Schema<IGoogleToken>({
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    accessToken: { type: String, required: true },
    refreshToken: { type: String },
    expiryDate: { type: Number }
});

export const GoogleToken = mongoose.model<IGoogleToken>("GoogleToken", GoogleTokenSchema);
