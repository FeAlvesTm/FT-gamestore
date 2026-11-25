import classes from "./Header.module.css";
import { useLocation, Link, useNavigate } from "react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Menu, X } from "lucide-react";
import { useUser } from "@/context/useUser";
import { useCart } from "@/context/useCart";
import { CartBadge } from "./CartBadge";

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, carregando, sair } = useUser();
  const { quantity, showCart } = useCart();

  const isAuthPage =
    location.pathname === "/login" || location.pathname === "/register";

  const estaNoCatalogo = location.pathname === "/catalog";

  const [termo, setTermo] = useState("");
  const [menuAberto, setMenuAberto] = useState(false);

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

  useEffect(() => {
    if (!menuAberto) return;

    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setMenuAberto(false);
    };

    window.addEventListener("keydown", aoTeclar);

    return () => window.removeEventListener("keydown", aoTeclar);
  }, [menuAberto]);

  useEffect(() => {
    setMenuAberto(false);
  }, [location.pathname]);

  const fecharMenu = () => setMenuAberto(false);

  const abrirCarrinhoDoMenu = () => {
    fecharMenu();
    showCart();
  };

  const sairDoMenu = async () => {
    fecharMenu();
    await sair();
  };

  return (
    <>
      <header
        className={`${
          isAuthPage ? classes.authStoreHeader : classes.bgStoreHeader
        }`}
      >
        <Link to="/" className={classes.storeTitle} onClick={fecharMenu}>
          FT <span className={classes.goldText}>Gamestore</span>
        </Link>

        {!isAuthPage && (
          <nav className={classes.headerNav}>
            <Link to="/catalog">Jogos</Link>
            <Link to="/about">Sobre nós</Link>
          </nav>
        )}

        {!isAuthPage && (
          <div className={classes.headerAcoes}>
            {!estaNoCatalogo && (
              <form
                role="search"
                className={classes.searchBar}
                onSubmit={buscar}
              >
                <input
                  type="search"
                  value={termo}
                  onChange={(e) => setTermo(e.target.value)}
                  placeholder="Buscar jogos"
                  aria-label="Buscar jogos"
                  className={classes.searchInput}
                  name="q"
                />
                <button
                  type="submit"
                  aria-label="Pesquisar"
                  className={classes.searchButton}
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
                    className="size-4"
                    aria-hidden="true"
                  >
                    <path d="m21 21-4.34-4.34"></path>
                    <circle cx="11" cy="11" r="8"></circle>
                  </svg>
                </button>
              </form>
            )}

            {!carregando && !user && (
              <Link
                to="/login"
                className={`${classes.loginButton} ${classes.entrarDesktop}`}
              >
                Entrar
              </Link>
            )}

            {user && (
              <div className={classes.carrinhoDesktop}>
                <CartBadge />
              </div>
            )}

            {user && (
              <Link to="/account" className={classes.loginButton}>
                {user.name.split(" ")[0]}
              </Link>
            )}

            <button
              type="button"
              className={classes.hamburguer}
              onClick={() => setMenuAberto((v) => !v)}
              aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
              aria-expanded={menuAberto}
              aria-controls="menu-mobile"
            >
              {menuAberto ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        )}
      </header>

      {!isAuthPage && (
        <>
          <div
            className={`${classes.menuOverlay} ${
              menuAberto ? classes.menuOverlayAberto : ""
            }`}
            onClick={fecharMenu}
            aria-hidden="true"
          />

          <div
            id="menu-mobile"
            className={`${classes.menuDrawer} ${
              menuAberto ? classes.menuDrawerAberto : ""
            }`}
            aria-hidden={!menuAberto}
          >
            <Link to="/catalog" onClick={fecharMenu}>
              Jogos
            </Link>
            <Link to="/about" onClick={fecharMenu}>
              Sobre nós
            </Link>

            {user && (
              <>
                <hr />
                <button
                  type="button"
                  onClick={abrirCarrinhoDoMenu}
                  className={classes.menuItemCarrinho}
                >
                  <span>Carrinho</span>
                  <span>{quantity}</span>
                </button>
                <button type="button" onClick={sairDoMenu}>
                  Sair
                </button>
              </>
            )}

            {!carregando && !user && (
              <>
                <hr />
                <Link to="/login" onClick={fecharMenu}>
                  Entrar
                </Link>
                <Link to="/register" onClick={fecharMenu}>
                  Criar Conta
                </Link>
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
