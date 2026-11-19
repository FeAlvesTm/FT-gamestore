import classes from "./Footer.module.css";
import { Link } from "react-router";

export function Footer() {
  return (
    <footer className={classes.footer}>
      <div className={classes.footerContainer}>
        <div className={classes.brandColumn}>
          <a className={classes.storeTitle}>
            FT <span className={classes.goldText}>Gamestore</span>
          </a>
          <p className="text-sm text-gray-400 max-w-[200px] leading-relaxed">
            Jogos digitais com entrega instantânea, preços justos e uma
            comunidade que respira games.
          </p>
        </div>

        <div className={classes.linkColumn}>
          <h3 className={classes.columnTitle}>Loja</h3>
          <ul className={classes.linkList}>
            <Link to="/catalog" className={classes.footerLink}>
              Jogos
            </Link>
          </ul>
        </div>

        <div className={classes.linkColumn}>
          <h3 className={classes.columnTitle}>Empresa</h3>
          <ul className={classes.linkList}>
            <Link to="/about" className={classes.footerLink}>
              Sobre Nós
            </Link>
          </ul>
        </div>

        <div className={classes.linkColumn}>
          <h3 className={classes.columnTitle}>Conta</h3>
          <ul className={classes.linkList}>
            <Link to="/login" className={classes.footerLink}>
              Log In
            </Link>
            <Link to="/register" className={classes.footerLink}>
              Register
            </Link>
          </ul>
        </div>
      </div>

      <div className={classes.footerBottom}>
        <p>
          &copy; {new Date().getFullYear()} FT GameStore. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
