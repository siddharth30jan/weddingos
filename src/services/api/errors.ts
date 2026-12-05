/** An error response from the WeddingOS API: `{ "error": { code, message, details } }`. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, unknown>;
  /** From the `Retry-After` header on 429 responses. */
  readonly retryAfterSeconds?: number;

  constructor(init: {
    status: number;
    code: string;
    message: string;
    details?: Record<string, unknown>;
    retryAfterSeconds?: number;
  }) {
    super(init.message);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.details = init.details;
    this.retryAfterSeconds = init.retryAfterSeconds;
  }
}

/** The request never reached the server (offline, DNS, CORS, aborted). */
export class NetworkError extends Error {
  constructor() {
    super("The request could not reach the server");
    this.name = "NetworkError";
  }
}
