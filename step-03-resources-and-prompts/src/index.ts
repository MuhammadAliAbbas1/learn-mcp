import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { registerNoteTools } from "./notes.ts";
import { registerNotePrompts } from "./prompts.ts";
import { registerNoteResources } from "./resources.ts";

/**
 * Builds a brand-new MCP server for ONE request.
 *
 * Why a fresh server every time? A Worker isolate serves many requests at once.
 * Anything kept at module level is shared between them, so per-request state
 * could leak from one user to another. A new server per request keeps each
 * request on its own (book lesson 17.4).
 */
function createServer(): McpServer {
	const server = new McpServer({ name: "learn-mcp-step-03", version: "1.0.0" });
	// Each primitive lives in its own file, so this one stays about wiring.
	// Tools (model picks), resources (app or user picks), prompts (user picks).
	// After a create or delete, tell listening clients the resource list changed.
	registerNoteTools(server, () => mcpHandler.notify.resourcesChanged());
	registerNoteResources(server);
	registerNotePrompts(server);
	return server;
}

// The handler is created ONCE, when the Worker starts. It holds no request data,
// only the factory. It calls createServer() for every request to /mcp.
//
// mcpHandler.notify sends list-changed notifications to clients that hold a
// `subscriptions/listen` stream open on THIS handler, in THIS Worker isolate.
// A client connected to another isolate won't hear it. That's fine for step 03:
// a notification is only a hint to re-fetch the list, and a client that misses it
// still sees the new note the next time it calls resources/list.
const mcpHandler = createMcpHandler(createServer, { route: "/mcp" });

export default {
	fetch(request, env, ctx) {
		const url = new URL(request.url);
		if (url.pathname === "/mcp") {
			return mcpHandler(request, env, ctx);
		}
		return new Response("Stockroom MCP server (step 03). The MCP endpoint is /mcp.", { status: 404 });
	},
} satisfies ExportedHandler;
