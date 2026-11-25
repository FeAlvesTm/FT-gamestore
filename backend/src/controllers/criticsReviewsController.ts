import { Request, Response } from "express";
import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import { pool } from "../pool.js";

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

interface CriticaVeiculo {
  veiculo: string;
  nota: string;
  texto: string;
}

interface CriticaGerada {
  topCriticScore: number;
  recommendPercent: number;
  reviews: CriticaVeiculo[];
}

function limparTexto(texto: string): string {
  return texto
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/\s*\n\s*/g, " ")
    .trim();
}

function ehCriticaValida(valor: unknown): valor is CriticaGerada {
  if (typeof valor !== "object" || valor === null) return false;

  const dados = valor as Record<string, unknown>;

  if (
    typeof dados.topCriticScore !== "number" ||
    typeof dados.recommendPercent !== "number" ||
    !Array.isArray(dados.reviews) ||
    dados.reviews.length === 0
  ) {
    return false;
  }

  return dados.reviews.every((item) => {
    if (typeof item !== "object" || item === null) return false;

    const review = item as Record<string, unknown>;

    return (
      typeof review.veiculo === "string" &&
      review.veiculo.trim() !== "" &&
      typeof review.nota === "string" &&
      review.nota.trim() !== "" &&
      typeof review.texto === "string" &&
      review.texto.trim() !== ""
    );
  });
}

function normalizar(dados: CriticaGerada): CriticaGerada {
  return {
    topCriticScore: Math.round(dados.topCriticScore),
    recommendPercent: Math.round(dados.recommendPercent),
    reviews: dados.reviews.map((review) => ({
      veiculo: limparTexto(review.veiculo),
      nota: limparTexto(review.nota),
      texto: limparTexto(review.texto),
    })),
  };
}

async function lerDoBanco(appid: number): Promise<CriticaGerada | null> {
  const { rows } = await pool.query<{ dados: unknown }>(
    "SELECT dados FROM critics_cache WHERE appid = $1",
    [appid],
  );

  if (!rows.length) return null;

  return ehCriticaValida(rows[0].dados) ? rows[0].dados : null;
}

async function gravarNoBanco(appid: number, dados: CriticaGerada) {
  await pool.query(
    `INSERT INTO critics_cache (appid, dados)
     VALUES ($1, $2::jsonb)
     ON CONFLICT (appid)
     DO UPDATE SET dados = EXCLUDED.dados, atualizado_em = NOW()`,
    [appid, JSON.stringify(dados)],
  );
}

export async function getGameCriticsDynamic(req: Request, res: Response) {
  const appid = Number(req.params.gameId);

  if (!Number.isInteger(appid) || appid <= 0) {
    return res.status(400).json({ error: "Game ID inválido." });
  }

  const gameName =
    typeof req.query.name === "string" && req.query.name.trim() !== ""
      ? req.query.name.trim()
      : `jogo de appid ${appid}`;

  try {
    const emCache = await lerDoBanco(appid);

    if (emCache) {
      return res.status(200).json(emCache);
    }

    const prompt = `
      Gere a recepção crítica do videogame "${gameName}" no formato de
      citações de veículos especializados.

      DIRETRIZES:
      - A "topCriticScore" DEVE ser a nota média real do jogo no Metacritic ou OpenCritic (inteiro de 0 a 100).
      - A "recommendPercent" deve refletir o consenso real da crítica (inteiro de 0 a 100).
      - Gere de 3 a 4 citações. Cada uma representa um veículo diferente.
      - "veiculo": nome do veículo de imprensa (ex.: IGN, Game Informer, Eurogamer, PC Gamer).
      - "nota": a nota atribuída, no formato curto usado pelo veículo (ex.: "9.3/10", "Essential", "4/5").
      - "texto": 1 a 2 frases curtas em português, resumindo o ponto principal daquele veículo. Sem markdown, sem listas, sem "#", sem "**".
      - NÃO invente nomes de jornalistas. Atribua somente ao veículo.
    `;

    const response = await ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: prompt,
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            topCriticScore: { type: "number" },
            recommendPercent: { type: "number" },
            reviews: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  veiculo: { type: "string" },
                  nota: { type: "string" },
                  texto: { type: "string" },
                },
                required: ["veiculo", "nota", "texto"],
              },
            },
          },
          required: ["topCriticScore", "recommendPercent", "reviews"],
        },
      },
    });

    const bruto = response.text ?? "";

    let dados: unknown;
    try {
      dados = JSON.parse(bruto);
    } catch {
      console.error(
        "[criticos] modelo não devolveu JSON válido. Trecho:",
        bruto.slice(0, 300),
      );
      return res
        .status(502)
        .json({ error: "A IA devolveu um formato inesperado." });
    }

    if (!ehCriticaValida(dados)) {
      console.error(
        "[criticos] JSON sem a forma esperada:",
        bruto.slice(0, 300),
      );
      return res.status(502).json({ error: "A IA devolveu dados incompletos." });
    }

    const limpo = normalizar(dados);

    await gravarNoBanco(appid, limpo);

    return res.status(200).json(limpo);
  } catch (erro) {
    const motivo = erro instanceof Error ? erro.message : String(erro);
    console.error(`[criticos] falha ao gerar para appid ${appid}:`, motivo);

    return res
      .status(500)
      .json({ error: "Não foi possível carregar os dados de críticos." });
  }
}
