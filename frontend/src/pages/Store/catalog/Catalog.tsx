import classes from "./Catalog.module.css";
import { useEffect, useMemo, useState } from "react";
import { Layout } from "../../layout/Layout";
import { Checkbox } from "../../../components/ui/Checkbox";
import { Label } from "../../../components/ui/Label";
import { Switch } from "../../../components/ui/Switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link, useSearchParams } from "react-router";
import { Check, ShoppingCart, ChevronLeft, ChevronRight } from "lucide-react";
import {
  getAllCatalogGames,
  type GameSummary,
} from "../../../services/gamesService.ts";

type Status = "carregando" | "pronto" | "erro";

/** 15 é múltiplo de 3 (grid de 3 colunas) → 5 linhas sempre cheias. */
const POR_PAGINA = 15;

/** Quantos números de página aparecem no meio. */
const JANELA_PAGINAS = 5;

/** Gêneros com menos jogos que isto não entram na lista de filtros. */
const MIN_JOGOS_POR_GENERO = 15;

/** Faixa do slider de preço, em reais. */
const PRECO_MIN = 10;
const PRECO_MAX = 700;

type Ordem = "relevancia" | "preco_asc" | "preco_desc" | "desconto" | "nome";

const OPCOES_ORDEM: { value: Ordem; label: string }[] = [
  { value: "relevancia", label: "Relevância" },
  { value: "preco_asc", label: "Menor preço" },
  { value: "preco_desc", label: "Maior preço" },
  { value: "desconto", label: "Maior desconto" },
  { value: "nome", label: "Nome (A-Z)" },
];

interface Filtros {
  promocao: boolean;
  generos: string[];
  precoMax: number;
  ordem: Ordem;
}

const FILTROS_INICIAIS: Filtros = {
  promocao: false,
  generos: [],
  precoMax: PRECO_MAX,
  ordem: "relevancia",
};

/**
 * Normaliza texto para comparação de busca.
 *
 * PROBLEMA QUE RESOLVE
 * Comparar com `includes()` cru falha em três casos:
 *
 *   "zelda"   vs "The Legend of Zelda"  → funciona (substring)
 *   "Zelda"   vs "The Legend of Zelda"  → falha (maiúscula)
 *   "pokemon" vs "Pokémon"              → falha (acento)
 *
 * COMO O NFD FUNCIONA
 * `.normalize("NFD")` decompoe cada caractere acentuado em dois:
 * "é" vira "e" + acento combinante (U+0301). Depois removemos só os
 * acentos combinantes (faixa U+0300–U+036F) — a letra permanece.
 *
 *   "Pokémon"     → "pokemon"
 *   "DOOM Eternal" → "doom eternal"
 *   "Ação"        → "acao"
 */
function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * "R$ 1.234,56" → 1234.56
 *
 * O backend devolve o preço já formatado como string. Para ordenar e
 * filtrar por valor, precisamos do número. Remover tudo que não é dígito
 * dá "123456" (o ponto é separador de milhar em pt-BR, não decimal),
 * então dividir por 100 reconstrói o valor.
 */
function precoNumerico(precoFormatado: string): number {
  const digitos = precoFormatado.replace(/\D/g, "");
  const valor = Number(digitos) / 100;
  return Number.isFinite(valor) ? valor : 0;
}

/**
 * Janela de números ao redor da página atual.
 *   página 1   → [1] [2] [3] [4] [5]
 *   página 50  → [48] [49] [50] [51] [52]
 */
function janelaDePaginas(atual: number, total: number): number[] {
  if (total <= JANELA_PAGINAS) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const metade = Math.floor(JANELA_PAGINAS / 2);

  let inicio = atual - metade;
  if (inicio < 1) inicio = 1;

  let fim = inicio + JANELA_PAGINAS - 1;
  if (fim > total) {
    fim = total;
    inicio = total - JANELA_PAGINAS + 1;
  }

  return Array.from({ length: fim - inicio + 1 }, (_, i) => inicio + i);
}

