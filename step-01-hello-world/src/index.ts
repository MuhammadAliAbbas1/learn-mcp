import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

/**
 * Builds a brand-new MCP server for ONE request.
 *
 * Why a fresh server every time? A Worker isolate serves many requests at once.
 * Anything kept at module level is shared between them, so per-request state
 * could leak from one user to another. A new server per request keeps each
 * request on its own (book lesson 17.4).
 */
function createServer(): McpServer {
	const server = new McpServer({ name: "learn-mcp-step-01", version: "1.0.0" });

	// Tool 1: greet. The description tells the model WHEN to use it.
	server.registerTool(
		"greet",
		{
			title: "Greet a person",
			description:
				"Say hello to a person by name. Use this when the user asks you to greet, welcome or say hi to someone.",
			inputSchema: z.object({
				name: z
					.string()
					.trim()
					.min(1)
					.max(100)
					.describe("The name of the person to greet, for example 'Abbas'."),
			}),
			outputSchema: z.object({ greeting: z.string() }),
			// Only builds a string: no side effects, same answer every time.
			annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
		},
		async ({ name }) => {
			const greeting = `Hello, ${name}! Welcome to Stockroom's MCP server.`;
			// Short text for the model, plus structured data for clients that read it.
			return { content: [{ type: "text", text: greeting }], structuredContent: { greeting } };
		},
	);

	// Tool 2: get_time. A second tool lets us see the model choose between tools.
	server.registerTool(
		"get_time",
		{
			title: "Get the current time",
			description:
				"Get the current date and time, optionally in a given time zone. Use this when the user asks what time or date it is, anywhere in the world.",
			inputSchema: z.object({
				timezone: z
					.string()
					.max(64)
					.optional()
					.describe("An IANA time zone name, for example 'Asia/Karachi' or 'Europe/London'. Defaults to UTC."),
			}),
			outputSchema: z.object({ timezone: z.string(), time: z.string(), iso: z.string() }),
			// Reads the clock only. Not idempotent: the answer changes every second.
			annotations: { readOnlyHint: true, idempotentHint: false, openWorldHint: false },
		},
		async ({ timezone }) => {
			const zone = timezone ?? "UTC";
			const now = new Date();
			let time: string;
			try {
				time = new Intl.DateTimeFormat("en-GB", {
					timeZone: zone,
					dateStyle: "full",
					timeStyle: "long",
				}).format(now);
			} catch {
				// A recoverable error: tell the model what went wrong and how to fix it.
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `Unknown time zone "${zone}". Use an IANA name such as "Asia/Karachi", "America/New_York" or "UTC".`,
						},
					],
				};
			}
			const result = { timezone: zone, time, iso: now.toISOString() };
			return { content: [{ type: "text", text: `It is ${time} in ${zone}.` }], structuredContent: result };
		},
	);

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
		return new Response("Stockroom MCP server (step 01). The MCP endpoint is /mcp.", { status: 404 });
	},
} satisfies ExportedHandler;
