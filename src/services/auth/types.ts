export interface User {
  id: string;
  name: string;
  email: string;
}

/**
 * Auth calls, matching API Reference v1 section 2.
 * Error codes the screens react to:
 * - 401 `invalid_credentials` (sign in)
 * - 409 `email_taken` (sign up)
 * - 410 `token_invalid` (reset link used or expired)
 * - 422 `validation_error` with `details` keyed by field
 * - 429 rate limited, with `Retry-After`
 */
export interface AuthService {
  signIn(input: { email: string; password: string }): Promise<User>;
  signUp(input: { name: string; email: string; password: string }): Promise<User>;
  /** `idempotencyKey`: reuse the same key when retrying the same request, so only one email goes out. */
  requestPasswordReset(input: { email: string; next?: string }, options: { idempotencyKey: string }): Promise<void>;
  resetPassword(input: { token: string; password: string }): Promise<void>;
  signOut(): Promise<void>;
}
