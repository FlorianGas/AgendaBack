// controllers/auth.controller.ts
import { Request, Response, NextFunction } from "express";
import argon2 from "argon2";
import { signToken, JwtPayload } from "../utils/signToken";
import db from "../models";

export class AuthLoginController {
    static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email, password } = req.body;


            const user = await db.Users.findOne({ email });
            if (!user) {
                res.status(401).json({ message: "Email Or password invalid" });
                return;
            }

            const isPasswordValid = await argon2.verify(user.password, password);
            if (!isPasswordValid) {
                res.status(401).json({ message: "Email ou mot de passe incorrect." });
                return;
            }

            const payload: JwtPayload = {
                _id: user._id.toString(),
                email: user.email,
                role: user.role,
            };

            const token = signToken(payload);


            res.status(200).json({
                message: `Bienvenue ${user.email}!`,
                token,
            });
        } catch (error) {
            next(error); // pour déclencher le middleware d'erreur si tu en as un
        }
    }
}
