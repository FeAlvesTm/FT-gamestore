import { useNavigate } from "react-router";
import type { GameSummary } from "@/services/gamesService";
import { useUser } from "@/context/useUser";
import { useCart } from "@/context/useCart";

export function useAdicionarAoCarrinho() {
  const { user } = useUser();
  const { switchGame } = useCart();
  const navigate = useNavigate();

  return (game: GameSummary) => {
    if (!user) {
      navigate("/login");
      return;
    }

    switchGame(game);
  };
}
