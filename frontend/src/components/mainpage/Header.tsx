import classes from "./Header.module.css";
import { useLocation } from "react-router";

export function Header() {
  const location = useLocation();
  const isAuthPage =
    location.pathname === "/login" || location.pathname === "/register";
  return (
    <>
      <header
        className={`${
          isAuthPage ? classes.authStoreHeader : classes.bgStoreHeader
        }`}
      >
        <a className={classes.storeTitle}>
          FT <span className={classes.goldText}>Gamestore</span>
        </a>
        {!isAuthPage && (
          <nav className={classes.headerNav}>
            <a>Jogos</a>
            <a>Sobre nós</a>
          </nav>
        )}
        <div className="hidden items-center gap-5 md:flex">
          <form role="search" className={classes.searchBar} action="/">
            {/* 💡 A barra no final do input abaixo foi adicionada para corrigir o erro! */}
            <input
              type="search"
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
                xmlns="http://w3.org"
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
          <a className={classes.loginButton} href="/login">
            Log In
          </a>
          <a className={classes.registerButton} href="/register">
            Register
          </a>
        </div>
      </header>
    </>
  );
}
