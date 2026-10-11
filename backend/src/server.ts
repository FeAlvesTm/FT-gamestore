import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";

const dirname = import.meta.dirname;
dotenv.config({ path: path.join(dirname, "config.env") });

const app = express();
app.use(cors());
app.use(express.json());
const port = process.env.PORT || 4000;

app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});

app.get("/", (req, res) => {
  res.send("ola do servidor");
});

app.get("/api/teste", (req, res) => {
  console.log("O botão do React foi clicado e a requisição chegou aqui!");
  res.json({ mensagem: "Olá do Baackend! O teste funcionou." });
});
