import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

/*
 * A DELIBERATELY BAD tool, kept only for the comparison in TOOL_DESIGN.md.
 * It is NOT registered on the live server (index.ts never imports it), so the
 * model in Claude or ChatGPT never sees it. Don't copy this pattern.
 *
 * What is wrong with it:
 * - Vague name: "do_stuff" says nothing, so the model (and claude.ai's tool search) can't match it to a request.
 * - No description: the model has to guess when to use it and what it does.
 * - Loose schema: "action" and "data" accept anything, so bad calls only fail deep inside the handler.
 * - No annotations: the host can't tell that one of its actions deletes data.
 * - No structured output, and a cryptic error the model can't recover from.
 */
export function registerBadNotesTool(server: McpServer): void {
	server.registerTool(
		"do_stuff",
		{
			inputSchema: z.object({
				action: z.string(),
				data: z.any(), // any: on purpose, to show what a loose schema lets through
			}),
		},
		async ({ action }) => {
			if (action !== "list" && action !== "get" && action !== "add" && action !== "del") {
				return { content: [{ type: "text", text: "ERR_BAD_INPUT" }] };
			}
			return { content: [{ type: "text", text: "ok" }] };
		},
	);
}
