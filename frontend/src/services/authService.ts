import { api } from "./api";

export interface User {
  id: number;
  email: string;
  name: string;
}

interface RespostaMe {
  user: User;
}

export async function getUser(): Promise<User> {
  const { data } = await api.get<RespostaMe>("/auth/me");
  return data.user;
}

export async function login(email: string, password: string): Promise<void> {
  await api.post("/auth/login", { email, password });
}

export async function register(
  name: string,
  email: string,
  password: string,
): Promise<void> {
  await api.post("/auth/signup", { name, email, password });
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}
