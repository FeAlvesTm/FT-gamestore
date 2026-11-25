import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import bcrypt from "bcryptjs";
import { pool } from "../pool.js";

interface UsuarioPublico {
  id: number;
  name: string;
  email: string;
  created_at: Date;
}

const OPCOES_COOKIE = {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 30 * 24 * 60 * 60 * 1000,
} as const;

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function assinarToken(usuario: UsuarioPublico) {
  return jwt.sign(
    { id: usuario.id, name: usuario.name, email: usuario.email },
    env.JWT_SECRET,
    { expiresIn: "30d" },
  );
}

export async function signup(req: Request, res: Response) {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ error: "Nome, e-mail e senha são obrigatórios." });
  }

  if (password.length < 8) {
    return res
      .status(400)
      .json({ error: "A senha precisa ter ao menos 8 caracteres." });
  }

  try {
    const emailNormalizado = email.trim().toLowerCase();

    const existe = await pool.query("SELECT 1 FROM users WHERE email = $1", [
      emailNormalizado,
    ]);

    if (existe.rowCount) {
      return res.status(409).json({ error: "Este e-mail já está cadastrado." });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const { rows } = await pool.query<UsuarioPublico>(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name.trim(), emailNormalizado, passwordHash],
    );

    const novo = rows[0];

    res.cookie("ftg_token", assinarToken(novo), OPCOES_COOKIE);

    return res.status(201).json({ ok: true, user: novo });
  } catch (erro) {
    console.error("[auth] falha no cadastro:", erro);
    return res.status(500).json({ error: "Não foi possível criar a conta." });
  }
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "E-mail e senha são obrigatórios." });
  }

  try {
    const emailTrim = email.trim().toLowerCase();

    interface Usuario extends UsuarioPublico {
      password_hash: string;
    }

    const result = await pool.query<Usuario>(
      `SELECT id, name, email, password_hash, created_at
         FROM users
        WHERE email = $1`,
      [emailTrim],
    );

    if (!result.rows.length) {
      return res.status(401).json({ error: "E-mail ou senha incorretos." });
    }

    const usuario = result.rows[0];
    const senhaOk = await bcrypt.compare(password, usuario.password_hash);

    if (!senhaOk) {
      return res.status(401).json({ error: "E-mail ou senha incorretos." });
    }

    const publico: UsuarioPublico = {
      id: usuario.id,
      name: usuario.name,
      email: usuario.email,
      created_at: usuario.created_at,
    };

    res.cookie("ftg_token", assinarToken(publico), OPCOES_COOKIE);

    return res.json({ ok: true, user: publico });
  } catch (erro) {
    console.error("[auth] falha no login:", erro);
    return res.status(500).json({ error: "Não foi possível entrar." });
  }
}

export async function getUser(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ error: "Não autenticado." });
  }

  try {
    const { rows } = await pool.query<UsuarioPublico>(
      "SELECT id, name, email, created_at FROM users WHERE id = $1",
      [req.user.id],
    );

    if (!rows.length) {
      return res.status(401).json({ error: "Não autenticado." });
    }

    return res.json({ user: rows[0] });
  } catch (erro) {
    console.error("[auth] falha ao buscar usuário:", erro);
    return res.status(500).json({ error: "Não foi possível carregar a conta." });
  }
}

export async function updateUser(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ error: "Não autenticado." });
  }

  const nome = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

  if (nome === "") {
    return res.status(400).json({ error: "O nome não pode ficar vazio." });
  }

  if (nome.length > 80) {
    return res.status(400).json({ error: "O nome é longo demais." });
  }

  if (!EMAIL_VALIDO.test(email)) {
    return res.status(400).json({ error: "E-mail inválido." });
  }

  try {
    const conflito = await pool.query(
      "SELECT 1 FROM users WHERE email = $1 AND id <> $2",
      [email, req.user.id],
    );

    if (conflito.rowCount) {
      return res.status(409).json({ error: "Este e-mail já está em uso." });
    }

    const { rows } = await pool.query<UsuarioPublico>(
      `UPDATE users
          SET name = $1, email = $2
        WHERE id = $3
        RETURNING id, name, email, created_at`,
      [nome, email, req.user.id],
    );

    if (!rows.length) {
      return res.status(404).json({ error: "Usuário não encontrado." });
    }

    const atualizado = rows[0];

    res.cookie("ftg_token", assinarToken(atualizado), OPCOES_COOKIE);

    return res.json({ ok: true, user: atualizado });
  } catch (erro) {
    console.error("[auth] falha ao atualizar usuário:", erro);
    return res
      .status(500)
      .json({ error: "Não foi possível salvar as alterações." });
  }
}

export async function updatePassword(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ error: "Não autenticado." });
  }

  const senhaAtual =
    typeof req.body?.senhaAtual === "string" ? req.body.senhaAtual : "";
  const novaSenha =
    typeof req.body?.novaSenha === "string" ? req.body.novaSenha : "";

  if (senhaAtual === "" || novaSenha === "") {
    return res
      .status(400)
      .json({ error: "Senha atual e nova senha são obrigatórias." });
  }

  if (novaSenha.length < 8) {
    return res
      .status(400)
      .json({ error: "A nova senha precisa ter ao menos 8 caracteres." });
  }

  try {
    const { rows } = await pool.query<{ password_hash: string }>(
      "SELECT password_hash FROM users WHERE id = $1",
      [req.user.id],
    );

    if (!rows.length) {
      return res.status(404).json({ error: "Usuário não encontrado." });
    }

    const hashAtual = rows[0].password_hash;

    const atualConfere = await bcrypt.compare(senhaAtual, hashAtual);

    if (!atualConfere) {
      return res.status(400).json({ error: "Senha atual incorreta." });
    }

    const igualAtual = await bcrypt.compare(novaSenha, hashAtual);

    if (igualAtual) {
      return res
        .status(400)
        .json({ error: "A nova senha precisa ser diferente da atual." });
    }

    const novoHash = await bcrypt.hash(novaSenha, 12);

    await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [
      novoHash,
      req.user.id,
    ]);

    return res.json({ ok: true });
  } catch (erro) {
    console.error("[auth] falha ao trocar senha:", erro);
    return res
      .status(500)
      .json({ error: "Não foi possível alterar a senha." });
  }
}

export async function logout(req: Request, res: Response) {
  res.clearCookie("ftg_token", {
    sameSite: OPCOES_COOKIE.sameSite,
    secure: OPCOES_COOKIE.secure,
  });
  res.json({ ok: true });
}
