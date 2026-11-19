export type Status = "carregando" | "pronto" | "erro";

export type Ordem =
  | "relevancia"
  | "preco_asc"
  | "preco_desc"
  | "desconto"
  | "nome";

export interface Filtros {
  promocao: boolean;
  tags: string[];
  precoMax: number;
  ordem: Ordem;
}

export const MAX_TAGS_NA_SIDEBAR = 200;

export const PRECO_MIN = 10;
export const PRECO_MAX = 700;
