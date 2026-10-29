import classes from "./AboutPage.module.css";
import { Layout } from "../../layout/Layout";
import { AboutPageHeader } from "../../../components/store/about/aboutpageheader/AboutPageHeader";
import { AboutContentSection } from "../../../components/store/about/aboutcontentsection/AboutContentSection";
import { StatsSection } from "../../../components/store/about/statssection/StatsSection";
import { ValuesSection } from "../../../components/store/about/valuessection/ValuesSection";
import { StoreTeamSection } from "../../../components/store/about/storeteamsection/StoreTeamSection";
import { CtaSection } from "../../../components/store/about/ctasection/CtaSection";

export function AboutPage() {
  return (
    <Layout>
      <main className={classes.aboutPage}>
        <AboutPageHeader />
        <AboutContentSection />
        <StatsSection />
        <ValuesSection />
        <StoreTeamSection />
        <CtaSection />
      </main>
    </Layout>
  );
}
