import { Routes, Route } from "react-router";
import Home from "./pages/Store/home/Home";
import Login from "./pages/Auth/Login";
import GamePage from "./pages/Store/gamepage/Gamepage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/gamepage/:gameid" element={<GamePage />} />
    </Routes>
  );
}

export default App;

// www.redgifs.com/users/mu_lan
