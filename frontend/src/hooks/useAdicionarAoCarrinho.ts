import { useNavigate } from "react-router";
import type { GameSummary } from "@/services/gamesService";
import { useUser } from "@/context/useUser";
import { useCart } from "@/context/useCart";
import { useBiblioteca } from "./useBiblioteca";

export function useAdicionarAoCarrinho() {
  const { user, carregando } = useUser();
  const { switchGame } = useCart();
  const { tem } = useBiblioteca();
  const navigate = useNavigate();

  return (game: GameSummary) => {
    if (carregando) return;

    if (!user) {
      navigate("/login");
      return;
    }

    if (tem(game.id)) return;

    switchGame(game);
  };
}
