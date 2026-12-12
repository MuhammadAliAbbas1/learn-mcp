import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		// Each step deploys as its own Worker, so earlier steps stay live for grading.
		name: "learn-mcp-step-02",
		// Today's date in UTC (Cloudflare rejects a date that is still in the future in UTC).
		// No nodejs_compat flag: Node.js compatibility is on by default from 2026-08-04.
		compatibilityDate: "2026-12-12",
		entrypoint,
		env: {
			// The notes live in Workers KV, a store every copy of the Worker can read.
			// The id comes from `cf kv namespaces create learn-mcp-step-02-notes`.
			// An id is not a secret: it only works with your own Cloudflare login.
			NOTES: bindings.kv({ id: "652f3c2bde134b5d8384e5576feb1a6a" }),
		},
	},
});
