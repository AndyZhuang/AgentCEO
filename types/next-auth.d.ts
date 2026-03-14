// Extend NextAuth types for custom user properties
import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      tenantId: string;
    } & DefaultSession["user"];
  }

  interface User {
    tenantId?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    tenantId?: string;
  }
}