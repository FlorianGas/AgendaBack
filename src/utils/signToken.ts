import jwt from "jsonwebtoken";

export interface JwtPayload {
    _id: string;
    email?: string;
    role?: string;
}
export const signToken = (payload: JwtPayload):string => {
    if(!process.env.JWT_SECRET){
        throw new Error('JWT secret must be provided');
    }
    return jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: '7d',
    });

}


