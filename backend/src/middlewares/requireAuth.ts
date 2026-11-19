import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export interface TokenPayload {
  id: number;
  email: string;
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.ftg_token;
  if (!token) {
    return res.status(401).json({ error: "Não autenticado." });
  }
  try {
    req.user = jwt.verify(token, env.JWT_SECRET) as TokenPayload;
    next();
  } catch {
    return res.status(401).json({ error: "Token inválido ou expirado." });
  }
}
