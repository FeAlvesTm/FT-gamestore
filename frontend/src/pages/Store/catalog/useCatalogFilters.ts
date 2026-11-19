import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import type { GameSummary } from "../../../services/gamesService";
import { PRECO_MAX, type Filtros } from "./catalogTypes";
import { contarTags, filtrarJogos } from "./catalogUtils";

const FILTROS_INICIAIS: Filtros = {
  promocao: false,
  tags: [],
  precoMax: PRECO_MAX,
  ordem: "relevancia",
};

export function useCatalogFilters(todos: GameSummary[], aoFiltrar: () => void) {
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_INICIAIS);
  const [searchParams, setSearchParams] = useSearchParams();

  const busca = searchParams.get("busca") ?? "";

  const tagsDisponiveis = useMemo(() => contarTags(todos), [todos]);

  const filtrados = useMemo(
    () => filtrarJogos(todos, filtros, busca),
    [todos, filtros, busca],
  );

  const filtrosAtivos =
    (busca.trim() !== "" ? 1 : 0) +
    (filtros.promocao ? 1 : 0) +
    filtros.tags.length +
    (filtros.precoMax < PRECO_MAX ? 1 : 0) +
    (filtros.ordem !== "relevancia" ? 1 : 0);

  const aplicarFiltro = (mudanca: Partial<Filtros>) => {
    setFiltros((atual) => ({ ...atual, ...mudanca }));
    aoFiltrar();
  };

  const alternarTag = (tag: string) => {
    setFiltros((atual) => ({
      ...atual,
      tags: atual.tags.includes(tag)
        ? atual.tags.filter((t) => t !== tag)
        : [...atual.tags, tag],
    }));
    aoFiltrar();
  };

  const limparTudo = () => {
    setFiltros(FILTROS_INICIAIS);
    setSearchParams({}, { replace: true });
    aoFiltrar();
  };

  const definirBusca = (valor: string) => {
    const novos = new URLSearchParams(searchParams);

    if (valor === "") novos.delete("busca");
    else novos.set("busca", valor);

    setSearchParams(novos, { replace: true });
    aoFiltrar();
  };

  return {
    filtros,
    busca,
    tagsDisponiveis,
    filtrados,
    filtrosAtivos,
    aplicarFiltro,
    alternarTag,
    limparTudo,
    definirBusca,
  };
}
