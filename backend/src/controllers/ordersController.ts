import { Request, Response } from "express";
import crypto from "node:crypto";
import { env } from "../config/env.js";
import { pool } from "../pool.js";
import { ulid } from "ulid";

interface ItemCheckout {
  id: number;
  gameName: string;
  price: number;
  headerImage?: string;
}

interface MpResponse {
  id: string;
  checkout_url: string;
}

interface MpOrder {
  id: string;
  status?: string;
  status_detail?: string;
  external_reference?: string;
  total_amount?: string;
}

type StatusInterno = "pago" | "pendente" | "recusado";

function mapearStatus(statusMp: string | undefined): StatusInterno {
  const bruto = (statusMp ?? "").toLowerCase();

  if (bruto === "processed") return "pago";

  if (
    bruto === "failed" ||
    bruto === "cancelled" ||
    bruto === "canceled" ||
    bruto === "expired" ||
    bruto === "refunded"
  ) {
    return "recusado";
  }

  return "pendente";
}

function urlsDeRetorno(codigo: string) {
  const base = env.FRONTEND_URL.replace(/\/+$/, "");

  return {
    success_url: `${base}/checkout/retorno?codigo=${codigo}`,
    failure_url: `${base}/checkout/retorno?codigo=${codigo}&r=falha`,
    pending_url: `${base}/checkout/retorno?codigo=${codigo}&r=pendente`,
    auto_return: "approved",
  };
}

export async function createMpOrder(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ erro: "Usuário não autenticado" });
  }

  const items = req.body.items as ItemCheckout[] | undefined;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ erro: "Carrinho vazio" });
  }

  const total = items.reduce((soma, item) => soma + item.price, 0);

  if (!Number.isFinite(total) || total <= 0) {
    return res.status(400).json({ erro: "Total inválido" });
  }

  const codigo = `ORD-${ulid()}`;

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
        external_reference: codigo,
        items: items.map((item) => ({
          title: item.gameName,
          quantity: 1,
          unit_price: item.price.toFixed(2),
        })),
        config: {
          online: urlsDeRetorno(codigo),
        },
      }),
    });

    if (!mpRes.ok) {
      const body = await mpRes.text();
      console.error("[checkout] MP recusou:", mpRes.status, body);
      return res
        .status(502)
        .json({ erro: "Não foi possível criar o pagamento." });
    }

    const dados = (await mpRes.json()) as MpResponse;

    const { rows } = await pool.query<{ id: number }>(
      `INSERT INTO orders (user_id, mp_order_id, total_cents, codigo)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [req.user.id, String(dados.id), Math.round(total * 100), codigo],
    );

    const orderId = rows[0].id;

    for (const item of items) {
      await pool.query(
        `INSERT INTO order_items
           (order_id, appid, game_name, header_image, price_cents)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          orderId,
          item.id,
          item.gameName,
          item.headerImage ?? null,
          Math.round(item.price * 100),
        ],
      );
    }

    return res.status(200).json({
      checkoutUrl: dados.checkout_url,
      codigo,
    });
  } catch (erro) {
    console.error("[checkout] falha ao chamar o MP:", erro);
    return res
      .status(500)
      .json({ erro: "Erro ao conectar com o Mercado Pago." });
  }
}

export async function getOrderStatus(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ erro: "Usuário não autenticado" });
  }

  const { codigo } = req.params;

  if (typeof codigo !== "string" || codigo.trim() === "") {
    return res.status(400).json({ erro: "Código do pedido inválido." });
  }

  try {
    const { rows } = await pool.query<{
      status: string;
      mp_order_id: string | null;
    }>(
      `SELECT status, mp_order_id
         FROM orders
        WHERE codigo = $1 AND user_id = $2`,
      [codigo, req.user.id],
    );

    if (!rows.length) {
      return res.status(404).json({ erro: "Pedido não encontrado." });
    }

    const pedido = rows[0];

    if (pedido.status !== "pendente") {
      return res.status(200).json({ codigo, status: pedido.status });
    }

    if (!pedido.mp_order_id) {
      return res.status(200).json({ codigo, status: "pendente" });
    }

    const mpRes = await fetch(
      `https://api.mercadopago.com/v1/orders/${pedido.mp_order_id}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`,
        },
      },
    );

    if (!mpRes.ok) {
      const body = await mpRes.text();
      console.error("[status] MP recusou a consulta:", mpRes.status, body);
      return res.status(200).json({ codigo, status: pedido.status });
    }

    const mpOrder = (await mpRes.json()) as MpOrder;
    const novoStatus = mapearStatus(mpOrder.status);

    console.log(
      `[status] ${codigo}: MP status="${mpOrder.status}" detail="${mpOrder.status_detail}" → ${novoStatus}`,
    );

    if (novoStatus !== pedido.status) {
      await pool.query("UPDATE orders SET status = $1 WHERE codigo = $2", [
        novoStatus,
        codigo,
      ]);
    }

    return res.status(200).json({ codigo, status: novoStatus });
  } catch (erro) {
    console.error("[status] falha ao consultar pedido:", erro);
    return res
      .status(500)
      .json({ erro: "Erro ao consultar o status do pedido." });
  }
}

export async function getUserOrders(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ erro: "Usuário não autenticado" });
  }

  try {
    const { rows } = await pool.query(
      `SELECT codigo, total_cents, status, created_at
         FROM orders
        WHERE user_id = $1
        ORDER BY created_at DESC`,
      [req.user.id],
    );

    return res.status(200).json(rows);
  } catch (erro) {
    console.error("[orders] falha ao listar pedidos:", erro);
    return res.status(500).json({ erro: "Erro ao carregar pedidos." });
  }
}

export async function getLibrary(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ erro: "Usuário não autenticado" });
  }

  try {
    const { rows } = await pool.query(
      `SELECT oi.appid, oi.game_name, oi.header_image, oi.price_cents,
              o.created_at
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
        WHERE o.user_id = $1 AND o.status = 'pago'
        ORDER BY o.created_at DESC`,
      [req.user.id],
    );

    return res.status(200).json(rows);
  } catch (erro) {
    console.error("[orders] falha ao listar biblioteca:", erro);
    return res.status(500).json({ erro: "Erro ao carregar biblioteca." });
  }
}
