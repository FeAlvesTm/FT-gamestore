import classes from "./CriticBadge.module.css";

interface CriticBadgeProps {
  score: number;
}

type Faixa = {
  rotulo: string;
  variante: "aclamado" | "muitoBom" | "recomendado" | "misto" | "desfavoravel";
};

function faixaDoScore(score: number): Faixa {
  if (score >= 90) return { rotulo: "Aclamado", variante: "aclamado" };
  if (score >= 80) return { rotulo: "Muito bom", variante: "muitoBom" };
  if (score >= 70) return { rotulo: "Recomendado", variante: "recomendado" };
  if (score >= 50) return { rotulo: "Misto", variante: "misto" };
  return { rotulo: "Desfavorável", variante: "desfavoravel" };
}

export function CriticBadge({ score }: CriticBadgeProps) {
  const { rotulo, variante } = faixaDoScore(score);

  return (
    <div className={`${classes.selo} ${classes[variante]}`}>
      <span className={classes.seloRotulo}>{rotulo}</span>
      <span className={classes.seloNota}>{score}</span>
    </div>
  );
}
