import { Request, Response } from "express";
import crypto from "node:crypto";
import { env } from "../config/env.js";
import { pool } from "../pool.js";
import { ulid } from "ulid";

interface ItemCheckout {
  id: number;
  gameName: string;
  price: number;
}

interface MpResponse {
  id: number;
  checkout_url: string;
  items: unknown;
}

export async function createMpOrder(req: Request, res: Response) {
  console.log(env.MP_ACCESS_TOKEN);
  if (!req.user) {
    return res.status(401).json({ erro: "Usuário não autenticado" });
  }

  const items = req.body.items as ItemCheckout[] | undefined;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ erro: "Carrinho vazio" });
  }

  const total = items.reduce((total, item) => total + item.price, 0);

  try {
    const mpRes = await fetch("https://api.mercadopago.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`,
        "X-Idempotency-Key": crypto.randomUUID(),
      },
      body: JSON.stringify({
        type: "online",
        processing_mode: "manual",
        total_amount: total.toFixed(2),
        external_reference: String(req.user.id),
        items: items.map((item) => ({
          title: item.gameName,
          quantity: 1,
          unit_price: item.price.toFixed(2),
        })),
      }),
    });

    if (!mpRes.ok) {
      const body = await mpRes.text(); // pode vir json, mas text é mais robusto
      console.error("[checkout] MP recusou:", mpRes.status, body);
      return res
        .status(502)
        .json({ erro: "Não foi possível criar o pagamento." });
    }

    const dados = (await mpRes.json()) as MpResponse;
    const codigo = `ORD-${ulid()}`;
    await pool.query(
      "INSERT INTO orders (user_id,mp_order_id,total_cents,codigo)  VALUES ($1, $2, $3, $4)",
      [req.user.id, String(dados.id), Math.round(total * 100), codigo],
    );

    return res.status(200).json({
      checkoutUrl: dados.checkout_url,
      orderId: dados.id,
    });
  } catch (erro) {
    console.error("[checkout] falha ao chamar o MP:", erro);
    return res
      .status(500)
      .json({ erro: "Erro ao conectar com o Mercado Pago." });
  }
}

export async function getUserOrders(req: Request, res: Response) {
  res.status(200).json({ mensagem: "ola do backend" });
}
