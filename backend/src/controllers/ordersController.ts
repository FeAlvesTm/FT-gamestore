import { Request, Response } from "express";
import crypto from "node:crypto";
import { env } from "../config/env.js";
import { pool } from "../pool.js";
import { ulid } from "ulid";

const MAX_ITENS_POR_PEDIDO = 50;

const APPID_MAXIMO = 2_147_483_647;

const PRECO_MAXIMO_CENTAVOS = 100_000_000;

interface ItemResolvido {
  appid: number;
  gameName: string;
  headerImage: string;
  priceCents: number;
}

interface LinhaJogo {
  appid: number;
  name: string;
  price_cents: number;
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

function urlHeader(appid: number): string {
  return `https://cdn.akamai.steamstatic.com/steam/apps/${appid}/header.jpg`;
}

function appidValido(valor: unknown): valor is number {
  return (
    typeof valor === "number" &&
    Number.isInteger(valor) &&
    valor > 0 &&
    valor <= APPID_MAXIMO
  );
}

export async function createMpOrder(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ erro: "Usuário não autenticado" });
  }

  const bruto = req.body?.items;

  if (!Array.isArray(bruto) || bruto.length === 0) {
    return res.status(400).json({ erro: "Carrinho vazio" });
  }

  if (bruto.length > MAX_ITENS_POR_PEDIDO) {
    return res
      .status(400)
      .json({ erro: `O carrinho aceita no máximo ${MAX_ITENS_POR_PEDIDO} jogos.` });
  }

  const appids: number[] = [];

  for (const entrada of bruto) {
    if (typeof entrada !== "object" || entrada === null) {
      return res.status(400).json({ erro: "Item inválido no carrinho." });
    }

    const brutoId = (entrada as Record<string, unknown>).id;

    const appid =
      typeof brutoId === "number"
        ? brutoId
        : typeof brutoId === "string"
          ? Number(brutoId)
          : Number.NaN;

    if (!appidValido(appid)) {
      return res.status(400).json({ erro: "Item inválido no carrinho." });
    }

    appids.push(appid);
  }

  const unicos = [...new Set(appids)];

  try {
    const { rows } = await pool.query<LinhaJogo>(
      `SELECT appid, name, price_cents
         FROM games
        WHERE appid = ANY($1::int[])`,
      [unicos],
    );

    const porAppid = new Map(rows.map((linha) => [linha.appid, linha]));

    const ausentes = unicos.filter((appid) => !porAppid.has(appid));

    if (ausentes.length > 0) {
      console.warn(
        `[checkout] appids fora do catálogo (user ${req.user.id}):`,
        ausentes.join(", "),
      );

      return res.status(422).json({
        erro: "Um ou mais jogos do carrinho não estão disponíveis para compra.",
        appidsIndisponiveis: ausentes,
      });
    }

    const itens: ItemResolvido[] = [];

    for (const appid of unicos) {
      const linha = porAppid.get(appid);

      if (!linha) {
        return res
          .status(500)
          .json({ erro: "Falha ao montar o pedido." });
      }

      if (
        !Number.isInteger(linha.price_cents) ||
        linha.price_cents <= 0 ||
        linha.price_cents > PRECO_MAXIMO_CENTAVOS
      ) {
        console.warn(
          `[checkout] preço inválido no banco para appid ${appid}:`,
          linha.price_cents,
        );

        return res.status(422).json({
          erro: "Um ou mais jogos do carrinho não estão disponíveis para compra.",
          appidsIndisponiveis: [appid],
        });
      }

      itens.push({
        appid: linha.appid,
        gameName: linha.name,
        headerImage: urlHeader(linha.appid),
        priceCents: linha.price_cents,
      });
    }

    const totalCents = itens.reduce((soma, item) => soma + item.priceCents, 0);

    if (
      !Number.isInteger(totalCents) ||
      totalCents <= 0 ||
      totalCents > PRECO_MAXIMO_CENTAVOS
    ) {
      return res.status(400).json({ erro: "Total inválido" });
    }

    const codigo = `ORD-${ulid()}`;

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
        total_amount: (totalCents / 100).toFixed(2),
        external_reference: codigo,
        items: itens.map((item) => ({
          title: item.gameName,
          quantity: 1,
          unit_price: (item.priceCents / 100).toFixed(2),
        })),
        config: {
          online: urlsDeRetorno(codigo),
        },
      }),
    });

    if (!mpRes.ok) {
      const corpo = await mpRes.text();
      console.error("[checkout] MP recusou:", mpRes.status, corpo);

      return res
        .status(502)
        .json({ erro: "Não foi possível criar o pagamento." });
    }

    const dados = (await mpRes.json()) as MpResponse;

    if (typeof dados.id !== "string" || typeof dados.checkout_url !== "string") {
      console.error("[checkout] resposta do MP sem id ou checkout_url:", dados);

      return res
        .status(502)
        .json({ erro: "Não foi possível criar o pagamento." });
    }

    const { rows: criados } = await pool.query<{ id: number }>(
      `INSERT INTO orders (user_id, mp_order_id, total_cents, codigo)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [req.user.id, dados.id, totalCents, codigo],
    );

    const orderId = criados[0].id;

    for (const item of itens) {
      await pool.query(
        `INSERT INTO order_items
           (order_id, appid, game_name, header_image, price_cents)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          orderId,
          item.appid,
          item.gameName,
          item.headerImage,
          item.priceCents,
        ],
      );
    }

    console.log(
      `[checkout] ${codigo} criado: ${itens.length} item(ns), total ${totalCents} cents`,
    );

    return res.status(200).json({
      checkoutUrl: dados.checkout_url,
      codigo,
    });
  } catch (erro) {
    console.error("[checkout] falha ao criar pedido:", erro);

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
      const corpo = await mpRes.text();
      console.error("[status] MP recusou a consulta:", mpRes.status, corpo);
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
