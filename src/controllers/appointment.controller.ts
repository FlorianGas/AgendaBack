import {Request , Response} from "express";
import db from "../models";
import {AuthRequest} from "../middlewares/auth.middleware";
import * as mongoose from "mongoose";
import {appointmentSchemaClient , appointmentSchemaPro} from "../dto/appointment.dto";
import * as yup from "yup";
import {Types} from "mongoose";
import {NotificationService} from "../services/notification.service";
import {IClient} from "../models/client.model";
import {IUser} from "../models/user.model";




export class AppointmentController {

    static async getAppointments(req: Request, res: Response) {
        try {
            const appointments = await db.Appointments.find()
                .populate("client_id")
                .populate("professional_id")
                .populate("type_id")
                .sort({ scheduled_time: 1 });

            res.status(200).json(appointments);
        } catch (error: any) {
            console.error("Erreur récupération rendez-vous :", error.message);
            res.status(500).json({ error: "Erreur serveur." });
        }
    }

    static async getMyAppointment(req: AuthRequest, res: Response) {
        try {
            const userId = req.user?._id;
            if (!userId) {
                 res.status(403).json({error: "Client non authentifié"});
                return
            }

            const client = await db.Clients.findOne({ user_id: userId });
            if (!client) {
                 res.status(404).json({error: "Client introuvable"});
                return
            }

            const appointments = await db.Appointments.find({ client_id: client._id })
                .populate("client_id")
                .populate("professional_id")
                .populate("type_id")
                .sort({ scheduled_time: 1 });

            if (appointments.length === 0){
                res.status(404).json({ error: "Aucun rendez-vous trouvé" });
                return ;
            }


            res.status(200).json(appointments);
        } catch (error) {
            console.error("Erreur récupération rendez-vous client :", error);
            res.status(500).json({ error: "Erreur serveur." });
        }
    }

    static async getAppointmentById(req: AuthRequest, res: Response) {
        try {
            const id = req.params.id;

            if (!Types.ObjectId.isValid(id)) {
                 res.status(400).json({ error: "ID de rendez-vous invalide." });
                return
            }

            const appointment = await db.Appointments
                .findById(id)
                .populate({
                    path: 'client_id',
                    populate: { path: 'user_id' }
                })
                .populate({
                    path: 'professional_id',
                    populate: { path: 'user_id' }
                })
                .populate('type_id')


            if (!appointment) {
                 res.status(404).json({ error: "Rendez-vous introuvable." });
                return
            }

            const userId = req.user!._id.toString();

            const isClient = req.user!.role === 'client';
            const isPro = req.user!.role === 'professional';

            const clientId = appointment.client_id?._id?.toString();
            const professionalId = appointment.professional_id?._id?.toString();

            // Vérification d’accès uniquement si l’objet est bien peuplé
            if (
                (isClient && clientId && clientId !== userId) ||
                (isPro && professionalId && professionalId !== userId)
            ) {
                 res.status(403).json({ error: "Accès refusé." });
                return
            }

             res.status(200).json(appointment);
            return
        } catch (err) {
            console.error("Erreur getAppointmentById :", err);
             res.status(500).json({ error: "Erreur serveur" });
            return
        }
    }


    static async getMyAppointmentPro(req: AuthRequest, res: Response) {
        try {
            const userId = req.user?._id;
            const userRole = req.user?.role;

            if (!userId) {
                 res.status(401).json({ error: "Utilisateur non authentifié." });
                return;
            }

            if (userRole !== "professional") {
                 res.status(403).json({ error: "Accès réservé aux professionnels." });
                return;
            }

            // Trouver le professionnel lié à l'utilisateur
            const professional = await db.Professionals.findOne({ user_id: userId });

            if (!professional) {
                 res.status(404).json({ error: "Aucun professionnel lié à cet utilisateur." });
                return;
            }

            // Récupérer les rendez-vous du professionnel
            const appointments = await db.Appointments.find({ professional_id: professional._id })
                .populate({
                    path: 'client_id',
                    populate: {
                        path: 'user_id',
                        select: 'first_name last_name email'
                    }
                })
                .populate({
                    path: 'professional_id',
                    populate: {
                        path: 'user_id',
                        select: 'first_name last_name email'
                    }
                })
                .populate('type_id')
                .sort({ scheduled_time: 1 });

             res.status(200).json(appointments);
            return;

        } catch (error) {
            console.error("Erreur récupération rendez-vous pro :", error);
             res.status(500).json({ error: "Erreur serveur." });
            return;
        }
    }


