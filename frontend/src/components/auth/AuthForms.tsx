import classes from "./AuthForms.module.css";
import type { Modo } from "@/pages/auth/AuthPage";
import { type FormEvent } from "react";

interface SignupFormProps {
  setSignupName: (value: string) => void;
  setSignupEmail: (value: string) => void;
  setSignupPassword: (value: string) => void;
  trocarModo: (value: Modo) => void;
  handleSubmit: (e: FormEvent<HTMLFormElement>) => Promise<void>;
  modo: Modo;
  carregando: boolean;
  erro: string;
}

interface SigninFormProps {
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
  trocarModo: (value: Modo) => void;
  handleSubmit: (e: FormEvent<HTMLFormElement>) => Promise<void>;
  modo: Modo;
  carregando: boolean;
  erro: string;
}

export function SignupForm({
  setSignupName,
  setSignupEmail,
  setSignupPassword,
  trocarModo,
  handleSubmit,
  modo,
  carregando,
  erro,
}: SignupFormProps) {
  return (
    <div className={classes.signupContainer}>
      <form className={classes.authForm} onSubmit={handleSubmit}>
        <h1 className={classes.authTitle}>Criar conta</h1>
        <p className={classes.authSubtitle}>Leva menos de um minuto.</p>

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
          <label className={classes.authLabel} htmlFor="email-cadastro">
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
          <label className={classes.authLabel} htmlFor="senha-cadastro">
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
  );
}

export function SigninForm({
  setEmail,
  setPassword,
  trocarModo,
  handleSubmit,
  modo,
  carregando,
  erro,
}: SigninFormProps) {
  return (
    <div className={classes.signinContainer}>
      <form className={classes.authForm} onSubmit={handleSubmit}>
        <h1 className={classes.authTitle}>Entrar</h1>
        <p className={classes.authSubtitle}>Use sua conta para continuar.</p>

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
  );
}
