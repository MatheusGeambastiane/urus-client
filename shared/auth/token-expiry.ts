export function tokenExpiresSoon(accessToken: string | null | undefined, marginMs: number): boolean {
  if (!accessToken) return true;
  try {
    const payload = JSON.parse(
      Buffer.from(accessToken.split(".")[1], "base64url").toString("utf8"),
    ) as { exp?: number };
    return !payload.exp || payload.exp * 1000 <= Date.now() + marginMs;
  } catch {
    return true;
  }
}
