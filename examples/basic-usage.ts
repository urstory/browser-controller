/**
 * Basic usage example for browser-controller
 *
 * This example demonstrates how to:
 * 1. Start the browser control server
 * 2. Create a browser controller
 * 3. Perform basic browser automation tasks
 */

import {
  startBrowserServer,
  createBrowserController,
  type BrowserServerResult,
} from "../src/index.js";

async function main() {
  let server: BrowserServerResult | null = null;

  try {
    // Start the browser control server
    console.log("Starting browser control server...");
    server = await startBrowserServer({
      port: 27182,
      cdpPort: 9223,
      headless: false, // Set to true for headless mode
    });
    console.log(`Server running at ${server.baseUrl}`);

    // Create a browser controller
    const browser = server.createController("clawd");

    // Start the browser
    console.log("Starting browser...");
    await browser.start();

    // Get browser status
    const status = await browser.status();
    console.log("Browser status:", status.running ? "running" : "stopped");

    // Open a new tab
    console.log("Opening new tab...");
    const tab = await browser.openTab("https://example.com");
    console.log(`Opened tab: ${tab.title} (${tab.url})`);

    // Wait for page load
    await browser.wait({ timeMs: 2000 });

    // Get page snapshot
    console.log("Getting page snapshot...");
    const snapshot = await browser.snapshot({ targetId: tab.targetId });
    if (snapshot.ok && snapshot.format === "ai") {
      console.log("Page snapshot:");
      console.log(snapshot.snapshot.substring(0, 500) + "...");
      console.log(`Total refs: ${Object.keys(snapshot.refs ?? {}).length}`);
    }

    // List all tabs
    const tabs = await browser.tabs();
    console.log(`Open tabs: ${tabs.length}`);
    for (const t of tabs) {
      console.log(`  - ${t.title}: ${t.url}`);
    }

    // Navigate to another page
    console.log("Navigating to Google...");
    await browser.navigate("https://google.com", { targetId: tab.targetId });
    await browser.wait({ timeMs: 2000 });

    // Get new snapshot
    const googleSnapshot = await browser.snapshot({ targetId: tab.targetId });
    if (googleSnapshot.ok && googleSnapshot.format === "ai") {
      console.log("Google page snapshot:");
      console.log(googleSnapshot.snapshot.substring(0, 500) + "...");
    }

    // Close the tab
    console.log("Closing tab...");
    await browser.closeTab(tab.targetId);

    // Stop the browser
    console.log("Stopping browser...");
    await browser.stop();

    console.log("Done!");
  } catch (error) {
    console.error("Error:", error);
  } finally {
    // Stop the server
    if (server) {
      console.log("Stopping server...");
      await server.stop();
    }
  }
}

main().catch(console.error);
