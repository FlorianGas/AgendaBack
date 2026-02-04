import { Request, Response } from "express";
import { AuthRequest } from "../middlewares/auth.middleware";
import * as Yup from "yup";
import db from "../models";
import mongoose from "mongoose";
import {appointment_typeSchema} from "../dto/appointment_type.dto";


export class AppointmentTypeController {
    static async getTypeById(req: Request, res: Response) {
        const { typeId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(typeId)) {
             res.status(400).json({ error: "ID de prestation invalide." });
            return
        }

        try {
            const type = await db.Appointment_Types.findById(typeId);

            if (!type) {
                 res.status(404).json({ error: "Prestation non trouvée." });
                return
            }

            res.status(200).json(type);
        } catch (error) {
            console.error("Erreur lors de la récupération de la prestation :", error);
            res.status(500).json({ error: "Erreur serveur." });
        }
    }
    //GET tous les types du professionnel connecté
    static async getMyTypes(req: AuthRequest, res: Response) {
        try {
            const professionalId = req.user?._id;

            if (!professionalId) {
                 res.status(403).json({ error: "Accès interdit : utilisateur non authentifié." });
                return;
            }

            const types = await db.Appointment_Types.find({ professional_id: professionalId });

            res.status(200).json({ data: types });
        } catch (error) {
            console.error("❌ Erreur lors de la récupération des prestations :", error);
            res.status(500).json({ error: "Erreur serveur lors de la récupération des prestations." });
        }
    }

    static async getTypesByProId(req: Request, res: Response) {
        try {
            const professionalId = req.params.professionalId;

            if (!professionalId) {
                 res.status(400).json({ error: "ID de professionnel requis." });
                return;
            }

            const types = await db.Appointment_Types.find({ professional_id: professionalId });

            if (!types.length) {
                 res.status(404).json({ error: "Aucune prestation trouvée pour ce professionnel." });
                return;
            }

             res.status(200).json(types);
            return;
        } catch (error) {
            console.error("❌ Erreur lors de la récupération des prestations :", error);
             res.status(500).json({ error: "Erreur serveur lors de la récupération des prestations." });
            return
        }
    }

    //  GET pour voir les types publics d’un pro spécifique (client-side)
    static async getTypesByProfessional(req: Request, res: Response) {
        const { professionalId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(professionalId)) {
             res.status(400).json({ error: "ID invalide" });
            return;
        }

        try {
            const types = await db.Appointment_Types.find({ professional_id: professionalId });
            res.status(200).json(types);
        } catch (error) {
            res.status(500).json({ error: "Erreur serveur" });
        }
    }

    // CREATE
    static async createType(req: AuthRequest, res: Response) {
        try {
            console.log('📨 Données reçues  :', req.body);
            await appointment_typeSchema.validate(req.body, { abortEarly: false });

            const professional_id = req.user?._id;
            const { name, description, default_duration,color,allowMultipleBookings , price } = req.body;

            const newType = await db.Appointment_Types.create({
                professional_id,
                name,
                description,
                default_duration,
                allowMultipleBookings,
                color,
                price,
                created_at: new Date(),
                updated_at: new Date()
            });

            res.status(201).json(newType);
        } catch (error: any) {
            console.error("Données recues :", req.body);
            if (error.name === "ValidationError") {
                console.error("Erreur de validation :", error.errors);
                 res.status(400).json({ errors: error.errors });
                return;
            }
            res.status(500).json({ error: "Erreur serveur" });
        }
    }

    //  UPDATE
    static async updateType(req: AuthRequest, res: Response) {
        const { typeId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(typeId)) {
             res.status(400).json({ error: "ID de type invalide" });
            return;
        }

        try {
            const existingType = await db.Appointment_Types.findById(typeId);
            if (!existingType) {
                 res.status(404).json({ error: "Type non trouvé" });
                return;
            }

            if (existingType.professional_id.toString() !== req.user?._id.toString()) {
                 res.status(403).json({ error: "Non autorisé" });
                return;
            }

            await appointment_typeSchema.validate(req.body, { abortEarly: false });
            const { allowMultipleBookings =false } = req.body;
            const updated = await db.Appointment_Types.findByIdAndUpdate(
                typeId,
                { ...req.body,allowMultipleBookings, updated_at: new Date() },
                { new: true }
            );

            res.status(200).json(updated);
        } catch (error: any) {
            if (error.name === "ValidationError") {
                 res.status(400).json({ errors: error.errors });
                return;
            }
            res.status(500).json({ error: "Erreur serveur" });
        }
    }

    //DELETE
    static async deleteType(req: AuthRequest, res: Response) {
        const { typeId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(typeId)) {
             res.status(400).json({ error: "ID invalide" });
            return;
        }

        try {
            const existingType = await db.Appointment_Types.findById(typeId);
            if (!existingType) {
                 res.status(404).json({ error: "Type non trouvé" });
                return;
            }

            if (existingType.professional_id.toString() !== req.user?._id.toString()) {
                 res.status(403).json({ error: "Non autorisé" });
                return;
            }

            await db.Appointment_Types.findByIdAndDelete(typeId);
            res.status(200).json({ message: "Type supprimé avec succès" });
        } catch (error) {
            res.status(500).json({ error: "Erreur serveur" });
        }
    }
}
