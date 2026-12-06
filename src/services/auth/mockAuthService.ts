/**
 * Stand-in for the auth API until the backend exists. Used only in development
 * (see ./index.ts). Special inputs trigger each error state:
 *
 * | Input | Result |
 * | --- | --- |
 * | password `wrong-password` | sign in: 401 invalid_credentials |
 * | email `locked@example.com` | sign in: 429, retry after 15 minutes |
 * | email `offline@example.com` | any call: network error |
 * | email `error@example.com` | sign in / sign up: 500 server error |
 * | email `taken@example.com` | sign up: 409 email_taken |
 * | reset token `expired` | reset: 410 token_invalid |
 *
 * Anything else succeeds after a short delay.
 */
import { ApiError, NetworkError } from "../api/errors";
import type { AuthService, User } from "./types";

const DELAY_MS = 900;

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function failFor(email: string) {
  const e = email.trim().toLowerCase();
  if (e === "offline@example.com") throw new NetworkError();
  if (e === "error@example.com") {
    throw new ApiError({ status: 500, code: "server_error", message: "Something went wrong" });
  }
}

function mockUser(name: string, email: string): User {
  return { id: "mock-user", name, email: email.trim().toLowerCase() };
}

export const mockAuthService: AuthService = {
  async signIn({ email, password }) {
    await wait(DELAY_MS);
    failFor(email);
    if (email.trim().toLowerCase() === "locked@example.com") {
      throw new ApiError({ status: 429, code: "rate_limited", message: "Too many attempts", retryAfterSeconds: 900 });
    }
    if (password === "wrong-password") {
      throw new ApiError({ status: 401, code: "invalid_credentials", message: "Invalid email or password" });
    }
    return mockUser("Meera Kapoor", email);
  },

  async signUp({ name, email }) {
    await wait(DELAY_MS);
    failFor(email);
    if (email.trim().toLowerCase() === "taken@example.com") {
      throw new ApiError({ status: 409, code: "email_taken", message: "An account with this email already exists" });
    }
    return mockUser(name, email);
  },

  async requestPasswordReset({ email }) {
    await wait(DELAY_MS);
    if (email.trim().toLowerCase() === "offline@example.com") throw new NetworkError();
  },

  async resetPassword({ token }) {
    await wait(DELAY_MS);
    if (token === "expired") {
      throw new ApiError({ status: 410, code: "token_invalid", message: "This link has expired or was already used" });
    }
  },

  async signOut() {
    await wait(300);
  },
};
