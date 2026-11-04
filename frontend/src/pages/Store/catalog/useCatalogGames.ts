import { useEffect, useState } from "react";
import {
  getAllCatalogGames,
  type GameSummary,
} from "../../../services/gamesService";
import type { Status } from "./catalogTypes";

interface Progresso {
  carregados: number;
  total: number;
}

export function useCatalogGames() {
  const [todos, setTodos] = useState<GameSummary[]>([]);
  const [status, setStatus] = useState<Status>("carregando");
  const [progresso, setProgresso] = useState<Progresso>({
    carregados: 0,
    total: 0,
  });

  useEffect(() => {
    // Flag de cleanup: evita setState em componente já desmontado
    // (o StrictMode do React dispara o efeito duas vezes em dev).
    let ativo = true;

    getAllCatalogGames((carregados, total) => {
      if (ativo) setProgresso({ carregados, total });
    })
      .then((jogos) => {
        if (!ativo) return;
        setTodos(jogos);
        setStatus("pronto");
      })
      .catch(() => {
        if (ativo) setStatus("erro");
      });

    return () => {
      ativo = false;
    };
  }, []);

  return { todos, status, progresso };
}
