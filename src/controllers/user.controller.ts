import { Request, Response } from "express";
import db from "../models";
import { IUser } from "../models/user.model";
import { AuthRequest } from "../middlewares/auth.middleware";
import * as Yup from "yup";
import argon2 from "argon2";
import {userSchema, updateUserSchema, professionalSchema, clientSchema} from "../dto/user.dto";
import {Professionals} from "../models/professional.model";
import {Types} from "mongoose";


export class UserController {
    // GET
    static async getUser(req: AuthRequest, res: Response) {
        try {
            const userId = req.user?._id;
            if (!userId) {
                 res.status(403).json({ error: "User not authenticated" });
                return;
            }

            const user = await db.Users.findById(userId);
            if (!user) {
                 res.status(404).json({ error: "User not found" });
                return;
            }

            const userProfile = user.role === "professional"
                ? await db.Professionals.findOne({ user_id: userId })
                : await db.Clients.findOne({ user_id: userId });

            if (!userProfile) {
                 res.status(404).json({ error: "User profile not found" });
                return;
            }

             res.status(200).json({
                _id: user._id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                role: user.role,
                phone_number: user.phone_number,
                address: user.address,
                created_at: user.created_at,
                updated_at: user.updated_at,
            });
        } catch (error) {
            console.error("Error while fetching user:", error);
             res.status(500).json({ error: "Server Error" });
            return;
        }
    }
    static async getByUserId(req: Request, res: Response) {
        try {
            const userId = req.params.userId;
            const pro = await Professionals.findOne({ user_id: userId }).populate('user_id');
            if (!pro) {
                 res.status(404).json({error: 'Professionnel non trouvé'});
                return;
            }
            res.status(200).json(pro);
        } catch (err) {
            res.status(500).json({ error: 'Erreur serveur' });
        }
    }

    static async getUserById(req: Request, res: Response): Promise<void> {
        try {
            const userId = req.params.id;
            if (!userId) {
                 res.status(400).json({ error: "User ID is required" });
                return;
            }

            const user = await db.Users.findById(userId);
            if (!user) {
                 res.status(404).json({ error: "User not found" });
                return;
            }

            const userProfile = user.role === "professional"
                ? await db.Professionals.findOne({ user_id: userId })
                : await db.Clients.findOne({ user_id: userId });

            if (!userProfile) {
                 res.status(404).json({ error: "User profile not found" });
                return;
            }

            res.status(200).json({
                user: {
                    _id: user._id,
                    first_name: user.first_name,
                    last_name: user.last_name,
                    email: user.email,
                    role: user.role,
                    phone_number: user.phone_number,
                    address: user.address,
                    created_at: user.created_at,
                    updated_at: user.updated_at,
                    profile: userProfile
                }
            });
        } catch (error) {
            console.error("Error while fetching user by ID:", error);
            res.status(500).json({ error: "Server Error" });
        }
    }

    static async getProfessionals(req: Request, res: Response) {
        try {
            // 🔍 Récupère tous les utilisateurs avec le rôle "professional"
            const users = await db.Users.find({ role: 'professional' }).select('-password');

            if (!users || users.length === 0) {
                 res.status(404).json({ error: "Aucun professionnel trouvé." });
                return;
            }

            // 🔗 Pour chaque utilisateur, récupère son profil (depuis Professionals)
            const professionals = await Promise.all(
                users.map(async (user) => {
                    const profile = await db.Professionals.findOne({ user_id: user._id });
                    return {
                        _id: user._id,
                        first_name: user.first_name,
                        last_name: user.last_name,
                        email: user.email,
                        phone_number: user.phone_number,
                        role: user.role,
                        address: user.address,
                        created_at: user.created_at,
                        updated_at: user.updated_at,
                        profile: profile || null
                    };
                })
            );

            // ✅ Réponse OK
             res.status(200).json(professionals);
            return;
        } catch (err) {
            console.error("❌ Erreur getProfessionals :", err);
             res.status(500).json({ error: "Erreur serveur." });
            return
        }
    }
    static async getProfessionalById(req: Request, res: Response) {
        const { professionalId } = req.params;

        try {
            const user = await db.Users.findOne({ _id: professionalId, role: 'professional' })
                .select('-password');

            if (!user) {
                 res.status(404).json({ error: "Professionnel non trouvé." });
                return
            }

            // 🔗 Récupère le profil du professionnel
            const profile = await db.Professionals.findOne({ user_id: user._id });

            // 📦 Construction de l'objet de réponse
            const professional = {
                _id: user._id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                phone_number: user.phone_number,
                role: user.role,
                address: user.address,
                created_at: user.created_at,
                updated_at: user.updated_at,
                profile: profile || null
            };

             res.status(200).json(professional);
            return
        } catch (err) {
            console.error("❌ Erreur getProfessionalById :", err);
             res.status(500).json({ error: "Erreur serveur." });
            return
        }
    }
    static async getClientById(req: Request, res: Response) {
        const { id } = req.params;
        try{
            const user = await db.Users.findOne({ _id: id, role: 'client' }).select('-password');
            if (!user) {
                 res.status(404).json({ error: "Client non trouvé." });
                return;
            }
            const profile = await db.Professionals.findOne({ user_id: user._id });
            const client = {
                _id: user._id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                phone_number: user.phone_number,
                address: user.address,
                created_at: user.created_at,
                updated_at: user.updated_at,
                profile: profile || null
            }
            res.status(200).json(client);
            return
        } catch (err) {
            console.error("❌ Erreur getProfessionalById :", err);
            res.status(500).json({ error: "Erreur serveur." });
            return
        }
    }

