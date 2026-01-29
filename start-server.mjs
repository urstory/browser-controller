import { startBrowserServer } from "./dist/index.js";

const server = await startBrowserServer({
  port: 27182,
  cdpPort: 9230,
  headless: false,
});

console.log(`Server running at ${server.baseUrl}`);
console.log("Press Ctrl+C to stop");

// Keep alive
process.on("SIGINT", async () => {
  await server.stop();
  process.exit(0);
});
