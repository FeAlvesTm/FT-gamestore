import classes from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={classes.footer}>
      <div className={classes.footerContainer}>
        <div className={classes.brandColumn}>
          <a className={classes.storeTitle}>
            FT <span className={classes.goldText}>Gamestore</span>
          </a>
          <p className="text-sm text-gray-400 max-w-[400px] leading-relaxed">
            Jogos digitais com entrega instantânea, preços justos e uma
            comunidade que respira games.
          </p>
        </div>

        <div className={classes.linkColumn}>
          <h3 className={classes.columnTitle}>Loja</h3>
          <ul className={classes.linkList}>
            <li className={classes.footerLink}>Jogos</li>
            <li className={classes.footerLink}>Ofertas</li>
            <li className={classes.footerLink}>Categorias</li>
          </ul>
        </div>

        <div className={classes.linkColumn}>
          <h3 className={classes.columnTitle}>Empresa</h3>
          <ul className={classes.linkList}>
            <li className={classes.footerLink}>Sobre Nós</li>
          </ul>
        </div>

        <div className={classes.linkColumn}>
          <h3 className={classes.columnTitle}>Conta</h3>
          <ul className={classes.linkList}>
            <li className={classes.footerLink}>Log In</li>
            <li className={classes.footerLink}>Register</li>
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
