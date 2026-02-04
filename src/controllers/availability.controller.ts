import { Request, Response } from "express";
import db from "../models";
import { AuthRequest } from "../middlewares/auth.middleware";
import {availabilityCreateSchema , timeSlotSchema}from "../dto/availability.dto"
import mongoose, {Types} from "mongoose";

export class AvailabilityController {

    static async getByProfessional(req: AuthRequest, res: Response) {
        try {
            const professionalId = req.user?._id;

            if (!professionalId) {
                 res.status(403).json({ error: 'Utilisateur non authentifié' });
                return;
            }

            const availability = await db.Availability.findOne({ professional_id: professionalId });

            if (!availability) {
                // Tu peux retourner un objet vide au lieu d'une erreur si tu préfères
                 res.status(200).json({
                    professional_id: professionalId,
                    availability: [],
                    created_at: new Date(),
                    updated_at: new Date()
                });
                return;
            }

             res.status(200).json(availability);
            return;

        } catch (error) {
            console.error('❌ Erreur lors de la récupération des disponibilités :', error);
             res.status(500).json({ error: 'Erreur serveur' });
            return;
        }
    }

    static async addAvailability(req: AuthRequest, res: Response) {
        try {
            await availabilityCreateSchema.validate(req.body, { abortEarly: false });

            const professionalId = req.user?._id;
            if (!professionalId) {
                 res.status(403).json({ error: 'Utilisateur non authentifié' });
                return;
            }

            const incomingSlots = req.body.availability;
            const now = Date.now();

            // Récupère l'enregistrement existant (par professionnel)
            let existing = await db.Availability.findOne({ professional_id: professionalId });

            if (!existing) {
                //  Création directe si aucune donnée existante
                const created = await db.Availability.create({
                    professional_id: professionalId,
                    availability: incomingSlots.filter((slot: any) =>
                        new Date(slot.start_time).getTime() > now &&
                        new Date(slot.end_time).getTime() > now
                    )
                });

                 res.status(201).json({ message: 'Disponibilités créées', data: created });
                return;
            }

            //  Comparaison avec les créneaux existants
            const existingSlots = existing.availability;

            const filteredSlots = incomingSlots.filter((newSlot: any) => {
                const startB = new Date(newSlot.start_time).getTime();
                const endB = new Date(newSlot.end_time).getTime();

                // Ignorer les créneaux dans le passé
                if (startB < now || endB < now) return false;

                // Ignorer les doublons (chevauchements)
                return !existingSlots.some((existingSlot: any) => {
                    const startA = new Date(existingSlot.start_time).getTime();
                    const endA = new Date(existingSlot.end_time).getTime();
                    return startA < endB && startB < endA;
                });
            });

            if (filteredSlots.length === 0) {
                 res.status(200).json({ message: 'Aucune nouvelle disponibilité à ajouter' });
                return;
            }

            //  Ajout des nouvelles disponibilités
            existing.availability.push(...filteredSlots);
            existing.updated_at = new Date();
            await existing.save();

            res.status(201).json({
                message: `${filteredSlots.length} créneau(x) ajouté(s)`,
                data: existing
            });

        } catch (error: any) {
            if (error.name === 'ValidationError') {
                 res.status(400).json({ errors: error.errors });
                 return ;
            }

            console.error('❌ Erreur lors de l’ajout des disponibilités :', error);
            res.status(500).json({ error: 'Erreur serveur' });
        }
    }

