
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    perfil: string;
  };
}

export function autenticar(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Faça login para continuar.",
    });
  }

  const token = authorization.split(" ")[1];
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return res.status(500).json({
      success: false,
      message: "Configuração de autenticação ausente.",
    });
  }

  try {
    const decoded = jwt.verify(token, secret) as {
      id: number;
      email: string;
      perfil: string;
    };

    req.user = {
      id: decoded.id,
      email: decoded.email,
      perfil: decoded.perfil,
    };

    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Sua sessão expirou. Faça login novamente.",
    });
  }
}
