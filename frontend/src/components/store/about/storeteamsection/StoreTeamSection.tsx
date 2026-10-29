import classes from "./StoreTeamSection.module.css";

export function StoreTeamSection() {
  return (
    <section className={classes.storeTeamSection}>
      <div className={classes.storeTeamContent}>
        <div className={classes.storeTeamTitle}>
          <h1>Nossa Equipe</h1>
        </div>
        <div className={classes.teamMembersWrapper}>
          <div className={classes.teamMemberItem}>
            <img
              className={classes.teamMemberImage}
              src="/felipe-user.jpg"
              alt="Felipe Temotio"
            />
            <h1>Felipe Temotio</h1>
            <span>Fundador & CEO</span>
            <p>Jogo favorito: Elden Ring</p>
          </div>
          <div className={classes.teamMemberItem}>
            <img
              className={classes.teamMemberImage}
              src="/geysa-user.jpg"
              alt="Mariana Fernandes"
            />
            <h1>Mariana Fernandes</h1>
            <span>Curadoria de jogos</span>
            <p>Jogo favorito: Hollow Knight</p>
          </div>
          <div className={classes.teamMemberItem}>
            <img
              className={classes.teamMemberImage}
              src="/lucas-user.jpg"
              alt="Lucas Silva"
            />
            <h1>Lucas Silva</h1>
            <span>Desenvolvimento</span>
            <p>Jogo favorito: Cyberpunk 2077</p>
          </div>
          <div className={classes.teamMemberItem}>
            <img
              className={classes.teamMemberImage}
              src="/ana-user.jpg"
              alt="Ana Schmidt"
            />
            <h1>Ana Schmidt</h1>
            <span>Atendimento & Comunidade</span>
            <p>Jogo favorito: Baldur's Gate 3</p>
          </div>
        </div>
      </div>
    </section>
  );
}
