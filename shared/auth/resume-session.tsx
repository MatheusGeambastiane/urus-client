"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

// The browser must receive Set-Cookie before a protected page reads the session again.
export function ResumeSession({ optional = false }: { optional?: boolean }) {
  const { status, update } = useSession();
  const router = useRouter();
  const started = useRef(false);

  useEffect(() => {
    if (status === "loading" || started.current) return;
    started.current = true;
    const path = window.location.pathname + window.location.search;
    const login = () => {
      if (!optional && window.location.pathname + window.location.search === path) {
        router.replace(`/auth?tab=login&redirect=${encodeURIComponent(path)}`);
      }
    };
    if (status === "unauthenticated") return login();
    void update().then((session) => {
      if ((session?.user as { accessToken?: string } | undefined)?.accessToken) {
        router.refresh();
      } else {
        login();
      }
    }).catch(login);
  }, [optional, router, status, update]);

  return optional ? null : <p role="status">Renovando sua sessão…</p>;
}
