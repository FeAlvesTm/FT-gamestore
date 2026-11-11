import { type ReactNode } from "react";
import classes from "./Layout.module.css";
import { Footer } from "../../components/layout/Footer";
import { Header } from "../../components/layout/Header";
import { CartDrawer } from "../../components/cart/CartDrawer";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className={classes.layout}>
      <Header />
      <main className={classes.main}>{children}</main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
