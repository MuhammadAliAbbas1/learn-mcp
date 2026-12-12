https://learn-mcp-step-02.abbas-mcp.workers.dev/mcp

# Step 02 notes: Designing good tools

Stockroom's notes toolset: `list_notes`, `get_note`, `create_note` and `delete_note`.
The notes are stored in Workers KV (binding `NOTES`, namespace `learn-mcp-step-02-notes`), never in the
Worker's memory, because any copy of the Worker can answer the next call. Still no sign-in (step 04),
so there are no secrets and no `.dev.vars` file in this step.

## Files

- `src/notes.ts`: the four tools. Zod 4 input and output schemas (UUID ids, a `category` enum, length limits, a 1 to 50 page size), structured content plus a short text summary, annotations, and recoverable errors.
- `src/index.ts`: the Worker. Builds a fresh `McpServer` per request and registers the notes tools.
- `src/bad-tool.ts`: a deliberately bad `do_stuff` tool for the comparison. Not registered on the live server.
- `TOOL_DESIGN.md`: the bad vs good comparison.
- `test/notes.test.ts`: tool list and annotations, create/get/list/delete round trip, missing-note errors, invalid input, cursor paging.
- `test/stateless.test.ts`: 20 concurrent `create_note` calls, each reply carries its own note.
- `cloudflare.config.ts`: Worker `learn-mcp-step-02`, compatibility date 2026-12-12 (UTC), the `NOTES` KV binding.

## Run, test and deploy (PowerShell, inside this folder)

```powershell
npm install
npm test             # 6 tests in the Workers runtime, with a local KV
npm run dev          # local server at http://localhost:5173/mcp
npm run deploy       # cf deploy to Cloudflare
```

## Tested

- MCP Inspector (local): 4 tools listed, `delete_note` shows DESTRUCTIVE and IDEMPOTENT; create, get and delete worked; `get_note` with `abc` gave "Invalid UUID"; `get_note` after delete gave "No note has the id ... Call list_notes".
- Claude (custom connector): first try, Claude saved the note to its own **memory** instead of `create_note`. I changed the descriptions to say "Stockroom customer note" and to prefer the tool over a general memory feature, redeployed, and then:
  - "Save a note: I called Ali at Karachi Foods..." picked `create_note` with category `call` (`claude.png`)
  - "What notes do I have?" picked `list_notes`
  - "What did I write about Karachi Foods?" answered from the chat (the note was already in context)
  - "Remember to follow up with Sara..." picked `create_note` with category `follow_up`, not memory
  - "Delete the Karachi Foods note." Claude asked me to confirm first, then ran `delete_note` (`claude-delete.png`)
- ChatGPT (custom MCP server): "Save a note: ..." picked `create_note` (`chatgpt.png`)

## Practice questions

Practice: 1 C, 2 A, 3 B, 4 A, 5 A, 6 B, 7 D, 8 A, 9 C, 10 D, 11 A, 12 C, 13 C, 14 C, 15 B.

## Reflection

- What I learned: i learned that we have to create each tool for different jobs with proper output formats and how we can utilize different tools to increase the flexibility of system.

- What was hard and how I got past it: claude.ai choose its memory to save the notes , changing the words of descriptions got me past that because the model picks tools only from their words.

- What I will learn next on my own: The next thing i am going to learn is that how we can add resources to mcp server and more about how to make tools more useful
