import { Request, Response } from "express";
import { Notifications } from "../models/notifications.model";
import { Types } from "mongoose";
import { AuthRequest } from "../middlewares/auth.middleware";
import { notificationSchema } from "../dto/notification.dto";
import { sendEmail } from "../services/mail.service";
import db from "../models";

export class NotificationController {
    /**
     * POST /notification/create
     * Corps : { user_id, message, type, [sent_at], [status] }
     * (pour usage admin ou tests)
     */
    // NotificationController.ts
    static async createNotification(req: AuthRequest, res: Response) {
        try {
            // 1) on extrait et on valide le userId (destinataire), message, type, sent_at, status
            const { userId, message, type, sent_at, status } = req.body;
            await notificationSchema.validate(
                { userId, message, type, sent_at, status },
                { abortEarly: false }
            );

            // 2) création en base pour le destinataire
            const notification = new Notifications({
                user_id:   userId,
                message,
                type,
                sent_at:   sent_at ? new Date(sent_at) : new Date(),
                status:    status ?? "sent",
            });
            await notification.save();

            // 3) envoi email au destinataire (soft-fail en cas d’erreur SMTP)
            const recipient = await db.Users.findById(userId);
            if (recipient?.email) {
                // Si l’utilisateur est un pro, on affiche son business_name dans le sujet
                const proData = await db.Professionals.findOne({ user_id: userId });
                const senderName = proData?.business_name ?? "AgendApp";

                const html = `
<div style="font-family:'Segoe UI',sans-serif;background:#f6f8f9;padding:20px;">
  <p>${message}</p>
  <footer style="text-align:center;font-size:13px;color:#999;">
    &copy; ${new Date().getFullYear()} AgendApp
  </footer>
</div>`;

                sendEmail(
                    recipient.email,
                    `Notification de ${senderName}`,
                    html
                ).catch(err => console.error("SMTP error (soft):", err));
            }

            // 4) on renvoie la notification créée
             res.status(201).json(notification);
            return;
        }
        catch (err: any) {
            if (err.name === "ValidationError") {
                 res.status(400).json({ errors: err.errors });
                return;
            }
            console.error("Erreur création notification :", err);
             res.status(500).json({ error: "Erreur serveur" });
            return;
        }
    }


    /**
     * GET /notification/me
     * Récupère les notifications de l'utilisateur courant
     */
    static async getMyNotifications(req: AuthRequest, res: Response) {
        try {
            const userId = req.user?._id;
            if (!userId) {
                 res.status(401).json({ error: 'Non authentifié' });
                return
            }

            const notifications = await Notifications
                .find({ user_id: userId })
                .sort({ sent_at: -1 })
                .lean()
                .exec();

            console.log(`[getMyNotifications] found ${notifications.length} notif(s) for user ${userId}`);
             res.status(200).json(notifications);
            return
        } catch (err) {
            console.error("Erreur getMyNotifications :", err);
             res.status(500).json({ error: "Erreur serveur" });
            return
        }
    }



    /**
     * PUT /notification/:id/read
     * Marque une notification comme lue
     */
    static async markAsRead(req: AuthRequest, res: Response) {
        const id = req.params.id;
        if (!Types.ObjectId.isValid(id)) {
            res.status(400).json({ error: "ID notification invalide." });
            return;
        }
        try {
            const notif = await Notifications.findOneAndUpdate(
                { _id: id, user_id: req.user?._id },
                { status: "read" },
                { new: true }
            );
            if (!notif) {
                res.status(404).json({ error: "Notification introuvable." });
                return;
            }
            res.status(200).json(notif);
            return;
        } catch (err) {
            console.error("Erreur markAsRead :", err);
            res.status(500).json({ error: "Erreur serveur" });
            return;
        }
    }

    /**
     * DELETE /notification/me
     * Supprime toutes les notifications de l'utilisateur courant
     */
    static async clearMyNotifications(req: AuthRequest, res: Response) {
        try {
            const userId = req.user?._id;
            const result = await Notifications.deleteMany({ user_id: userId });
            res
                .status(200)
                .json({ message: "Notifications supprimées", deletedCount: result.deletedCount });
            return;
        } catch (err) {
            console.error("Erreur clearMyNotifications :", err);
            res.status(500).json({ error: "Erreur serveur" });
            return;
        }
    }
}
