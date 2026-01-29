/**
 * browser-controller
 *
 * Browser automation controller based on Playwright.
 * Provides simple API for Chrome browser control via CDP.
 */

import type { Server } from "node:http";

// Internal imports for createBrowserController
import {
  browserStatus as _browserStatus,
  browserStart as _browserStart,
  browserStop as _browserStop,
  browserTabs as _browserTabs,
  browserOpenTab as _browserOpenTab,
  browserFocusTab as _browserFocusTab,
  browserCloseTab as _browserCloseTab,
  browserSnapshot as _browserSnapshot,
} from "./browser/client.js";

import {
  browserNavigate as _browserNavigate,
  browserAct as _browserAct,
  browserScreenshotAction as _browserScreenshotAction,
} from "./browser/client-actions-core.js";

// Version
export const VERSION = "0.1.0";

// ============================================================================
// Configuration exports
// ============================================================================
export {
  loadConfig,
  validateConfig,
  DEFAULT_CONFIG,
  type BrowserControllerConfig,
  type BrowserConfig,
} from "./utils/config.js";

// ============================================================================
// Browser control exports (chrome.ts)
// ============================================================================
export {
  launchClawdChrome,
  stopClawdChrome,
  isChromeReachable,
  isChromeCdpReady,
  getChromeWebSocketUrl,
  resolveClawdUserDataDir,
  resolveBrowserExecutableForPlatform,
  type RunningChrome,
  type BrowserExecutable,
} from "./browser/chrome.js";

// ============================================================================
// Client API exports (client.ts)
// ============================================================================
export {
  browserStatus,
  browserProfiles,
  browserStart,
  browserStop,
  browserResetProfile,
  browserCreateProfile,
  browserDeleteProfile,
  browserTabs,
  browserOpenTab,
  browserFocusTab,
  browserCloseTab,
  browserTabAction,
  browserSnapshot,
  type BrowserStatus,
  type ProfileStatus,
  type BrowserTab,
  type SnapshotResult,
  type SnapshotAriaNode,
  type BrowserResetProfileResult,
  type BrowserCreateProfileResult,
  type BrowserDeleteProfileResult,
} from "./browser/client.js";

// ============================================================================
// Client actions exports (client-actions.ts)
// ============================================================================
export {
  browserNavigate,
  browserArmDialog,
  browserArmFileChooser,
  browserWaitForDownload,
  browserDownload,
  browserAct,
  browserScreenshotAction,
  type BrowserActRequest,
  type BrowserActResponse,
  type BrowserFormField,
  type BrowserDownloadPayload,
} from "./browser/client-actions-core.js";

export {
  type BrowserActionOk,
  type BrowserActionTabResult,
  type BrowserActionPathResult,
  type BrowserActionTargetOk,
} from "./browser/client-actions-types.js";

// ============================================================================
// Server exports (server.ts)
// ============================================================================
export {
  startBrowserControlServerFromConfig,
  stopBrowserControlServer,
} from "./browser/server.js";

// ============================================================================
// Types for createBrowserController
// ============================================================================

/**
 * Configuration for createBrowserController
 */
export interface BrowserControllerOptions {
  /** Base URL of the browser control server (default: "http://127.0.0.1:27182") */
  baseUrl?: string;
  /** Profile name to use (default: "chrome") */
  profile?: string;
}

/**
 * Browser controller instance for simplified API
 */
export interface BrowserController {
  /** Base URL of the browser control server */
  readonly baseUrl: string;
  /** Profile name */
  readonly profile: string | undefined;

  // Status & Control
  /** Get browser status */
  status: () => Promise<import("./browser/client.js").BrowserStatus>;
  /** Start the browser */
  start: () => Promise<void>;
  /** Stop the browser */
  stop: () => Promise<void>;

  // Tabs
  /** Get list of open tabs */
  tabs: () => Promise<import("./browser/client.js").BrowserTab[]>;
  /** Open a new tab */
  openTab: (url: string) => Promise<import("./browser/client.js").BrowserTab>;
  /** Focus a tab by targetId */
  focusTab: (targetId: string) => Promise<void>;
  /** Close a tab by targetId */
  closeTab: (targetId: string) => Promise<void>;

  // Snapshot
  /** Get page snapshot in AI format */
  snapshot: (opts?: {
    targetId?: string;
    maxChars?: number;
    interactive?: boolean;
    labels?: boolean;
  }) => Promise<import("./browser/client.js").SnapshotResult>;

