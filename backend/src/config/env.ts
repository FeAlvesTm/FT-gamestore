import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(import.meta.dirname, "../../.env") });

function obrigatoria(nome: string): string {
  const valor = process.env[nome];
  if (!valor || valor.trim() === "") {
    throw new Error(`Variável de ambiente ausente: ${nome}`);
  }
  return valor;
}

export const env = {
  PORT: Number(process.env.PORT ?? 4000),
  GEMINI_API_KEY: obrigatoria("GEMINI_API_KEY"),
  GEMINI_MODEL: process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
  JWT_SECRET: obrigatoria("JWT_SECRET"),
  STEAM_API_KEY: process.env.STEAM_API_KEY ?? "",
  DATABASE_URL: obrigatoria("DATABASE_URL"),
  MP_ACCESS_TOKEN: obrigatoria("MP_ACCESS_TOKEN"),
  FRONTEND_URL: process.env.FRONTEND_URL ?? "",
} as const;