    static async getClients(req: Request, res: Response) {
        try {
            // On récupère tous les documents clients et on peuple les infos de l'utilisateur lié
            const clients = await db.Clients.find()
                .populate("user_id", "first_name last_name email phone_number created_at updated_at")
                .lean(); // lean pour un meilleur perf si on ne modifie pas le doc Mongoose

            res.status(200).json(clients);
        } catch (err) {
            console.error("❌ Erreur getClients :", err);
            res.status(500).json({ error: "Erreur serveur" });
        }
    }





    // CREATE
    static async createUser(req: Request, res: Response) {
        try {
            // Validation générale du user
            await userSchema.validate(req.body, { abortEarly: false });

            const {
                first_name,
                last_name,
                email,
                password,
                phone_number,
                role,
                address,
                business_name,
                specialization,
                tax_number
            } = req.body;

            // Validation spécifique si c'est un professionnel
            if (role === "professional") {
                await professionalSchema.validate(
                    { business_name, specialization, tax_number },
                    { abortEarly: false }
                );
            }

            // Vérification email déjà utilisé
            const existingUser = await db.Users.findOne({ email });
            if (existingUser) {
                 res.status(400).json({ error: "Email déjà utilisé" });
                return
            }

            // Hachage du mot de passe
            const hashedPassword = await argon2.hash(password);

            // Création du document User
            const newUser = await db.Users.create({
                first_name,
                last_name,
                email,
                password: hashedPassword,
                phone_number,
                role,
                address
            });

            // Création du document spécifique selon le rôle
            if (role === "client") {
                await db.Clients.create({ user_id: newUser._id });
            } else if (role === "professional") {
                await db.Professionals.create({
                    user_id: newUser._id,
                    business_name,
                    specialization,
                    tax_number,
                    phone_number
                });
            }

            // Réponse simplifiée
            res.status(201).json({
                message: "Utilisateur créé avec succès",
                user: {
                    _id: newUser._id,
                    first_name: newUser.first_name,
                    last_name: newUser.last_name,
                    email: newUser.email,
                    role: newUser.role,
                    phone_number: newUser.phone_number,
                    address: newUser.address,
                    created_at: newUser.created_at,
                    updated_at: newUser.updated_at
                }
            });
        } catch (error: any) {
            if (error.name === "ValidationError" || error instanceof Yup.ValidationError) {
                 res.status(400).json({ errors: error.errors });
                return
            }

            console.error("❌ Erreur création user :", error);
            res.status(500).json({ error: "Erreur serveur" });
        }
    }

