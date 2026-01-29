/**
 * Browser E2E Tests
 *
 * These tests verify the browser automation functionality:
 * - Browser start/stop
 * - Page navigation
 * - Snapshot capture
 * - Click/typing interactions
 *
 * Note: These tests require Chrome/Chromium to be installed.
 * Run with: npm run test:e2e
 */
import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
  afterEach,
} from "vitest";

import {
  startBrowserServer,
  createBrowserController,
  type BrowserServerResult,
  type BrowserController,
} from "../src/index.js";

// Test configuration
const TEST_PORT = 27190; // Use a different port to avoid conflicts
const TEST_CDP_PORT = 9230;

describe("Browser E2E Tests", () => {
  let server: BrowserServerResult | null = null;
  let browser: BrowserController;

  beforeAll(async () => {
    // Start the browser control server
    server = await startBrowserServer({
      port: TEST_PORT,
      cdpPort: TEST_CDP_PORT,
      headless: true, // Run headless for CI
    });
    browser = server.createController("clawd");
  });

  afterAll(async () => {
    // Stop server and cleanup
    if (server) {
      await server.stop();
      server = null;
    }
  });

  // ============================================================================
  // Server Tests
  // ============================================================================

  describe("Server", () => {
    it("should start server successfully", () => {
      expect(server).not.toBeNull();
      expect(server!.port).toBe(TEST_PORT);
      expect(server!.baseUrl).toBe(`http://127.0.0.1:${TEST_PORT}`);
    });

    it("should create controller instance", () => {
      expect(browser).toBeDefined();
      expect(browser.baseUrl).toBe(`http://127.0.0.1:${TEST_PORT}`);
    });
  });

  // ============================================================================
  // Browser Start/Stop Tests
  // ============================================================================

  describe("Browser Start/Stop", () => {
    afterEach(async () => {
      // Ensure browser is stopped after each test
      try {
        await browser.stop();
      } catch {
        // Ignore errors if browser is already stopped
      }
    });

    it("should start browser successfully", async () => {
      await browser.start();
      const status = await browser.status();
      expect(status.running).toBe(true);
    });

    it("should stop browser successfully", async () => {
      await browser.start();
      await browser.stop();
      const status = await browser.status();
      expect(status.running).toBe(false);
    });

    it("should handle multiple start calls gracefully", async () => {
      await browser.start();
      // Second start should not throw
      await expect(browser.start()).resolves.not.toThrow();
      const status = await browser.status();
      expect(status.running).toBe(true);
    });

    it("should get correct status when browser is not running", async () => {
      const status = await browser.status();
      expect(status.running).toBe(false);
    });
  });

  // ============================================================================
  // Tab Management Tests
  // ============================================================================

  describe("Tab Management", () => {
    beforeEach(async () => {
      await browser.start();
    });

    afterEach(async () => {
      await browser.stop();
    });

    it("should open new tab", async () => {
      const tab = await browser.openTab("about:blank");
      expect(tab).toBeDefined();
      expect(tab.targetId).toBeDefined();
    });

    it("should list tabs", async () => {
      await browser.openTab("about:blank");
      const tabs = await browser.tabs();
      expect(Array.isArray(tabs)).toBe(true);
      expect(tabs.length).toBeGreaterThan(0);
    });

    it("should close tab", async () => {
      const tab = await browser.openTab("about:blank");
      const tabsBefore = await browser.tabs();

      await browser.closeTab(tab.targetId);

      // Wait a bit for the tab to close
      await new Promise((resolve) => setTimeout(resolve, 500));

      const tabsAfter = await browser.tabs();
      expect(tabsAfter.length).toBeLessThan(tabsBefore.length);
    });

    it("should open tab with URL", async () => {
      const tab = await browser.openTab("https://example.com");
      expect(tab.url).toContain("example.com");
    });
  });

  // ============================================================================
  // Navigation Tests
  // ============================================================================

  describe("Navigation", () => {
    let targetId: string;

    beforeEach(async () => {
      await browser.start();
      const tab = await browser.openTab("about:blank");
      targetId = tab.targetId;
    });

    afterEach(async () => {
      await browser.stop();
    });

    it("should navigate to URL", async () => {
      const result = await browser.navigate("https://example.com", { targetId });
      expect(result.ok).toBe(true);
    });

    it("should navigate to data URL", async () => {
      const html = encodeURIComponent("<html><body><h1>Test</h1></body></html>");
      const result = await browser.navigate(`data:text/html,${html}`, { targetId });
      expect(result.ok).toBe(true);
    });
  });

  // ============================================================================
  // Snapshot Tests
  // ============================================================================

  describe("Snapshot", () => {
    let targetId: string;

    beforeEach(async () => {
      await browser.start();
      const html = encodeURIComponent(`
        <html>
          <body>
            <h1>Test Page</h1>
            <p>This is a test paragraph.</p>
            <input type="text" placeholder="Type here" />
            <button>Click me</button>
          </body>
        </html>
      `);
      const tab = await browser.openTab(`data:text/html,${html}`);
      targetId = tab.targetId;
      // Wait for page to load
      await new Promise((resolve) => setTimeout(resolve, 1000));
    });

    afterEach(async () => {
      await browser.stop();
    });

    it("should capture page snapshot", async () => {
      const snapshot = await browser.snapshot({ targetId });
      expect(snapshot.ok).toBe(true);
      expect(snapshot.format).toBe("ai");
    });

    it("should include page content in snapshot", async () => {
      const snapshot = await browser.snapshot({ targetId });
      if (snapshot.ok && snapshot.format === "ai") {
        expect(snapshot.snapshot).toContain("Test Page");
      }
    });

    it("should include element refs", async () => {
      const snapshot = await browser.snapshot({ targetId });
      if (snapshot.ok && snapshot.format === "ai") {
        expect(snapshot.refs).toBeDefined();
        // Should have refs for interactive elements
        expect(Object.keys(snapshot.refs ?? {}).length).toBeGreaterThan(0);
      }
    });

    it("should respect maxChars option", async () => {
      const snapshot = await browser.snapshot({ targetId, maxChars: 100 });
      if (snapshot.ok && snapshot.format === "ai") {
        // Snapshot should be limited in size
        expect(snapshot.snapshot.length).toBeLessThanOrEqual(200); // Some tolerance
      }
    });
  });

  // ============================================================================
  // Click/Type Tests
  // ============================================================================

  describe("Click and Type", () => {
    let targetId: string;

    beforeEach(async () => {
      await browser.start();
      const html = encodeURIComponent(`
        <html>
          <body>
            <input id="text-input" type="text" placeholder="Type here" />
            <button id="test-button" onclick="document.body.innerHTML += '<p id=clicked>Button clicked!</p>'">
              Click me
            </button>
          </body>
        </html>
      `);
      const tab = await browser.openTab(`data:text/html,${html}`);
      targetId = tab.targetId;
      // Wait for page to load
      await new Promise((resolve) => setTimeout(resolve, 1000));
    });

    afterEach(async () => {
      await browser.stop();
    });

    it("should click element by ref", async () => {
      // Get snapshot to find refs
      const snapshot = await browser.snapshot({ targetId });
      if (!snapshot.ok || snapshot.format !== "ai") {
        throw new Error("Failed to get snapshot");
      }

      // Find button ref
      const buttonRef = Object.entries(snapshot.refs ?? {}).find(
        ([, info]) => info.role === "button"
      )?.[0];

      if (!buttonRef) {
        throw new Error("Button ref not found");
      }

      // Click the button
      const result = await browser.click(buttonRef, { targetId });
      expect(result.ok).toBe(true);

      // Wait for DOM update
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Verify click effect by checking new snapshot
      const newSnapshot = await browser.snapshot({ targetId });
      if (newSnapshot.ok && newSnapshot.format === "ai") {
        expect(newSnapshot.snapshot).toContain("Button clicked!");
      }
    });

    it("should type text into input", async () => {
      // Get snapshot to find refs
      const snapshot = await browser.snapshot({ targetId });
      if (!snapshot.ok || snapshot.format !== "ai") {
        throw new Error("Failed to get snapshot");
      }

      // Find input ref
      const inputRef = Object.entries(snapshot.refs ?? {}).find(
        ([, info]) => info.role === "textbox"
      )?.[0];

      if (!inputRef) {
        throw new Error("Input ref not found");
      }

      // Type into the input
      const testText = "Hello, Browser Controller!";
      const result = await browser.type(inputRef, testText, { targetId });
      expect(result.ok).toBe(true);

      // Verify by evaluating JS to get input value
      const evalResult = await browser.evaluate(
        'document.getElementById("text-input").value',
        { targetId }
      );
      expect(evalResult.ok).toBe(true);
      if (evalResult.ok && "result" in evalResult) {
        expect(evalResult.result).toBe(testText);
      }
    });

    it("should hover over element", async () => {
      // Get snapshot to find refs
      const snapshot = await browser.snapshot({ targetId });
      if (!snapshot.ok || snapshot.format !== "ai") {
        throw new Error("Failed to get snapshot");
      }

      // Find button ref
      const buttonRef = Object.entries(snapshot.refs ?? {}).find(
        ([, info]) => info.role === "button"
      )?.[0];

      if (!buttonRef) {
        throw new Error("Button ref not found");
      }

      // Hover over the button
      const result = await browser.hover(buttonRef, { targetId });
      expect(result.ok).toBe(true);
    });

    it("should press keyboard key", async () => {
      const result = await browser.press("Escape", { targetId });
      expect(result.ok).toBe(true);
    });
  });

  // ============================================================================
  // Wait Tests
  // ============================================================================

  describe("Wait", () => {
    let targetId: string;

    beforeEach(async () => {
      await browser.start();
      const tab = await browser.openTab("about:blank");
      targetId = tab.targetId;
    });

    afterEach(async () => {
      await browser.stop();
    });

    it("should wait for specified time", async () => {
      const startTime = Date.now();
      await browser.wait({ targetId, timeMs: 500 });
      const elapsed = Date.now() - startTime;
      expect(elapsed).toBeGreaterThanOrEqual(400); // Some tolerance
    });

    it("should wait for text to appear", async () => {
      // Navigate to page with delayed content
      const html = encodeURIComponent(`
        <html>
          <body>
            <div id="content"></div>
            <script>
              setTimeout(() => {
                document.getElementById('content').textContent = 'Loaded!';
              }, 500);
            </script>
          </body>
        </html>
      `);
      await browser.navigate(`data:text/html,${html}`, { targetId });

      // Wait for text
      const result = await browser.wait({ targetId, text: "Loaded!" });
      expect(result.ok).toBe(true);
    });
  });

  // ============================================================================
  // Screenshot Tests
  // ============================================================================

  describe("Screenshot", () => {
    let targetId: string;

    beforeEach(async () => {
      await browser.start();
      const html = encodeURIComponent(`
        <html>
          <body style="background: #f0f0f0;">
            <h1 style="color: #333;">Screenshot Test</h1>
          </body>
        </html>
      `);
      const tab = await browser.openTab(`data:text/html,${html}`);
      targetId = tab.targetId;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    });

    afterEach(async () => {
      await browser.stop();
    });

    it("should take screenshot", async () => {
      const result = await browser.screenshot({ targetId });
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.path).toBeDefined();
      }
    });

    it("should take full page screenshot", async () => {
      const result = await browser.screenshot({ targetId, fullPage: true });
      expect(result.ok).toBe(true);
    });

    it("should support PNG format", async () => {
      const result = await browser.screenshot({ targetId, type: "png" });
      expect(result.ok).toBe(true);
      if (result.ok && result.path) {
        expect(result.path).toContain(".png");
      }
    });

    it("should support JPEG format", async () => {
      const result = await browser.screenshot({ targetId, type: "jpeg" });
      expect(result.ok).toBe(true);
      if (result.ok && result.path) {
        expect(result.path).toMatch(/\.(jpg|jpeg)$/);
      }
    });
  });

  // ============================================================================
  // Evaluate Tests
  // ============================================================================

  describe("Evaluate", () => {
    let targetId: string;

    beforeEach(async () => {
      await browser.start();
      const html = encodeURIComponent(`
        <html>
          <body>
            <div id="test">Hello World</div>
          </body>
        </html>
      `);
      const tab = await browser.openTab(`data:text/html,${html}`);
      targetId = tab.targetId;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    });

    afterEach(async () => {
      await browser.stop();
    });

    it("should evaluate simple expression", async () => {
      const result = await browser.evaluate("1 + 1", { targetId });
      expect(result.ok).toBe(true);
      if (result.ok && "result" in result) {
        expect(result.result).toBe(2);
      }
    });

    it("should evaluate DOM query", async () => {
      const result = await browser.evaluate(
        'document.getElementById("test").textContent',
        { targetId }
      );
      expect(result.ok).toBe(true);
      if (result.ok && "result" in result) {
        expect(result.result).toBe("Hello World");
      }
    });

    it("should handle undefined result", async () => {
      const result = await browser.evaluate("undefined", { targetId });
      expect(result.ok).toBe(true);
    });
  });
});
