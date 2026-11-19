import { useEffect, useState } from "react";
import { getLibrary } from "@/services/userService";
import { useUser } from "@/context/useUser";

const TTL_MS = 60_000;

let cache: { userId: number; appids: Set<number>; expira: number } | null = null;
let emVoo: { userId: number; promessa: Promise<Set<number>> } | null = null;

function carregar(userId: number): Promise<Set<number>> {
  if (cache && cache.userId === userId && Date.now() < cache.expira) {
    return Promise.resolve(cache.appids);
  }

  if (emVoo && emVoo.userId === userId) return emVoo.promessa;

  const promessa = getLibrary()
    .then((jogos) => {
      const appids = new Set(jogos.map((j) => j.appid));
      cache = { userId, appids, expira: Date.now() + TTL_MS };
      return appids;
    })
    .finally(() => {
      emVoo = null;
    });

  emVoo = { userId, promessa };

  return promessa;
}

export function useBiblioteca() {
  const { user } = useUser();
  const [appids, setAppids] = useState<ReadonlySet<number>>(new Set());

  useEffect(() => {
    if (!user) {
      setAppids(new Set());
      return;
    }

    let ativo = true;

    carregar(user.id)
      .then((lista) => {
        if (ativo) setAppids(lista);
      })
      .catch(() => {
        if (ativo) setAppids(new Set());
      });

    return () => {
      ativo = false;
    };
  }, [user]);

  return {
    tem: (appid: number) => appids.has(Number(appid)),
  };
}
