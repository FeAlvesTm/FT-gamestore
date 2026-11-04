import type { Filtros, Ordem } from "./catalogTypes";
import { PRECO_MAX, MAX_TAGS_NA_SIDEBAR } from "./catalogTypes";
import type { GameSummary } from "../../../services/gamesService";

/** Tags com menos jogos que isto não entram na sidebar. */
const MIN_JOGOS_POR_TAG = 3;

export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function precoNumerico(precoFormatado: string): number {
  const digitos = precoFormatado.replace(/\D/g, "");
  const valor = Number(digitos) / 100;
  return Number.isFinite(valor) ? valor : 0;
}

export interface TagDisponivel {
  nome: string;
  quantidade: number;
}

/**
 * Conta as tags mais frequentes do catálogo.
 *
 * Duas diferenças em relação à versão de gênero:
 *  - corta em MAX_TAGS_NA_SIDEBAR (a Steam tem centenas de tags; gênero
 *    eram só 12 e cabiam todos)
 *  - ordena por frequência, então a sidebar mostra o que o catálogo tem
 *    de fato, não o que a Steam tem de catálogo global
 */
export function contarTags(todos: GameSummary[]): TagDisponivel[] {
  const contagem = new Map<string, number>();

  for (const jogo of todos) {
    for (const tag of jogo.tags) {
      const nome = tag.description;
      contagem.set(nome, (contagem.get(nome) ?? 0) + 1);
    }
  }

  return [...contagem.entries()]
    .filter(([, qtd]) => qtd >= MIN_JOGOS_POR_TAG)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_TAGS_NA_SIDEBAR)
    .map(([nome, quantidade]) => ({ nome, quantidade }));
}

export function filtrarJogos(
  todos: GameSummary[],
  filtros: Filtros,
  busca: string,
): GameSummary[] {
  let resultado = todos;

  if (filtros.promocao) {
    resultado = resultado.filter((jogo) => jogo.discountPercent > 0);
  }

  if (filtros.tags.length > 0) {
    resultado = resultado.filter((jogo) =>
      jogo.tags.some((t) => filtros.tags.includes(t.description)),
    );
  }

  if (filtros.precoMax < PRECO_MAX) {
    resultado = resultado.filter(
      (jogo) => precoNumerico(jogo.price) <= filtros.precoMax,
    );
  }

  const termo = normalizar(busca);

  if (termo !== "") {
    resultado = resultado.filter((jogo) => {
      if (normalizar(jogo.gameName).includes(termo)) return true;

      return jogo.tags.some((t) => normalizar(t.description).includes(termo));
    });
  }

  return resultado;
}

export function ordenarJogos(
  jogos: GameSummary[],
  ordem: Ordem,
): GameSummary[] {
  const copia = [...jogos];

  switch (ordem) {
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
      // O backend já devolve em `positive DESC`. Não reordenar preserva.
      return copia;
  }
}

const JANELA_PAGINAS = 10;

export function janelaDePaginas(atual: number, total: number): number[] {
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
