import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Runs the tests inside the real Workers runtime, reading cloudflare.config.ts.
export default defineConfig({
	plugins: [cloudflareTest({ config: true })],
	test: {
		// The first request in each test file starts the Worker and loads the MCP SDK,
		// which can take more than Vitest's default 5 seconds on Windows.
		testTimeout: 20_000,
	},
});
