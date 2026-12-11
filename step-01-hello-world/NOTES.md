https://learn-mcp-step-01.abbas-mcp.workers.dev/mcp

# Step 01 notes: Hello World MCP server

A minimal remote MCP server on Cloudflare Workers with two tools, `greet` and `get_time`.
It is stateless: the handler is created once, and a fresh `McpServer` is built for every request,
so no request data is shared between users. There is no sign-in yet (that arrives in step 04),
so there are no secrets and no `.dev.vars` file in this step.

## Files

- `src/index.ts`: the Worker. Serves `/mcp` with `createMcpHandler` (agents) and MCP SDK v2 (`@modelcontextprotocol/server`).
- `test/stateless.test.ts`: sends 20 concurrent `greet` calls and checks each reply has its own name.
- `cloudflare.config.ts`: Worker name `learn-mcp-step-01`, compatibility date 2026-12-11 (UTC).
- `vite.config.ts`, `vitest.config.ts`, `tsconfig.json`, `package.json`: build, test and type-check setup.

## Run, test and deploy (PowerShell, inside this folder)

```powershell
npm install          # install the pinned packages
npm run typecheck    # cf workers types && tsc
npm test             # Vitest in the Workers runtime
npm run dev          # local server at http://localhost:5173/mcp
npm run deploy       # cf deploy to Cloudflare
```

Inspect locally: `npx @modelcontextprotocol/inspector@2.19.0`, add a Streamable HTTP server with the URL `http://localhost:5173/mcp`.

## Tested

- MCP Inspector (local): `greet` returned "Hello, Abbas! Welcome to Stockroom's MCP server.", `get_time` worked for `Asia/Karachi`, and `Mars/Base` returned a clear tool error.
- Claude (custom connector, no sign-in): `claude.png`
- ChatGPT (custom MCP server, no authentication): `chatgpt.png`

## Practice questions

Practice: 1 B, 2 D, 3 B, 4 A, 5 A, 6 B, 7 B, 8 D, 9 C, 10 C, 11 D, 12 C, 13 C, 14 A, 15 D

## Reflection

- What I learned: I learned that how to create a MCP server , how to connect it and how to use it.

- What was hard and how I got past it: The Inspector said "fetch failed", and i found the port was 5173, not 8787. The URL "couldn't be reached" until DNS caught up and nothing here was actually difficult honestly

- What I will learn next on my own: i am really excited to understand how to use tools inside the MCP server , when to split the tools and when to combine them, how to set their descriptions and prompts.
