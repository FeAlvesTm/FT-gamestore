import "./config/env.js";
import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { gamesRouter } from "./routes/gamesRouter.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import {
  iniciarSyncAutomatico,
  pararSyncAutomatico,
} from "./services/backgroundSync.js";
import { testarConexao } from "./pool.js";
import { verificarSchema } from "./services/steamSync.js";
import { authRouter } from "./routes/authRouter.js";
import cookieParser from "cookie-parser";

const app = express();

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
  res.send("Servidor FT Gamestore no ar");
});

app.use("/games", gamesRouter);
app.use("/auth", authRouter);
app.use(errorHandler);

async function iniciar() {
  await testarConexao();

  const schema = await verificarSchema();

  if (!schema.ok) {
    console.error(
      `\n  A tabela \`games\` está sem colunas que o sync precisa:\n` +
        `    ${schema.faltando.join(", ")}\n\n` +
        `  Rode o schema.sql (backend/db/schema.sql) para criá-las.\n` +
        `  O servidor vai subir, mas a sincronização de preço/gênero não\n` +
        `  vai funcionar até isso ser corrigido.\n`,
    );
  } else {
    console.log("Schema OK — colunas do sync presentes");
  }

  const servidor = app.listen(env.PORT, () => {
    console.log(`Servidor FT Gamestore em http://localhost:${env.PORT}`);

    if (schema.ok) {
      iniciarSyncAutomatico();
    } else {
      console.warn("[sync] NÃO iniciado — corrija o schema primeiro");
    }
  });

  const encerrar = (sinal: string) => {
    console.log(`\n${sinal} recebido, encerrando...`);
    pararSyncAutomatico();
    servidor.close(() => process.exit(0));

    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on("SIGTERM", () => encerrar("SIGTERM"));
  process.on("SIGINT", () => encerrar("SIGINT"));
}

iniciar();
