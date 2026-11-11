import type { GameSummary } from "@/services/gamesService";

export interface CartItem {
  id: number;
  gameName: string;
  headerImage: string;
  price: number;
  originalPrice: number;
  discount: number;
}

export interface CartContextValue {
  items: CartItem[];
  addGame: (game: GameSummary) => void;
  removeGame: (id: number) => void;
  clean: () => void;
  verify: (id: number) => boolean;
  switchGame: (jogo: GameSummary) => void;
  quantity: number;
  total: number;
  cartActive: boolean;
  showCart: () => void;
  hideCart: () => void;
}
