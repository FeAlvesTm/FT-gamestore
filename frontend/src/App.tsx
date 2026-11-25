import { Routes, Route } from "react-router";
import { Home } from "./pages/store/home/Home";
import { AuthPage } from "./pages/auth/AuthPage";
import { Account } from "./pages/account/Account";
import { RotaProtegida } from "./components/layout/RotaProtegida";
import { GamePage } from "./pages/store/gamepage/Gamepage";
import { AboutPage } from "./pages/store/about/AboutPage";
import { Catalog } from "./pages/store/catalog/Catalog";
import { NotFound } from "./pages/not-found/NotFound";
import { CartPage } from "./pages/cart/CartPage";
import { CheckoutReturn } from "./pages/checkout/CheckoutReturn";
import { ScrollToTop } from "./components/layout/ScrollToTop";

export function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage />} />
        <Route
          path="/account"
          element={
            <RotaProtegida>
              <Account />
            </RotaProtegida>
          }
        />
        <Route path="/games/gamepage/:gameid" element={<GamePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route
          path="/cart"
          element={
            <RotaProtegida>
              <CartPage />
            </RotaProtegida>
          }
        />
        <Route
          path="/checkout/retorno"
          element={
            <RotaProtegida>
              <CheckoutReturn />
            </RotaProtegida>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default App;
