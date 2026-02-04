import { Schema, model, Document, Types } from "mongoose";

export interface IAppointmentType extends Document {
    name: string;
    description?: string;
    default_duration: number;
    price?: Types.Decimal128;
    allowMultipleBookings: boolean;
    color?: string; // Optional color field
    professional_id: Types.ObjectId;
    createdAt?: Date;
    updatedAt?: Date;
}

const appointmentTypeSchema = new Schema<IAppointmentType>(
    {
        name: { type: String, required: true },
        description: { type: String },
        default_duration: { type: Number, required: true, min: 5 },
        price: { type: Schema.Types.Decimal128 },
        color: { type: String },
        allowMultipleBookings: { type: Boolean, default: false },
        professional_id: {
            type: Schema.Types.ObjectId,
            ref: "Users",
            required: true,
        },
        createdAt: { type: Date, default: Date.now },
        updatedAt: { type: Date, default: Date.now },
    },
    {
        timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
    }
);

export const Appointment_Types = model<IAppointmentType>(
    "Appointment_Types",
    appointmentTypeSchema
);
