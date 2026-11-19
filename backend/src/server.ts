import "./config/env.js";
import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { gamesRouter } from "./routes/gamesRouter.js";
import { authRouter } from "./routes/authRouter.js";
import { ordersRouter } from "./routes/ordersRouter.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { testarConexao } from "./pool.js";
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
app.use("/orders", ordersRouter);
app.use(errorHandler);

async function iniciar() {
  await testarConexao();

  const servidor = app.listen(env.PORT, () => {
    console.log(`Servidor FT Gamestore em http://localhost:${env.PORT}`);
  });

  const encerrar = (sinal: string) => {
    console.log(`\n${sinal} recebido, encerrando...`);
    servidor.close(() => process.exit(0));

    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on("SIGTERM", () => encerrar("SIGTERM"));
  process.on("SIGINT", () => encerrar("SIGINT"));
}

iniciar();
