import {Schema, model, Document,Types} from "mongoose";

interface IAction {
    action_type: 'created' | 'updated' | 'canceled';
    action_date: Date;
    description?: string;
}

export interface IHistory extends Document {
    appointment_id : Types.ObjectId;
    actions: IAction[];
}

const HistorySchema = new Schema<IHistory>({
    appointment_id: { type: Schema.Types.ObjectId, ref: "appointments", required: true },
    actions: [{
        action_type: { type: String, enum: ['created', 'updated', 'canceled'], required: true },
        action_date: { type: Date, required: true },
        description: String,
    }],
}, {
    timestamps: true
});



export const History= model<IHistory>('history', HistorySchema);
