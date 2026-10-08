import classes from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={classes.footer}>
      <div className={classes.footerContainer}>
        {/* COLUNA 1: Ocupa exatamente 500px */}
        <div className={classes.brandColumn}>
          <a className={classes.storeTitle}>
            FT <span className={classes.goldText}>Gamestore</span>
          </a>
          <p className="text-sm text-gray-400 max-w-[400px] leading-relaxed">
            Jogos digitais com entrega instantânea, preços justos e uma
            comunidade que respira games.
          </p>
        </div>

        {/* COLUNA 2: Divide o espaço restante */}
        <div className={classes.linkColumn}>
          <h3 className={classes.columnTitle}>Loja</h3>
          <ul className={classes.linkList}>
            <li className={classes.footerLink}>Jogos</li>
            <li className={classes.footerLink}>Ofertas</li>
            <li className={classes.footerLink}>Categorias</li>
          </ul>
        </div>

        {/* COLUNA 3: Divide o espaço restante */}
        <div className={classes.linkColumn}>
          <h3 className={classes.columnTitle}>Empresa</h3>
          <ul className={classes.linkList}>
            <li className={classes.footerLink}>Sobre Nós</li>
          </ul>
        </div>

        {/* COLUNA 4: Divide o espaço restante */}
        <div className={classes.linkColumn}>
          <h3 className={classes.columnTitle}>Conta</h3>
          <ul className={classes.linkList}>
            <li className={classes.footerLink}>Log In</li>
            <li className={classes.footerLink}>Register</li>
          </ul>
        </div>
      </div>

      {/* Barra de Direitos Autorais */}
      <div className={classes.footerBottom}>
        <p>
          &copy; {new Date().getFullYear()} FT GameStore. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
