import { Request, Response } from "express";
import { obterReviews } from "../services/reviewsService.js";

export async function getGameReviews(req: Request, res: Response) {
  try {
    const { gameid } = req.params;
    const appid = Number(gameid);

    if (!Number.isInteger(appid) || appid <= 0) {
      return res.status(400).json({ erro: "appid inválido." });
    }

    const languages =
      typeof req.query.language === "string" ? req.query.language : undefined;
    const cursor =
      typeof req.query.cursor === "string" ? req.query.cursor : undefined;

    const resultado = await obterReviews(appid, { languages, cursor });

    return res.status(200).json(resultado);
  } catch (erro) {
    console.error("[reviews] falha ao buscar avaliações:", erro);
    return res.status(502).json({
      erro: "Não foi possível carregar as avaliações.",
    });
  }
}
