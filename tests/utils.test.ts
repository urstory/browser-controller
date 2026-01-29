/**
 * Utility functions unit tests
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

import {
  loadConfig,
  validateConfig,
  DEFAULT_CONFIG,
  type BrowserControllerConfig,
} from "../src/utils/config.js";

import {
  extractErrorCode,
  formatErrorMessage,
  formatUncaughtError,
} from "../src/utils/errors.js";

import {
  PortInUseError,
  ensurePortAvailable,
  findAvailablePort,
} from "../src/utils/ports.js";

// ============================================================================
// Config Tests
// ============================================================================

describe("config", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    // Reset environment
    process.env = { ...originalEnv };
    // Clear browser-related env vars
    delete process.env.BROWSER_CDP_PORT;
    delete process.env.BROWSER_HEADLESS;
    delete process.env.BROWSER_EXECUTABLE_PATH;
    delete process.env.BROWSER_USER_DATA_DIR;
    delete process.env.BROWSER_SERVER_PORT;
    delete process.env.BROWSER_BIND_ADDRESS;
    delete process.env.BROWSER_BASE_URL;
    delete process.env.BROWSER_START_URL;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe("DEFAULT_CONFIG", () => {
    it("should have correct default values", () => {
      expect(DEFAULT_CONFIG.cdpPort).toBe(9222);
      expect(DEFAULT_CONFIG.headless).toBe(false);
      expect(DEFAULT_CONFIG.serverPort).toBe(27182);
      expect(DEFAULT_CONFIG.bindAddress).toBe("127.0.0.1");
    });
  });

  describe("loadConfig", () => {
    it("should return default config when no options provided", () => {
      const config = loadConfig();
      expect(config.cdpPort).toBe(DEFAULT_CONFIG.cdpPort);
      expect(config.headless).toBe(DEFAULT_CONFIG.headless);
      expect(config.serverPort).toBe(DEFAULT_CONFIG.serverPort);
      expect(config.bindAddress).toBe(DEFAULT_CONFIG.bindAddress);
    });

    it("should apply overrides", () => {
      const config = loadConfig({
        overrides: {
          cdpPort: 9999,
          headless: true,
        },
      });
      expect(config.cdpPort).toBe(9999);
      expect(config.headless).toBe(true);
    });

    it("should load from environment variables", () => {
      process.env.BROWSER_CDP_PORT = "8888";
      process.env.BROWSER_HEADLESS = "true";
      process.env.BROWSER_SERVER_PORT = "28000";

      const config = loadConfig();
      expect(config.cdpPort).toBe(8888);
      expect(config.headless).toBe(true);
      expect(config.serverPort).toBe(28000);
    });

    it("should prioritize overrides over environment variables", () => {
      process.env.BROWSER_CDP_PORT = "8888";

      const config = loadConfig({
        overrides: { cdpPort: 7777 },
      });
      expect(config.cdpPort).toBe(7777);
    });

    it("should auto-generate baseUrl", () => {
      const config = loadConfig({
        overrides: {
          bindAddress: "0.0.0.0",
          serverPort: 3000,
        },
      });
      expect(config.baseUrl).toBe("http://0.0.0.0:3000");
    });

    it("should not override provided baseUrl", () => {
      const config = loadConfig({
        overrides: {
          baseUrl: "https://custom.example.com",
        },
      });
      expect(config.baseUrl).toBe("https://custom.example.com");
    });
  });

  describe("validateConfig", () => {
    it("should return empty array for valid config", () => {
      const config: BrowserControllerConfig = {
        cdpPort: 9222,
        headless: false,
        serverPort: 27182,
        bindAddress: "127.0.0.1",
      };
      const errors = validateConfig(config);
      expect(errors).toHaveLength(0);
    });

    it("should return error for invalid CDP port", () => {
      const config: BrowserControllerConfig = {
        cdpPort: -1,
        headless: false,
        serverPort: 27182,
        bindAddress: "127.0.0.1",
      };
      const errors = validateConfig(config);
      expect(errors).toContain("Invalid CDP port: -1");
    });

    it("should return error for invalid server port", () => {
      const config: BrowserControllerConfig = {
        cdpPort: 9222,
        headless: false,
        serverPort: 70000,
        bindAddress: "127.0.0.1",
      };
      const errors = validateConfig(config);
      expect(errors).toContain("Invalid server port: 70000");
    });

    it("should return error for non-existent executable path", () => {
      const config: BrowserControllerConfig = {
        cdpPort: 9222,
        headless: false,
        serverPort: 27182,
        bindAddress: "127.0.0.1",
        executablePath: "/non/existent/path/to/chrome",
      };
      const errors = validateConfig(config);
      expect(errors).toContain("Executable not found: /non/existent/path/to/chrome");
    });
  });
});

// ============================================================================
// Errors Tests
// ============================================================================

describe("errors", () => {
  describe("extractErrorCode", () => {
    it("should return undefined for null/undefined", () => {
      expect(extractErrorCode(null)).toBeUndefined();
      expect(extractErrorCode(undefined)).toBeUndefined();
    });

    it("should return undefined for non-objects", () => {
      expect(extractErrorCode("error")).toBeUndefined();
      expect(extractErrorCode(123)).toBeUndefined();
    });

    it("should extract string code", () => {
      expect(extractErrorCode({ code: "ENOENT" })).toBe("ENOENT");
    });

    it("should convert number code to string", () => {
      expect(extractErrorCode({ code: 404 })).toBe("404");
    });

    it("should return undefined if code is not string or number", () => {
      expect(extractErrorCode({ code: { nested: true } })).toBeUndefined();
    });
  });

  describe("formatErrorMessage", () => {
    it("should return message from Error instance", () => {
      const err = new Error("Something went wrong");
      expect(formatErrorMessage(err)).toBe("Something went wrong");
    });

    it("should return string as-is", () => {
      expect(formatErrorMessage("plain error")).toBe("plain error");
    });

    it("should convert number to string", () => {
      expect(formatErrorMessage(404)).toBe("404");
    });

    it("should convert boolean to string", () => {
      expect(formatErrorMessage(false)).toBe("false");
    });

    it("should stringify object", () => {
      const obj = { error: "test" };
      expect(formatErrorMessage(obj)).toBe('{"error":"test"}');
    });
  });

  describe("formatUncaughtError", () => {
    it("should return message for INVALID_CONFIG errors", () => {
      const err = { code: "INVALID_CONFIG", message: "Config is invalid" };
      // Should use formatErrorMessage which will stringify the object
      expect(formatUncaughtError(err)).toContain("INVALID_CONFIG");
    });

    it("should return stack trace for Error instances", () => {
      const err = new Error("Test error");
      const result = formatUncaughtError(err);
      expect(result).toContain("Test error");
      expect(result).toContain("Error");
    });

    it("should fallback to formatErrorMessage for non-errors", () => {
      expect(formatUncaughtError("simple error")).toBe("simple error");
    });
  });
});

// ============================================================================
// Ports Tests
// ============================================================================

describe("ports", () => {
  describe("PortInUseError", () => {
    it("should create error with port info", () => {
      const err = new PortInUseError(8080);
      expect(err.name).toBe("PortInUseError");
      expect(err.port).toBe(8080);
      expect(err.message).toBe("Port 8080 is already in use.");
    });

    it("should include details if provided", () => {
      const err = new PortInUseError(8080, "Used by nginx");
      expect(err.details).toBe("Used by nginx");
    });
  });

  describe("ensurePortAvailable", () => {
    it("should succeed for available port", async () => {
      // Use a high port that's likely to be available
      const port = 49152 + Math.floor(Math.random() * 1000);
      await expect(ensurePortAvailable(port)).resolves.toBeUndefined();
    });

    it("should throw PortInUseError for port in use", async () => {
      const net = await import("node:net");
      const server = net.createServer();

      await new Promise<void>((resolve) => {
        server.listen(0, () => resolve());
      });

      const port = (server.address() as { port: number }).port;

      try {
        await expect(ensurePortAvailable(port)).rejects.toThrow(PortInUseError);
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    });
  });

  describe("findAvailablePort", () => {
    it("should find an available port", async () => {
      const startPort = 49152 + Math.floor(Math.random() * 1000);
      const port = await findAvailablePort(startPort);
      expect(port).toBeGreaterThanOrEqual(startPort);
    });

    it("should skip ports in use", async () => {
      const net = await import("node:net");
      const server = net.createServer();

      await new Promise<void>((resolve) => {
        server.listen(0, () => resolve());
      });

      const usedPort = (server.address() as { port: number }).port;

      try {
        const port = await findAvailablePort(usedPort, 10);
        expect(port).toBeGreaterThan(usedPort);
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    });
  });
});
