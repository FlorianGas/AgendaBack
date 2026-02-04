import { Types, Document, model, Schema } from "mongoose";

export interface INotification extends Document {
    user_id: Types.ObjectId;
    message: string;
    sent_at: Date;
    type: "created" | "updated" | "canceled" | "email" | "sms" | "push";
    status: "sent" | "read" | "failed";
}

const notificationSchema = new Schema<INotification>({
    user_id: {
        type: Schema.Types.ObjectId,
        ref: "Users",
        required: true
    },
    message: {
        type: String,
        required: true,
        maxlength: 500
    },
    sent_at: {
        type: Date,
        default: Date.now
    },
    type: {
        type: String,
        required: true,
        enum: [
            "created",
            "updated",
            "canceled",
            "email",
            "sms",
            "push"
        ]
    },
    status: {
        type: String,
        enum: ["sent", "read", "failed"],
        default: "sent"
    }
});

// Pour accélérer les recherches par user et date
notificationSchema.index({ user_id: 1, sent_at: -1 });

export const Notifications = model<INotification>(
    "Notifications",
    notificationSchema
);
