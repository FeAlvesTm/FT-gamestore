import { useEffect, useState } from "react";
import { getBestGames, type GameSummary } from "@/services/gamesService";

type Status = "carregando" | "pronto" | "erro";

const TTL_MS = 60_000;

let cache: { dados: GameSummary[]; expira: number } | null = null;
let emVoo: Promise<GameSummary[]> | null = null;

function carregar(): Promise<GameSummary[]> {
  if (cache && Date.now() < cache.expira) {
    return Promise.resolve(cache.dados);
  }

  if (!emVoo) {
    emVoo = getBestGames()
      .then((dados) => {
        cache = { dados, expira: Date.now() + TTL_MS };
        return dados;
      })
      .finally(() => {
        emVoo = null;
      });
  }

  return emVoo;
}

export function useBestGames() {
  const [games, setGames] = useState<GameSummary[]>([]);
  const [status, setStatus] = useState<Status>("carregando");

  useEffect(() => {
    let ativo = true;

    carregar()
      .then((dados) => {
        if (!ativo) return;
        setGames(dados);
        setStatus("pronto");
      })
      .catch(() => {
        if (ativo) setStatus("erro");
      });

    return () => {
      ativo = false;
    };
  }, []);

  return { games, status };
}
