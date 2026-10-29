import { Pool } from "pg";
import { env } from "./config/env.js";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl:
    process.env.NODE_ENV === "production"
      ? { rejectUnauthorized: false }
      : false,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

export async function testarConexao(): Promise<void> {
  try {
    const { rows } = await pool.query("SELECT current_database() AS db");
    console.log(`Postgres conectado — banco: ${rows[0].db}`);
  } catch (erro) {
    console.error(
      "\n  Não foi possível conectar ao Postgres.\n" +
        "  Verifique DATABASE_URL em backend/.env\n",
      erro instanceof Error ? erro.message : erro,
    );
    process.exit(1);
  }
}
