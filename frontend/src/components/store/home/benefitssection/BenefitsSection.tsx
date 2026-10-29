import classes from "./BenefitsSection.module.css";
import { Tag, Zap, ShieldCheck, Headset } from "lucide-react";

export function BenefitsSection() {
  return (
    <section className={classes.benefitsSection}>
      <div className={classes.benefitsContainer}>
        <div className={classes.benefitsTitleContainer}>
          <h1 className={classes.benefitsTitle}>
            Por que comprar na FT Gamestore
          </h1>
        </div>
        <div className={classes.benefitsCardsContainer}>
          <div className={classes.benefitCard}>
            <Zap className={classes.benefitCardIcon} />
            <h1>Entrega instantânea</h1>
            <p>
              Sua chave chega no e-mail segundos após a confirmação do
              pagamento.
            </p>
          </div>{" "}
          <div className={classes.benefitCard}>
            <ShieldCheck className={classes.benefitCardIcon} />
            <h1>Compra 100% segura</h1>
            <p>
              Pagamentos protegidos e chaves oficiais direto das distribuidoras.
            </p>
          </div>{" "}
          <div className={classes.benefitCard}>
            <Tag className={classes.benefitCardIcon} />
            <h1>Preço justo</h1>
            <p>
              Promoções semanais e preços pensados para o bolso do gamer
              brasileiro.
            </p>
          </div>{" "}
          <div className={classes.benefitCard}>
            <Headset className={classes.benefitCardIcon} />
            <h1>Suporte de verdade</h1>
            <p>
              Gente que joga atendendo gente que joga, todos os dias da semana.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
