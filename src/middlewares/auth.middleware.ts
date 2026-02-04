import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Types } from "mongoose";

export interface AuthRequest extends Request {
    user?: {
        _id: Types.ObjectId;
        email?: string;
        role?: string;
        professional_id?: Types.ObjectId;
    };
}

export const isAdmin = (req: Request, res: Response, next: NextFunction) => {
    const authReq = req as AuthRequest;
    if (authReq.user?.role !== "admin") {
         res.status(403).json({ error: "Access denied. Admins only." });
         return;
    }
    next();
};
export const isSelfOrAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
    const isAdmin = req.user?.role === "admin";
    const isSelf = req.user?._id.toString() === req.params.userId;

    if (!isAdmin && !isSelf) {
         res.status(403).json({ error: "Non autorisé à accéder à cette ressource." });
         return;
    }
    next();
};


export const verifyToken = (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): void => {
    const authHeader = req.headers.authorization;
    console.log("🛡️ Authorization header:", authHeader);

    const token = authHeader?.split(" ")[1];
    console.log("🔐 Token extrait:", token);

    if (!token) {
        console.warn("❌ Aucun token fourni");
        res.status(403).json({ error: "Accès refusé. Token manquant." });
        return;
    }

    if (!process.env.JWT_SECRET) {
        console.error("❌ JWT_SECRET manquant dans .env");
        res.status(500).json({ error: "Erreur serveur de configuration." });
        return;
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET) as {
            _id: string;
            email?: string;
            role?: string;
        };

        console.log("✅ Token décodé :", decoded);

        req.user = {
            _id: new Types.ObjectId(decoded._id),
            email: decoded.email,
            role: decoded.role,
        };

        console.log("👤 Utilisateur injecté dans req.user :", req.user);

        next();
    } catch (error) {
        console.error("❌ Erreur de vérification du token :", error);
        res.status(401).json({ error: "Token invalide ou expiré." });
        return;
    }
};
