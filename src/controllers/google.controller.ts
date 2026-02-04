import { Request, Response } from "express";
import { oauth2Client } from "../middlewares/googleAuth.middleware";
import { GoogleToken } from "../models/googleToken.model";
import { AuthRequest } from "../middlewares/auth.middleware";

export class GoogleController {
    static redirectToGoogle(req: AuthRequest, res: Response) {
        const scopes = ["https://www.googleapis.com/auth/calendar"];
        const url = oauth2Client.generateAuthUrl({
            access_type: "offline",
            prompt: "consent",
            scope: scopes,
        });
        res.redirect(url);
    }

    // Utiliser AuthRequest ici pour avoir accès à req.user
    static handleGoogleCallback = async (req: AuthRequest, res: Response) => {
        const { code } = req.query;

        if (!req.user || !req.user._id) {
             res.status(401).json({ error: "Utilisateur non authentifié" });
            return
        }

        try {
            const { tokens } = await oauth2Client.getToken(code as string);

            await GoogleToken.findOneAndUpdate(
                { userId: req.user._id.toString() },  // convertir ObjectId en string
                {
                    accessToken: tokens.access_token,
                    refreshToken: tokens.refresh_token,
                    expiryDate: tokens.expiry_date,
                },
                { upsert: true, new: true }
            );

            res.redirect("http://localhost:4200/dashboard?googleSync=ok");
        } catch (error) {
            console.error("Erreur lors de la récupération du token Google :", error);
            res.status(500).json({ error: "Erreur serveur lors de la récupération du token." });
        }
    };
}
