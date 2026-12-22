type TokenPair = { access: string; refresh: string };

// Two session requests can carry the same cookie even when the second reaches
// this process just after rotation. Share only the pair, never a user profile.
const pending = new Map<string, Promise<TokenPair>>();

export function exchangeRefreshToken(apiBaseUrl: string, refresh: string) {
  const current = pending.get(refresh);
  if (current) return current;

  const exchange = fetch(`${apiBaseUrl}/webapp/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
    cache: "no-store",
  }).then(async (response) => {
    if (!response.ok) throw new Error("Refresh recusado pelo backend");
    const data = (await response.json()) as Partial<TokenPair>;
    if (!data.access) throw new Error("Resposta de refresh inválida");
    return { access: data.access, refresh: data.refresh ?? refresh };
  });

  pending.set(refresh, exchange);
  void exchange.then(
    () => {
      setTimeout(() => pending.delete(refresh), 1000).unref();
    },
    () => pending.delete(refresh)
  );
  return exchange;
}
