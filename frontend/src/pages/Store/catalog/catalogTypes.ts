export type Status = "carregando" | "pronto" | "erro";

export type Ordem =
  | "relevancia"
  | "preco_asc"
  | "preco_desc"
  | "desconto"
  | "nome";

export interface Filtros {
  promocao: boolean;
  /** Tags selecionadas (CSV de cada jogo vem do banco). */
  tags: string[];
  precoMax: number;
  ordem: Ordem;
}

/**
 * Quantas tags a sidebar lista.
 *
 * A Steam tem centenas de tags; listar todas inviabiliza a barra lateral.
 * Pegamos as mais frequentes no catálogo.
 */
export const MAX_TAGS_NA_SIDEBAR = 200;

/** Faixa do slider de preço, em reais. */
export const PRECO_MIN = 10;
export const PRECO_MAX = 700;
