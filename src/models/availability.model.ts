// models/availability.ts
import mongoose, { Schema, model, Types, Document } from "mongoose";

// 1) Sous-document Timeslot
export interface ITimeslotDocument extends Document {
    start_time: Date;
    end_time: Date;
    is_available: boolean;
}

const timeslotSchema = new Schema<ITimeslotDocument>({
    start_time:   { type: Date, required: true },
    end_time:     { type: Date, required: true },
    is_available: { type: Boolean, default: true }
}, {
    _id: true,      // génère automatiquement le _id
});

// 2) Document Availability
export interface IAvailabilityDocument extends Document {
    professional_id: Types.ObjectId;
    availability: mongoose.Types.DocumentArray<ITimeslotDocument>;
    created_at: Date;
    updated_at: Date;
}

const availabilitySchema = new Schema<IAvailabilityDocument>({
    professional_id: {
        type: Schema.Types.ObjectId,
        ref: "Professionals",
        required: true,
    },
    availability: {
        type: [timeslotSchema],
        required: true,
    }
}, {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" }
});

export const Availability = model<IAvailabilityDocument>(
    "Availability",
    availabilitySchema
);
