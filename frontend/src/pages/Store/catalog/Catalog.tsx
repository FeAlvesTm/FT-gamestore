import classes from "./Catalog.module.css";
import { useMemo, useState } from "react";
import { Layout } from "../../layout/Layout";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { janelaDePaginas, ordenarJogos } from "./catalogUtils";
import { useCatalogGames } from "./useCatalogGames";
import { useCatalogFilters } from "./useCatalogFilters";
import { useAdicionarAoCarrinho } from "@/hooks/useAdicionarAoCarrinho";
import { useCart } from "@/context/useCart";
import type { Ordem } from "./catalogTypes";

import { GamesWrapper } from "@/components/store/catalog/gamesWrapper/GamesWrapper";
import { Placeholder } from "@/components/ui/Placeholder";
import { CatalogFilters } from "@/components/store/catalog/catalogFilters/CatalogFilters";

const POR_PAGINA = 15;

const OPCOES_ORDEM: { value: Ordem; label: string }[] = [
  { value: "relevancia", label: "Relevância" },
  { value: "preco_asc", label: "Menor preço" },
  { value: "preco_desc", label: "Maior preço" },
  { value: "desconto", label: "Maior desconto" },
  { value: "nome", label: "Nome (A-Z)" },
];

export function Catalog() {
  // --- dados ---
  const { todos, status, progresso } = useCatalogGames();

  // --- paginação (não é filtro) ---
  const [pagina, setPagina] = useState(1);

  // --- carrinho (não é filtro nem paginação) ---
  const { items } = useCart();
  const adicionarAoCarrinho = useAdicionarAoCarrinho();
  // --- filtros ---
  const {
    filtros,
    busca,
    tagsDisponiveis,
    filtrados,
    filtrosAtivos,
    aplicarFiltro,
    alternarTag,
    limparTudo,
    definirBusca,
  } = useCatalogFilters(todos, () => setPagina(1));

  // --- derivações de paginação ---
  const ordenados = useMemo(
    () => ordenarJogos(filtrados, filtros.ordem),
    [filtrados, filtros.ordem],
  );

  const totalPaginas = Math.max(1, Math.ceil(ordenados.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);

  const inicio = (paginaAtual - 1) * POR_PAGINA;
  const jogosDaPagina = ordenados.slice(inicio, inicio + POR_PAGINA);

  // --- ações ---

  const irParaPagina = (nova: number) => {
    setPagina(nova);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Layout>
      <main className={classes.catalogPage}>
        <div className={classes.catalogTitleContainer}>
          <h1>Catálogo de Jogos</h1>
          <p>
            {status === "pronto"
              ? `${ordenados.length.toLocaleString("pt-BR")} jogos`
              : "Carregando..."}
          </p>
        </div>

        <div className={classes.catalogContainer}>
          {/* ---------- SIDEBAR: JSX igual ao que você tem hoje ---------- */}
          <CatalogFilters
            filtros={filtros}
            status={status}
            tagsDisponiveis={tagsDisponiveis}
            filtrosAtivos={filtrosAtivos}
            aplicarFiltro={aplicarFiltro}
            alternarTag={alternarTag}
            limparTudo={limparTudo}
          />
          {/* ---------- GRADE ---------- */}
          <div className={classes.catalogGamesContainer}>
            <div className={classes.catalogGamesHeader}>
              <div className={classes.searchWrapper}>
                <input
                  type="search"
                  value={busca}
                  onChange={(e) => definirBusca(e.target.value)}
                  placeholder="Buscar no catálogo"
                  className={classes.catalogGamesSearchBar}
                  aria-label="Buscar no catálogo"
                />
                {busca !== "" && (
                  <button
                    type="button"
                    className={classes.limparBusca}
                    onClick={() => definirBusca("")}
                    aria-label="Limpar busca"
                  >
                    ✕
                  </button>
                )}
              </div>
              <Select
                items={OPCOES_ORDEM}
                value={filtros.ordem}
                onValueChange={(valor) =>
                  aplicarFiltro({ ordem: valor as Ordem })
                }
              >
                <SelectTrigger aria-label="Ordenar por">
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  {OPCOES_ORDEM.map((opcao) => (
                    <SelectItem key={opcao.value} value={opcao.value}>
                      {opcao.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {status === "erro" && (
              <Placeholder
                titulo="Não foi possível carregar o catálogo."
                detalhe="Tente novamente"
                className="min-h-[600px]"
              />
            )}

            {status === "carregando" && (
              <Placeholder
                titulo="Carregando catálogo..."
                detalhe={
                  progresso.total > 0
                    ? `${progresso.carregados} de ${progresso.total}`
                    : undefined
                }
                carregando
                className="min-h-[600px]"
              />
            )}

            {status === "pronto" && ordenados.length === 0 && (
              <Placeholder
                titulo={
                  busca.trim() !== ""
                    ? `Nenhum jogo encontrado para "${busca}".`
                    : "Nenhum jogo encontrado com esses filtros."
                }
                className="min-h-[600px]"
              />
            )}

            {status === "pronto" && ordenados.length > 0 && (
              <>
                <GamesWrapper
                  jogosDaPagina={jogosDaPagina}
                  carrinho={items.map((i) => i.id)}
                  alternarCarrinho={adicionarAoCarrinho}
                />

                {totalPaginas > 1 && (
                  <nav
                    className={classes.pagination}
                    aria-label="Paginação do catálogo"
                  >
                    <button
                      type="button"
                      className={classes.paginationArrow}
                      onClick={() => irParaPagina(paginaAtual - 1)}
                      disabled={paginaAtual === 1}
                      aria-label="Página anterior"
                    >
                      <ChevronLeft size={18} />
                      <span>Anterior</span>
                    </button>

                    {janelaDePaginas(paginaAtual, totalPaginas).map(
                      (numero) => (
                        <button
                          key={numero}
                          type="button"
                          className={
                            numero === paginaAtual
                              ? classes.paginationActive
                              : classes.paginationButton
                          }
                          onClick={() => irParaPagina(numero)}
                          aria-current={
                            numero === paginaAtual ? "page" : undefined
                          }
                        >
                          {numero}
                        </button>
                      ),
                    )}

                    <button
                      type="button"
                      className={classes.paginationArrow}
                      onClick={() => irParaPagina(paginaAtual + 1)}
                      disabled={paginaAtual === totalPaginas}
                      aria-label="Próxima página"
                    >
                      <span>Próximo</span>
                      <ChevronRight size={18} />
                    </button>
                  </nav>
                )}
              </>
            )}

            <div className={classes.catalogGamesPagination}></div>
          </div>
        </div>
      </main>
    </Layout>
  );
}
