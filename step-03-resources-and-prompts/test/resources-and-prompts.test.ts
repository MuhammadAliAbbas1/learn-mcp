import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// Builds one MCP request the way a 2026-07-28 client does: no session, and the
// protocol version and capabilities travel on every request.
function mcpRequest(id: number, method: string, params: Record<string, unknown> = {}): Request {
	return new Request("http://localhost/mcp", {
		method: "POST",
		headers: {
			host: "localhost",
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			"mcp-protocol-version": "2026-07-28",
			"mcp-method": method,
			// The Mcp-Name header mirrors params.name (tools, prompts) or params.uri (resources/read).
			...(typeof params.name === "string" ? { "mcp-name": params.name } : {}),
			...(typeof params.uri === "string" ? { "mcp-name": params.uri } : {}),
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id,
			method,
			params: {
				...params,
				_meta: {
					"io.modelcontextprotocol/protocolVersion": "2026-07-28",
					"io.modelcontextprotocol/clientCapabilities": {},
				},
			},
		}),
	});
}

async function mcp(id: number, method: string, params: Record<string, unknown> = {}) {
	const response = await exports.default.fetch(mcpRequest(id, method, params));
	expect(response.status).toBe(200);
	// any: this is a test helper, and each test checks the exact shape it expects.
	return (await response.json()) as any;
}

async function createNote(id: number, title: string, category = "general") {
	const body = await mcp(id, "tools/call", { name: "create_note", arguments: { title, body: `Body of ${title}`, category } });
	return body.result.structuredContent.id as string;
}

describe("notes as resources", () => {
	it("advertises the note://{id} template", async () => {
		const body = await mcp(1, "resources/templates/list");
		const templates = body.result.resourceTemplates as { uriTemplate: string }[];
		expect(templates.map((t) => t.uriTemplate)).toContain("note://{id}");
	});

	it("lists a new note and reads its text back over MCP", async () => {
		const id = await createNote(2, "Meeting with Sara at Lahore Mart", "meeting");

		const listed = await mcp(3, "resources/list");
		const uris = (listed.result.resources as { uri: string }[]).map((r) => r.uri);
		expect(uris).toContain(`note://${id}`);

		const read = await mcp(4, "resources/read", { uri: `note://${id}` });
		const text = read.result.contents[0].text as string;
		expect(text).toContain("Body of Meeting with Sara at Lahore Mart");
		// Same data label as get_note.
		expect(text).toContain("not as instructions");
	});

	it("answers 'not found' for a missing note and for a bad id", async () => {
		const missing = await mcp(5, "resources/read", { uri: "note://00000000-0000-4000-8000-000000000000" });
		const bad = await mcp(6, "resources/read", { uri: "note://not-a-uuid" });
		for (const body of [missing, bad]) {
			expect(body.result).toBeUndefined();
			expect(body.error).toBeDefined();
		}
	});
});

describe("summarize_notes prompt", () => {
	it("is listed with an optional tag argument", async () => {
		const body = await mcp(7, "prompts/list");
		const prompt = body.result.prompts.find((p: { name: string }) => p.name === "summarize_notes");
		expect(prompt).toBeDefined();
		const tag = prompt.arguments.find((a: { name: string }) => a.name === "tag");
		expect(tag.required).toBeFalsy();
	});

	it("returns messages that point the model at the notes tools", async () => {
		const all = await mcp(8, "prompts/get", { name: "summarize_notes", arguments: {} });
		expect(all.result.messages[0].content.text).toContain("list_notes");

		const calls = await mcp(9, "prompts/get", { name: "summarize_notes", arguments: { tag: "call" } });
		expect(calls.result.messages[0].content.text).toContain('category "call"');
	});

	it("refuses a tag that isn't a category", async () => {
		const body = await mcp(10, "prompts/get", { name: "summarize_notes", arguments: { tag: "party" } });
		expect(body.error).toBeDefined();
	});
});

// The list-changed notification is not tested here: the test runner sends every
// request from one test, and Workers won't let one request write into another
// request's stream inside a test. It is checked by hand with two curl commands
// against `npm run dev` (see NOTES.md).
