export interface LogEvent {
  id: number;
  ts: string;
  level: "warn" | "error";
  tag: string;
  message: string;
}

const MAX_LOG_EVENTS = 100;
const ringBuffer: LogEvent[] = [];
let nextId = 1;
let globalInstalled = false;

/**
 * Strips precise coordinates, emails, and bearer/auth tokens before storing log lines.
 */
export function redactLogText(input: string): string {
  return input
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[EMAIL]")
    .replace(/-?\d{1,3}\.\d{4,}/g, "[COORD]");
}

function errorToMessage(err: unknown): string {
  if (err instanceof Error) {
    return redactLogText(`${err.name}: ${err.message}`);
  }
  if (typeof err === "string") {
    return redactLogText(err);
  }
  try {
    return redactLogText(JSON.stringify(err));
  } catch {
    return "Unknown error";
  }
}

export function logWarn(tag: string, err: unknown): void {
  appendEvent("warn", tag, err);
}

export function logError(tag: string, err: unknown): void {
  appendEvent("error", tag, err);
}

export function reportUiError(context: string, err: unknown): void {
  appendEvent("error", context, err);
  if (typeof __DEV__ !== "undefined" && __DEV__) {
    console.warn(`[UI:${context}]`, errorToMessage(err));
  }
}

function appendEvent(level: "warn" | "error", tag: string, err: unknown): void {
  ringBuffer.push({
    id: nextId++,
    ts: new Date().toISOString(),
    level,
    tag,
    message: errorToMessage(err).slice(0, 280),
  });
  if (ringBuffer.length > MAX_LOG_EVENTS) {
    ringBuffer.shift();
  }
}

export function getRecentErrors(): readonly LogEvent[] {
  return [...ringBuffer];
}

export function clearErrorLog(): void {
  ringBuffer.length = 0;
}

export function formatRecentErrorsText(): string {
  if (ringBuffer.length === 0) return "";
  return ringBuffer
    .map((ev) => `${ev.ts} [${ev.level.toUpperCase()}] (${ev.tag}) ${ev.message}`)
    .join("\n");
}

interface ErrorUtilsShape {
  getGlobalHandler?: () => ((error: Error, isFatal?: boolean) => void) | undefined;
  setGlobalHandler?: (handler: (error: Error, isFatal?: boolean) => void) => void;
}

export function installGlobalErrorHandler(): void {
  if (globalInstalled) return;
  globalInstalled = true;
  const eu = (globalThis as { ErrorUtils?: ErrorUtilsShape }).ErrorUtils;
  if (!eu?.setGlobalHandler) return;
  const previous = eu.getGlobalHandler?.();
  eu.setGlobalHandler((error: Error, isFatal?: boolean) => {
    logError(isFatal ? "fatal" : "js", error);
    previous?.(error, isFatal);
  });
}