  // Actions
  /** Click an element by ref */
  click: (
    ref: string,
    opts?: { targetId?: string; doubleClick?: boolean }
  ) => Promise<import("./browser/client-actions-core.js").BrowserActResponse>;
  /** Type text into an element */
  type: (
    ref: string,
    text: string,
    opts?: { targetId?: string; submit?: boolean }
  ) => Promise<import("./browser/client-actions-core.js").BrowserActResponse>;
  /** Press a key */
  press: (
    key: string,
    opts?: { targetId?: string }
  ) => Promise<import("./browser/client-actions-core.js").BrowserActResponse>;
  /** Hover over an element */
  hover: (
    ref: string,
    opts?: { targetId?: string }
  ) => Promise<import("./browser/client-actions-core.js").BrowserActResponse>;
  /** Navigate to a URL */
  navigate: (
    url: string,
    opts?: { targetId?: string }
  ) => Promise<import("./browser/client-actions-types.js").BrowserActionTabResult>;
  /** Take a screenshot */
  screenshot: (opts?: {
    targetId?: string;
    fullPage?: boolean;
    ref?: string;
    type?: "png" | "jpeg";
  }) => Promise<import("./browser/client-actions-types.js").BrowserActionPathResult>;
  /** Execute JavaScript in the page */
  evaluate: (
    fn: string,
    opts?: { targetId?: string; ref?: string }
  ) => Promise<import("./browser/client-actions-core.js").BrowserActResponse>;
  /** Wait for a condition */
  wait: (opts: {
    targetId?: string;
    timeMs?: number;
    text?: string;
    textGone?: string;
    selector?: string;
    url?: string;
  }) => Promise<import("./browser/client-actions-core.js").BrowserActResponse>;
}

/**
 * Create a browser controller instance for simplified API access.
 *
 * @example
 * ```typescript
 * const browser = createBrowserController({
 *   baseUrl: "http://127.0.0.1:27182",
 *   profile: "chrome"
 * });
 *
 * // Start browser
 * await browser.start();
 *
 * // Open a tab
 * const tab = await browser.openTab("https://google.com");
 *
 * // Get page snapshot
 * const snapshot = await browser.snapshot({ targetId: tab.targetId });
 *
 * // Click on an element
 * await browser.click("e1");
 *
 * // Type text
 * await browser.type("e2", "Hello World", { submit: true });
 *
 * // Stop browser
 * await browser.stop();
 * ```
 */
export function createBrowserController(
  options?: BrowserControllerOptions
): BrowserController {
  const baseUrl = options?.baseUrl ?? "http://127.0.0.1:27182";
  const profile = options?.profile;

  // Use imported functions from module scope (prefixed with _)
  return {
    baseUrl,
    profile,

    // Status & Control
    status: () => _browserStatus(baseUrl, { profile }),
    start: () => _browserStart(baseUrl, { profile }),
    stop: () => _browserStop(baseUrl, { profile }),

    // Tabs
    tabs: () => _browserTabs(baseUrl, { profile }),
    openTab: (url: string) => _browserOpenTab(baseUrl, url, { profile }),
    focusTab: (targetId: string) => _browserFocusTab(baseUrl, targetId, { profile }),
    closeTab: (targetId: string) => _browserCloseTab(baseUrl, targetId, { profile }),

    // Snapshot
    snapshot: (opts) =>
      _browserSnapshot(baseUrl, {
        format: "ai",
        targetId: opts?.targetId,
        maxChars: opts?.maxChars,
        interactive: opts?.interactive,
        labels: opts?.labels,
        profile,
      }),

    // Actions
    click: (ref, opts) =>
      _browserAct(
        baseUrl,
        {
          kind: "click",
          ref,
          targetId: opts?.targetId,
          doubleClick: opts?.doubleClick,
        },
        { profile }
      ),

    type: (ref, text, opts) =>
      _browserAct(
        baseUrl,
        {
          kind: "type",
          ref,
          text,
          targetId: opts?.targetId,
          submit: opts?.submit,
        },
        { profile }
      ),

    press: (key, opts) =>
      _browserAct(baseUrl, { kind: "press", key, targetId: opts?.targetId }, { profile }),

    hover: (ref, opts) =>
      _browserAct(baseUrl, { kind: "hover", ref, targetId: opts?.targetId }, { profile }),

    navigate: (url, opts) =>
      _browserNavigate(baseUrl, { url, targetId: opts?.targetId, profile }),

    screenshot: (opts) =>
      _browserScreenshotAction(baseUrl, {
        targetId: opts?.targetId,
        fullPage: opts?.fullPage,
        ref: opts?.ref,
        type: opts?.type,
        profile,
      }),

    evaluate: (fn, opts) =>
      _browserAct(
        baseUrl,
        { kind: "evaluate", fn, targetId: opts?.targetId, ref: opts?.ref },
        { profile }
      ),

    wait: (opts) =>
      _browserAct(
        baseUrl,
        {
          kind: "wait",
          targetId: opts?.targetId,
          timeMs: opts?.timeMs,
          text: opts?.text,
          textGone: opts?.textGone,
          selector: opts?.selector,
          url: opts?.url,
        },
        { profile }
      ),
  };
}

