// middlewares/isProfessional.ts
import { NextFunction, Response } from "express";
import { AuthRequest } from "./auth.middleware";

export function isProfessional(req: AuthRequest, res: Response, next: NextFunction) {
    if (req.user?.role !== "professional") {
         res.status(403).json({ error: "Access denied. Professional only." });
         return;
    }
    next();
}
