/**
 * Form automation example for browser-controller
 *
 * This example demonstrates how to:
 * 1. Navigate to a page with forms
 * 2. Interact with form elements (click, type)
 * 3. Submit forms
 */

import { startBrowserServer, type BrowserServerResult } from "../src/index.js";

async function main() {
  let server: BrowserServerResult | null = null;

  try {
    // Start server
    console.log("Starting browser control server...");
    server = await startBrowserServer({
      port: 27182,
      cdpPort: 9223,
      headless: false,
    });

    const browser = server.createController("clawd");

    // Start browser and open Google
    console.log("Starting browser...");
    await browser.start();

    console.log("Opening Google...");
    const tab = await browser.openTab("https://google.com");
    await browser.wait({ timeMs: 2000 });

    // Get snapshot to find search box
    console.log("Getting page snapshot...");
    const snapshot = await browser.snapshot({ targetId: tab.targetId });

    if (snapshot.ok && snapshot.format === "ai") {
      console.log("\nPage structure:");
      console.log(snapshot.snapshot.substring(0, 1000));
      console.log("\nAvailable refs:");

      const refs = snapshot.refs ?? {};
      for (const [ref, info] of Object.entries(refs).slice(0, 10)) {
        console.log(`  ${ref}: ${info.role} - ${info.name ?? "(no name)"}`);
      }

      // Find the search textbox
      // The ref will vary, but typically the main search box is a combobox or textbox
      const searchRef = Object.entries(refs).find(
        ([_, info]) =>
          info.role === "combobox" ||
          (info.role === "textbox" && info.name?.toLowerCase().includes("search"))
      );

      if (searchRef) {
        const [ref] = searchRef;
        console.log(`\nFound search box at ref: ${ref}`);

        // Type search query
        console.log("Typing search query...");
        await browser.type(ref, "browser automation with playwright", {
          targetId: tab.targetId,
        });

        // Wait a bit to see autocomplete
        await browser.wait({ timeMs: 1500 });

        // Press Enter to submit
        console.log("Submitting search...");
        await browser.press("Enter", { targetId: tab.targetId });

        // Wait for results
        await browser.wait({ timeMs: 3000 });

        // Get results snapshot
        console.log("Getting search results...");
        const resultsSnapshot = await browser.snapshot({ targetId: tab.targetId });
        if (resultsSnapshot.ok && resultsSnapshot.format === "ai") {
          console.log("\nSearch results page:");
          console.log(resultsSnapshot.snapshot.substring(0, 2000));
        }
      } else {
        console.log("Could not find search box. Refs available:", Object.keys(refs));
      }
    }

    // Cleanup
    console.log("\nClosing tab and stopping browser...");
    await browser.closeTab(tab.targetId);
    await browser.stop();

    console.log("Done!");
  } catch (error) {
    console.error("Error:", error);
  } finally {
    if (server) {
      await server.stop();
    }
  }
}

main().catch(console.error);
