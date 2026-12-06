import { httpAuthService } from "./httpAuthService";
import { mockAuthService } from "./mockAuthService";
import type { AuthService } from "./types";

export type { AuthService, User } from "./types";

/**
 * The real API by default. Set NEXT_PUBLIC_API_MOCK=true in development to use the
 * mock (no database needed; see mockAuthService for the inputs that trigger each state).
 * Production builds always call the real API.
 */
const useMock = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_API_MOCK === "true";

export const authService: AuthService = useMock ? mockAuthService : httpAuthService;