export function Catalog() {
  /**
   * O catálogo INTEIRO vive aqui. Toda filtragem e ordenação acontece
   * sobre este array, em memória — nenhuma requisição a mais depois da
   * carga inicial.
   */
  const [todos, setTodos] = useState<GameSummary[]>([]);
  const [status, setStatus] = useState<Status>("carregando");
  const [progresso, setProgresso] = useState({ carregados: 0, total: 0 });

  const [filtros, setFiltros] = useState<Filtros>(FILTROS_INICIAIS);
  const [pagina, setPagina] = useState(1);
  const [carrinho, setCarrinho] = useState<number[]>([]);

  /**
   * A BUSCA VIVE NA URL, não em useState.
   *
   * Por que: o Header (presente em toda página) manda o termo via
   * `/catalog?busca=zelda`. Se a busca fosse estado local, o catálogo
   * precisaria de um useEffect para sincronizar URL → estado — e isso
   * seria mais um caso de setState síncrono dentro de efeito.
   *
   * Com a URL como fonte única, tudo vem de graça:
   *   - funciona ao chegar de outra página
   *   - link compartilhável
   *   - F5 preserva o termo
   *   - botão Voltar do navegador funciona
   *   - input do catálogo e busca do header usam o MESMO dado
   */
  const [searchParams, setSearchParams] = useSearchParams();
  const busca = searchParams.get("busca") ?? "";

  // Carga única. Sem dependências: roda uma vez ao montar.
  useEffect(() => {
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

  // ---------------------------------------------------------------------
  // GÊNEROS DISPONÍVEIS — derivados do array em memória
  //
  // Nenhum endpoint extra: contamos quantas vezes cada gênero aparece e
  // ordenamos do mais comum ao menos. Gênero com poucos jogos sai, senão
  // a sidebar enche de opção que retorna 2 resultados.
  // ---------------------------------------------------------------------
  const generosDisponiveis = useMemo(() => {
    const contagem = new Map<string, number>();

    for (const jogo of todos) {
      for (const genero of jogo.genres) {
        const nome = genero.description;
        contagem.set(nome, (contagem.get(nome) ?? 0) + 1);
      }
    }

    return [...contagem.entries()]
      .filter(([, qtd]) => qtd >= MIN_JOGOS_POR_GENERO)
      .sort((a, b) => b[1] - a[1])
      .map(([nome, quantidade]) => ({ nome, quantidade }));
  }, [todos]);

  // ---------------------------------------------------------------------
  // FILTRO
  //
  // `useMemo` evita refazer a varredura de 2476 itens a cada render — só
  // recalcula quando `todos`, `filtros` ou `busca` mudam de verdade.
  // ---------------------------------------------------------------------
  const filtrados = useMemo(() => {
    let resultado = todos;

    if (filtros.promocao) {
      resultado = resultado.filter((jogo) => jogo.discountPercent > 0);
    }

    if (filtros.generos.length > 0) {
      // `.some` = o jogo entra se tiver QUALQUER um dos gêneros marcados
      resultado = resultado.filter((jogo) =>
        jogo.genres.some((g) => filtros.generos.includes(g.description)),
      );
    }

    if (filtros.precoMax < PRECO_MAX) {
      resultado = resultado.filter(
        (jogo) => precoNumerico(jogo.price) <= filtros.precoMax,
      );
    }

    /**
     * BUSCA TEXTUAL — compara contra nome E gêneros.
     *
     * Incluir gênero evita a experiência confusa de digitar "rpg" e não
     * achar nada, sendo que existem centenas de jogos com esse gênero.
     *
     * Normalizamos dos DOIS lados: o termo digitado e o texto do jogo.
     * Sem isso, "pokemon" não acharia "Pokémon".
     */
    const termo = normalizar(busca);

    if (termo !== "") {
      resultado = resultado.filter((jogo) => {
        if (normalizar(jogo.gameName).includes(termo)) return true;

        return jogo.genres.some((g) =>
          normalizar(g.description).includes(termo),
        );
      });
    }

    return resultado;
  }, [todos, filtros, busca]);

  // ---------------------------------------------------------------------
  // ORDENAÇÃO — sempre sobre uma CÓPIA
  //
  // `.sort()` muta o array no lugar. Ordenar `filtrados` direto mutaria o
  // resultado do useMemo, e o React passaria a comparar referências já
  // alteradas — bug silencioso e difícil de rastrear.
  // ---------------------------------------------------------------------
  const ordenados = useMemo(() => {
    const copia = [...filtrados];

    switch (filtros.ordem) {
      case "preco_asc":
        return copia.sort(
          (a, b) => precoNumerico(a.price) - precoNumerico(b.price),
        );

      case "preco_desc":
        return copia.sort(
          (a, b) => precoNumerico(b.price) - precoNumerico(a.price),
        );

      case "desconto":
        return copia.sort((a, b) => b.discountPercent - a.discountPercent);

      case "nome":
        return copia.sort((a, b) =>
          a.gameName.localeCompare(b.gameName, "pt-BR"),
        );

      case "relevancia":
      default:
        // O backend já devolve em `positive DESC`. Manter a ordem de
        // chegada preserva a relevância sem reordenar nada.
        return copia;
    }
  }, [filtrados, filtros.ordem]);

  // ---------------------------------------------------------------------
  // PAGINAÇÃO — derivada da lista já filtrada e ordenada
  // ---------------------------------------------------------------------
  const totalPaginas = Math.max(1, Math.ceil(ordenados.length / POR_PAGINA));

  /**
   * Clamp: se você estava na página 40 e marca um filtro que reduz para
   * 2 páginas, `pagina` continua 40 e o slice devolveria vazio.
   * `Math.min` traz de volta para a última página válida — sem setState.
   */
  const paginaAtual = Math.min(pagina, totalPaginas);

  const inicio = (paginaAtual - 1) * POR_PAGINA;
  const jogosDaPagina = ordenados.slice(inicio, inicio + POR_PAGINA);

  // ---------------------------------------------------------------------

  /** Qualquer mudança de filtro volta para a página 1. */
  const aplicarFiltro = (mudanca: Partial<Filtros>) => {
    setFiltros((atual) => ({ ...atual, ...mudanca }));
    setPagina(1);
  };

  /**
   * Escreve a busca na URL.
   *
   * `replace: true` evita criar uma entrada no histórico por tecla —
   * sem isso, digitar "zelda" deixaria 5 entradas no botão Voltar
   * ("?busca=z", "?busca=ze", ...).
   */
  const definirBusca = (valor: string) => {
    const novos = new URLSearchParams(searchParams);

    if (valor === "") novos.delete("busca");
    else novos.set("busca", valor);

    setSearchParams(novos, { replace: true });
    setPagina(1);
  };

  const alternarGenero = (genero: string) => {
    setFiltros((atual) => ({
      ...atual,
      generos: atual.generos.includes(genero)
        ? atual.generos.filter((g) => g !== genero)
        : [...atual.generos, genero],
    }));
    setPagina(1);
  };

  const alternarCarrinho = (id: number) => {
    setCarrinho((atual) =>
      atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id],
    );
  };

  const irParaPagina = (nova: number) => {
    setPagina(nova);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const limparTudo = () => {
    setFiltros(FILTROS_INICIAIS);
    setPagina(1);
    // Limpa também a busca, que vive na URL
    setSearchParams({}, { replace: true });
  };

  const filtrosAtivos =
    (busca.trim() !== "" ? 1 : 0) +
    (filtros.promocao ? 1 : 0) +
    filtros.generos.length +
    (filtros.precoMax < PRECO_MAX ? 1 : 0) +
    (filtros.ordem !== "relevancia" ? 1 : 0);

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
          <div className={classes.catalogFiltersContainer}>
            <div className={classes.promoSwitchContainer}>
              <Label htmlFor="promocoes-switch">Somente promoções</Label>
              <Switch
                id="promocoes-switch"
                className={classes.promoSwitch}
                checked={filtros.promocao}
                onCheckedChange={(valor: boolean) =>
                  aplicarFiltro({ promocao: valor })
                }
              />
            </div>

            <div className={classes.filterGroup}>
              <h3>Gênero</h3>
              <div className={classes.filterItemWrapper}>
                {status === "pronto" &&
                  generosDisponiveis.map(({ nome, quantidade }) => (
                    <Label
                      key={nome}
                      htmlFor={`genero-${nome}`}
                      className={classes.filterItem}
                    >
                      <Checkbox
                        id={`genero-${nome}`}
                        className={classes.filterCheckbox}
                        checked={filtros.generos.includes(nome)}
                        onCheckedChange={() => alternarGenero(nome)}
                      />
                      <p>
                        {nome}{" "}
                        <span className={classes.filterCount}>
                          ({quantidade})
                        </span>
                      </p>
                    </Label>
                  ))}

                {status === "carregando" && (
                  <p className={classes.filterEmpty}>Carregando gêneros...</p>
                )}
              </div>
            </div>

            <hr />

            <div className={classes.filterGroup}>
              <h3>Preço máximo</h3>
              <div className={classes.filterItemWrapper}>
                <label htmlFor="preco-max" className={classes.priceFilterLabel}>
                  Até{" "}
                  {filtros.precoMax >= PRECO_MAX
                    ? "qualquer valor"
                    : `R$ ${filtros.precoMax}`}
                </label>
                <input
                  id="preco-max"
                  type="range"
                  min={PRECO_MIN}
                  max={PRECO_MAX}
                  step={10}
                  value={filtros.precoMax}
                  onChange={(e) =>
                    aplicarFiltro({ precoMax: Number(e.target.value) })
                  }
                  className={classes.priceRange}
                />
              </div>
            </div>

            {filtrosAtivos > 0 && (
              <button
                type="button"
                className={classes.limparFiltros}
                onClick={limparTudo}
              >
                Limpar filtros ({filtrosAtivos})
              </button>
            )}
          </div>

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
              <p className="text-white p-10">
                Não foi possível carregar o catálogo. Tente novamente.
              </p>
            )}

            {status === "carregando" && (
              <p className="text-white p-10">
                Carregando catálogo...
                {progresso.total > 0 &&
                  ` (${progresso.carregados} de ${progresso.total})`}
              </p>
            )}

            {status === "pronto" && ordenados.length === 0 && (
              <p className="text-white p-10">
                {busca.trim() !== ""
                  ? `Nenhum jogo encontrado para "${busca}".`
                  : "Nenhum jogo encontrado com esses filtros."}
              </p>
            )}

            {status === "pronto" && ordenados.length > 0 && (
              <>
                <div className={classes.catalogGamesWrapper}>
                  {jogosDaPagina.map((jogo) => {
                    const noCarrinho = carrinho.includes(jogo.id);

                    return (
                      <Link
                        key={jogo.id}
                        to={`/games/gamepage/${jogo.id}`}
                        className={classes.gamecard}
                      >
                        <div className={classes.cardImageContainer}>
                          {jogo.discountPercent > 0 && (
                            <span className={classes.promoBadge}>
                              -{jogo.discountPercent}%
                            </span>
                          )}
                          <img
                            src={jogo.headerImage}
                            alt={`Capa de ${jogo.gameName}`}
                          />
                        </div>

                        <div className={classes.gameInfoWrapper}>
                          <div className={classes.gameInfo}>
                            <h1>{jogo.gameName}</h1>
                            <p>
                              {jogo.genres
                                .slice(0, 2)
                                .map((g) => g.description)
                                .join(" · ")}
                            </p>
                          </div>
                          <div className={classes.gamePrice}>
                            {jogo.discountPercent > 0 && (
                              <p>{jogo.initialPrice}</p>
                            )}
                            <span>{jogo.price}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            alternarCarrinho(jogo.id);
                          }}
                          className={
                            noCarrinho
                              ? classes.inCartButton
                              : classes.addToCartButton
                          }
                        >
                          {noCarrinho ? (
                            <>
                              <Check /> No carrinho
                            </>
                          ) : (
                            <>
                              <ShoppingCart /> Adicionar ao carrinho
                            </>
                          )}
                        </button>
                      </Link>
                    );
                  })}
                </div>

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
