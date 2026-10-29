import { Request, Response, NextFunction } from "express";

export function errorHandler(
  erro: Error,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  console.error("Erro não tratado:", erro);
  if (res.headersSent) return next(erro);
  return res.status(500).json({ erro: "Erro interno do servidor." });
}
