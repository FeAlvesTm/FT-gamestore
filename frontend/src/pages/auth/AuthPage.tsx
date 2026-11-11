import { useLocation, useNavigate, Navigate } from "react-router";
import { Layout } from "../layout/Layout";
import classes from "./AuthPage.module.css";
import { useState, type FormEvent } from "react";
import axios from "axios";
import { useUser } from "@/context/useUser";

import { SignupForm, SigninForm } from "@/components/auth/AuthForms";

export type Modo = "login" | "cadastro";

export function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, carregando: verificandoSessao, entrar, cadastrar } = useUser();
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [signupName, setSignupName] = useState<string>("");
  const [signupEmail, setSignupEmail] = useState<string>("");
  const [signupPassword, setSignupPassword] = useState<string>("");
  const [erro, setErro] = useState<string>("");
  const [carregando, setCarregando] = useState<boolean>(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro("");
    setCarregando(true);

    try {
      if (modo === "cadastro") {
        await cadastrar(signupName, signupEmail, signupPassword);
      } else {
        await entrar(email, password);
      }
      navigate("/account");
    } catch (error) {
      const mensagem =
        axios.isAxiosError(error) && error.response?.data?.error
          ? error.response.data.error
          : "Não foi possível. Tente novamente.";
      setErro(mensagem);
    } finally {
      setCarregando(false);
    }
  };

  const modo: Modo = location.pathname.startsWith("/register")
    ? "cadastro"
    : "login";

  const trocarModo = (novo: Modo) => {
    const rota = novo === "login" ? "/login" : "/register";

    if (location.pathname !== rota) {
      navigate(rota, { replace: true });
    }
  };

  if (verificandoSessao) return null;

  if (user) return <Navigate to="/account" replace />;

  return (
    <Layout>
      <section className={classes.authSection}>
        <div className={classes.authContainer}>
          <div
            className={`${classes.formsContainer} ${
              modo === "cadastro" ? classes.formsContainerCadastro : ""
            }`}
          >
            <div
              className={`${classes.formsSlider} ${
                modo === "cadastro"
                  ? classes.formsSliderCadastro
                  : classes.formsSliderLogin
              }`}
            >
              <SignupForm
                setSignupName={setSignupName}
                setSignupEmail={setSignupEmail}
                setSignupPassword={setSignupPassword}
                trocarModo={trocarModo}
                handleSubmit={handleSubmit}
                modo={modo}
                carregando={carregando}
                erro={erro}
              />
              <SigninForm
                setPassword={setPassword}
                setEmail={setEmail}
                trocarModo={trocarModo}
                handleSubmit={handleSubmit}
                modo={modo}
                carregando={carregando}
                erro={erro}
              />
            </div>
          </div>

          <div
            className={`${classes.messagesContainer} ${
              modo === "cadastro" ? classes.messagesContainerCadastro : ""
            }`}
          >
            <div
              className={`${classes.messagesSlider} ${
                modo === "cadastro" ? classes.messagesSliderCadastro : ""
              }`}
            >
              <div className={classes.messageLogin}>
                <h2 className={classes.messagesTitle}>Bem-vindo de volta</h2>
                <p className={classes.messagesText}>
                  Entre para acessar sua biblioteca e seguir de onde parou.
                </p>
              </div>

              <div className={classes.messageCadastro}>
                <h2 className={classes.messagesTitle}>Olá, visitante</h2>
                <p className={classes.messagesText}>
                  Crie sua conta para montar a lista de desejos e acompanhar as
                  promoções.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
