import { Routes, Route } from "react-router";
import { Home } from "./pages/store/home/Home";
import { AuthPage } from "./pages/auth/AuthPage";
import { Account } from "./pages/account/Account";
import { GamePage } from "./pages/store/gamepage/Gamepage";
import { AboutPage } from "./pages/store/about/AboutPage";
import { Catalog } from "./pages/store/catalog/Catalog";
import { ScrollToTop } from "./lib/utils";

export function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage />} />
        <Route path="/account" element={<Account />} />
        <Route path="/games/gamepage/:gameid" element={<GamePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/catalog" element={<Catalog />} />
      </Routes>
    </>
  );
}

export default App;


