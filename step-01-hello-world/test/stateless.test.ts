import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// Builds one MCP tools/call request, the way a 2026-07-28 client sends it:
// no session, and the protocol version and capabilities travel on every request.
function callGreet(id: number, name: string): Request {
	return new Request("http://localhost/mcp", {
		method: "POST",
		headers: {
			// Real clients always send Host; the handler checks it to block DNS-rebinding attacks.
			host: "localhost",
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			"mcp-protocol-version": "2026-07-28",
			"mcp-method": "tools/call",
			"mcp-name": "greet",
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method: "tools/call",
			params: {
				name: "greet",
				arguments: { name },
				_meta: {
					"io.modelcontextprotocol/protocolVersion": "2026-07-28",
					"io.modelcontextprotocol/clientCapabilities": {},
				},
			},
		}),
	});
}

describe("stateless server", () => {
	it("answers 20 concurrent greet calls, each with its own name", async () => {
		const names = Array.from({ length: 20 }, (_, i) => `User${i}`);

		// Fire all 20 at once, so they really overlap inside one isolate.
		const responses = await Promise.all(names.map((name, i) => exports.default.fetch(callGreet(i, name))));

		for (const [i, response] of responses.entries()) {
			expect(response.status).toBe(200);
			const body = (await response.json()) as {
				id: number;
				result: { structuredContent: { greeting: string } };
			};
			// The reply matches its own request id and carries its own name, not another user's.
			expect(body.id).toBe(i);
			expect(body.result.structuredContent.greeting).toContain(`Hello, ${names[i]}!`);
		}
	});
});
