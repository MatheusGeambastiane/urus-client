type FetchWithAuthOptions = {
  accessToken?: string | null;
  renew?: () => Promise<string | null>;
};

const refreshAccessToken = async (): Promise<string | null> => {
  if (typeof window === "undefined") return null;
  const response = await fetch("/api/auth/session", { cache: "no-store" });
  if (!response.ok) return null;
  const session = (await response.json()) as { user?: { accessToken?: string | null } };
  return session.user?.accessToken ?? null;
};

export const fetchWithAuth = async (
  url: string,
  init: RequestInit,
  { accessToken, renew = refreshAccessToken }: FetchWithAuthOptions
) => {
  const headers = new Headers(init.headers);
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(url, { ...init, headers });

  // Only a rejected authentication is safe to retry. Never replay an ambiguous write.
  if (response.status === 401) {
    const nextAccess = await renew();
    if (nextAccess && nextAccess !== accessToken) {
      const retryHeaders = new Headers(init.headers);
      retryHeaders.set("Authorization", `Bearer ${nextAccess}`);
      const retryResponse = await fetch(url, { ...init, headers: retryHeaders });
      return { response: retryResponse, accessToken: nextAccess };
    }
  }

  return { response, accessToken: accessToken ?? null };
};

export class BookingLoginRequired extends Error {
  constructor() {
    super("Entre novamente para concluir seu agendamento.");
  }
}

// A portal session can outlive the API credentials. Never submit anonymously.
export const fetchBookingWithAuth = async (
  url: string,
  init: RequestInit,
  options: FetchWithAuthOptions
) => {
  const accessToken = options.accessToken ?? await (options.renew ?? refreshAccessToken)();
  if (!accessToken) throw new BookingLoginRequired();
  const result = await fetchWithAuth(url, init, {
    accessToken,
    renew: options.accessToken ? options.renew : async () => null,
  });
  if (result.response.status === 401) throw new BookingLoginRequired();
  return result;
};
