import { useState, useEffect, type ReactNode } from "react";
import {
  getUser,
  login,
  logout,
  register,
  updateUser,
  type User,
} from "@/services/authService";
import { UserContext } from "./userContext";

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;

    getUser()
      .then((u) => {
        if (ativo) setUser(u);
      })
      .catch(() => {
        if (ativo) setUser(null);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const entrar = async (email: string, password: string) => {
    setUser(await login(email, password));
  };

  const cadastrar = async (name: string, email: string, password: string) => {
    setUser(await register(name, email, password));
  };

  const sair = async () => {
    try {
      await logout();
    } finally {
      setUser(null);
    }
  };

  const atualizar = async (name: string, email: string) => {
    setUser(await updateUser(name, email));
  };

  return (
    <UserContext.Provider
      value={{ user, carregando, entrar, cadastrar, atualizar, sair }}
    >
      {children}
    </UserContext.Provider>
  );
}
