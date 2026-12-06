import { apiRequest } from "../api/http";
import type { AuthService, User } from "./types";

export const httpAuthService: AuthService = {
  async signIn(input) {
    const { user } = await apiRequest<{ user: User }>("POST", "/auth/signin", input);
    return user;
  },
  async signUp(input) {
    const { user } = await apiRequest<{ user: User }>("POST", "/auth/signup", input);
    return user;
  },
  async requestPasswordReset(input, options) {
    await apiRequest<void>("POST", "/auth/forgot-password", input, options);
  },
  async resetPassword(input) {
    await apiRequest<void>("POST", "/auth/reset-password", input);
  },
  async signOut() {
    await apiRequest<void>("POST", "/auth/signout");
  },
};
