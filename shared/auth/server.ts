import { getServerSession } from "next-auth";
import { createAuthOptions } from "./options";

// Server Components cannot persist updated cookies. Avoid rotating credentials
// early while the current access token still works for server-side reads.
const serverOptions = createAuthOptions(0);

export const getAuthSession = () => getServerSession(serverOptions);
