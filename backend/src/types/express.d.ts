import type { User, Session } from "better-auth";

declare global {
  namespace Express {
    interface Request {
      guest?: { id: string; tableId: number };
      admin?: { user: User & { role?: string }; session: Session };
      validatedQuery?: unknown;
    }
  }
}

export {};
