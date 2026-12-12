import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { registerNoteTools } from "./notes.ts";

/**
 * Builds a brand-new MCP server for ONE request.
 *
 * Why a fresh server every time? A Worker isolate serves many requests at once.
 * Anything kept at module level is shared between them, so per-request state
 * could leak from one user to another. A new server per request keeps each
 * request on its own (book lesson 17.4).
 */
function createServer(): McpServer {
	const server = new McpServer({ name: "learn-mcp-step-02", version: "1.0.0" });
	// The notes tools live in their own file, so this one stays about wiring.
	registerNoteTools(server);
	return server;
}

// The handler is created ONCE, when the Worker starts. It holds no request data,
// only the factory. It calls createServer() for every request to /mcp.
const mcpHandler = createMcpHandler(createServer, { route: "/mcp" });

export default {
	fetch(request, env, ctx) {
		const url = new URL(request.url);
		if (url.pathname === "/mcp") {
			return mcpHandler(request, env, ctx);
		}
		return new Response("Stockroom MCP server (step 02). The MCP endpoint is /mcp.", { status: 404 });
	},
} satisfies ExportedHandler;
