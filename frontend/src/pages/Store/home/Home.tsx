import classes from "./Home.module.css";
import { Header } from "../../../components/mainpage/Header";
import { PromotionalGameSection } from "../../../components/home/promotionalgamesection/PromotionalGameSection";
import { FeaturedGamesSection } from "../../../components/home/featuresgamessection/FeaturedGamesSection";
import { CategoriesSection } from "../../../components/home/categoriesSection/CategoriesSection";
import { WeekOffersSection } from "../../../components/home/weekofferssection/WeekOffersSection";
import { PromotionalGameSection2 } from "../../../components/home/promotionalGameSection2/PromotionalGameSection2";
import { BenefitsSection } from "../../../components/home/benefitssection/BenefitsSection";
import { Footer } from "../../../components/mainpage/Footer";

function Home() {
  return (
    <>
      <Header />
      <main className={classes.storeContent}>
        <PromotionalGameSection />
        <FeaturedGamesSection />
        <CategoriesSection />
        <WeekOffersSection />
        <PromotionalGameSection2 />
        <PromotionalGameSection2 />
        <PromotionalGameSection2 />
        <PromotionalGameSection2 />
        <PromotionalGameSection2 />
        <BenefitsSection />
        <Footer />
      </main>
    </>
  );
}

export default Home;
