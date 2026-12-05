import { httpAuthService } from "./httpAuthService";
import { mockAuthService } from "./mockAuthService";
import type { AuthService } from "./types";

export type { AuthService, User } from "./types";

/**
 * Development uses the mock until the backend auth routes exist.
 * Set NEXT_PUBLIC_API_MOCK=false to call the real API in development.
 * Production builds always call the real API.
 */
const useMock =
  process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_API_MOCK !== "false";

export const authService: AuthService = useMock ? mockAuthService : httpAuthService;
