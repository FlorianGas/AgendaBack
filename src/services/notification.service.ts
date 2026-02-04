// src/services/notification.service.ts
import { Notifications } from "../models/notifications.model";
import db from "../models";
import { sendEmail } from "./mail.service";
import { Types } from "mongoose";

export interface NotifyOpts {
    userId: Types.ObjectId | string;
    message: string;
    type: "created" | "updated" | "canceled";
    professionalId?: Types.ObjectId | string; // facultatif si tu veux le garder pour logs
}

export class NotificationService {
    static async notify({ userId, message, type }: NotifyOpts) {
        // 1) Enregistrer la notification
        const notif = new Notifications({
            user_id: userId,
            message,
            type,
            sent_at: new Date(),
            status: "sent"
        });
        await notif.save();

        // 2) Envoyer le mail à CE user
        const user = await db.Users.findById(userId);
        if (user?.email) {
            await sendEmail(
                user.email,
                `AgendaApp : rendez-vous ${type}`,
                NotificationService.buildHtml(message)
            );
        }

        return notif;
    }

    private static buildHtml(message: string) {
        return `
      <div style="font-family: sans-serif; …">
        <h2>AgendaApp</h2>
        <p>${message}</p>
        <a href="${process.env.CLIENT_URL}/appointments/me">Voir mes rendez-vous</a>
      </div>
    `;
    }
}
