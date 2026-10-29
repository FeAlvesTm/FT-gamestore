import { Request, Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";

const { dirname } = import.meta;
const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

const CACHE_PATH = path.join(
  dirname,
  "../data/critics-reviews/critics-cache.json",
);

function ensureCacheFileExists() {
  const dir = path.dirname(CACHE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(CACHE_PATH)) {
    fs.writeFileSync(CACHE_PATH, JSON.stringify({}, null, 2));
  }
}

function getCache(): Record<string, unknown> {
  ensureCacheFileExists();
  const data = fs.readFileSync(CACHE_PATH, "utf-8");
  try {
    return JSON.parse(data);
  } catch {
    return {};
  }
}

function saveCache(cacheData: Record<string, unknown>) {
  ensureCacheFileExists();
  const tempPath = `${CACHE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(cacheData, null, 2));
  fs.renameSync(tempPath, CACHE_PATH);
}

export async function getGameCriticsDynamic(req: Request, res: Response) {
  try {
    const { gameId } = req.params;
    const gameName = (req.query.name as string) || `Game ID ${gameId}`;

    if (!gameId || gameId === "NaN") {
      return res.status(400).json({ error: "Game ID inválido ou NaN." });
    }

    const cache = getCache();

    if (cache[gameId]) {
      return res.status(200).json(cache[gameId]);
    }

    const prompt = `
      Gere dados de recepção crítica de videogame estritamente baseados na
      recepção real da imprensa especializada para o jogo "${gameName}".

      DIRETRIZ DE REALISMO E TAMANHO:
      - A "topCriticScore" DEVE ser a nota média real que este jogo possui no Metacritic ou OpenCritic.
      - A "recommendPercent" deve refletir de forma realista o consenso da crítica.
      - CADA "texto" DEVE ser conciso, tendo NO MÁXIMO 2 a 3 frases curtas, indo direto ao ponto.

      IMPORTANTE: este conteúdo é um RESUMO GERADO POR IA. NÃO atribua as
      opiniões a jornalistas, veículos ou pessoas específicas. Descreva
      apenas o consenso geral da crítica, sem citar nomes de autores.

      Retorne APENAS um JSON válido (sem blocos de código markdown) com a estrutura exata:
      {
        "topCriticScore": number (nota inteira real de 0 a 100),
        "recommendPercent": number (porcentagem inteira real de 0 a 100),
        "reviews": [
          {
            "rotulo": "Consenso da crítica",
            "texto": "[Resumo em 2 a 3 frases do que a imprensa especializada em geral comentou]"
          },
          {
            "rotulo": "Pontos fortes",
            "texto": "[O que a crítica elogiou]"
          },
          {
            "rotulo": "Críticas",
            "texto": "[O que a crítica apontou como fraco]"
          }
        ]
      }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        temperature: 0.2,
      },
    });

    const rawText = response.text || "";

    const cleanJsonString = rawText
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const generatedCriticsData = JSON.parse(cleanJsonString);

    cache[gameId] = generatedCriticsData;
    saveCache(cache);

    return res.status(200).json(generatedCriticsData);
  } catch (error) {
    console.error("Erro ao gerar dados de críticos via IA:", error);
    return res.status(500).json({
      error: "Não foi possível carregar os dados de críticos no momento.",
    });
  }
}
