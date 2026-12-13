import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// Builds one MCP tools/call request, the way a 2026-07-28 client sends it:
// no session, and the protocol version and capabilities travel on every request.
function callCreateNote(id: number, title: string): Request {
	return new Request("http://localhost/mcp", {
		method: "POST",
		headers: {
			// Real clients always send Host; the handler checks it to block DNS-rebinding attacks.
			host: "localhost",
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			"mcp-protocol-version": "2026-07-28",
			"mcp-method": "tools/call",
			"mcp-name": "create_note",
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method: "tools/call",
			params: {
				name: "create_note",
				arguments: { title, body: "Concurrency test note." },
				_meta: {
					"io.modelcontextprotocol/protocolVersion": "2026-07-28",
					"io.modelcontextprotocol/clientCapabilities": {},
				},
			},
		}),
	});
}

describe("stateless server", () => {
	it("answers 20 concurrent create_note calls, each with its own note", async () => {
		const titles = Array.from({ length: 20 }, (_, i) => `Note from rep ${i}`);

		// Fire all 20 at once, so they really overlap inside one isolate.
		const responses = await Promise.all(titles.map((title, i) => exports.default.fetch(callCreateNote(i, title))));

		for (const [i, response] of responses.entries()) {
			expect(response.status).toBe(200);
			const body = (await response.json()) as {
				id: number;
				result: { structuredContent: { title: string } };
			};
			// The reply matches its own request id and carries its own note, not another request's.
			expect(body.id).toBe(i);
			expect(body.result.structuredContent.title).toBe(titles[i]);
		}
	});
});
