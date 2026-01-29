export type LogLevel = "trace" | "debug" | "info" | "warn" | "error" | "fatal" | "silent";

export interface Logger {
  subsystem: string;
  trace: (message: string, meta?: Record<string, unknown>) => void;
  debug: (message: string, meta?: Record<string, unknown>) => void;
  info: (message: string, meta?: Record<string, unknown>) => void;
  warn: (message: string, meta?: Record<string, unknown>) => void;
  error: (message: string, meta?: Record<string, unknown>) => void;
  fatal: (message: string, meta?: Record<string, unknown>) => void;
  child: (name: string) => Logger;
}

const LOG_LEVEL_ORDER: Record<LogLevel, number> = {
  trace: 0,
  debug: 1,
  info: 2,
  warn: 3,
  error: 4,
  fatal: 5,
  silent: 6,
};

let globalLogLevel: LogLevel = "info";

/**
 * 전역 로그 레벨 설정
 */
export function setLogLevel(level: LogLevel): void {
  globalLogLevel = level;
}

/**
 * 현재 로그 레벨 가져오기
 */
export function getLogLevel(): LogLevel {
  return globalLogLevel;
}

function shouldLog(level: LogLevel): boolean {
  if (globalLogLevel === "silent") return false;
  return LOG_LEVEL_ORDER[level] >= LOG_LEVEL_ORDER[globalLogLevel];
}

function formatTimestamp(): string {
  return new Date().toISOString().slice(11, 19);
}

function formatMeta(meta?: Record<string, unknown>): string {
  if (!meta || Object.keys(meta).length === 0) return "";
  return " " + JSON.stringify(meta);
}

function getColor(level: LogLevel): string {
  switch (level) {
    case "trace":
    case "debug":
      return "\x1b[90m"; // gray
    case "info":
      return "\x1b[36m"; // cyan
    case "warn":
      return "\x1b[33m"; // yellow
    case "error":
    case "fatal":
      return "\x1b[31m"; // red
    default:
      return "\x1b[0m"; // reset
  }
}

const RESET = "\x1b[0m";

function log(
  level: LogLevel,
  subsystem: string,
  message: string,
  meta?: Record<string, unknown>
): void {
  if (!shouldLog(level)) return;

  const timestamp = formatTimestamp();
  const color = getColor(level);
  const metaStr = formatMeta(meta);
  const prefix = `\x1b[90m${timestamp}${RESET} ${color}[${subsystem}]${RESET}`;
  const output = `${prefix} ${color}${message}${RESET}${metaStr}`;

  if (level === "error" || level === "fatal") {
    console.error(output);
  } else if (level === "warn") {
    console.warn(output);
  } else {
    console.log(output);
  }
}

/**
 * 서브시스템 로거 생성
 * @param subsystem 서브시스템 이름 (예: "browser", "cdp")
 */
export function createLogger(subsystem: string): Logger {
  return {
    subsystem,
    trace: (message, meta) => log("trace", subsystem, message, meta),
    debug: (message, meta) => log("debug", subsystem, message, meta),
    info: (message, meta) => log("info", subsystem, message, meta),
    warn: (message, meta) => log("warn", subsystem, message, meta),
    error: (message, meta) => log("error", subsystem, message, meta),
    fatal: (message, meta) => log("fatal", subsystem, message, meta),
    child: (name: string) => createLogger(`${subsystem}/${name}`),
  };
}

/**
 * moltbot 호환용 createSubsystemLogger 별칭
 */
export const createSubsystemLogger = createLogger;
