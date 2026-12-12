# Bad tool vs good tool

The bad version is `do_stuff` in [src/bad-tool.ts](src/bad-tool.ts). It is never registered on the live server. The good versions are the four notes tools in [src/notes.ts](src/notes.ts).

The model never reads our code. It picks a tool, and fills in its arguments, only from the **name**, the **description** and the **input schema** (book lesson 17.2). So those three are the real interface.

| | Bad: `do_stuff` | Good: `list_notes`, `get_note`, `create_note`, `delete_note` |
| --- | --- | --- |
| **Name** | Vague. Matches no words a sales rep would use, so claude.ai's on-demand tool search may never show it to the model. | Verb plus noun in the user's words ("list notes", "delete a note"). |
| **Description** | None. The model has to guess what it does and when. | Says what it does, when to use it, and what to call first (for example "If you don't know the id, call list_notes first"). |
| **Granularity** | One tool does four jobs through an `action` string. | One tool per job, so each has its own schema and its own safety hints. |
| **Input schema** | `action: string`, `data: any`. Anything gets through, and mistakes fail deep inside the handler. | Required fields, length limits (title 1 to 100, body 1 to 2000), a UUID format for ids, an enum for `category`, a 1 to 50 limit for pages. A bad call is refused before the handler runs, with a message saying which field is wrong. |
| **Annotations** | None. The host can't tell that `action: "del"` deletes data. | `readOnlyHint` on the two read tools, `destructiveHint` on `delete_note`, so the host can ask the user before a delete. |
| **Output** | Plain text `"ok"`. Nothing a widget or the model can rely on. | `structuredContent` that matches an output schema, plus a short text summary. |
| **Errors** | `ERR_BAD_INPUT`. The model can't tell what went wrong, and may tell the user the server is broken. | Says what happened and what to do next: "No note has the id ..., call list_notes to see the notes that exist." |
| **Result size** | Not designed. | `list_notes` returns short summaries in pages with a cursor, and `get_note` gives one note's full text, so results stay small in the model's context. |
| **Untrusted text** | Not considered. | `get_note` labels the note's text as data written by a user, not instructions (lesson 17.7). |

## Why the good version gets called correctly more often

1. **It gets found.** The name and the first words of the description use the same words as the request ("save a note", "list my notes"), so the model, and any client that searches tools by keyword, picks it.
2. **The model knows when to use it.** The description answers "when", not just "what", and points to the right next tool.
3. **Wrong calls fail early and clearly.** The schema shows the model exactly what is allowed, and a mistake comes back as a readable error it can fix on the next try.
4. **The host can protect the user.** Annotations let Claude and ChatGPT ask before a destructive call, and skip asking for a read.
5. **Answers stay small.** Paged summaries leave room in the context for the conversation.
