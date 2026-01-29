/**
 * Client-only example for browser-controller
 *
 * This example demonstrates how to connect to an already running
 * browser control server without starting a new one.
 *
 * Use this when:
 * - The server is running in a separate process
 * - You want to connect to a remote browser control server
 * - You're building a client application that connects to the server
 */

import { createBrowserController } from "../src/index.js";

async function main() {
  // Create a controller pointing to an existing server
  // Make sure the server is running at this address!
  const browser = createBrowserController({
    baseUrl: "http://127.0.0.1:27182",
    profile: "clawd", // or "chrome" for Chrome extension
  });

  try {
    // Check browser status
    console.log("Checking browser status...");
    const status = await browser.status();
    console.log("Browser running:", status.running);
    console.log("CDP Port:", status.cdpPort);
    console.log("Headless:", status.headless);

    if (!status.running) {
      console.log("\nStarting browser...");
      await browser.start();
    }

    // List current tabs
    console.log("\nCurrent tabs:");
    const tabs = await browser.tabs();
    for (const tab of tabs) {
      console.log(`  - [${tab.targetId.substring(0, 8)}...] ${tab.title}`);
    }

    // Open a new tab
    console.log("\nOpening new tab...");
    const newTab = await browser.openTab("https://httpbin.org/html");
    console.log(`Opened: ${newTab.url}`);

    // Wait for page load
    await browser.wait({ timeMs: 2000 });

    // Get snapshot
    console.log("\nPage snapshot:");
    const snapshot = await browser.snapshot({ targetId: newTab.targetId });
    if (snapshot.ok && snapshot.format === "ai") {
      // Just show a summary
      const lines = snapshot.snapshot.split("\n").slice(0, 20);
      console.log(lines.join("\n"));
      console.log("...");
      console.log(`\nTotal characters: ${snapshot.stats?.chars}`);
      console.log(`Interactive elements: ${snapshot.stats?.interactive}`);
    }

    // Close the tab we opened
    console.log("\nClosing tab...");
    await browser.closeTab(newTab.targetId);

    console.log("Done!");
  } catch (error) {
    if (error instanceof Error && error.message.includes("ECONNREFUSED")) {
      console.error(
        "Could not connect to browser control server at",
        browser.baseUrl
      );
      console.error("Make sure the server is running first!");
      console.error("\nTo start a server, run one of the other examples or:");
      console.error("  npx ts-node examples/basic-usage.ts");
    } else {
      console.error("Error:", error);
    }
  }
}

main().catch(console.error);