    static async getAppointmentsByClient(req: Request, res: Response) {
        const { clientId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(clientId)) {
             res.status(400).json({ error: "ID client invalide." });
            return;
        }

        try {
            const appointments = await db.Appointments.find({ client_id: clientId })
                .populate("type_id")
                .sort({ scheduled_time: 1 });

            res.status(200).json(appointments);
        } catch (error) {
            console.error("Erreur récupération client :", error);
            res.status(500).json({ error: "Erreur serveur." });
        }
    }
    static async createAppointment(req: AuthRequest, res: Response) {
        try {
            const role = req.user!.role;
            const userId = req.user!._id;

            let clientRecord = null;

            // Si client → chercher son ID
            if (role === "client") {
                clientRecord = await db.Clients.findOne({ user_id: userId }).populate('user_id');
                if (!clientRecord) {
                     res.status(404).json({ error: "Client non trouvé" });
                    return
                }
                req.body.client_id = clientRecord._id;
            } else {
                // Si pro → vérifier le client fourni
                const clientExists = await db.Clients.exists({ _id: req.body.client_id });
                if (!clientExists) {
                     res.status(400).json({ error: "Client introuvable" });
                    return
                }
                clientRecord = await db.Clients.findById(req.body.client_id).populate('user_id');
            }

            //  Résolution du professionnel
            let proRecord = await db.Professionals.findById(req.body.professional_id).populate('user_id');
            if (!proRecord) {
                proRecord = await db.Professionals.findOne({ user_id: req.body.professional_id }).populate('user_id');
                if (!proRecord) {
                     res.status(400).json({ error: "Professionnel introuvable" });
                    return
                }
            }
            req.body.professional_id = proRecord._id;

            //  Validation
            const schema = role === "client" ? appointmentSchemaClient : appointmentSchemaPro;
            await schema.validate(req.body, { abortEarly: false });

            const { client_id, professional_id, type_id, scheduled_time, duration_minutes } = req.body;

            const start = new Date(scheduled_time);
            const end = new Date(start.getTime() + duration_minutes * 60000);

            const appointmentType = await db.Appointment_Types.findById(type_id);
            if (!appointmentType) {
                 res.status(400).json({ error: "Type de rendez-vous invalide." });
                return
            }

            // Création du rendez-vous
            const newAppointment = await db.Appointments.create({
                client_id,
                professional_id,
                type_id,
                scheduled_time,
                duration_minutes,
                status: "confirmed",
                created_at: new Date(),
                updated_at: new Date(),
            });
            if (!clientRecord) {
                res.status(404).json({ error: "Client non trouvé" });
                return;
            }

            //Cast explicite de user_id en objet utilisateur
            const user = clientRecord.user_id as {
                _id: Types.ObjectId;
                googleTokens?: any;
                name?: string;
            };

            const userHasGoogleSync = !!user.googleTokens;

            if (userHasGoogleSync) {
                try {
                    const userGoogleTokens = user.googleTokens;
                    // ... reste du code Google Calendar
                } catch (googleErr) {
                    console.error("Erreur Google Calendar:", googleErr);
                }
            }

            //  Création automatique de créneaux si double réservation autorisée
            if (appointmentType.allowMultipleBookings) {
                console.log('🔁 Création des créneaux de 30 min activée');

                const slots = [];
                let cursor = new Date(start);
                const slotDuration = 30;

                while (cursor.getTime() < end.getTime()) {
                    const slotEnd = new Date(cursor.getTime() + slotDuration * 60000);
                    if (slotEnd > end) break;

                    slots.push({
                        _id: new mongoose.Types.ObjectId(),
                        start_time: new Date(cursor),
                        end_time: slotEnd,
                        is_available: true
                    });

                    cursor = slotEnd;
                }

                let availability = await db.Availability.findOne({ professional_id });

                if (!availability) {
                    availability = await db.Availability.create({
                        professional_id,
                        availability: slots,
                        created_at: new Date(),
                        updated_at: new Date()
                    });
                } else {
                    availability.availability.push(...slots);
                    availability.updated_at = new Date();
                    await availability.save();
                }
            }

            //  Notifications
            const dateStr = new Date(newAppointment.scheduled_time).toLocaleString("fr-FR");
            const message = `Votre rendez-vous du ${dateStr} a été créé.`;

            await Promise.all([
                NotificationService.notify({
                    userId: clientRecord!.user_id._id as Types.ObjectId,
                    message,
                    type: "created"
                }),
                NotificationService.notify({
                    userId: proRecord.user_id._id as Types.ObjectId,
                    message,
                    type: "created"
                })
            ]);

             res.status(201).json({
                message: "Rendez-vous créé avec succès",
                data: newAppointment
            });
            return

        } catch (err: any) {
            if (err instanceof yup.ValidationError) {
                 res.status(400).json({ errors: err.errors });
                return;
            }
            console.error("❌ Erreur création RDV :", err);
             res.status(500).json({ error: "Erreur serveur" });
            return
        }
    }



