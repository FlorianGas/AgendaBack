import { Schema, model, Document, Types } from "mongoose";

export interface IAddress {
    street: string;
    postal_code: string;
    city: string;
    country: string;
}

export interface IUser extends Document {
    _id: Types.ObjectId;
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    role: 'client' | 'professional';
    phone_number: string;
    profile_picture?: string;
    created_at?: Date;
    updated_at?: Date;
    address?: IAddress; // <-- Ajout ici
}

const addressSchema = new Schema<IAddress>({
    street: { type: String, required: false },
    postal_code: { type: String, required: false },
    city: { type: String, required: false },
    country: { type: String, required: false },
}, { _id: false });

const userSchema = new Schema<IUser>({
    first_name: { type: String, required: true },
    last_name: { type: String, required: true },
    email: { type: String, required: true, match: /.+@.+/ },
    password: { type: String, required: true },
    role: { type: String, required: true, enum: ['client', 'professional'] },
    phone_number: { type: String, required: true },
    profile_picture: { type: String },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
    address: { type: addressSchema }
});

export const Users = model<IUser>("User", userSchema);
