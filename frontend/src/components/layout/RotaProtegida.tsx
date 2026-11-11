import { Navigate } from "react-router";
import type { ReactNode } from "react";
import { useUser } from "@/context/useUser";

export function RotaProtegida({ children }: { children: ReactNode }) {
  const { user, carregando } = useUser();

  if (carregando) return null;

  if (!user) return <Navigate to="/login" replace />;

  return <>{children}</>;
}
