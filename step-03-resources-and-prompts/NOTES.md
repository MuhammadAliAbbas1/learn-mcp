https://learn-mcp-step-03.abbas-mcp.workers.dev/mcp

# Step 03 notes: Resources and prompts

Stockroom's notes server now offers the same KV notes in all three MCP ways:

| Feature | Primitive | Who picks it | Why this primitive |
| --- | --- | --- | --- |
| `list_notes`, `get_note` | Tool (read-only) | The model | The model needs to look notes up in the middle of an answer, with arguments it chooses (page size, id). |
| `create_note`, `delete_note` | Tool (writes) | The model, host may confirm | They change data, so they must be tools with honest annotations (`destructiveHint: true` on delete). A resource must never change anything. |
| `note://{id}` | Resource (template) | The app or the user | A rep attaches one account's note to the chat on purpose. It is fixed data at an address. |
| `summarize_notes` (optional `tag`) | Prompt | The user | A manager starts the same weekly task from a menu instead of retyping it. |

**Should anything move?** No. A search by word (for example "Karachi") would be a new tool, not a resource, because the model chooses the word. If summarizing becomes a longer procedure, it should move from a prompt to a skill in step 10.

## Why MCP prompts are rarely used today, and how a skill differs

- A prompt is **picked by the user**, from a slash menu, before the chat starts. The model can't reach for it when it realises it needs it, and many clients show prompts poorly or not at all.
- A skill served over MCP (step 10) is **picked by the model**. Only its short description is loaded at first; the full instructions load **when the task needs them**, so it costs little context until used.
- Because the model loads it, a skill works the same in any client that can read resources, while a prompt depends on each client building a prompt menu. That's why skills have taken over the job prompts were meant for.

## How the list-changed notification works

- `create_note` and `delete_note` call `mcpHandler.notify.resourcesChanged()`. The server sends `notifications/resources/list_changed` to every client that holds a `subscriptions/listen` stream open on this handler.
- It only reaches streams open in the **same Worker isolate**, because the notification travels through that isolate's memory. A client on another isolate doesn't hear it.
- That's fine here: the notification is only a hint to call `resources/list` again, and the notes themselves live in KV, so any client still sees the new note the next time it lists. No note is ever kept in Worker memory (lesson 17.4).

Checked locally with two terminals while `npm run dev` runs (see the commands in the step thread): the listen stream first shows `notifications/subscriptions/acknowledged`, then `notifications/resources/list_changed` when the second terminal creates a note. The automated tests can't check this, because inside the test runner one request may not write into another request's stream.

## Tests

`npm test`: notes tools, 20 concurrent calls, plus resources (template listed, new note listed and read back over MCP, missing or bad id answers "not found") and the prompt (listed with an optional `tag`, messages name the notes tools, a bad tag is refused).

## How each client shows resources and prompts

- **ChatGPT (Plugins, 13 Dec 2026):** the tools work. ChatGPT listed, saved and summarized notes through `list_notes`, `create_note` and `get_note`, and asked before running `create_note` because that tool isn't read-only (`chatgpt.png`). Its **+** menu only lists whole plugins ("Stockroom step 03"), with no way to attach a `note://` resource or pick the `summarize_notes` prompt. So in ChatGPT the same data is reached only through tools, which is why the tools stay. Resources and the prompt are shown working in the MCP Inspector instead (`inspector.png`).
- **Claude (claude.ai, 13 Dec 2026):** the prompt shows up under **+** › Plugins by its title, "Summarize my Stockroom notes". Picking it opens a form for the optional `tag`, using the Zod description, and then adds the prompt text to the chat. Claude followed it: it called `list_notes` and `get_note`, kept only the `call` notes and changed nothing (`claude.png`). claude.ai shows the connector itself only as an on/off toggle, with no list of `note://` resources to attach, so the resource read is shown in the MCP Inspector (`inspector.png`). Lesson: with step 02's connector still on, Claude read both servers, so turn older steps off when testing.

## Practice

Practice:

## Reflection

- What I learned: MCP has three basics tools are choosed by models and resources are choosed by us and app and prompts by the user.

- What was hard: Was having some problem because chatgpt showed neither resources or prompts and claude showed the prompt but no note picker so this was a bit confusing.so I proved the resource in the MCP Inspector instead.

- What i will learn next: How notes can belong to one user and importance of skills over MCP.