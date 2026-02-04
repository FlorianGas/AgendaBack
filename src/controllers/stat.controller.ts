// controllers/professionalStats.controller.ts
import { Request, Response } from "express";
import { Types } from "mongoose";
import { Appointments } from "../models/appointments.model";

export class ProfessionalStatsController {

    static async getProfessionalStats(req: Request, res: Response) {
        try {
            const { proId } = req.params;
            if (!Types.ObjectId.isValid(proId)) {
                res.status(400).json({ error: "proId invalide" });
                return;
            }

            const start = req.query.start ? new Date(req.query.start.toString()) : null;
            const end = req.query.end ? new Date(req.query.end.toString()) : null;

            if (!start || !end || isNaN(start.getTime()) || isNaN(end.getTime())) {
                res.status(400).json({ error: "Dates start ou end invalides" });
                return;
            }

            const matchFilter = {
                professional_id: new Types.ObjectId(proId),
                scheduled_time: { $gte: start, $lte: end },
            };

            // KPI globales
            const [kpiData] = await Appointments.aggregate([
                { $match: matchFilter },
                {
                    $group: {
                        _id: null,
                        total: { $sum: 1 },
                        confirmed: { $sum: { $cond: [{ $eq: ["$status", "confirmed"] }, 1, 0] } },
                        completed: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
                        canceled: { $sum: { $cond: [{ $eq: ["$status", "canceled"] }, 1, 0] } },
                        pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
                        totalDuration: { $sum: "$duration_minutes" },
                    },
                },
            ]);

            // Par type de rendez-vous
            const byType = await Appointments.aggregate([
                { $match: matchFilter },
                { $group: { _id: "$type_id", count: { $sum: 1 } } },
                { $sort: { count: -1 } },
            ]);

            // Par heure de la journée
            const byHour = await Appointments.aggregate([
                { $match: matchFilter },
                {
                    $addFields: {
                        hour: { $hour: { date: "$scheduled_time", timezone: "Europe/Brussels" } },
                    },
                },
                { $group: { _id: "$hour", count: { $sum: 1 } } },
                { $sort: { _id: 1 } },
            ]);

            // Par jour
            const byDay = await Appointments.aggregate([
                { $match: matchFilter },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: "$scheduled_time",
                                timezone: "Europe/Brussels",
                            },
                        },
                        count: { $sum: 1 },
                    },
                },
                { $sort: { _id: 1 } },
            ]);

            res.status(200).json({
                kpis: kpiData || {
                    total: 0,
                    confirmed: 0,
                    completed: 0,
                    canceled: 0,
                    pending: 0,
                    totalDuration: 0,
                },
                charts: {
                    byType,
                    byHour,
                    byDay,
                },
            });
            return;
        } catch (error) {
            console.error("[ProfessionalStatsController] Erreur getProfessionalStats:", error);
            res.status(500).json({ error: "Erreur serveur" });
            return;
        }
    }
}
