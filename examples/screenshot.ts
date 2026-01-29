/**
 * Screenshot example for browser-controller
 *
 * This example demonstrates how to:
 * 1. Take full page screenshots
 * 2. Take element screenshots
 * 3. Use different image formats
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
      headless: true, // Run headless for screenshot capture
    });

    const browser = server.createController("clawd");

    // Start browser
    console.log("Starting browser...");
    await browser.start();

    // Open a page
    console.log("Opening example.com...");
    const tab = await browser.openTab("https://example.com");
    await browser.wait({ timeMs: 2000 });

    // Take a full page screenshot
    console.log("Taking full page screenshot...");
    const fullPageScreenshot = await browser.screenshot({
      targetId: tab.targetId,
      fullPage: true,
      type: "png",
    });
    console.log(`Full page screenshot saved to: ${fullPageScreenshot.path}`);

    // Take a viewport screenshot (not full page)
    console.log("Taking viewport screenshot...");
    const viewportScreenshot = await browser.screenshot({
      targetId: tab.targetId,
      fullPage: false,
      type: "jpeg",
    });
    console.log(`Viewport screenshot saved to: ${viewportScreenshot.path}`);

    // Navigate to a more complex page
    console.log("\nNavigating to Wikipedia...");
    await browser.navigate("https://en.wikipedia.org/wiki/Web_browser", {
      targetId: tab.targetId,
    });
    await browser.wait({ timeMs: 3000 });

    // Get snapshot to find elements
    const snapshot = await browser.snapshot({ targetId: tab.targetId });
    if (snapshot.ok && snapshot.format === "ai") {
      // Find an image or specific element to screenshot
      const refs = snapshot.refs ?? {};
      const imageRef = Object.entries(refs).find(
        ([_, info]) => info.role === "img" || info.role === "image"
      );

      if (imageRef) {
        console.log(`\nTaking element screenshot of: ${imageRef[0]}`);
        const elementScreenshot = await browser.screenshot({
          targetId: tab.targetId,
          ref: imageRef[0],
          type: "png",
        });
        console.log(`Element screenshot saved to: ${elementScreenshot.path}`);
      }
    }

    // Take a final full page screenshot of Wikipedia
    console.log("\nTaking Wikipedia full page screenshot...");
    const wikiScreenshot = await browser.screenshot({
      targetId: tab.targetId,
      fullPage: true,
      type: "png",
    });
    console.log(`Wikipedia screenshot saved to: ${wikiScreenshot.path}`);

    // Cleanup
    console.log("\nCleaning up...");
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