    // UPDATE
    static async updateUser(req: AuthRequest, res: Response) {
        try {
            const { userId } = req.params;
            const updates = req.body;

            await updateUserSchema.validate(updates, { abortEarly: false });

            const user = await db.Users.findById(userId);
            if (!user) {
                 res.status(404).json({ error: "User not found" });
                return;
            }

            if (updates.password) {
                updates.password = await argon2.hash(updates.password);
            }

            // Mise à jour des profils spécifiques selon le rôle
            if (user.role === 'professional') {
                await db.Professionals.updateOne(
                    { user_id: userId },
                    { $set: { business_name: updates.business_name, specialization: updates.specialization, updated_at: new Date() } },
                );
            }

            if (user.role === 'client') {
                await db.Clients.updateOne(
                    { user_id: userId },
                    { $set: { is_active: updates.is_active, updated_at: new Date() } },
                );
            }

            // Champs protégés
            delete updates.role;
            delete updates._id;
            delete updates.created_at;

            const updatedUser = await db.Users.findByIdAndUpdate(userId, updates, { new: true });

            res.status(200).json({
                message: "User updated successfully",
                user: updatedUser,
            });
        } catch (error: any) {
            if (error instanceof Yup.ValidationError) {
                 res.status(400).json({ errors: error.errors });
                return;
            }

            console.error('Error during the update of user:', error);
            res.status(500).json({ error: "Server Error" });
        }
    }
    static async updateProfessional(req: AuthRequest, res: Response) {
        const { professionalId: userId } = req.params;
        const raw = req.body;

        // 1️⃣ Validation
        try {
            await professionalSchema.validate(raw, { abortEarly: false });
        } catch (err: any) {
             res.status(400).json({ errors: err.errors });
            return
        }

        // 2️⃣ Préparer les updates
        const proUpdates: any = {
            ...(raw.business_name     !== undefined && { business_name: raw.business_name }),
            ...(raw.specialization    !== undefined && { specialization: raw.specialization }),
            ...(raw.tax_number        !== undefined && { tax_number: raw.tax_number }),
            ...(raw.business_address  !== undefined && { business_address: raw.business_address }),
            ...(raw.phone_number      !== undefined && { phone_number: raw.phone_number }),
            ...(raw.is_admin          !== undefined && { is_admin: raw.is_admin }),
            updated_at: new Date(),
        };

        try {
            // 3️⃣ Update dans MongoDB
            const updatedPro = await db.Professionals.findOneAndUpdate(
                { user_id: new Types.ObjectId(userId) },
                { $set: proUpdates },
                { new: true }
            );

            if (!updatedPro) {
                 res.status(404).json({ error: 'Professional profile not found' });
                 return
            }

             res.status(200).json({
                message: 'Professional profile updated successfully',
                professional: updatedPro,
            });return
        } catch (error) {
            console.error('Error updating professional:', error);
             res.status(500).json({ error: 'Server error' });
            return
        }
    }

    static async updateClient(req: AuthRequest, res: Response) {
        const { clientId :userId } = req.params;
        const raw = req.body;

        // 1️⃣ Validation
        try {
            await clientSchema.validate(raw, { abortEarly: false });
        } catch (err: any) {
             res.status(400).json({ errors: err.errors });
            return
        }

        // 2️⃣ Préparer les updates
        const clientUpdates: any = {
            ...(raw.preferences !== undefined && { preferences: raw.preferences }),
            ...(raw.is_active   !== undefined && { is_active: raw.is_active }),
            updated_at: new Date(),
        };

        try {
            // 3️⃣ Update dans MongoDB
            const updatedClient = await db.Clients.findOneAndUpdate(
                { user_id: new Types.ObjectId(userId) },
                { $set: clientUpdates },
                { new: true }
            );

            if (!updatedClient) {
                 res.status(404).json({ error: 'Client profile not found' });
                return
            }

             res.status(200).json({
                message: 'Client profile updated successfully',
                client: updatedClient,
            });
            return
        } catch (error) {
            console.error('Error updating client:', error);
             res.status(500).json({ error: 'Server error' });
            return
        }
    }
    // DELETE (soft delete en option)
    static async deleteUser(req: AuthRequest, res: Response) {
        try {
            const { userId } = req.params;

            const user = await db.Users.findById(userId);
            if (!user) {
                 res.status(404).json({ error: "User not found" });
                return;
            }

            if (user.role === 'professional') {
                await db.Professionals.deleteOne({ user_id: userId });
            } else if (user.role === 'client') {
                await db.Clients.deleteOne({ user_id: userId });
            }

            // Suppression réelle
            await db.Users.findByIdAndDelete(userId);
            // OU pour soft delete :
            // await db.Users.findByIdAndUpdate(userId, { is_deleted: true });

            res.status(200).json({ message: "User and associated profile deleted successfully" });
        } catch (error) {
            console.error('Error during the deletion of user:', error);
            res.status(500).json({ error: "Server Error" });
        }
    }
}
