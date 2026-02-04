import { Schema, model , Document , Types} from "mongoose";

export interface IAppointment extends Document
{
    client_id: Types.ObjectId;
    professional_id: Types.ObjectId;
    type_id: Types.ObjectId;
    status : 'pending'|'confirmed'|'canceled'|'completed';
    scheduled_time: Date;
    duration_minutes: number;
    created_at?: Date;
    updated_at?: Date;
}

const appointmentSchema = new Schema<IAppointment>({
    client_id:{type: Schema.Types.ObjectId, ref: 'Clients', required: true},
    professional_id:{type: Schema.Types.ObjectId,ref:'Professionals',  required: true},
    type_id:{type: Schema.Types.ObjectId, ref: 'Appointment_Types', required: true},
    status : {
        type: String,
        enum: ['pending', 'confirmed', 'canceled', 'completed'],
        default: 'pending',
    },
    scheduled_time: {type:Date, required: true},
    duration_minutes: {type:Number, min:5 , required: true, default: 30}, // Durée en minutes, par défaut 30 minutes
    created_at: {type: Date, default: Date.now},
    updated_at: {type: Date, default: Date.now},
});

export const Appointments = model<IAppointment>("appointments", appointmentSchema);