    static async getAvailableSlots(req: AuthRequest, res: Response) {
        try {
            // Anti‐cache
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');

            const proId = req.params.id || req.user?._id;
            const { date, duration } = req.query;
            if (!proId) {
                 res.status(400).json({ error: "ID du professionnel requis." });
                return
            }

            const availability = await db.Availability.findOne({ professional_id: proId });
            if (!availability) {
                 res.status(404).json({ error: 'Aucune disponibilité trouvée.' });
                return
            }

            // TypeScript : préciser la forme d'un sous-slot
            type SlotDoc = {
                _id: Types.ObjectId;
                start_time: string;
                end_time: string;
                is_available: boolean;
            };

            // 1) On ne garde que les créneaux unitaires libres
            const rawSlots = (availability.availability as unknown as SlotDoc[])
                .filter(s => s.is_available)
                .map(s => ({
                    id: s._id.toString(),
                    start: new Date(s.start_time),
                    end: new Date(s.end_time),
                }))
                .sort((a, b) => a.start.getTime() - b.start.getTime());

            let slots = rawSlots;

            // 2) On ne filtre que sur la date (jours différents)
            if (date) {
                const target = new Date(date as string).toDateString();
                slots = slots.filter(s => s.start.toDateString() === target);
            }

            // 3) Exclusion des rendez-vous déjà pris
            if (date) {
                const dayStart = new Date(date as string);
                dayStart.setHours(0, 0, 0, 0);
                const dayEnd = new Date(dayStart);
                dayEnd.setHours(23, 59, 59, 999);
                const occupied = await db.Appointments.find({
                    professional_id: proId,
                    status: { $in: ['confirmed','pending'] },
                    scheduled_time: { $gte: dayStart, $lt: dayEnd }
                });
                const occupiedTs = new Set(occupied.map(a => new Date(a.scheduled_time).getTime()));
                slots = slots.filter(s => !occupiedTs.has(s.start.getTime()));
            }

            // 4) Si pas de durée demandée ou duration=slotUnitaire, on retourne brut
            const unitMs = slots.length
                ? slots[0].end.getTime() - slots[0].start.getTime()
                : 30 * 60 * 1000;
            const durationMin = parseInt(duration as string, 10) || (unitMs / 60000);
            if (durationMin <= unitMs / 60000) {
                 res.status(200).json(
                    slots.map(s => ({
                        id: s.id,
                        start_time: s.start.toISOString(),
                        display: s.start.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})
                    }))
                );
                return
            }

            // 5) Regrouper pour les durées > slotUnitaire
            const neededCount = durationMin / (unitMs / 60000);
            const grouped: Array<{ id: string; start_time: string; display: string }> = [];

            for (let i = 0; i <= slots.length - neededCount; i++) {
                let ok = true;
                for (let j = 1; j < neededCount; j++) {
                    if (slots[i + j].start.getTime() - slots[i + j - 1].start.getTime() !== unitMs) {
                        ok = false;
                        break;
                    }
                }
                if (!ok) continue;

                const first = slots[i];
                const end = new Date(first.start.getTime() + durationMin * 60000);
                grouped.push({
                    id: first.id,
                    start_time: first.start.toISOString(),
                    display:
                        `${first.start.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}`
                        + ` – `
                        + `${end.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}`
                });
            }

