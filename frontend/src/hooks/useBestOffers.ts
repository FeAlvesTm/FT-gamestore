import { useEffect, useState } from "react";
import { getBestOffers, type GameOffer } from "@/services/gamesService";

type Status = "carregando" | "pronto" | "erro";

const TTL_MS = 60_000;

let cache: { dados: GameOffer[]; expira: number } | null = null;
let emVoo: Promise<GameOffer[]> | null = null;

function carregar(): Promise<GameOffer[]> {
  if (cache && Date.now() < cache.expira) {
    return Promise.resolve(cache.dados);
  }

  if (!emVoo) {
    emVoo = getBestOffers()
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

export function useBestOffers() {
  const [offers, setOffers] = useState<GameOffer[]>([]);
  const [status, setStatus] = useState<Status>("carregando");

  useEffect(() => {
    let ativo = true;

    carregar()
      .then((dados) => {
        if (!ativo) return;
        setOffers(dados);
        setStatus("pronto");
      })
      .catch(() => {
        if (ativo) setStatus("erro");
      });

    return () => {
      ativo = false;
    };
  }, []);

  return { offers, status };
}
