import axios from "axios";
import pLimit from "p-limit";
import { env } from "../config/env.js";

const TIMEOUT_MS = 10_000;

const TTL_REVIEWS = 30 * 60 * 1000;
const TTL_PERFIL = 24 * 60 * 60 * 1000;
const TTL_ERRO = 60 * 1000;

const limite = pLimit(2);
const MAX_ENTRADAS_CACHE = 200;
const MAX_IDS_POR_LOTE = 100;
const USER_AGENT = "FTGamestore/1.0 (contato@ftgamestore.com)";

export interface ReviewBruta {
  recommendationid: string;
  author: {
    steamid: string;
    num_reviews: number;
    playtime_forever: number;
    playtime_at_review?: number;
  };
  language: string;
  review: string;
  timestamp_created: number;
  timestamp_updated: number;
  voted_up: boolean;
  votes_up: number;
  votes_funny: number;
  weighted_vote_score: number | string;
  comment_count: number;
  steam_purchase: boolean;
  received_for_free: boolean;
  written_during_early_access: boolean;
  primarily_steam_deck: boolean;
  refunded: boolean;
}

export interface RespostaReviewsSteam {
  response: {
    query_summary: {
      num_reviews: number;
      review_score: number;
      review_score_desc: string;
      total_positive: number;
      total_negative: number;
      total_reviews: number;
    };
    reviews: ReviewBruta[];
    cursor?: string;
    total_matching?: number;
    day_range_used?: number;
  };
}

export interface PerfilSteam {
  steamid: string;
  personaname: string;
  profileurl: string;
  avatar: string;
  avatarmedium: string;
  avatarfull: string;
}

interface RespostaPerfilSteam {
  response: {
    players: PerfilSteam[];
  };
}

type EntradaCache<T> =
  | { estado: "ok"; dados: T; expira: number }
  | { estado: "erro"; mensagem: string; expira: number };

const cache = new Map<string, EntradaCache<unknown>>();

type ResultadoCache<T> =
  | { tipo: "ok"; dados: T }
  | { tipo: "vencido"; dados: T }
  | { tipo: "erro" }
  | { tipo: "miss" };

function consultarCache<T>(chave: string): ResultadoCache<T> {
  const entrada = cache.get(chave) as EntradaCache<T> | undefined;
  if (!entrada) return { tipo: "miss" };

  const vencida = Date.now() >= entrada.expira;

  if (entrada.estado === "erro") {
    return vencida ? { tipo: "miss" } : { tipo: "erro" };
  }

  return vencida
    ? { tipo: "vencido", dados: entrada.dados }
    : { tipo: "ok", dados: entrada.dados };
}

function garantirEspaco() {
  if (cache.size < MAX_ENTRADAS_CACHE) return;
  const maisAntiga = cache.keys().next().value;
  if (maisAntiga !== undefined) cache.delete(maisAntiga);
}

function gravarSucesso<T>(chave: string, dados: T, ttl: number) {
  garantirEspaco();
  cache.set(chave, { estado: "ok", dados, expira: Date.now() + ttl });
}

function gravarErro(chave: string, mensagem: string) {
  garantirEspaco();
  cache.set(chave, { estado: "erro", mensagem, expira: Date.now() + TTL_ERRO });
}

async function buscarComCache<T>(
  chave: string,
  ttl: number,
  buscar: () => Promise<T>,
): Promise<T> {
  const emCache = consultarCache<T>(chave);

  if (emCache.tipo === "ok") return emCache.dados;

  if (emCache.tipo === "erro") {
    throw new Error("Steam temporariamente indisponível (cache de erro).");
  }

  try {
    const dados = await buscar();
    gravarSucesso(chave, dados, ttl);
    return dados;
  } catch (erro) {
    if (emCache.tipo === "vencido") {
      return emCache.dados;
    }

    gravarErro(
      chave,
      erro instanceof Error ? erro.message : "erro desconhecido",
    );
    throw erro;
  }
}

export interface OpcoesReviews {
  appid: number;
  languages?: string | number;
  numPorPagina?: number;
  cursor?: string;
}

export async function buscarReviewsBrutas(
  opcoes: OpcoesReviews,
): Promise<RespostaReviewsSteam> {
  const inputJson: Record<string, unknown> = {
    appid: opcoes.appid,
    num_per_page: Math.min(opcoes.numPorPagina ?? 100, 100),
  };

  if (opcoes.languages !== undefined) {
    inputJson.languages = [String(opcoes.languages)];
  }
  if (opcoes.cursor) inputJson.cursor = opcoes.cursor;

  const chave = `reviews:${JSON.stringify(inputJson)}`;
  console.log("[steam] input_json enviado:", JSON.stringify(inputJson));
  return buscarComCache(chave, TTL_REVIEWS, () =>
    limite(async () => {
      const { data } = await axios.get<RespostaReviewsSteam>(
        "https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/",
        {
          params: { input_json: JSON.stringify(inputJson) },
          timeout: TIMEOUT_MS,
          headers: { "User-Agent": USER_AGENT },
        },
      );
      return data;
    }),
  );
}

export async function buscarPerfis(
  steamids: string[],
): Promise<Map<string, PerfilSteam>> {
  const mapa = new Map<string, PerfilSteam>();

  const idsOrdenados = [...new Set(steamids.filter(Boolean))].sort();
  if (idsOrdenados.length === 0) return mapa;

  const apiKey = env.STEAM_API_KEY;
  if (!apiKey) return mapa;

  const lotes: string[][] = [];
  for (let i = 0; i < idsOrdenados.length; i += MAX_IDS_POR_LOTE) {
    lotes.push(idsOrdenados.slice(i, i + MAX_IDS_POR_LOTE));
  }

  await Promise.all(
    lotes.map(async (lote) => {
      const chave = `perfis:${lote.join(",")}`;

      try {
        const resposta = await buscarComCache(chave, TTL_PERFIL, () =>
          limite(async () => {
            const { data } = await axios.get<RespostaPerfilSteam>(
              "https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/",
              {
                params: { key: apiKey, steamids: lote.join(",") },
                timeout: TIMEOUT_MS,
                headers: { "User-Agent": USER_AGENT },
              },
            );
            return data;
          }),
        );

        for (const jogador of resposta.response.players ?? []) {
          mapa.set(jogador.steamid, jogador);
        }
      } catch (erro) {
        console.warn(
          "[steam] falha ao buscar perfis:",
          erro instanceof Error ? erro.message : erro,
        );
      }
    }),
  );

  return mapa;
}
