import { getServerSession } from "next-auth";
import { createAuthOptions } from "./options";

// Server Components cannot persist updated cookies. Only the session API may rotate them.
const serverOptions = createAuthOptions(null);

export const getAuthSession = () => getServerSession(serverOptions);
