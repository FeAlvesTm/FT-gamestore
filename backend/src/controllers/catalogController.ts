import { Request, Response } from "express";
import { pool } from "../pool.js";
import { forcarSync, statusSync } from "../services/backgroundSync.js";
import { contarPendentes, estatisticasPreco } from "../services/steamSync.js";

const DEFAULT_LIMIT = 15;
const MAX_LIMIT = 60;

const formatarBRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const formatarUSD = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "USD",
});

function urlHeader(appid: number): string {
  return `https://cdn.akamai.steamstatic.com/steam/apps/${appid}/header.jpg`;
}

/**
 * Converte a string CSV de tags em array de rótulos.
 *
 * O banco guarda `"Indie,Adventure,RPG"`. O front espera
 * `[{ id, description }]`, no mesmo formato que já usava para gênero —
 * por isso a troca de fonte não muda o contrato da API.
 */
function parseTags(tags: string | null) {
  if (!tags || tags.trim() === "") return [];

  return tags
    .split(",")
    .map((nome, index) => ({
      id: index,
      description: nome.trim(),
    }))
    .filter((t) => t.description !== "");
}

export async function getCatalog(req: Request, res: Response) {
  try {
    const pageRaw = typeof req.query.page === "string" ? req.query.page : "1";
    const limitRaw =
      typeof req.query.limit === "string"
        ? req.query.limit
        : String(DEFAULT_LIMIT);

    const page = Math.max(1, Number.parseInt(pageRaw, 10) || 1);
    const limit = Math.min(
      MAX_LIMIT,
      Math.max(1, Number.parseInt(limitRaw, 10) || DEFAULT_LIMIT),
    );

    const offset = (page - 1) * limit;

    const [itens, contagem] = await Promise.all([
      pool.query<{
        appid: number;
        name: string;
        tags: string | null;
        positive: number;
        negative: number;
        price_cents: number;
        initial_cents: number;
        discount: number;
        price_synced_at: Date | null;
      }>(
        `SELECT appid, name, tags, positive, negative,
                price_cents, initial_cents, discount, price_synced_at
           FROM games
          ORDER BY positive DESC
          LIMIT $1 OFFSET $2`,
        [limit, offset],
      ),
      pool.query<{ total: number }>("SELECT COUNT(*)::int AS total FROM games"),
    ]);

    const total = contagem.rows[0].total;

    const items = itens.rows.map((row) => {
      const sincronizado = row.price_synced_at !== null;
      const formatador = sincronizado ? formatarBRL : formatarUSD;

      return {
        id: row.appid,
        gameName: row.name,
        headerImage: urlHeader(row.appid),
        price: formatador.format(row.price_cents / 100),
        initialPrice: formatador.format(row.initial_cents / 100),
        discountPercent: row.discount,
        trailerUrl: "",
        tags: parseTags(row.tags),
        precoSincronizado: sincronizado,
      };
    });

    return res.status(200).json({
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (erro) {
    console.error("[catalog] falha ao listar:", erro);
    return res.status(500).json({ erro: "Erro ao carregar o catálogo." });
  }
}

export async function getSyncStatus(_req: Request, res: Response) {
  try {
    const [pendentes, estatisticas] = await Promise.all([
      contarPendentes(),
      estatisticasPreco(),
    ]);

    return res.status(200).json({
      ...statusSync(),
      pendentes,
      banco: estatisticas,
    });
  } catch (erro) {
    console.error("[catalog] falha ao ler status do sync:", erro);
    return res.status(500).json({ erro: "Erro ao ler status." });
  }
}

export async function postSyncAgora(req: Request, res: Response) {
  const segredo = req.headers["x-sync-secret"];

  if (!process.env.SYNC_SECRET || segredo !== process.env.SYNC_SECRET) {
    return res.status(401).json({ erro: "Não autorizado." });
  }

  const disparou = await forcarSync();

  if (!disparou) {
    return res.status(409).json({ erro: "Já existe um ciclo em andamento." });
  }

  return res.status(200).json({ ok: true, ...statusSync() });
}