             res.status(200).json(grouped);
            return

        } catch (err) {
            console.error('Erreur getAvailableSlots:', err);
             res.status(500).json({ error: 'Erreur serveur' });
            return
        }
    }
    // POST - Ajouter un seul créneau (utile pour les doubles RDV)
    static async addSlot(req: AuthRequest, res: Response) {
        console.log('📥 Requête reçue pour addSlot:', req.body);

        try {
            const professionalId = req.user?._id;
            if (!professionalId) {
                 res.status(403).json({ error: 'Utilisateur non authentifié' });
                return
            }

            const { start_time, end_time, is_available } = req.body;

            if (!start_time || !end_time) {
                 res.status(400).json({ error: 'start_time et end_time sont requis.' });
                return
            }

            const now = Date.now();
            const start = new Date(start_time);
            const end = new Date(end_time);

            if (start.getTime() < now || end.getTime() < now) {
                 res.status(400).json({ error: 'Impossible d’ajouter des créneaux dans le passé.' });
                return
            }

            // 🔍 Récupération des rendez-vous à venir
            const appointments = await db.Appointments.find({
                professional_id: professionalId,
                scheduled_time: { $lt: end, $gt: start },
                status: { $ne: 'canceled' }
            });

            // Récupération des types de rendez-vous
            const appointmentTypes = await db.Appointment_Types.find({ professional_id: professionalId });
            const typeMap = new Map<string, boolean>(
                appointmentTypes.map(type => [(type._id as Types.ObjectId).toString(), type.allowMultipleBookings ?? false])
            );

            // Si chevauchement avec des RDV non compatibles → on refuse
            const overlapNotAllowed = appointments.some(app => {
                const typeId = typeof app.type_id === 'string' ? app.type_id : app.type_id?._id?.toString();
                return !typeMap.get(typeId ?? '');
            });

            if (overlapNotAllowed) {
                 res.status(409).json({
                    error: 'Un rendez-vous existant empêche la création de ce créneau (double réservation non autorisée).'
                });
                return
            }

            //  Vérifie si le créneau chevauche une disponibilité existante
            let availability = await db.Availability.findOne({ professional_id: professionalId });
            const overlaps = availability?.availability.some((slot: any) =>
                new Date(slot.start_time) < end && new Date(slot.end_time) > start
            );

            if (overlaps) {
                 res.status(409).json({ error: 'Un créneau existant chevauche celui-ci.' });
                return
            }

            const newSlot = {
                _id: new mongoose.Types.ObjectId(),
                start_time: start,
                end_time: end,
                is_available: is_available ?? true
            };

            //  Création ou mise à jour
            if (!availability) {
                const created = await db.Availability.create({
                    professional_id: professionalId,
                    availability: [newSlot],
                    created_at: new Date(),
                    updated_at: new Date()
                });

                 res.status(201).json({ message: 'Créneau ajouté et disponibilité créée.', data: created });
                return
            }

            availability.availability.push(newSlot);
            availability.updated_at = new Date();
            await availability.save();

             res.status(201).json({ message: 'Créneau ajouté avec succès.', data: newSlot });
            return

        } catch (error) {
            console.error('❌ Erreur ajout créneau simple :', error);
             res.status(500).json({ error: 'Erreur serveur' });
            return
        }
    }




    // PUT - Modifier un créneau existant
    static async updateSlot(req: AuthRequest, res: Response) {
        try {
            const professionalId = req.user?._id;
            const { slotId } = req.params;

            // Validation du créneau avec Yup
            await timeSlotSchema.validate(req.body, { abortEarly: false });

            // Recherche de la disponibilité
            const availability = await db.Availability.findOne({ professional_id: professionalId });
            if (!availability) {
                 res.status(404).json({ error: "Availability not found" });
                return;
            }

            // Recherche du créneau horaire à mettre à jour
            const slotIndex = availability.availability.findIndex((slot) => {
                if (!slot._id) return false;
                return slot._id.toString() === slotId;
            });

            if (slotIndex === -1) {
                 res.status(404).json({ error: "Timeslot not found" });
                return;
            }

            // Mise à jour des données du créneau
            const updatedSlot = availability.availability[slotIndex];
            updatedSlot.start_time = req.body.start_time;
            updatedSlot.end_time = req.body.end_time;
            updatedSlot.is_available = req.body.is_available ?? true;
            availability.updated_at = new Date();

            // Sauvegarde de l'objet Availability
            await availability.save();

            res.status(200).json({ message: "Slot updated", data: updatedSlot });
        } catch (error: any) {
            if (error.name === "ValidationError") {
                 res.status(400).json({ errors: error.errors });
                return;
            }
            console.error("Error updating slot:", error);
            res.status(500).json({ error: "Server error" });
        }
    }

    // DELETE - Supprimer un créneau de dispo
    static async deleteSlot(req: AuthRequest, res: Response) {
        const professionalId = req.user?._id;  // via authMiddleware
        const { slotId } = req.params;

        if (!slotId) {
             res.status(400).json({ error: 'slotId is required' });
            return;
        }

        try {
            const availability = await db.Availability
                .findOneAndUpdate(
                    {
                        professional_id: professionalId,
                        'availability._id': slotId
                    },
                    {
                        $pull: { availability: { _id: slotId } },
                        $set: { updated_at: new Date() }
                    },
                    { new: true }
                )
                .exec();

            if (!availability) {
                 res.status(404).json({ error: 'Slot or professional not found' });
                return;
            }

             res
                .status(200)
                .json({ message: 'Slot deleted', data: availability });
            return;
        } catch (error) {
            console.error('Error deleting slot:', error);
             res.status(500).json({ error: 'Server error' });
            return;
        }
    }
    static async bookSlot(req: AuthRequest, res: Response) {
        // 0️. Validation des paramètres reçus depuis la requête
        const { slotId } = req.params;
        const { professional_id, scheduled_time, duration_minutes } = req.body;

        // Vérifie que tous les champs nécessaires sont présents
        if (!slotId || !professional_id || !scheduled_time || !duration_minutes) {
            res.status(400).json({ error: 'slotId, professional_id, scheduled_time et duration_minutes requis' });
            return;
        }

        // 1️. Sanitisation et validation des valeurs
        const duration = Number(duration_minutes);
        // Vérifie que la durée est un entier positif et pas plus de 24h
        if (!Number.isInteger(duration) || duration <= 0 || duration > 24 * 60) {
            res.status(422).json({ error: 'duration_minutes invalide' });
            return;
        }

        // Conversion et validation de la date de début
        const apptStart = new Date(scheduled_time);
        if (isNaN(apptStart.getTime())) {
            res.status(422).json({ error: 'scheduled_time invalide' });
            return;
        }

        // Calcul de la date de fin en ajoutant la durée
        const apptEnd = new Date(apptStart.getTime() + duration * 60000);

        // 2️. Démarrage d'une transaction MongoDB
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            // 3️. Recherche du créneau disponible correspondant au slotId
            const avail = await db.Availability.findOne({
                professional_id,
                'availability._id': slotId
            }).session(session);

            // Si aucun créneau trouvé → erreur
            if (!avail) {
                await session.abortTransaction();
                res.status(404).json({ error: 'Slot ou disponibilité non trouvé(e)' });
                return;
            }

            // 4️. Identification des sous-créneaux qui chevauchent la réservation demandée
            const slotsToRemove = avail.availability.filter(s =>
                s.start_time < apptEnd && s.end_time > apptStart
            );

            // Si aucun créneau n'est disponible → conflit
            if (slotsToRemove.length === 0) {
                await session.abortTransaction();
                res.status(409).json({ error: 'Le créneau n’est plus disponible' });
                return;
            }

            // 5️. Tri des créneaux à supprimer pour identifier les bornes extrêmes
            slotsToRemove.sort((a, b) => a.start_time.getTime() - b.start_time.getTime());
            const first = slotsToRemove[0]; // premier créneau à supprimer
            const last = slotsToRemove[slotsToRemove.length - 1]; // dernier créneau à supprimer

            // 6️. Récupération des IDs des créneaux à retirer
            const toPullIds = slotsToRemove.map(s => s._id);

            // 7. Préparation des nouveaux créneaux restants après réservation
            const segmentsToPush: Array<{
                _id: mongoose.Types.ObjectId;
                start_time: Date;
                end_time: Date;
                is_available: boolean;
            }> = [];

            // Segment avant le RDV
            if (first.start_time < apptStart) {
                segmentsToPush.push({
                    _id: new mongoose.Types.ObjectId(),
                    start_time: first.start_time,
                    end_time: apptStart,
                    is_available: true
                });
            }

            // Segment après le RDV
            if (apptEnd < last.end_time) {
                segmentsToPush.push({
                    _id: new mongoose.Types.ObjectId(),
                    start_time: apptEnd,
                    end_time: last.end_time,
                    is_available: true
                });
            }

            // 8️. Suppression (PULL) des créneaux utilisés
            await db.Availability.updateOne(
                { professional_id, 'availability._id': slotId },
                { $pull: { availability: { _id: { $in: toPullIds } } } },
                { session }
            );

            // 9️. Ajout (PUSH) des créneaux restants si besoin
            if (segmentsToPush.length) {
                await db.Availability.updateOne(
                    { professional_id },
                    { $push: { availability: { $each: segmentsToPush } } },
                    { session }
                );
            }

            // 10. Mise à jour du timestamp
            await db.Availability.updateOne(
                { professional_id },
                { $set: { updated_at: new Date() } },
                { session }
            );

            // 11. Validation (commit) de la transaction
            await session.commitTransaction();

            // 12. Récupération et envoi des données mises à jour
            const updated = await db.Availability.findOne({ professional_id }).lean();
            res.status(200).json({
                message: 'Rendez-vous réservé et disponibilités ajustées',
                data: updated
            });
            return;
        } catch (err) {
            //  En cas d'erreur, rollback
            await session.abortTransaction();
            console.error('Erreur bookSlot :', err);
            res.status(500).json({ error: 'Erreur serveur' });
            return;
        } finally {
            //  Fermeture de la session MongoDB
            session.endSession();
        }
    }


    static async bookSlotClient(req: AuthRequest, res: Response) {
        const { slotId } = req.params;
        const { professional_id, scheduled_time, duration_minutes } = req.body;

        // 0. Validation des paramètres
        if (!slotId || !professional_id || !scheduled_time || !duration_minutes) {
            res.status(400).json({
                error: 'slotId, professional_id, scheduled_time et duration_minutes requis'
            });
            return;
        }

        // 1. Sanitisation
        const duration = Number(duration_minutes);
        if (!Number.isInteger(duration) || duration <= 0 || duration > 24 * 60) {
            res.status(422).json({ error: 'duration_minutes invalide' });
            return;
        }
        const apptStart = new Date(scheduled_time);
        if (isNaN(apptStart.getTime())) {
            res.status(422).json({ error: 'scheduled_time invalide' });
            return;
        }
        const apptEnd = new Date(apptStart.getTime() + duration * 60000);

        // 2. Transaction MongoDB
        const session = await mongoose.startSession();
        session.startTransaction();
        try {
            // 3. Récupération de la disponibilité
            const avail = await db.Availability.findOne({
                professional_id,
                'availability._id': slotId
            }).session(session);

            if (!avail) {
                await session.abortTransaction();
                res.status(404).json({ error: 'Slot ou disponibilité non trouvé(e)' });
                return;
            }

            // 4. Sélection des sous-créneaux à retirer
            const slotsToRemove = avail.availability.filter((s: any) => {
                const start = new Date(s.start_time).getTime();
                const end = new Date(s.end_time).getTime();
                return start < apptEnd.getTime() && end > apptStart.getTime();
            });
            if (slotsToRemove.length === 0) {
                await session.abortTransaction();
                res.status(409).json({ error: 'Le créneau n’est plus disponible' });
                return;
            }

            // 5. Tri chronologique des slots à retirer
            slotsToRemove.sort((a: any, b: any) =>
                new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
            );
            const first = slotsToRemove[0];
            const last = slotsToRemove[slotsToRemove.length - 1];

            // 6. IDs des créneaux à retirer
            const toPullIds = slotsToRemove.map((s: any) => String(s._id));

            // 7. Reconstruction des segments restants (avant/après)
            const segmentsToPush: Array<any> = [];
            if (new Date(first.start_time) < apptStart) {
                segmentsToPush.push({
                    _id: new mongoose.Types.ObjectId(),
                    start_time: new Date(first.start_time),
                    end_time: apptStart,
                    is_available: true
                });
            }
            if (apptEnd < new Date(last.end_time)) {
                segmentsToPush.push({
                    _id: new mongoose.Types.ObjectId(),
                    start_time: apptEnd,
                    end_time: new Date(last.end_time),
                    is_available: true
                });
            }

            // 8. Reconstruction de l’array via DocumentArray.splice pour conserver le type
            const newSlots = avail.availability
                .filter((s: any) => !toPullIds.includes(String(s._id)))
                .concat(segmentsToPush)
                .sort((a: any, b: any) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
// Remplacer tout le contenu de availability DocumentArray
            avail.availability.splice(0, avail.availability.length, ...newSlots);
// Marquer le champ comme modifié
            avail.markModified('availability');
            avail.updated_at = new Date();

// 9. Sauvegarde atomique dans la session
            await avail.save({ session });({ session });({ session });

            // 9. Commit de la transaction
            await session.commitTransaction();

            // 10. Réponse
            res.status(200).json({
                message: 'Disponibilités mises à jour avec succès',
                data: avail
            });
            return;
        } catch (err) {
            await session.abortTransaction();
            console.error('Erreur bookSlot :', err);
            res.status(500).json({ error: 'Erreur serveur' });
            return;
        } finally {
            session.endSession();
        }
    }
    static async getSlotById(req: AuthRequest, res: Response) {
        try {
            const professionalId = req.user!._id;
            const slotId = req.params.id;

            const availability = await db.Availability.findOne({ professional_id: professionalId });
            if (!availability) {
                 res.status(404).json({ error: 'Aucune disponibilité trouvée.' });
                return
            }

            const slot = availability.availability.find((s: any) => s._id.toString() === slotId);
            if (!slot) {
                 res.status(404).json({ error: 'Créneau non trouvé.' });
                return
            }

            res.status(200).json(slot);
        } catch (err) {
            console.error('Erreur récupération slot :', err);
            res.status(500).json({ error: 'Erreur serveur.' });
        }
    }
}
