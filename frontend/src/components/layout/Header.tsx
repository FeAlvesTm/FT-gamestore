import classes from "./Header.module.css";
import { useLocation, Link, useNavigate } from "react-router";
import { useState, type FormEvent } from "react";
import { useUser } from "@/context/useUser";
import { CartBadge } from "./CartBadge";

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, carregando, sair } = useUser();

  const isAuthPage =
    location.pathname === "/login" || location.pathname === "/register";

  const estaNoCatalogo = location.pathname === "/catalog";

  const [termo, setTermo] = useState("");

  const buscar = (e: FormEvent) => {
    e.preventDefault();

    const texto = termo.trim();

    if (texto === "") {
      navigate("/catalog");
      return;
    }

    navigate(`/catalog?busca=${encodeURIComponent(texto)}`);

    setTermo("");
  };

  return (
    <header
      className={`${
        isAuthPage ? classes.authStoreHeader : classes.bgStoreHeader
      }`}
    >
      <Link to="/" className={classes.storeTitle}>
        FT <span className={classes.goldText}>Gamestore</span>
      </Link>

      {!isAuthPage && (
        <nav className={classes.headerNav}>
          <Link to="/catalog">Jogos</Link>
          <Link to="/games/gamepage/1091500">Jogo</Link>
          <Link to="/about">Sobre nós</Link>
        </nav>
      )}

      {!isAuthPage && (
        <div className="hidden items-center gap-5 md:flex">
          {!estaNoCatalogo && (
            <form role="search" className={classes.searchBar} onSubmit={buscar}>
              <input
                type="search"
                value={termo}
                onChange={(e) => setTermo(e.target.value)}
                placeholder="Buscar jogos"
                aria-label="Buscar jogos"
                className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-white outline-none font-semibold placeholder:text-gray-400"
                name="q"
              />
              <button
                type="submit"
                aria-label="Pesquisar"
                className="flex h-full w-10 items-center justify-center border-l border-gray-600 text-gray-400 transition-colors hover:text-white"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="lucide lucide-search size-4"
                  aria-hidden="true"
                >
                  <path d="m21 21-4.34-4.34"></path>
                  <circle cx="11" cy="11" r="8"></circle>
                </svg>
              </button>
            </form>
          )}
          {!carregando && !user && (
            <>
              <Link to="/login" className={classes.loginButton}>
                Entrar
              </Link>
              <Link to="/register" className={classes.registerButton}>
                Criar Conta
              </Link>
            </>
          )}

          {user && (
            <>
              <CartBadge />
              <Link to="/account" className={classes.loginButton}>
                {user.name.split(" ")[0]}
              </Link>
              <button
                type="button"
                onClick={sair}
                className={classes.registerButton}
              >
                Sair
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
}
