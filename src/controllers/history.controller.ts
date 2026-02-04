import { Response } from "express";
import { Types } from "mongoose";
import { History } from "../models/history.model";
import { AuthRequest } from "../middlewares/auth.middleware";
import {historyActionSchema} from "../dto/history.dto";

export class HistoryController {
    // Ajouter une action
    static async addAction(req: AuthRequest, res: Response) {
        try {
            await historyActionSchema.validate(req.body, { abortEarly: false });

            const { appointment_id, action_type, action_date, description } = req.body;

            const action = {
                action_type,
                action_date: action_date ? new Date(action_date) : new Date(),
                description,
            };

            let history = await History.findOne({ appointment_id });

            if (!history) {
                history = new History({ appointment_id, actions: [action] });
            } else {
                history.actions.push(action);
            }

            await history.save();
            res.status(200).json({ message: "Action ajoutée à l'historique", data: history });

        } catch (error: any) {
            if (error.name === "ValidationError") {
                 res.status(400).json({ errors: error.errors });
                return;
            }
            console.error("Erreur lors de l'ajout à l'historique :", error);
            res.status(500).json({ error: "Erreur serveur" });
        }
    }

    // Lire l'historique d'un rendez-vous
    static async getHistory(req: AuthRequest, res: Response) {
        try {
            const { appointmentId } = req.params;

            if (!Types.ObjectId.isValid(appointmentId)) {
                 res.status(400).json({ error: "ID de rendez-vous invalide" });
                return;
            }

            const history = await History.findOne({ appointment_id: appointmentId });

            if (!history) {
                 res.status(404).json({ error: "Historique non trouvé" });
                return;
            }

            res.status(200).json({ data: history });
        } catch (error) {
            console.error("Erreur lors de la récupération de l'historique :", error);
            res.status(500).json({ error: "Erreur serveur" });
        }
    }

    // Supprimer un historique complet
    static async deleteHistory(req: AuthRequest, res: Response) {
        try {
            const { appointmentId } = req.params;

            if (!Types.ObjectId.isValid(appointmentId)) {
                 res.status(400).json({ error: "ID de rendez-vous invalide" });
                return;
            }

            const result = await History.findOneAndDelete({ appointment_id: appointmentId });

            if (!result) {
                 res.status(404).json({ error: "Historique introuvable" });
                return;
            }

            res.status(200).json({ message: "Historique supprimé avec succès" });
        } catch (error) {
            console.error("Erreur lors de la suppression :", error);
            res.status(500).json({ error: "Erreur serveur" });
        }
    }
}
