# Step 00: Readiness check — my notes

## Tool versions (checked 2026-12-11 in Windows PowerShell)

| Tool | Version |
| --- | --- |
| Node.js | v26.15.0 (24.22.1 or newer needed) |
| npm | 11.21.3 |
| Git | 2.56.1.windows.2 |
| Cloudflare CLI (`npx cf --version`) | 1.1.0 |

## The seven checks

| Check | Passed? | What I read |
| --- | --- | --- |
| 1. Git and GitHub | Yes: forked and cloned in GitHub Desktop; this file committed, tagged `step-00-done` and pushed by me | Nothing needed |
| 2. The terminal | Yes, second try (first ran the PowerShell commands in Command Prompt; first explanation of the new window was wrong) | A walkthrough with Claude: a variable set with `$env:` lives only in that one terminal window |
| 3. Reading TypeScript | Yes, second try | A walkthrough with Claude: Zod rules (`.int()` = whole number), `await`, early `return` on errors. To revisit: book 14.4, 14.5, 14.8 |
| 4. HTTP, JSON and APIs | Yes, first try | Nothing needed |
| 5. SQL basics | Yes, second try | A walkthrough with Claude: the order FROM/JOIN, WHERE, GROUP BY, SELECT; primary and foreign keys. To revisit: book 19.2, 19.3 |
| 6. Keeping secrets safe | Yes, second try | A walkthrough with Claude: `.dev.vars` locally, `cf workers secrets update` once deployed, rotate a leaked key first. To revisit: book 17.8 |
| 7. Working with Claude in a Claude project | Yes | Project has my folder, my fork and a "never commit or push" rule; used the `build-mcp-server` skill (answer: a remote server over Streamable HTTP); checked what Claude can reach; no commits I didn't make |

## Reflection

- What I learned: Small details in code change the result. .int() rejects 2.5, a function stops at the first return it hits, and SQL filters with WHERE before it groups. I also learned that a leaked key must be rotated first, because deleting the commit isn't enough.

- What was hard and how I got past it: At first I ran PowerShell commands in Command Prompt and didn't understand the errors. I also got several answers wrong on the first try. I asked Claude to explain the ideas, then took new test questions until I got them right.

- What I will learn next on my own: How a remote MCP server works on Cloudflare Workers, before building my first one in Step 01. I'll also revisit book lessons 14.8 (async and await) and 19.3 (reading SQL).
