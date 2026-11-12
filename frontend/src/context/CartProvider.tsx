import { useState, useEffect, type ReactNode } from "react";
import type { GameSummary } from "@/services/gamesService";
import { precoNumerico } from "@/lib/preco";
import { useUser } from "./useUser";
import { CartContext } from "./CartContext";
import type { CartContextValue, CartItem } from "./cartTypes";

function userKey(userId: number) {
  return `FTGamestore:CarrinhoDoUsuario${userId}`;
}

function isValidItem(valor: unknown): valor is CartItem {
  if (typeof valor !== "object" || valor === null) return false;
  const item = valor as Record<string, unknown>;
  return (
    typeof item.id === "number" &&
    typeof item.gameName === "string" &&
    typeof item.price === "number" &&
    typeof item.originalPrice === "number" &&
    typeof item.discount === "number"
  );
}

function readCart(userId: number | undefined): CartItem[] {
  if (!userId) return [];

  try {
    const bruto = localStorage.getItem(userKey(userId));
    if (!bruto) return [];

    const dados: unknown = JSON.parse(bruto);
    if (!Array.isArray(dados)) return [];

    return dados.filter(isValidItem);
  } catch {
    return [];
  }
}

function toCartItem(game: GameSummary): CartItem {
  return {
    id: Number(game.id),
    gameName: game.gameName,
    headerImage: game.headerImage,
    price: precoNumerico(game.price),
    originalPrice: precoNumerico(game.initialPrice),
    discount: game.discountPercent,
  };
}

function InternCartProvider({
  userId,
  children,
}: {
  userId: number | undefined;
  children: ReactNode;
}) {
  const [items, setItems] = useState<CartItem[]>(() => readCart(userId));
  const [cartActive, setCartActive] = useState(false);

  useEffect(() => {
    if (!userId) return;
    localStorage.setItem(userKey(userId), JSON.stringify(items));
  }, [items, userId]);

  const removeGame = (id: number) => {
    setItems((atual) => atual.filter((i) => i.id !== Number(id)));
  };

  const addGame = (game: GameSummary) => {
    if (!userId) return;

    const id = Number(game.id);

    setItems((atual) =>
      atual.some((i) => i.id === id) ? atual : [...atual, toCartItem(game)],
    );
    setCartActive(true);
  };

  const switchGame = (game: GameSummary) => {
    const id = Number(game.id);

    if (items.some((i) => i.id === id)) {
      removeGame(id);
      return;
    }

    addGame(game);
  };

  const clean = () => {
    setItems([]);
  };

  const verify = (id: number) => items.some((i) => i.id === Number(id));

  const total = items.reduce((soma, item) => soma + item.price, 0);

  const value: CartContextValue = {
    items,
    addGame,
    removeGame,
    clean,
    verify,
    switchGame,
    total,
    quantity: items.length,
    cartActive,
    showCart: () => setCartActive(true),
    hideCart: () => setCartActive(false),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useUser();

  return (
    <InternCartProvider key={user?.id ?? "anon"} userId={user?.id}>
      {children}
    </InternCartProvider>
  );
}
