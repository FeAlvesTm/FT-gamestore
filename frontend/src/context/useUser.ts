import { useContext } from "react";
import { UserContext } from "./userContext";

export function useUser() {
  const ctx = useContext(UserContext);

  if (!ctx) {
    throw new Error("useUser precisa estar dentro de <UserProvider>");
  }

  return ctx;
}
