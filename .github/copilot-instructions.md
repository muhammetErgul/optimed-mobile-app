# Agent Rules (Token-Efficient)
- Reply in Turkish. Keep explanations ≤ 3 lines; no greetings, summaries, or prompt restating.
- **Minimal & surgical diffs:** Touch only required lines. Never rewrite unchanged code or refactor out-of-scope files.
- **Reuse first (ponytail):** Before creating any helper, hook, or component, check existing code (prefer `graphify query` first). Reuse, extend minimally, or delete redundant code instead of duplicating.
- **Skills scope (superpowers):** Use installed skills (`brainstorming`, `writing-plans`, `systematic-debugging`, `test-driven-development`) only for multi-step features or non-trivial bugs—skip them for simple edits.
- Do not scan `node_modules/`, `dist/`, `build/`, `.git/`, lockfiles, or logs unless explicitly asked.
- Run only targeted checks (single test file, `typecheck`, `lint`); avoid full builds unless requested.
- If a requirement is ambiguous, ask 1 short question before editing.
- Follow project-specific architecture and security rules in `.agents/skills/SKILL.md` when editing code.

## graphify

For any question about this repo's architecture, structure, components, or how to add/modify/find
code, your first action should be `graphify query "<question>"` when `graphify-out/graph.json`
exists. Use `graphify path "<A>" "<B>"` for relationship questions and `graphify explain "<concept>"`
for focused-concept questions. These return a scoped subgraph, usually much smaller than the full
report or raw grep output.

Triggers: "how do I…", "where is…", "what does … do", "add/modify a <component>",
"explain the architecture", or anything that depends on how files or classes relate.

If `graphify-out/wiki/index.md` exists, use it for broad navigation. Read `graphify-out/GRAPH_REPORT.md`
only for broad architecture review or when query/path/explain do not surface enough context. Only read
source files when (a) modifying/debugging specific code, (b) the graph lacks the needed detail, or
(c) the graph is missing or stale.

Type `/graphify` in Copilot Chat to build or update the graph.