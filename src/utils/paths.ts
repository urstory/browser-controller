import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { MoltbotConfig } from "./config.js";

const LEGACY_STATE_DIRNAME = ".clawdbot";
const NEW_STATE_DIRNAME = ".moltbot";
const BROWSER_CONTROLLER_DIRNAME = ".browser-controller";

function resolveUserPath(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return trimmed;
  if (trimmed.startsWith("~")) {
    const expanded = trimmed.replace(/^~(?=$|[\\/])/, os.homedir());
    return path.resolve(expanded);
  }
  return path.resolve(trimmed);
}

/**
 * State directory for mutable data (sessions, logs, caches).
 * Can be overridden via BROWSER_CONTROLLER_STATE_DIR.
 * Default: ~/.browser-controller
 */
export function resolveStateDir(
  env: NodeJS.ProcessEnv = process.env,
  homedir: () => string = os.homedir,
): string {
  const override = env.BROWSER_CONTROLLER_STATE_DIR?.trim();
  if (override) return resolveUserPath(override);
  return path.join(homedir(), BROWSER_CONTROLLER_DIRNAME);
}

export const STATE_DIR = resolveStateDir();

export const DEFAULT_GATEWAY_PORT = 18789;

/**
 * Resolve gateway port from config or environment.
 */
export function resolveGatewayPort(
  cfg?: MoltbotConfig,
  env: NodeJS.ProcessEnv = process.env,
): number {
  const envRaw = env.BROWSER_CONTROLLER_GATEWAY_PORT?.trim();
  if (envRaw) {
    const parsed = Number.parseInt(envRaw, 10);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  const configPort = cfg?.gateway?.port;
  if (typeof configPort === "number" && Number.isFinite(configPort)) {
    if (configPort > 0) return configPort;
  }
  return DEFAULT_GATEWAY_PORT;
}

/**
 * Config directory for browser-controller.
 */
export function resolveConfigDir(
  env: NodeJS.ProcessEnv = process.env,
  homedir: () => string = os.homedir,
): string {
  return resolveStateDir(env, homedir);
}

export const CONFIG_DIR = resolveConfigDir();
