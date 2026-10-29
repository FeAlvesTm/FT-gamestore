import { useLocation, useNavigate } from "react-router";
import { Layout } from "../layout/Layout";
import classes from "./AuthPage.module.css";
import { useState, type FormEvent } from "react";
import axios from "axios";
import { login, register } from "../../services/authService";

type Modo = "login" | "cadastro";

export function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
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
        await register(signupName, signupEmail, signupPassword);
      } else {
        await login(email, password);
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
              <div className={classes.signupContainer}>
                <form className={classes.authForm} onSubmit={handleSubmit}>
                  <h1 className={classes.authTitle}>Criar conta</h1>
                  <p className={classes.authSubtitle}>
                    Leva menos de um minuto.
                  </p>

                  <div className={classes.authField}>
                    <label className={classes.authLabel} htmlFor="nome">
                      Nome
                    </label>
                    <input
                      id="nome"
                      required
                      name="name"
                      className={classes.authInput}
                      placeholder="Como podemos te chamar"
                      autoComplete="name"
                      onChange={(e) => setSignupName(e.target.value)}
                    />
                  </div>

                  <div className={classes.authField}>
                    <label
                      className={classes.authLabel}
                      htmlFor="email-cadastro"
                    >
                      E-mail
                    </label>
                    <input
                      id="email-cadastro"
                      required
                      name="email"
                      type="email"
                      className={classes.authInput}
                      placeholder="voce@email.com"
                      autoComplete="email"
                      onChange={(e) => setSignupEmail(e.target.value)}
                    />
                  </div>

                  <div className={classes.authField}>
                    <label
                      className={classes.authLabel}
                      htmlFor="senha-cadastro"
                    >
                      Senha
                    </label>
                    <input
                      id="senha-cadastro"
                      required
                      name="password"
                      type="password"
                      className={classes.authInput}
                      placeholder="Mínimo 8 caracteres"
                      autoComplete="new-password"
                      onChange={(e) => setSignupPassword(e.target.value)}
                    />
                  </div>

                  <p className={classes.formErro} role="alert">
                    {modo === "cadastro" ? erro : ""}
                  </p>

                  <button
                    type="submit"
                    className={classes.btnPrimary}
                    disabled={carregando}
                  >
                    {carregando ? "Cadastrando..." : "Cadastrar"}
                  </button>

                  <button
                    type="button"
                    className={classes.btnLink}
                    onClick={() => trocarModo("login")}
                  >
                    Já tem conta? Entrar
                  </button>
                </form>
              </div>

              <div className={classes.signinContainer}>
                <form className={classes.authForm} onSubmit={handleSubmit}>
                  <h1 className={classes.authTitle}>Entrar</h1>
                  <p className={classes.authSubtitle}>
                    Use sua conta para continuar.
                  </p>

                  <div className={classes.authField}>
                    <label className={classes.authLabel} htmlFor="email">
                      E-mail
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      className={classes.authInput}
                      placeholder="voce@email.com"
                      autoComplete="email"
                      required
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <div className={classes.authField}>
                    <label className={classes.authLabel} htmlFor="senha">
                      Senha
                    </label>
                    <input
                      id="senha"
                      name="password"
                      type="password"
                      className={classes.authInput}
                      placeholder="Sua senha"
                      autoComplete="current-password"
                      required
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>

                  <p className={classes.formErro} role="alert">
                    {modo === "login" ? erro : ""}
                  </p>

                  <button
                    type="submit"
                    className={classes.btnPrimary}
                    disabled={carregando}
                  >
                    {carregando ? "Entrando..." : "Entrar"}
                  </button>

                  <button
                    type="button"
                    className={classes.btnLink}
                    onClick={() => trocarModo("cadastro")}
                  >
                    Não tem conta? Cadastre-se
                  </button>
                </form>
              </div>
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
