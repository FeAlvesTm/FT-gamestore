import { createContext } from "react";
import type { User } from "@/services/authService";

export interface UserContextValue {
  user: User | null;
  carregando: boolean;
  entrar: (email: string, password: string) => Promise<void>;
  cadastrar: (name: string, email: string, password: string) => Promise<void>;
  atualizar: (name: string, email: string) => Promise<void>;
  sair: () => Promise<void>;
}

export const UserContext = createContext<UserContextValue | null>(null);
