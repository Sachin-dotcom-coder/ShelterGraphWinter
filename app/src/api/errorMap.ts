import { ApiClientError } from "./client";

export type AppErrorKind =
  | "invalid"
  | "unauthenticated"
  | "forbidden"
  | "conflict"
  | "rateLimited"
  | "unavailable"
  | "network"
  | "unknown";

export interface AppError {
  kind: AppErrorKind;
  status: number;
  code: string;
  message: string;
  requestId: string;
  retryable: boolean;
  retryAfterSec?: number;
}

export function mapErrorToAppError(error: unknown): AppError {
  if (error instanceof ApiClientError) {
    const payload = error.payload;
    const requestId =
      payload && "requestId" in payload && typeof payload.requestId === "string"
        ? payload.requestId
        : "LOCAL-CLIENT";
    const code = payload?.code ?? `HTTP_${error.status}`;
    const message = payload?.message ?? error.message;

    let kind: AppErrorKind = "unknown";
    if (error.status === 400 || error.status === 422) kind = "invalid";
    else if (error.status === 401) kind = "unauthenticated";
    else if (error.status === 403) kind = "forbidden";
    else if (error.status === 409) kind = "conflict";
    else if (error.status === 429) kind = "rateLimited";
    else if (error.status === 503 || error.status === 502 || error.status === 504)
      kind = "unavailable";
    else if (error.status === 0) kind = "network";

    return {
      kind,
      status: error.status,
      code,
      message,
      requestId,
      retryable: error.retryable,
      retryAfterSec: kind === "rateLimited" ? 15 : undefined,
    };
  }

  const msg = error instanceof Error ? error.message : "Unexpected error occurred.";
  return {
    kind: "unknown",
    status: 0,
    code: "UNKNOWN",
    message: msg,
    requestId: "LOCAL-UNKNOWN",
    retryable: false,
  };
}

export interface ErrorUiSpec {
  bannerVariant: "error" | "stale" | "offline" | "info";
  title: string;
  message: string;
  shouldSignOut: boolean;
  isConflict: boolean;
}

export function describeAppError(err: AppError): ErrorUiSpec {
  switch (err.kind) {
    case "invalid":
      return {
        bannerVariant: "error",
        title: "CHECK YOUR INPUT",
        message: err.message,
        shouldSignOut: false,
        isConflict: false,
      };
    case "unauthenticated":
      return {
        bannerVariant: "info",
        title: "SESSION EXPIRED",
        message: "SIGN IN AGAIN TO CONTINUE",
        shouldSignOut: true,
        isConflict: false,
      };
    case "forbidden":
      return {
        bannerVariant: "error",
        title: "NOT AUTHORIZED FOR THIS ROLE",
        message: err.message,
        shouldSignOut: false,
        isConflict: false,
      };
    case "conflict":
      return {
        bannerVariant: "stale",
        title: "DATA CHANGED — REFRESH REQUIRED",
        message: err.message,
        shouldSignOut: false,
        isConflict: true,
      };
    case "rateLimited":
      return {
        bannerVariant: "stale",
        title: "TOO MANY REQUESTS",
        message: `TOO MANY REQUESTS · TRY AGAIN IN ${err.retryAfterSec ?? 15}S`,
        shouldSignOut: false,
        isConflict: false,
      };
    case "unavailable":
    case "network":
      return {
        bannerVariant: "offline",
        title: "CONNECTION UNAVAILABLE",
        message: "SHOWING LAST KNOWN DATA · RETRY WHEN READY",
        shouldSignOut: false,
        isConflict: false,
      };
    default:
      return {
        bannerVariant: "error",
        title: "REQUEST FAILED",
        message: err.message,
        shouldSignOut: false,
        isConflict: false,
      };
  }
}