// ============================================================================
// Server wrapper for simplified startup
// ============================================================================

/**
 * Configuration for startBrowserServer
 */
export interface BrowserServerOptions {
  /** Port to run the HTTP server on (default: 27182) */
  port?: number;
  /** Bind address (default: "127.0.0.1") */
  bindAddress?: string;
  /** CDP port for the default profile (default: 9223) */
  cdpPort?: number;
  /** Run browser in headless mode (default: false) */
  headless?: boolean;
  /** Pass --no-sandbox to Chrome (Linux containers) */
  noSandbox?: boolean;
  /** Browser executable path override */
  executablePath?: string;
  /** Only attach to existing browser, never launch */
  attachOnly?: boolean;
}

/**
 * Result from startBrowserServer
 */
export interface BrowserServerResult {
  /** HTTP server instance */
  server: Server;
  /** Port the server is running on */
  port: number;
  /** Full base URL of the server */
  baseUrl: string;
  /** Stop the server and browser */
  stop: () => Promise<void>;
  /** Create a browser controller for this server */
  createController: (profile?: string) => BrowserController;
}

/**
 * Start a standalone browser control HTTP server.
 *
 * This function provides a simplified way to start the browser control server
 * without needing the full moltbot configuration.
 *
 * @example
 * ```typescript
 * // Start server
 * const server = await startBrowserServer({
 *   port: 27182,
 *   cdpPort: 9222,
 *   headless: false
 * });
 *
 * console.log(`Browser control server running at ${server.baseUrl}`);
 *
 * // Create a controller
 * const browser = server.createController();
 * await browser.start();
 * await browser.openTab("https://example.com");
 *
 * // Stop when done
 * await server.stop();
 * ```
 */
export async function startBrowserServer(
  options?: BrowserServerOptions
): Promise<BrowserServerResult> {
  const express = (await import("express")).default;
  const { registerBrowserRoutes } = await import("./browser/routes/index.js");
  const { createBrowserRouteContext } = await import("./browser/server-context.js");
  const { resolveBrowserConfig } = await import("./browser/config.js");
  type BrowserRouteRegistrar = import("./browser/routes/types.js").BrowserRouteRegistrar;
  type BrowserServerState = import("./browser/server-context.types.js").BrowserServerState;

  const port = options?.port ?? 27182;
  const bindAddress = options?.bindAddress ?? "127.0.0.1";
  const cdpPort = options?.cdpPort ?? 9223;

  // Build a minimal config for the browser server
  const browserConfig = resolveBrowserConfig({
    enabled: true,
    headless: options?.headless ?? false,
    noSandbox: options?.noSandbox ?? false,
    executablePath: options?.executablePath,
    attachOnly: options?.attachOnly ?? false,
    profiles: {
      clawd: {
        cdpPort: cdpPort,
        color: "#FF4500",
      },
    },
  });

  // Override the control port
  (browserConfig as { controlPort: number }).controlPort = port;

  // Create express app
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // Server state
  let state: BrowserServerState | null = {
    server: null as unknown as Server,
    port,
    resolved: browserConfig,
    profiles: new Map(),
  };

  // Create route context
  const ctx = createBrowserRouteContext({
    getState: () => state,
  });

  // Register routes
  registerBrowserRoutes(app as unknown as BrowserRouteRegistrar, ctx);

  // Start server
  const server = await new Promise<Server>((resolve, reject) => {
    const s = app.listen(port, bindAddress, () => resolve(s));
    s.once("error", reject);
  });

  state.server = server;

  const baseUrl = `http://${bindAddress}:${port}`;

  return {
    server,
    port,
    baseUrl,
    stop: async () => {
      // Stop all browsers
      const currentState = state;
      if (currentState) {
        for (const name of Object.keys(currentState.resolved.profiles)) {
          try {
            await ctx.forProfile(name).stopRunningBrowser();
          } catch {
            // ignore
          }
        }
      }

      // Close server
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });

      state = null;
    },
    createController: (profile?: string) =>
      createBrowserController({ baseUrl, profile }),
  };
}
