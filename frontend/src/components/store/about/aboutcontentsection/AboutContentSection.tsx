import classes from "./AboutContentSection.module.css";

export function AboutContentSection() {
  return (
    <section className={classes.aboutContentSection}>
      <div className={classes.aboutContentTitle}>
        <h1>Nossa história</h1>
      </div>
      <div className={classes.aboutContent}>
        <div className={classes.aboutTextWrapper}>
          <p>
            Tudo começou com um grupo de amigos que passava as madrugadas
            jogando online e reclamando das mesmas coisas: preços em dólar,
            chaves que demoravam a chegar e lojas que pareciam não ligar para
            quem estava comprando.
          </p>
          <p>
            Decidimos fazer diferente. Criamos a FT Gamestore com uma ideia
            simples: tratar cada cliente como a gente gostaria de ser tratado.
            Isso significa catálogo curado, preços pensados para o Brasil,
            entrega instantânea e informação de verdade sobre cada jogo, de
            requisitos de sistema a reviews da comunidade.
          </p>
          <p>
            Hoje seguimos com o mesmo espírito de quando começamos: apaixonados
            por jogos e obcecados em oferecer a melhor experiência de compra
            possível.
          </p>
        </div>
        <div className={classes.aboutContentImageContainer}>
          <img src="/store-team.jpg" alt="Equipe da FT Gamestore" />
        </div>
      </div>
    </section>
  );
}
