import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import bcrypt from "bcryptjs";
import { pool } from "../pool.js";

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

    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email`,
      [name.trim(), emailNormalizado, passwordHash],
    );

    const novo = rows[0];

    const token = jwt.sign(
      { id: novo.id, name: novo.name, email: novo.email },
      env.JWT_SECRET,
      { expiresIn: "30d" },
    );

    res.cookie("ftg_token", token, {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    return res.status(201).json({
      ok: true,
      user: { id: novo.id, name: novo.name, email: novo.email },
    });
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

    interface Usuario {
      id: number;
      name: string;
      email: string;
      password_hash: string;
    }

    const result = await pool.query<Usuario>(
      "SELECT id, name, email, password_hash FROM users WHERE email = $1",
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

    const token = jwt.sign(
      { id: usuario.id, name: usuario.name, email: usuario.email },
      env.JWT_SECRET,
      { expiresIn: "30d" },
    );
    res.cookie("ftg_token", token, {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    return res.json({
      ok: true,
      user: { id: usuario.id, name: usuario.name, email: usuario.email },
    });
  } catch (erro) {
    console.error("[auth] falha no login:", erro);
    return res.status(500).json({ error: "Não foi possível entrar." });
  }
}

export async function getUser(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ error: "Não autenticado." });
  }
  res.json({ user: req.user });
}

export async function logout(req: Request, res: Response) {
  res.clearCookie("ftg_token", {
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production",
  });
  res.json({ ok: true });
}