    static async updateAppointment(req: AuthRequest, res: Response): Promise<void> {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.status(400).json({ error: "ID de rendez-vous invalide." });
            return;
        }

        try {
            // 1. Validation du corps de la requête
            await appointmentSchemaClient.validate(req.body, { abortEarly: false });

            // 2. Recherche du rendez-vous existant
            const existingAppointment = await db.Appointments.findById(id);
            if (!existingAppointment) {
                res.status(404).json({ error: "Rendez-vous introuvable." });
                return;
            }

            // 3. Récupération de l'utilisateur connecté
            const connectedUserId = req.user?._id;
            if (!connectedUserId) {
                res.status(401).json({ error: "Utilisateur non authentifié." });
                return;
            }

            // 4. Vérification du rôle (client ou pro)
            const professional = await db.Professionals.findOne({ user_id: connectedUserId });

            // 5. Blocage pour les clients à moins de 24h
            const diffHours = (new Date(existingAppointment.scheduled_time).getTime() - Date.now()) / (1000 * 60 * 60);
            if (!professional && diffHours < 24) {
                res.status(400).json({ error: "Impossible de modifier un rendez-vous à moins de 24h." });
                return;
            }

            // 6. Mise à jour
            const updateData = {
                scheduled_time: new Date(req.body.scheduled_time),
                duration_minutes: req.body.duration_minutes,
                status: req.body.status,
                type_id: req.body.type_id,
                client_id: req.body.client_id,
                professional_id: professional?._id ?? existingAppointment.professional_id,
                updated_at: new Date(),
            };

            const updatedAppointment = await db.Appointments.findByIdAndUpdate(id, updateData, { new: true });
            if (!updatedAppointment) {
                res.status(404).json({ error: "Échec de la mise à jour." });
                return;
            }

            // 7. Récupération des utilisateurs pour notification
            const [clientRecord, proRecord] = await Promise.all([
                db.Clients.findById(updatedAppointment.client_id).populate("user_id"),
                db.Professionals.findById(updatedAppointment.professional_id).populate("user_id"),
            ]);

            const clientUserId = clientRecord?.user_id?._id?.toString();
            const professionalUserId = proRecord?.user_id?._id?.toString();

            if (!clientUserId || !professionalUserId) {
                res.status(404).json({ error: "Impossible d’envoyer la notification : utilisateur introuvable." });
                return;
            }

            // 8. Notification
            const dateStr = new Date(updatedAppointment.scheduled_time).toLocaleString("fr-FR", {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                hour: '2-digit', minute: '2-digit'
            });

            const notifMsg = `Votre rendez-vous a été modifié pour le ${dateStr}. Son statut est : ${updatedAppointment.status}`;

            await NotificationService.notify({
                userId: clientUserId,
                professionalId: professionalUserId,
                message: notifMsg,
                type: "updated",
            });

            // 9. Réponse finale
            res.status(200).json({
                message: "Rendez-vous mis à jour",
                appointment: updatedAppointment,
            });

        } catch (error) {
            if (error instanceof yup.ValidationError) {
                res.status(400).json({
                    error: "Validation échouée",
                    fields: error.inner.map(err => ({
                        path: err.path,
                        message: err.message,
                    })),
                });
                return;
            }

            console.error("❌ Erreur updateAppointment :", error);
            res.status(500).json({ error: "Erreur serveur." });
        }
    }


    static async cancelAppointment(req: AuthRequest, res: Response) {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
             res.status(400).json({ error: 'ID de rendez-vous invalide.' });
            return;
        }

        try {
            const appointment = await db.Appointments.findById(id)
                .populate({ path: 'client_id', populate: { path: 'user_id' } })
                .populate({ path: 'professional_id', populate: { path: 'user_id' } });

            if (!appointment) {
                 res.status(404).json({ error: 'Rendez-vous introuvable.' });
                return;
            }

            if (!req.user) {
                 res.status(401).json({ error: "Utilisateur non authentifié." });
                return;
            }

            // Sécurisation des données liées
            const client     = appointment.client_id as any;
            const professional = appointment.professional_id as any;

            const clientUser       = client?.user_id;
            const professionalUser = professional?.user_id;

            if (!clientUser || !professionalUser) {
                 res.status(400).json({ error: 'Rendez-vous corrompu : utilisateur manquant.' });
                return;
            }

            const currentUserId = req.user._id.toString();
            const clientUserId  = clientUser._id.toString();
            const proUserId     = professionalUser._id.toString();
            const proId         = professional._id.toString(); // pour la notif

            // Vérifie si l'utilisateur est bien soit le client soit le pro
            if (currentUserId !== clientUserId && currentUserId !== proUserId) {
                 res.status(403).json({ error: "Vous n'avez pas l'autorisation d'annuler ce rendez-vous." });
                return ;
            }

            // Annulation du rendez-vous
            appointment.status     = 'canceled';
            appointment.updated_at = new Date();
            await appointment.save();

            // Notification (envoyée au client)
            const message = `Votre rendez-vous du ${new Date(appointment.scheduled_time).toLocaleString()} a été annulé.`;

            await NotificationService.notify({
                userId: clientUser._id,
                professionalId: proId,
                message,
                type: "canceled"
            });

             res.status(200).json({
                message: 'Rendez-vous annulé avec succès.',
                appointment
            });
             return ;
        } catch (error) {
            console.error('❌ Erreur annulation rendez-vous :', error);
             res.status(500).json({ error: 'Erreur serveur.' });
            return;
        }
    }

    static async deleteAppointment(req: AuthRequest, res: Response) {
        const { id } = req.params;
        console.log('[deleteAppointment] reçu, params.id =', id);

        if (!mongoose.Types.ObjectId.isValid(id)) {
            console.log('[deleteAppointment] ID invalide');
            res.status(400).json({ error: 'ID de rendez-vous invalide.' });
            return;
        }

        try {
            console.log('[deleteAppointment] avant récupération');
            const appointment = await db.Appointments.findById(id);

            if (!appointment) {
                console.log('[deleteAppointment] introuvable');
                res.status(404).json({ error: 'Rendez-vous introuvable.' });
                return;
            }

            const { professional_id, scheduled_time, duration_minutes } = appointment;

            if (!duration_minutes) {
                console.log('[deleteAppointment] Durée absente');
                res.status(400).json({ error: 'La durée du rendez-vous est manquante.' });
                return;
            }

            const start = new Date(scheduled_time);
            const end = new Date(start);
            end.setMinutes(end.getMinutes() + duration_minutes);

            // Supprimer le rendez-vous
            console.log('[deleteAppointment] suppression en cours');
            await appointment.deleteOne();

            // Rechercher ou créer l'objet de disponibilité
            let availability = await db.Availability.findOne({ professional_id });

            if (!availability) {
                console.log('[deleteAppointment] Aucune disponibilité trouvée, création...');
                availability = await db.Availability.create({
                    professional_id,
                    availability: [{
                        start_time: start,
                        end_time: end,
                        is_available: true
                    }]
                });
            } else {
                console.log('[deleteAppointment] Ajout du créneau à l’existant');
                availability.availability.push({
                    start_time: start,
                    end_time: end,
                    is_available: true
                });
                await availability.save();
            }

            console.log('[deleteAppointment] terminé');
            res.status(200).json({ message: 'Rendez-vous supprimé et disponibilité recréée.' });
            return;

        } catch (error) {
            console.error('[deleteAppointment] ERREUR serveur :', error);
            res.status(500).json({ error: 'Erreur serveur.' });
            return;
        }
    }
    static async getAppointmentsInRange(req: AuthRequest, res: Response) {
        try {
            const { start, end } = req.query;
            const user = req.user;

            if (!start || !end) {
                 res.status(400).json({ error: "Les paramètres 'start' et 'end' sont requis." });
                return;
            }

            const startDate = new Date(start as string);
            const endDate = new Date(end as string);

            if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
                 res.status(400).json({ error: "Les paramètres de date sont invalides." });
                return;
            }

            if (startDate > endDate) {
                 res.status(400).json({ error: "La date de début ne peut pas être après la date de fin." });
                return;
            }

            const professional = await db.Professionals.findOne({ user_id: user?._id });
            if (!professional) {
                 res.status(404).json({ error: "Professionnel introuvable." });
                return;
            }

            const appointments = await db.Appointments.find({
                professional_id: professional._id,
                scheduled_time: { $gte: startDate, $lte: endDate },
                status: { $ne: 'canceled' }
            }).select('scheduled_time duration_minutes');

             res.status(200).json(appointments);
            return;
        } catch (error) {
            console.error("❌ Erreur getAppointmentsInRange :", error);
             res.status(500).json({ error: "Erreur serveur lors de la récupération des rendez-vous." });
            return;
        }
    }


}
