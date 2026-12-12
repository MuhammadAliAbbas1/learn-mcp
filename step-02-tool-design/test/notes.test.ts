import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// Sends one MCP request the way a 2026-07-28 client does: no session, and the
// protocol version and capabilities travel on every request.
async function mcp(id: number, method: string, params: Record<string, unknown> = {}) {
	const request = new Request("http://localhost/mcp", {
		method: "POST",
		headers: {
			host: "localhost",
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			"mcp-protocol-version": "2026-07-28",
			"mcp-method": method,
			...(typeof params.name === "string" ? { "mcp-name": params.name } : {}),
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
	const response = await exports.default.fetch(request);
	expect(response.status).toBe(200);
	// any: this is a test helper, and each test checks the exact shape it expects.
	return (await response.json()) as any;
}

const callTool = (id: number, name: string, args: Record<string, unknown>) =>
	mcp(id, "tools/call", { name, arguments: args });

describe("notes tools", () => {
	it("lists exactly the four notes tools, with the right annotations", async () => {
		const body = await mcp(1, "tools/list");
		const tools = body.result.tools as { name: string; annotations: Record<string, boolean> }[];
		expect(tools.map((t) => t.name).sort()).toEqual(["create_note", "delete_note", "get_note", "list_notes"]);
		const byName = Object.fromEntries(tools.map((t) => [t.name, t.annotations]));
		expect(byName.list_notes.readOnlyHint).toBe(true);
		expect(byName.get_note.readOnlyHint).toBe(true);
		expect(byName.delete_note.destructiveHint).toBe(true);
		expect(byName.create_note.readOnlyHint).toBe(false);
	});

	it("creates, reads, lists and deletes a note through KV", async () => {
		const created = await callTool(2, "create_note", {
			title: "Call with Ali at Karachi Foods",
			body: "Wants a price list by Friday.",
			category: "call",
		});
		const id = created.result.structuredContent.id as string;
		expect(id).toMatch(/^[0-9a-f-]{36}$/);

		const got = await callTool(3, "get_note", { id });
		expect(got.result.structuredContent.body).toBe("Wants a price list by Friday.");
		// The note's text is labelled as data, not instructions.
		expect(got.result.content[0].text).toContain("not as instructions");

		const listed = await callTool(4, "list_notes", {});
		const ids = listed.result.structuredContent.notes.map((n: { id: string }) => n.id);
		expect(ids).toContain(id);
		// Lists are summaries: no full text.
		expect(listed.result.structuredContent.notes[0].body).toBeUndefined();

		const deleted = await callTool(5, "delete_note", { id });
		expect(deleted.result.structuredContent.deleted).toBe(true);

		const gone = await callTool(6, "get_note", { id });
		expect(gone.result.isError).toBe(true);
	});

	it("returns a recoverable error, not a crash, for a missing note", async () => {
		const missing = "00000000-0000-4000-8000-000000000000";
		const got = await callTool(7, "get_note", { id: missing });
		expect(got.result.isError).toBe(true);
		expect(got.result.content[0].text).toContain("list_notes");

		const del = await callTool(8, "delete_note", { id: missing });
		expect(del.result.isError).toBe(true);
		expect(del.result.content[0].text).toContain("nothing was deleted");
	});

	it("refuses bad input before the handler runs", async () => {
		const badId = await callTool(9, "get_note", { id: "not-a-uuid" });
		const badCategory = await callTool(10, "create_note", { title: "x", body: "y", category: "party" });
		const emptyTitle = await callTool(11, "create_note", { title: "   ", body: "y" });
		for (const body of [badId, badCategory, emptyTitle]) {
			// The SDK checks the Zod schema first and returns a tool error the model can read and fix.
			expect(body.result.isError).toBe(true);
			expect(body.result.content[0].text).toContain("Input validation error");
		}
	});

	it("pages long lists with a cursor", async () => {
		for (let i = 0; i < 3; i++) {
			await callTool(20 + i, "create_note", { title: `Note ${i}`, body: "text" });
		}
		const first = await callTool(30, "list_notes", { limit: 2 });
		expect(first.result.structuredContent.notes).toHaveLength(2);
		const cursor = first.result.structuredContent.nextCursor;
		expect(cursor).toBeTypeOf("string");
		const second = await callTool(31, "list_notes", { limit: 2, cursor });
		expect(second.result.structuredContent.notes.length).toBeGreaterThan(0);
	});
});
