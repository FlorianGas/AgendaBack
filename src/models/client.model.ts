import { Schema, model, Document, Types } from "mongoose";

export interface IClient extends Document {
    user_id: Types.ObjectId;
    preferences?: string;
    is_active?: boolean;
    created_at?: Date;
    updated_at?: Date;
}

const clientsSchema = new Schema<IClient>({
    user_id: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    preferences: String,
    is_active: { type: Boolean, default: true },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
});

export const Clients = model<IClient>("Clients", clientsSchema);
