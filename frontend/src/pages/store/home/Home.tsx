import classes from "./Home.module.css";
import { Layout } from "../../layout/Layout";
import { PromotionalGameSection } from "../../../components/store/home/promotionalgamesection/PromotionalGameSection";
import { FeaturedGamesSection } from "../../../components/store/home/featuresgamessection/FeaturedGamesSection";
import { CategoriesSection } from "../../../components/store/home/categoriesSection/CategoriesSection";
import { WeekOffersSection } from "../../../components/store/home/weekofferssection/WeekOffersSection";
import { PromotionalGameSection2 } from "../../../components/store/home/promotionalGameSection2/PromotionalGameSection2";
import { BenefitsSection } from "../../../components/store/home/benefitssection/BenefitsSection";

export function Home() {
  return (
    <Layout>
      <main className={classes.storeContent}>
        <PromotionalGameSection />
        <FeaturedGamesSection />
        <CategoriesSection />
        <WeekOffersSection />
        <PromotionalGameSection2 />

        <BenefitsSection />
      </main>
    </Layout>
  );
}
