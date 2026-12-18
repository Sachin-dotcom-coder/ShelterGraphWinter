import i18n from "@/i18n";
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

  const msg = error instanceof Error ? error.message : i18n.t("msg.unexpectedError");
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
        title: i18n.t("title.errorGeneric"),
        message: err.message || i18n.t("msg.errorUnknownCode", { code: err.code }),
        shouldSignOut: false,
        isConflict: false,
      };
    case "unauthenticated":
      return {
        bannerVariant: "info",
        title: i18n.t("title.sessionExpired"),
        message: i18n.t("msg.sessionExpired"),
        shouldSignOut: true,
        isConflict: false,
      };
    case "forbidden":
      return {
        bannerVariant: "error",
        title: i18n.t("title.notAuthorized"),
        message: err.message || i18n.t("msg.notAuthorizedRole"),
        shouldSignOut: false,
        isConflict: false,
      };
    case "conflict":
      return {
        bannerVariant: "stale",
        title: i18n.t("label.statusNeedsReview"),
        message: err.message || i18n.t("msg.stalePlan"),
        shouldSignOut: false,
        isConflict: true,
      };
    case "rateLimited":
      return {
        bannerVariant: "stale",
        title: i18n.t("title.rateLimited"),
        message: i18n.t("msg.rateLimited"),
        shouldSignOut: false,
        isConflict: false,
      };
    case "unavailable":
    case "network":
      return {
        bannerVariant: "offline",
        title: i18n.t("title.networkError"),
        message: i18n.t("msg.networkError"),
        shouldSignOut: false,
        isConflict: false,
      };
    default:
      return {
        bannerVariant: "error",
        title: i18n.t("title.errorGeneric"),
        message: err.message || i18n.t("msg.errorUnknownCode", { code: err.code }),
        shouldSignOut: false,
        isConflict: false,
      };
  }
}
