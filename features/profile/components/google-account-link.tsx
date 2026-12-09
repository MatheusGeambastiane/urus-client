"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import { fetchWithAuth } from "@/shared/auth/auth-fetch";
import { publicEnv } from "@/shared/config/public-env";

type GoogleIdentity = {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string;
        callback: (response: { credential: string }) => void;
      }) => void;
      renderButton: (
        element: HTMLElement,
        options: Record<string, string | number>,
      ) => void;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

type GoogleAccountLinkProps = {
  accessToken: string;
  clientId: string;
  linkedEmail: string | null;
  onLinked: (email: string) => void;
};

export function GoogleAccountLink({
  accessToken,
  clientId,
  linkedEmail,
  onLinked,
}: GoogleAccountLinkProps) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const linkCredential = useCallback(async (credential: string) => {
    setBusy(true);
    setError(null);
    try {
      const { response } = await fetchWithAuth(
        `${publicEnv.apiBaseUrl}/webapp/users/me/google/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id_token: credential }),
        },
        { accessToken },
      );
      const data = await response.json().catch(() => null) as {
        email?: string;
        detail?: string | string[];
      } | null;
      if (!response.ok || !data?.email) {
        const detail = data?.detail;
        throw new Error(
          typeof detail === "string"
            ? detail
            : Array.isArray(detail) ? detail[0] : "Não foi possível vincular a conta Google.",
        );
      }
      onLinked(data.email);
    } catch (linkError) {
      setError(linkError instanceof Error ? linkError.message : "Não foi possível vincular a conta Google.");
    } finally {
      setBusy(false);
    }
  }, [accessToken, onLinked]);

  useEffect(() => {
    if (!scriptReady || !clientId || !buttonRef.current || linkedEmail) return;
    const google = window.google;
    if (!google) return;
    buttonRef.current.replaceChildren();
    google.accounts.id.initialize({
      client_id: clientId,
      callback: ({ credential }) => void linkCredential(credential),
    });
    google.accounts.id.renderButton(buttonRef.current, {
      type: "standard",
      theme: "outline",
      size: "large",
      shape: "pill",
      text: "continue_with",
      locale: "pt-BR",
      width: 260,
    });
  }, [scriptReady, clientId, linkedEmail, linkCredential]);

  return (
    <section className="rounded-3xl bg-white px-5 py-5 shadow-soft" aria-labelledby="google-account-title">
      <h2 id="google-account-title" className="font-display text-lg font-semibold text-ink-900">
        Conta Google
      </h2>
      {linkedEmail ? (
        <p className="mt-2 text-sm text-ink-600">Vinculada a {linkedEmail}</p>
      ) : (
        <>
          <p className="mt-2 text-sm text-ink-600">
            Associe sua conta Google para entrar mais facilmente nas próximas visitas.
          </p>
          {clientId ? (
            <>
              <Script
                src="https://accounts.google.com/gsi/client"
                strategy="afterInteractive"
                onReady={() => setScriptReady(true)}
                onError={() => setError("Não foi possível carregar o botão do Google.")}
              />
              <div ref={buttonRef} className={`mt-4 min-h-10 ${busy ? "pointer-events-none opacity-50" : ""}`} />
              {busy ? <p className="mt-2 text-sm text-ink-500">Vinculando conta...</p> : null}
            </>
          ) : (
            <p className="mt-3 text-sm text-red-600">Login com Google indisponível no momento.</p>
          )}
        </>
      )}
      {error ? <p role="alert" className="mt-3 text-sm text-red-600">{error}</p> : null}
    </section>
  );
}
